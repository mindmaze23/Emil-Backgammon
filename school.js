'use strict';
const el=id=>document.getElementById(id), key='school.v1';
const names={p:'רגלי',r:'צריח',n:'פרש',b:'רץ',k:'מלך',q:'מלכה'};
const symbols={p:'♟',r:'♜',n:'♞',b:'♝',k:'♚',q:'♛'};
let data={stats:{},sound:true,history:[]},i,j,game,active,selected,goal,done,report=false,timer,voiceId=0,last='';
function warning(){el('warning').textContent='יש בעיה בשמירה במכשיר. ייתכן שההתקדמות לא תישמר.'}
try{Object.assign(data,JSON.parse(playerData.getItem(key)))}catch{warning()}
function save(){try{playerData.setItem(key,JSON.stringify(data))}catch{warning()}}
const stat=n=>data.stats[n]??={errors:0,hints:0,solves:0,clean:false,types:{}};
function eventLog(type){
 const st=stat(i*3+j);
 if(type==='hint'){st.hints++;st.clean=false;st.help=true}
 else if(['illegal','wrong_piece','wrong_target'].includes(type)){
  st.errors++;st.types[type]=(st.types[type]||0)+1;st.clean=false;st.help=true;
 }else{
  st.solves++;st.clean=!st.help;st.help=false;
 }
 save();try{Practice.record(i+1,j+1,type)}catch{warning()}
}
function stopVoice(){voiceId++;window.speechSynthesis?.cancel()}
function speak(text){
 stopVoice();el('voiceError').textContent='';
 if(!data.sound)return;
 const id=voiceId,synth=window.speechSynthesis;
 const unavailable=()=>{if(id===voiceId)el('voiceError').textContent='אין כרגע קריינות בעברית. אפשר להפעיל קול עברי בהגדרות המכשיר וללחוץ על ״לשמוע שוב״.'};
 if(!synth)return unavailable();
 const voices=synth.getVoices().filter(v=>/^(he|iw)(-|_|$)/i.test(v.lang));
 const voice=voices.find(v=>/carmit|hila|liat|ayala|female|כרמית|הילה/i.test(v.name))||voices[0];
 if(!voice&&synth.getVoices().length)return unavailable();
 const u=new SpeechSynthesisUtterance(text);
 u.lang='he-IL';if(voice)u.voice=voice;u.rate=.87;
 u.onerror=unavailable;synth.speak(u);
}
function say(text){last=text;el('msg').textContent=text;speak(text)}
function soundLabel(){el('sound').textContent=data.sound?'🔊 קול פעיל':'🔇 ללא קול'}
el('sound').onclick=()=>{data.sound=!data.sound;save();soundLabel();speak(last)};
el('again').onclick=()=>{data.sound=true;save();soundLabel();speak(last)};
window.speechSynthesis?.getVoices();
window.addEventListener('pagehide',stopVoice);
el('who').textContent=player.icon+' '+player.label;
el('back').onclick=home;
el('report').onclick=()=>{report=!report;home()};
function home(){
 clearTimeout(timer);stopVoice();el('home').hidden=false;el('lesson').hidden=true;
 const all=course.flatMap((l,k)=>l[2].map((_,n)=>stat(k*3+n)));
 const total=all.filter(s=>s.solves).length,first=all.findIndex(s=>!s.solves);
 const review=all.findIndex(s=>!s.clean&&(s.errors||s.hints));
 const start=first>=0?first:review>=0?review:29;
 el('meter').value=total;el('meter').max=all.length;
 el('summary').textContent=total+' מתוך '+all.length+' משימות הושלמו · '+all.filter(s=>s.clean).length+' נפתרו עצמאית בניסיון האחרון';
 el('review').textContent=review>=0?'כדאי לחזור על ״'+course[Math.floor(review/3)][0]+'״':first<0?'כל הכבוד! אפשר לעבור לסדרת השיעורים הבאה.':'מתקדמים בקצב שלך. אפשר לחזור על כל שיעור.';
 el('resume').textContent=first>=0?(total?'ממשיכים לשיעור ':'מתחילים בשיעור ')+(1+Math.floor(start/3)):review>=0?'מתרגלים שוב':'משחק נוסף';
 el('resume').onclick=()=>openTask(start);
 el('report').textContent=report?'רשימת שיעורים':'ההתקדמות שלי';
 el('list').replaceChildren();
 course.forEach(([title],k)=>{
  const part=all.slice(3*k,3*k+3),count=part.filter(x=>x.solves).length;
  const weak=part.findIndex(x=>!x.clean&&(x.errors||x.hints));
  const btn=document.createElement('button'),icon=document.createElement('i'),body=document.createElement('span'),note=document.createElement('small');
  icon.textContent='♟♜♝♛♞♚♚♜♛♟'[k];body.textContent=(k+1)+'. '+title;
  note.textContent=count+' מתוך 3 · '+(weak>=0?'נחזור למשימה '+(weak+1):count===3?'✓ פתרתי לבד':count?'ממשיכים':'אפשר להתחיל');
  if(report){
   const sum=f=>part.reduce((n,s)=>n+f(s),0);
   note.textContent+=' · רמזים '+sum(s=>s.hints)+' · טעויות '+sum(s=>s.errors);
   for(const [type,label] of [['wrong_piece','בחירת כלי'],['illegal','מהלך אסור'],['wrong_target','יעד אחר']]){
    const n=sum(s=>s.types[type]||0);if(n)note.textContent+=' · '+label+' '+n;
   }
  }
  if(weak<0&&count===3)note.className='mint';
  if(k===Math.floor(start/3))btn.className='current';
  body.append(note);btn.append(icon,body);el('list').append(btn);
  btn.onclick=()=>openTask(3*k+(weak>=0?weak:count===3?0:part.findIndex(s=>!s.solves)));
 });
 Practice.status();
}
function openTask(n){
 clearTimeout(timer);i=Math.floor(n/3);j=n%3;active=course[i][2][j];game=lessonPosition(active);
 selected=null;done=false;goal=active[2].includes('כוכב')?active[1].slice(2):null;
 el('lesson').hidden=false;el('home').hidden=true;window.scrollTo(0,0);
 el('heading').textContent=(i+1)+'. '+course[i][0];
 el('count').textContent='משימה '+(j+1)+' מתוך 3';
 el('steps').replaceChildren();
 for(let step=0;step<3;step++){
  const btn=document.createElement('button');
  btn.textContent=(step+1)+(stat(i*3+step).solves?' ✓':'');
  if(j===step)btn.className='gold';
  btn.onclick=()=>openTask(i*3+step);el('steps').append(btn);
 }
 el('next').hidden=true;el('hint').hidden=false;el('restart').hidden=!full();
 if(full())for(const san of data.history)game.move(san);
 soundLabel();drawBoard();
 say((j===0?course[i][1]+' ':'')+active[2]);
 if(full()&&endGame())return;
 if(full()&&game.turn()==='b')computerTurn();
 else if(full()&&game.in_check())say('שח! נגן על המלך הלבן.');
}
function full(){return active[0]==='game'}
function drawBoard(){
 const board=el('board'),targets=selected&&full()?game.moves({square:selected,verbose:true}).map(m=>m.to):[];
 board.replaceChildren();
 const previous=full()?game.history({verbose:true}).at(-1):null;
 for(let n=0;n<64;n++){
  const square=sq(n),piece=game.get(square),btn=document.createElement('button');
  btn.dataset.square=square;btn.setAttribute('aria-label',square+(piece?' '+names[piece.type]+(piece.color==='w'?' לבן':' שחור'):''));
  if((n%8+(n>>3))%2)btn.classList.add('dark');
  if(piece){
   btn.textContent=symbols[piece.type]+'\uFE0E';
   if(piece.color==='w')btn.classList.add('white');
   if(piece.type==='k'&&piece.color===game.turn()&&game.in_check())btn.classList.add('danger');
  }
  if(previous&&[previous.from,previous.to].includes(square))btn.classList.add('last');
  if(selected===square)btn.classList.add('pick');
  if(goal===square||targets.includes(square)){
   btn.classList.add(goal===square?'goal':'can');
   if(piece)btn.classList.add('occupied');
  }
  btn.onclick=()=>tap(square);board.append(btn);
 }
}
function miss(type,text){eventLog(type);say(text+' '+active[3]);drawBoard()}
function tap(square){
 if(done||game.turn()!=='w')return;
 const p=game.get(square);
 if(selected===square){selected=null;drawBoard();return}
 if(p?.color==='w'){
  if(!full()&&square!==active[1].slice(0,2))return miss('wrong_piece','ננסה עם כלי אחר.');
  selected=square;drawBoard();return;
 }
 if(!selected){say('קודם נבחר כלי לבן. '+active[2]);return}
 const move={from:selected,to:square,promotion:'q'};
 const legal=game.moves({square:selected,verbose:true}).some(m=>m.to===square);
 if(!legal)return miss('illegal',game.in_check()?'המלך עדיין בשח.':'אי אפשר לזוז לשם.');
 if(!full()&&selected+square!==active[1])return miss('wrong_target','זה מהלך חוקי! הפעם נחפש יעד אחר.');
 const played=game.move(move);selected=null;goal=null;drawBoard();
 if(!full())return finish(stat(i*3+j).help?'assisted':'solved',game.in_checkmate()?'שח ומט! המלך לא יכול להינצל.':['בדיוק כך!','יפה מאוד!','הצלחנו!'][j]);
 data.history.push(played.san);save();
 if(!endGame()){say('התור של השחור.');computerTurn()}
}
function computerTurn(){
 timer=setTimeout(()=>{
  const played=game.move(search(game,null,-1,1));
  data.history.push(played.san);save();drawBoard();
  if(!endGame())say((played.captured?'השחור אכל כלי. ':'השחור הזיז '+names[played.piece]+'. ')+(game.in_check()?'שח! איך נציל את המלך?':'עכשיו התור שלנו.'));
 },850);
}
function endGame(){
 if(!game.game_over())return false;
 const win=game.turn()==='b';
 data.history=[];
 finish(game.in_checkmate()?(win?'win':'loss'):'draw',game.in_checkmate()?(win?'שח ומט! ניצחנו!':'השחור עשה מט. כל הכבוד ששיחקנו עד הסוף!'):'תיקו! סיימנו משחק שלם.');
 return true;
}
function finish(outcome,msg){
 done=true;eventLog(outcome);el('next').hidden=false;el('hint').hidden=true;
 el('next').textContent=j===2?'לשיעורים':'ממשיכים ←';
 say(msg+(j===2?' סיימנו את השיעור.':''));
}
el('hint').onclick=()=>{
 if(done||game.turn()!=='w')return;
 eventLog('hint');
 const move=full()?search(game,null,1,4):{from:active[1].slice(0,2),to:active[1].slice(2)};
 selected=move.from;goal=move.to;drawBoard();
 say((full()?'אפשר להזיז את הכלי המסומן ליעד הכתום.':active[3]));
};
el('restart').onclick=()=>{if(done||confirm('להתחיל את המשחק המודרך מחדש?')){data.history=[];save();openTask(29)}};
el('next').onclick=()=>j===2?home():openTask(i*3+j+1);
home();

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
