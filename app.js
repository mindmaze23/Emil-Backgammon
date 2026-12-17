'use strict';
const $=id=>document.getElementById(id), put=(k,v)=>{try{playerData.setItem('club.'+k,JSON.stringify(v))}catch{}},get=(k,d)=>{try{return JSON.parse(playerData.getItem('club.'+k))??d}catch{return d}};
const lessons=[
 ['מט במהלך אחד','נסו לסגור את השורה האחרונה עם הצריח.','6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1'],
 ['הכתרה','הביאו את הרגלי לשורה האחרונה ובחרו כלי.','7k/P7/8/8/8/8/8/4K3 w - - 0 1'],
 ['מזלג פרש','מצאו משבצת שבה הפרש מאיים גם על המלך וגם על הצריח.','r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1'],
 ['הצרחה','הביאו את המלך למקום בטוח בהצרחה קצרה.','4k2r/ppp5/8/8/8/8/PPP5/4K2R w Kk - 0 1']
],drills=[
 ['קפיצה כפולה','אכלו שני כלים ברצף. לחצו על כל נחיתה בנפרד.',{b2:1,c3:-1,e5:-1}],
 ['הכתרה','הגיעו לשורה 8 עם הכלי הלבן.',{c7:1,h6:-1}],
 ['מהלך מלך','המלך יכול לאכול גם לאחור.',{d4:2,c3:-1}],
 ['בחירת מסלול','מצאו את הדרך לאכול פעמיים בתור אחד.',{d2:1,c3:-1,e3:-1,g5:-1}]
];
const questions=[
 ['כמה משבצות פרש יכול לתקוף ממרכז לוח ריק?',['4','8','6'],1,'שני צעדים בכיוון אחד ואז צעד בניצב, בשמונה כיוונים.'],
 ['כמה משבצות מאיים צריח על לוח ריק?',['14','7','16'],0,'שבע בשורה ועוד שבע בטור.'],
 ['מתי מותר להצריח?',['כשהמלך בשח','דרך משבצת מאוימת','כשהמלך והצריח לא זזו, הדרך פנויה והמלך בטוח לאורך המסלול'],2,'אסור להתחיל בשח, לחצות איום או לסיים בשח.'],
 ['מה קורה כשאין מהלך חוקי והמלך אינו בשח?',['מט','פט','משחקים שוב'],1,'פט מסיים את המשחק בתיקו.'],
 ['איזה כלי יכול לדלג מעל כלים?',['פרש','רץ','מלכה'],0,'הפרש מדלג ומגיע למשבצת בצבע האחר.']
],dq=[
 ['על כמה משבצות משחקים בדמקה כאן?',['64','32','16'],1,'משחקים רק על 32 המשבצות הכהות.'],
 ['יש אפשרות לאכול. מה עושים?',['חייבים לאכול','מותר לוותר','חייבים להזיז מלך'],0,'בכללים שלנו אכילה קודמת למהלך רגיל.'],
 ['אחרי קפיצה אפשר לאכול שוב עם אותו כלי. מה עושים?',['מחליפים כלי','מסיימים תור','ממשיכים לקפוץ'],2,'חובה להשלים את הרצף באותו כלי.'],
 ['כמה כלים יש לכל צד בהתחלה?',['8','12','16'],1,'שלוש שורות של ארבעה כלים.'],
 ['כמה כיווני תנועה יש למלך במרכז לוח ריק?',['4','2','8'],0,'שני אלכסונים קדימה ושניים אחורה.']
];
let chess,mode,key,state,c,b,t,moves,over,selected=-1,path=[],mark=[],busy=false,rev=false,audio,serial=0,autoTimer=0;
const lesson=()=> (chess?lessons:drills)[state.lesson], cpuTurn=()=>mode!==1&&t<0&&!over;
function popup(title,msg,options=[]){
 const p=$('pop');p.replaceChildren();
 for(let [tag,txt] of [['h2',title],['p',msg]]){let el=document.createElement(tag);el.textContent=txt;p.append(el)}
 for(let [label,fn] of [...options,['סגירה',()=>{}]]){
 let btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>{p.close();fn()};p.append(btn)}
 p.showModal()
}
function route(){
 serial++;busy=false;$('pop').close();
 let hash=location.hash,home=!['#chess','#draughts'].includes(hash);
 $('lobby').hidden=!home;$('play').hidden=home;if(home)return;
 chess=hash==='#chess';$('teacher').href='school.html?game='+(chess?'chess':'draughts');$('title').textContent=(chess?'שחמט':'דמקה')+(window.FamilyAccess?.isFamily?' של '+player.label:'');
 enter(get(hash,0),true)
}
function enter(n,restore=false){
 if(chess&&n===2&&!restore){location.href='chess-puzzles.html';return}
 serial++;busy=false;mode=n;key=location.hash+n;put(location.hash,n);
 state=get(key,{log:[],lesson:0});rev=get(location.hash+'flip',false);
 document.querySelectorAll('nav button').forEach((btn,i)=>btn.classList.toggle('on',i===mode));
 $('exercise').hidden=n!==2;$('level').disabled=n===1;
 replay();if(n===2&&!restore)training()
}
function training(){if(chess){location.href='chess-puzzles.html';return}popup('אימון מצבים','בחרו תרגיל. אפשר להמשיך לשחק גם אחרי פתרון התרגיל.',(chess?lessons:drills).map(([title],i)=>[title,()=>reset(i)]))}
function reset(i=0){serial++;busy=false;state={lesson:i,log:[]};replay()}
function fresh(){if(!state.log.length||over)reset(state.lesson);else popup('משחק חדש','להתחיל מחדש במצב הנוכחי?',[['כן',()=>reset(state.lesson)]])}
function replay(){
 t=1;c=chess?new Chess(mode===2?lesson()[2]:undefined):null;
 b=initD();if(!chess&&mode===2){b.fill(0);for(let [pos,p] of Object.entries(lesson()[2]))b[ix(pos)]=p}
 for(let m of state.log){if(chess)c.move(m);else b=applyD(b,m);t=-t}
 update(false)
}
function update(scoring){
 selected=-1;path=[];mark=[];over='';
 moves=chess?c.moves({verbose:true}).map(m=>({from:m.from,to:m.to,promotion:m.promotion,path:[ix(m.from),ix(m.to)]})):checkers(b,t);
 let draw=chess?c.in_draw():false;
 if(!chess){
 const code=b.join(',');let copies=1,n=b;
 for(let i=state.log.length-1;i>=0;i--){
 let m=state.log[i];if(m.taken.length||!m.king)break;
 n=applyD(n,{path:[...m.path].reverse(),taken:[]});
 if((state.log.length-i)%2===0&&n.join(',')===code)copies++;
 if(copies>=3||state.log.length-i>=80){draw=true;break}
 }}
 if(!moves.length&&(!chess||c.in_check()))over=(chess?'מט! ':'')+(t===1?'השחור ניצח':'הלבן ניצח');
 else if(draw)over=chess&&c.in_stalemate()?'פט · תיקו':'תיקו';
 let score=get(key+'score',[0,0,0]);
 if(over&&scoring&&mode!==2){score[draw?2:t===1?1:0]++;put(key+'score',score)}
 put(key,state);$('score').textContent=mode===2?lesson()[0]:'לבן '+score[0]+' · שחור '+score[1]+' · תיקו '+score[2];
 $('note').textContent=mode===2?lesson()[1]:(cpuTurn()&&!$('autoComputer').checked?'לחצו על ״מחשב שחק!״ כשאתם מוכנים.':'');
 paint();scheduleComputer();
 if(over&&scoring)popup(over,$('score').textContent,[[mode===2?'תרגיל נוסף':'סיבוב נוסף',()=>mode===2?training():reset()]])
}
function piece(i){return chess?c.get(sq(i)):b[i]}
function paint(){
 const board=$('board');board.replaceChildren();
 const last=state.log.at(-1)?.path||[],show=$('help').checked;
 let targets=moves.filter(m=>path.length&&path.every((v,j)=>m.path[j]===v)).map(m=>m.path[path.length]);
 let display=b.slice();if(!chess&&path.length>1){let p=display[path[0]];display[path[0]]=0;for(let j=1;j<path.length;j++)display[(path[j]+path[j-1])/2]=0;display[selected]=p}
 for(let j=0;j<64;j++){
 let i=rev?63-j:j,el=document.createElement('button'),p=chess?piece(i):display[i];
 el.className=[(i+(i>>3))%2?'dark':'',last.includes(i)?'last':'',i===selected?'sel':'',mark.includes(i)||show&&targets.includes(i)?'target':''].join(' ');
 let name=sq(i);
 if(p){
 let sp=document.createElement('span'),white=chess?p.color==='w':p>0;
 sp.className=(white?'white ':'')+(chess?'':'disc');
 name+=' '+(white?'לבן ':'שחור ')+(chess?({p:'רגלי',q:'מלכה',r:'צריח',n:'פרש',k:'מלך',b:'רץ'})[p.type]:Math.abs(p)===2?'מלך':'כלי');
 if(chess)sp.textContent=({p:'♟',n:'♞',b:'♝',q:'♛',k:'♚',r:'♜'})[p.type]+'︎';
 else if(Math.abs(p)===2)sp.innerHTML='<b>♛</b>';
 el.append(sp)}
 if(j%8===0||j>=56){let l=document.createElement('em');l.textContent=(j%8===0?sq(i)[1]:'')+(j>=56?sq(i)[0]:'');el.append(l)}
 el.setAttribute('aria-label',name);el.onclick=()=>choose(i);board.append(el)
 }
 $('status').textContent=over||(busy?'המחשב חושב…':cpuTurn()?'תור המחשב':t>0?'תור לבן':'תור שחור')+(!over&&chess&&c.in_check()?' · שח!':'');
 $('cpu').hidden=mode===1||$('autoComputer').checked;$('cpu').disabled=!cpuTurn()||busy;
 $('hint').disabled=!!over||cpuTurn()||path.length>1;
 $('undo').disabled=busy||!!over||(!state.log.length&&path.length<2)
}
function choose(i){
 if(over||busy||cpuTurn())return;
 mark=[];
 let choices=moves.filter(m=>path.length&&path.every((v,j)=>m.path[j]===v)&&m.path[path.length]===i);
 if(!choices.length){
 if(path.length>1){$('note').textContent='המשיכו לקפוץ עם אותו כלי.';return}
 selected=selected!==i&&moves.some(m=>m.path[0]===i)?i:-1;path=selected<0?[]:[i];
 if(!chess&&moves[0].taken.length)$('note').textContent='יש אכילת חובה.';
 paint();return}
 path.push(i);selected=i;
 if(choices[0].path.length>path.length){$('note').textContent='עוד קפיצה עם אותו כלי!';paint();return}
 if(choices[0].promotion){path=[];selected=-1;paint();popup('הכתרה','בחרו כלי',choices.map(m=>[({q:'מלכה',r:'צריח',n:'פרש',b:'רץ'})[m.promotion],()=>play(m)]));return}
 play(choices[0])
}
function sound(){
 if(!$('sound').checked)return;
 try{audio??=new AudioContext();audio.resume();let o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;o.frequency.setValueAtTime(530,now);o.frequency.exponentialRampToValueAtTime(130,now+.06);g.gain.setValueAtTime(.24,now);g.gain.exponentialRampToValueAtTime(.001,now+.11);o.connect(g).connect(audio.destination);o.start();o.stop(now+.12)}catch{}
}
function best(l){const m=search(c,b,t,l);return chess?moves.find(x=>x.from===m.from&&x.to===m.to&&x.promotion===m.promotion):m}
function notation(m){return m.path.map(sq).join(' → ')}
function reason(m){
 const dest=m.path.at(-1);
 if(!chess){
  let why=[];
  if(m.taken.length)why.push(m.taken.length>1?'אכילה של '+m.taken.length+' כלים ברצף':'אכילת חובה');
  if(Math.abs(b[m.path[0]])===1&&(dest<8||dest>=56))why.push('הכלי הופך למלך');
  const replies=checkers(applyD(b,m),-t);
  if(!replies.length)why.push('ליריב לא נשאר מהלך');
  else if(replies.some(x=>x.taken.includes(dest)))why.push('היריב יוכל לאכול את הכלי בתור הבא');
  else why.push('היריב לא יכול לאכול את הכלי מיד');
  return why.join(' · ')
 }
 const names={p:'רגלי',n:'פרש',b:'רץ',r:'צריח',q:'מלכה',k:'מלך'};
 const move=c.move(m);
 if(!move)return '';
 try{
  if(c.in_checkmate())return 'שח ומט במהלך אחד';
  if(c.in_draw())return 'העמדה מסתיימת בתיקו';
  const why=[];
  if(move.flags.includes('k')||move.flags.includes('q'))why.push('הצרחה מפתחת את הצריח ומרחיקה את המלך מהמרכז');
  if(move.captured)why.push('לקיחת '+names[move.captured]);
  if(move.promotion)why.push('הכתרה לכלי מסוג '+names[move.promotion]);
  if(c.in_check())why.push('שח מחייב את היריב להגיב');
  const threats=c.fast.list().filter(x=>x.captured).sort((x,y)=>value[y.captured]-value[x.captured]);
  if(threats.length){
   const x=threats[0];
   why.push('היריב יכול לקחת '+names[x.captured]+' באמצעות ‎'+c.fast.square(x.from)+' → '+c.fast.square(x.to))
  }
  if(!why.length){
   const center=i=>Math.abs(i%8-3.5)+Math.abs((i>>3)-3.5);
   why.push(center(dest)<center(m.path[0])?'הכלי מתקרב למרכז הלוח':'ליריב אין הכאה מיידית')
  }
  return why.join(' · ')
 }finally{c.undo()}
}
function hint(){let m=best(6);selected=m.path[0];path=[selected];mark=m.path.slice(1);$('note').textContent='הצעה: ‎'+notation(m)+' · '+reason(m);paint()}
function play(m){
 const advice=$('coach').checked&&!cpuTurn()?best(6):null;
 const feedback=advice?((notation(advice)===notation(m)&&advice.promotion===m.promotion?'גם המאמן בחר כך':'המאמן מציע ‎'+notation(advice))+' · '+reason(advice)):'';
 const from=m.path[0],to=m.path.at(-1),before=$('board').children[rev?63-from:from].getBoundingClientRect();
 if(chess){if(!c.move(m))return}else{m.king=Math.abs(b[from])===2;b=applyD(b,m)}
 sound();state.log.push(m);t=-t;update(true);
 if(!over&&advice){
  const reply=chess?c.fast.list().filter(x=>x.captured).sort((x,y)=>value[y.captured]-value[x.captured])[0]:null;
  const warn=chess?(reply?'אחרי המהלך שלך היריב יכול להכות ב־'+c.fast.square(reply.to)+'. ':''):(moves.some(x=>x.taken.includes(to))?'הכלי שהזזת חשוף לאכילה. ':'');
  $('note').textContent=(notation(m)===notation(advice)?'':warn)+feedback;
 }
 if(mode===2&&state.log.length===1&&!over){
 let solved=chess?[false,!!m.promotion,m.to==='c7',m.to==='g1'][state.lesson]:[false,to<8,false,m.taken.length===2][state.lesson];
 $('note').textContent=solved?'מצוין! התרגיל נפתר. אפשר לבחור תרגיל נוסף.':'נסו שוב בעזרת חזרה או המשיכו לשחק.'
 }
 const target=$('board').children[rev?63-to:to],after=target.getBoundingClientRect();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)target.querySelector('span')?.animate([{transform:'translate('+(before.x-after.x)+'px,'+(before.y-after.y)+'px)'},{transform:'none'}],{duration:t===1&&mode!==1?500:200,easing:'ease-out'})
}
function scheduleComputer(){
 clearTimeout(autoTimer);
 if(!$('autoComputer').checked||!cpuTurn()||busy||$('play').hidden)return;
 const id=serial;
 autoTimer=setTimeout(()=>{
  if(id===serial&&$('autoComputer').checked&&!$('play').hidden)computer()
 },0)
}
function computer(){
 if(!cpuTurn()||busy)return;
 busy=true;paint();const id=++serial;
 const level=+$('level').value;
 let worker,finished=false;
 const finish=result=>{
  if(finished)return;finished=true;worker?.terminate();
  if(id!==serial)return;
  const m=result?(chess?moves.find(x=>x.from===result.from&&x.to===result.to&&x.promotion===result.promotion):result):null;
  busy=false;play(m||best(Math.min(6,level)));
 };
 setTimeout(()=>{
  if(id!==serial)return;
  try{
   worker=new Worker('./think.js');
   worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish();
   worker.postMessage({fen:c?.fen(),historyMoves:state.log.slice(-8),board:b,turn:t,level});
   setTimeout(()=>finish(),4500)
  }catch{finish()}
 },400)
}
function undo(){
 if(path.length<2){state.log.pop();if(mode!==1&&state.log.length%2)state.log.pop()}
 replay()
}
function flip(){rev=!rev;put(location.hash+'flip',rev);paint()}
function rules(){popup(chess?'שחמט':'דמקה 8×8',chess?'לבן מתחיל. בחרו כלי ואז משבצת יעד. המטרה היא מט. הצרחה מתבצעת בהזזת המלך שתי משבצות. אפשר להכות דרך הילוכו ולהכתיר לארבעה כלים. חזרה משולשת ו־50 מהלכים ללא הכאה או תנועת רגלי מסיימים כאן בתיקו אוטומטי.':'לבן מתחיל. כלי מתקדם משבצת אחת באלכסון קדימה. חובה לאכול קדימה, ובכל קפיצה בוחרים את משבצת הנחיתה. אם אפשר ממשיכים עם אותו כלי. בהגעה לשורה האחרונה התור מסתיים והכלי הופך למלך שנע ואוכל גם אחורה, בצעדים קצרים. מי שנשאר בלי מהלך מפסיד. שלוש חזרות או 40 תורות לכל צד של מלכים בלבד ללא אכילה מובילים לתיקו.',mode===2?[]:[['איפוס ניקוד',()=>popup('לאפס ניקוד?','רק למצב הנוכחי',[['איפוס',()=>{put(key+'score',[0,0,0]);update(false)}]])]])}
function quiz(i,points){
 const qs=chess?questions:dq,q=qs[i],k=location.hash+'quiz';
 if(!q){put(k,Math.max(points,get(k,0)));popup('סיימתם! '+points+' מתוך '+qs.length,'שיא אישי: '+get(k,0),[['שוב',()=>quiz(0,0)]]);return}
 popup('שאלה '+(i+1)+' מתוך '+qs.length,q[0],q[1].map((s,j)=>[s,()=>popup(j===q[2]?'נכון!':'נסו לזכור',q[3],[[i===qs.length-1?'תוצאות':'הבא',()=>quiz(i+1,points+Number(j===q[2]))]])]))
}
for(let id of ['level','coach','sound','help']){
 let e=$(id),k=id==='level'?'value':'checked';e[k]=get(id,e[k]);e.onchange=()=>{put(id,e[k]);paint()}
}
try{$('autoComputer').checked=playerData.getItem('emil.autoComputer')==='on'}catch{}
$('autoComputer').onchange=()=>{
 try{playerData.setItem('emil.autoComputer',$('autoComputer').checked?'on':'off')}catch{}
 if(cpuTurn())$('note').textContent=$('autoComputer').checked?'':'לחצו על ״מחשב שחק!״ כשאתם מוכנים.';
 paint();scheduleComputer()
};
window.onhashchange=route;route();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='✓ אפשר לשחק גם ללא אינטרנט').catch(()=>$('offline').textContent='לא הצלחנו לשמור את המשחקים לשימוש ללא חיבור')
