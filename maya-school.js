'use strict';
const gameId=new URLSearchParams(location.search).get('game'),course=mayaCourses[gameId]||mayaCourses.backgammon;
const el=id=>document.getElementById(id),name=gameId==='draughts'?'דמקה':'שש־בש',saveKey='maya.'+gameId+'.v1';
let data={stats:{},sound:true},lessonIndex=0,taskIndex=0,current,board,route=[],selected=null,done=false,last='';
try{Object.assign(data,JSON.parse(playerData.getItem(saveKey)))}catch{}
const stat=n=>data.stats[n]??={solves:0,errors:0,hints:0,help:false,clean:false};
function save(){try{playerData.setItem(saveKey,JSON.stringify(data))}catch{el('warning').textContent='לא הצלחנו לשמור את ההתקדמות במכשיר.'}}
function speak(text){last=text;el('msg').textContent=Array.isArray(text)?text.join(' '):text;el('voiceError').textContent='';if(data.sound)MayaVoice.speak(text,el('voiceError'))}
function labels(){el('sound').textContent=data.sound?'🔊 קול פעיל':'🔇 ללא קול'}
function record(outcome){try{Practice.record(lessonIndex+1,taskIndex+1,outcome,gameId)}catch{}save()}
el('who').textContent=player.icon+' '+player.label;
document.title='לומדים '+name+' עם מאיה';el('home').querySelector('h1').textContent=document.title;
el('board').setAttribute('aria-label','לוח '+name);
const back=document.querySelector('header a');back.href=gameId==='draughts'?'./#draughts':'./backgammon.html';back.textContent='→ ל'+name;
document.querySelector('header a:last-child').textContent='⌂ כל המשחקים';
const choices=document.createElement('nav');choices.id='mayaChoices';el('msg').after(choices);
function home(){
 MayaVoice.stop();el('home').hidden=false;el('lesson').hidden=true;
 const stats=course.flatMap((l,i)=>l.tasks.map((_,j)=>stat(i*3+j))),solved=stats.filter(s=>s.solves).length;
 const first=stats.findIndex(s=>!s.solves),review=stats.findIndex(s=>(s.hints||s.errors)&&!s.clean),start=first>=0?first:review>=0?review:0;
 el('summary').textContent=solved+' מתוך 30 משימות הושלמו · '+stats.filter(s=>s.clean).length+' נפתרו עצמאית';el('meter').max=30;el('meter').value=solved;
 el('review').textContent=review>=0?'כדאי לחזור על '+course[Math.floor(review/3)].title:'אפשר להתקדם בקצב שלך ולחזור על כל שיעור.';
 el('resume').textContent=first>=0?'ממשיכים לשיעור '+(Math.floor(start/3)+1):'מתרגלים שוב';el('resume').onclick=()=>openTask(start);
 el('list').replaceChildren();
 course.forEach((lesson,i)=>{
  const button=document.createElement('button'),body=document.createElement('span'),note=document.createElement('small'),part=stats.slice(i*3,i*3+3);
  body.textContent=(i+1)+'. '+lesson.title;note.textContent=part.filter(s=>s.solves).length+' מתוך 3 · רמזים '+part.reduce((n,s)=>n+s.hints,0)+' · טעויות '+part.reduce((n,s)=>n+s.errors,0);body.append(note);button.append(body);
  button.onclick=()=>{const j=part.findIndex(s=>!s.solves);openTask(i*3+(j<0?0:j))};el('list').append(button);
 });Practice.status();
}
function openTask(n){
 MayaVoice.stop();lessonIndex=Math.floor(n/3);taskIndex=n%3;current=course[lessonIndex].tasks[taskIndex];done=false;route=[];selected=null;
 board=current.kind==='draughts'?mayaDPosition(current):current.kind==='backgammon'?mayaBPosition(current):null;
 el('home').hidden=true;el('lesson').hidden=false;el('heading').textContent=(lessonIndex+1)+'. '+course[lessonIndex].title;
 el('count').textContent='משימה '+(taskIndex+1)+' מתוך 3';el('next').hidden=true;el('hint').hidden=false;el('restart').hidden=true;
 el('steps').replaceChildren();for(let j=0;j<3;j++){const button=document.createElement('button');button.textContent=(j+1)+(stat(lessonIndex*3+j).solves?' ✓':'');button.onclick=()=>openTask(lessonIndex*3+j);el('steps').append(button)}
 choices.replaceChildren();el('board').hidden=current.kind==='choice';
 if(current.kind==='choice')current.options.forEach((text,i)=>{const button=document.createElement('button');button.textContent=text;button.onclick=()=>{if(done)return;if(i===current.answer)finish();else miss()};choices.append(button)});
 draw();labels();speak([...(taskIndex===0?[course[lessonIndex].intro]:[]),current.prompt]);window.scrollTo(0,0);
}
function miss(){const s=stat(lessonIndex*3+taskIndex);s.errors++;s.help=true;s.clean=false;record('wrong_target');speak(current.cue)}
function finish(){
 done=true;const s=stat(lessonIndex*3+taskIndex);s.solves++;s.clean=!s.help;const outcome=s.help?'assisted':'solved';s.help=false;record(outcome);
 el('next').hidden=false;el('hint').hidden=true;el('next').textContent=taskIndex===2?'לשיעורים':'ממשיכים ←';speak('יפה מאוד! פתרנו את המשימה.');
 for(const button of choices.querySelectorAll('button'))button.disabled=true;
}
function tapD(square){
 if(done)return;const index=ix(square),expected=current.path.map(ix);
 if(selected===null){if(index!==expected[0])return miss();selected=index;route=[index];draw();return}
 if(index===selected&&route.length===1){selected=null;route=[];draw();return}
 const next=expected[route.length];if(index!==next)return miss();route.push(index);selected=index;
 if(route.length===expected.length){const legal=checkers(board,1).find(m=>m.path.join(',')===route.join(','));if(!legal)return miss();board=applyD(board,legal);draw();finish()}else draw();
}
function tapB(point){
 if(done)return;const expected=current.route[route.length];if(!expected)return;
 if(selected===null){if(point!==expected[0])return miss();selected=point;draw();return}
 if(point!==expected[1]){if(point===selected){selected=null;draw();return}return miss()}
 const legal=sequences(board).flatMap(turn=>turn.slice(0,1)).find(m=>(m.a===-1?0:m.a+1)===selected&&(m.b===24?25:m.b+1)===point);
 if(!legal)return miss();board=apply(board,legal);route.push([selected,point]);selected=null;draw();if(route.length===current.route.length)finish();
}
function draw(){
 if(!board)return;const root=el('board');root.replaceChildren();root.className=current.kind==='backgammon'?'bg-course':'';
 if(current.kind==='draughts'){
  for(let i=0;i<64;i++){
   const button=document.createElement('button');if((i+(i>>3))%2)button.classList.add('dark');
   if(board[i]){button.textContent=Math.abs(board[i])===2?'♛':'●';if(board[i]>0)button.classList.add('white')}
   if(i===selected)button.classList.add('pick');const target=current.path[route.length||1];if(target&&ix(target)===i)button.classList.add('goal');
   button.setAttribute('aria-label',sq(i)+(board[i]>0?' לבן':board[i]<0?' שחור':' פנוי'));button.onclick=()=>tapD(sq(i));root.append(button);
  }
 }else{
  const info=document.createElement('p');info.className='bg-course-info';info.textContent='קוביות: '+board.d.join(' · ');root.append(info);
  for(const point of [...Array.from({length:12},(_,i)=>i+13),...Array.from({length:12},(_,i)=>12-i)]){
   const button=document.createElement('button'),count=board.p[point-1];button.textContent=point+'\n'+(count?(count>0?'⚪':'⚫')+Math.abs(count):'·');
   button.setAttribute('aria-label','נקודה '+point+', '+Math.abs(count)+(count>0?' לבנים':count<0?' שחורים':' כלים'));
   if(selected===point)button.classList.add('pick');button.onclick=()=>tapB(point);root.append(button);
  }
  for(const [point,text] of [[0,'בר: '+board.bar[0]],[25,'הוצאה: '+board.off[0]]]){const button=document.createElement('button');button.className='bg-course-info';button.textContent=text;button.onclick=()=>tapB(point);root.append(button)}
 }
}
el('back').onclick=home;el('report').onclick=home;
el('hint').onclick=()=>{if(done)return;const s=stat(lessonIndex*3+taskIndex);s.hints++;s.help=true;s.clean=false;record('hint');speak(current.cue)};
el('next').onclick=()=>taskIndex===2?home():openTask(lessonIndex*3+taskIndex+1);
el('sound').onclick=()=>{data.sound=!data.sound;save();labels();if(data.sound)speak(last);else MayaVoice.stop()};
el('again').onclick=()=>{data.sound=true;save();labels();speak(last)};
home();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
