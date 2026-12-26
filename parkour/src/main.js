import{Room,NICKS,EMOTES,newCode,validCode}from'./net.js';
import{T,rend,scene,cam,sky,meshCells,freeMesh,worldMesh,sign,models,LOOKS,dropHero,dropSign,hero,scenery,blob,beacon}from'./scene.js';
import{Player,shapeOf}from'./engine.js';
import{ZONES,EX,SIDE,buildWorld,Chain,technique,needText}from'./academy.js';
import DEMOS from'./demos.json';
const $=i=>document.getElementById(i);$('view').appendChild(rend.domElement);
/* ---------- saved progress ---------- */
const DEF={sens:100,fov:70,auto:true,bob:true,mute:false,sprintKey:'CapsLock',res:{},course:{},endless:0,day:null,last:null,nick:null,look:null};
let S={...DEF};const today=()=>{const d=new Date;return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
try{const now=localStorage.getItem('emil-parkour-2');if(now)S={...DEF,...JSON.parse(now)};
  else{const o=JSON.parse(localStorage.getItem('emil-parkour-1')||'null'); // carry over the trial version's results
    if(o){for(const k of['sens','fov','auto','bob','mute','sprintKey'])if(k in o)S[k]=o[k];
      'b1 b2 b3 b4 m1 m2 m7 m5 m6 m3 m4 p1 p3 o3 p4 o2 f1 f2 f3 n1 m9 m8 f7 n4'.split(' ').forEach((id,i)=>{const r=o.res?.[i];if(r&&!(o.ver!==2&&[7,8,14,16,18,19].includes(i)))S.res[id]={h:r.h,ok:r.ok,n:r.n}})}}}catch{}
S.res={...S.res};S.course={...S.course};
const save=()=>{try{localStorage.setItem('emil-parkour-2',JSON.stringify(S))}catch{}};save();
const R=id=>S.res[id]??{h:[],ok:0,n:0},sum=h=>h.reduce((a,b)=>a+b,0);
const stars=id=>{const r=R(id);return r.h.length>=10&&sum(r.h)>=8||r.top?3:r.ok>=5?2:r.ok>=1?1:0};
/* ---------- world ---------- */
const W=buildWorld(DEMOS);worldMesh(W.w);const byId=W.ex,courseOf=id=>W.courses.find(c=>c.id===id);
const nameOf=id=>byId[id]?.name??courseOf(id)?.name??'אינסופי',zoneOf=id=>ZONES[byId[id]?.zi??6];
const signs={};for(const p of W.pads){const s=signs[p.id]=sign(nameOf(p.id),ZONES[p.zi].color,byId[p.id]?stars(p.id):-1);const d=[[0,1],[-1,0],[0,-1],[1,0]][p.rot];s.position.set(p.x+.5+d[0]*1.6,3.1,p.z+.5+d[1]*1.6);scene.add(s)}
for(const g of W.gates){const s=sign(ZONES[g.zi].name,ZONES[g.zi].color,-1);s.scale.set(5.2,1.53,1);s.position.set(g.x+.5,8.2,g.z+.5);scene.add(s)}
let me,gh,anim=()=>{};
/* ---------- one simulated player with drawing history ---------- */
class Run{
  put(s,yaw){this.p=new Player(...s,yaw);this.pr=this.p.clone();this.sw=this.sa=this.psw=this.psa=this.wd=this.pwd=this.bobv=this.pbob=0;this.eye=this.peye=1.62;this.log=[];this.j=null;this.base=yaw}
  step(i){const p=this.p,w=W.w;this.pr=p.clone();this.psw=this.sw;this.psa=this.sa;this.pwd=this.wd;this.pbob=this.bobv;this.peye=this.eye;
    const b=p.clone();p.tick(w,i);
    if(p.jumped){let rem=0;const sp=Math.hypot(p.vx,p.vz)||1,dx=p.vx/sp,dz=p.vz/sp,q=b.clone();for(;rem<6;rem+=.02){q.x=b.x+dx*rem;q.z=b.z+dz*rem;const a=q.bb();if(q.free(w,[a[0],a[1]-.05,a[2],a[3],a[1],a[5]]))break}
      this.j={rem,sprint:p.sprint,t:this.log.length}}
    this.log.push({w:i.f>0,s:p.sprint,j:!!i.jump,J:p.jumped,g:p.ground,a:i.s!==0,dy:((i.yaw-this.base+540)%360+360)%360-180});if(this.log.length>400){this.log.shift();if(this.j)this.j.t--}
    const d=Math.hypot(p.x-this.pr.x,p.z-this.pr.z);this.sa+=(Math.min(1,d*4)-this.sa)*.4;this.sw+=this.sa;this.wd+=d*.6;
    this.bobv+=((p.ground?Math.min(.1,d):0)-this.bobv)*.4;this.eye+=((p.sneak?1.27:1.62)-this.eye)*.5}
  at(a){const m=(x,y)=>x+(y-x)*a,q=this.pr,p=this.p;return{x:m(q.x,p.x),y:m(q.y,p.y),z:m(q.z,p.z),eye:m(this.peye,this.eye),sw:m(this.psw,this.sw),sa:m(this.psa,this.sa),wd:m(this.pwd,this.wd),bob:m(this.pbob,this.bobv)}}
}
function pose(h,q,p,yaw,pitch){h.g.position.set(q.x,q.y,q.z);h.g.rotation.y=-yaw*Math.PI/180;h.head.rotation.x=pitch*Math.PI/180;const s=Math.cos(q.sw*.6662)*1.2*q.sa,air=p&&!p.ground&&p.vy!==0;
  h.rl.rotation.x=s;h.ll.rotation.x=-s;h.ra.rotation.x=-s*.9;h.la.rotation.x=s*.9;h.ra.rotation.z=air?-.4:-.05;h.la.rotation.z=air?.4:.05;h.body.rotation.x=p?.sneak?.35:0;h.g.scale.y=p?.sneak?.88:1}
/* ---------- input ---------- */
const down=new Set;let yaw=180,pitch=0,mode='load',view=0,slow=false,free=false,starting=false,ctrlOk=false,rebinding=false;
const A=new Run,B=new Run;let demo=null,wait=0,acc=0,last=0,counted=false,clean=true,ctx={k:'free'},safe=[.5,1,-6.5,180],padOff=null,queue=[];
const sprintKeys=()=>[S.sprintKey,...(ctrlOk?['ControlLeft']:[])];
const input=()=>({f:(down.has('KeyW')?1:0)-(down.has('KeyS')?1:0),s:(down.has('KeyA')?1:0)-(down.has('KeyD')?1:0),jump:down.has('Space'),sneak:down.has('ShiftLeft'),sprint:sprintKeys().some(k=>down.has(k)),yaw});
const KEYN={CapsLock:'Caps Lock',ControlLeft:'Ctrl',AltLeft:'Alt',Tab:'Tab'},keyName=k=>KEYN[k]||k.replace(/^Key|^Digit/,'');
const CMD={KeyR:()=>respawn(),KeyE:()=>step(1),KeyQ:()=>step(-1),KeyG:()=>startDemo(),KeyH:()=>leave(),KeyF:()=>ctx.race?say('באמצע מרוץ אי אפשר להתחיל מחדש.'):ctx.k==='course'||ctx.k==='endless'?enter(ctx.id):0,KeyY:()=>{const e=byId[ctx.id]?.easier;if(e)enter(e);else if(ctx.k==='ex')say('זו כבר הקפיצה הכי קלה כאן.')},
  KeyT:()=>{if(ctx.k!=='ex')return say('הילוך איטי עובד בתרגילים.');slow=!slow;clean=false;say(slow?'הילוך איטי. ניסיונות לא נספרים.':'מהירות רגילה.');ui()},
  KeyV:()=>{view=(view+1)%3;ui()},F5:()=>{view=(view+1)%3;ui()},KeyJ:()=>joinRace(),Digit1:()=>emote(0),Digit2:()=>emote(1),Digit3:()=>emote(2),Digit4:()=>emote(3),KeyM:()=>{S.mute=!S.mute;save();say(S.mute?'הצליל כבוי':'הצליל פועל')}};
addEventListener('keydown',e=>{
  if(rebinding){e.preventDefault();rebinding=false;if(!['Escape','KeyW','KeyA','KeyS','KeyD','Space','ControlLeft','ShiftLeft',...Object.keys(CMD)].includes(e.code))S.sprintKey=e.code;save();ui();return}
  if(mode!=='play')return;
  if(e.code==='ControlLeft'&&!ctrlOk)say('Ctrl עובד רק במסך מלא. עכשיו הספרינט הוא '+keyName(S.sprintKey)+' או לחיצה כפולה על W.','warn');
  if(!/^F1/.test(e.code)&&e.code!=='Escape')e.preventDefault();if(e.repeat)return;down.add(e.code);
  if(demo){if(['KeyG','KeyR','Space'].includes(e.code))endDemo();return}CMD[e.code]?.()});
addEventListener('keyup',e=>down.delete(e.code));addEventListener('blur',()=>down.clear());
const turn=(dx,dy)=>{if(mode!=='play'||demo||Math.abs(dx)>500||Math.abs(dy)>500)return;const s=S.sens/200*.6+.2,d=s*s*s*8*.15;yaw+=dx*d;pitch=Math.max(-90,Math.min(90,pitch+dy*d))};
// Pointer lock is the normal mode. If the browser refuses it, moving the mouse still turns the camera, and holding it at the window's edge keeps turning.
let mx=0,my=0;const locked=()=>!!document.pointerLockElement;
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;if(locked()||free)turn(e.movementX,e.movementY)});
addEventListener('mousedown',e=>{if(mode==='play'&&!locked()&&e.target.closest('#view,#hud')){e.preventDefault();lock()}});
addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()});
function edge(dt){if(!free||locked()||mode!=='play'||demo||!document.hasFocus())return;const k=dt*.9,w=innerWidth,h=innerHeight;turn(mx<=3?-k:mx>=w-4?k:0,my<=3?-k*.5:my>=h-4?k*.5:0)}
async function lock(){const el=rend.domElement;for(const o of[{unadjustedMovement:true},undefined]){try{await el.requestPointerLock(o)}catch{}for(let i=0;i<10&&!locked();i++)await new Promise(r=>setTimeout(r,25));if(locked())break}
  free=!locked();document.body.classList.toggle('free',free&&mode==='play');return!free}
document.addEventListener('pointerlockchange',()=>{if(locked()){free=false;document.body.classList.remove('free')}else if(!starting&&!free&&mode==='play')menu()});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){ctrlOk=false;if(mode==='play'&&!starting&&!locked())menu()}});
addEventListener('beforeunload',e=>{if(mode==='play')e.preventDefault()});
async function play(id){if(starting||mode==='load')return;starting=true;audio();
  let ok=await lock(); // before full screen, which uses up the click that the browser requires for the lock
  try{await document.documentElement.requestFullscreen();try{await navigator.keyboard.lock([...'WASDREQGHFYTVMJ'].map(k=>'Key'+k).concat('Space','ControlLeft','ShiftLeft','Tab'));ctrlOk=true}catch{}}catch{}
  if(!locked())ok=await lock();
  mode='play';$('menu').hidden=true;document.body.classList.toggle('free',!ok);down.clear();last=performance.now();acc=0;if(id)enter(id);else if(ctx.k==='free'&&!A.p)leave();ui();starting=false;
  if(!ok)say('לחיצה אחת על המסך נועלת את העכבר.','warn')}
function menu(){mode='menu';free=false;document.body.classList.remove('free');down.clear();if(demo)endDemo();$('menu').hidden=false;tab(cur);ui();if(locked())document.exitPointerLock()}
/* ---------- coach ---------- */
const order=[...EX.filter(e=>!e.hard&&e.zi!==7),...EX.filter(e=>e.zi===7),...EX.filter(e=>e.hard)];
function advise(){const near=order.map(e=>({e,r:R(e.id)})).filter(({e,r})=>stars(e.id)<3&&r.h.length>=4).map(o=>({...o,q:sum(o.r.h)/o.r.h.length})).filter(o=>o.q>=.3).sort((a,b)=>b.q-a.q)[0];
  if(near)return{id:near.e.id,why:`הצלחת ${sum(near.r.h)} מתוך ${near.r.h.length} האחרונות. עוד קצת וזה שלך.`};
  const stuck=order.find(e=>{const r=R(e.id);return r.h.length>=6&&sum(r.h)<=1&&e.easier&&stars(e.easier)<3});if(stuck)return{id:stuck.easier,why:`זה יעזור לך להצליח ב"${stuck.name}".`};
  const next=order.find(e=>!stars(e.id)&&(!e.easier||stars(e.easier)));if(next)return{id:next.id,why:'קפיצה חדשה, בדיוק בשלב הבא.'};
  const low=order.find(e=>stars(e.id)<3);return low?{id:low.id,why:'עוד לא קיבלת כאן שלושה כוכבים.'}:{id:'c4',why:'סיימת את כל התרגילים. נשאר לשבור שיאים!'}}
function day(){if(S.day?.d!==today()){const done=order.filter(e=>stars(e.id)>=2),warm=done.length?done[Math.floor(Math.random()*done.length)].id:'b1';let a=advise().id;if(!byId[a]||a===warm)a=order.find(e=>e.id!==warm&&stars(e.id)<3)?.id||'b4';
    const c=W.courses.find(c=>!S.course[c.id])?.id||'endless',n=sum(ZONES.map(z=>z.ex.filter(e=>stars(e.id)).length));S.day={d:today(),plan:[[warm,3],[a,5],[n<6?'c1':c,1]],p:[0,0,0]};save()}return S.day}
function progressDay(id,by=1){const d=day();let hit=false;d.plan.forEach(([k,n],i)=>{if(k===id&&d.p[i]<n){d.p[i]=Math.min(n,d.p[i]+by);if(d.p[i]===n)hit=true}});if(hit){save();const all=d.plan.every(([,n],i)=>d.p[i]>=n);setTimeout(()=>say(all?'סיימת את האימון של היום. כל הכבוד!':'סימנת עוד חלק באימון היומי.','good'),1300)}}
/* ---------- places ---------- */
function clearEndless(){if(ctx.k==='endless')ctx.ch.segs.forEach(s=>dropSeg(ctx,s)),dropCells(ctx.pad)}
const cellsOf=bs=>{const c=[];for(const b of bs)for(let x=b[0];x<=b[3];x++)for(let y=b[1];y<=b[4];y++)for(let z=b[2];z<=b[5];z++)c.push([x,y,z,b[6]]);return c};
const dropCells=o=>{o.cells.forEach(([x,y,z])=>W.w.del(x,y,z));freeMesh(o.mesh)};
function draw3(bs){const cells=cellsOf(bs).filter(c=>W.w.get(c[0],c[1],c[2])===c[3]),mesh=meshCells(cells,W.w);scene.add(mesh);return{cells,mesh}}
const dropSeg=(c,s)=>{if(s.view){dropCells(s.view);s.view=null}};
function enter(id){demo=null;clearEndless();slow=false;$('strip').hidden=true;S.last=id;save();gh.g.visible=false;
  const e=byId[id],c=courseOf(id);
  if(e)ctx={k:'ex',id,q:e};
  else if(c)ctx={k:'course',id,c,i:0,t:0,falls:0,on:false,path:[],best:S.course[id]};
  else{const sd=1+Math.floor(Math.random()*2e9),ch=new Chain(W.w,0,96,0,0,sd,{demos:DEMOS,box:[-54,-54,54,54,72,132]});const b=[-1,96,-1,1,96,1,'base'];W.w.fill(b);ctx={k:'endless',id:'endless',ch,i:0,pad:draw3([b]),t:0,on:false};grow()}
  respawn();ui()}
function grow(){const c=ctx;while(c.ch.segs.length<c.i+4){const n=c.ch.segs.length,s=c.ch.add(Math.min(3,1+Math.floor(n/9)),Math.min(4,1+Math.ceil(n/5)));if(!s)break;s.view=draw3(s.body)}
  c.ch.segs.forEach((s,i)=>{if(i<c.i-2)dropSeg(c,s)})}
const seg=()=>ctx.k==='course'?ctx.c.segs[ctx.i]:ctx.k==='endless'?ctx.ch.segs[ctx.i]:ctx.q;
function respawn(){if(ctx.k==='free'){A.put(safe.slice(0,3),safe[3]);yaw=safe[3];pitch=6;return ui()}
  const q=seg();A.put(q.start,q.yaw);yaw=q.yaw;pitch=12;wait=0;counted=false;clean=!slow;ui()}
function leave(){const id=ctx.id;clearEndless();demo=null;slow=false;ctx={k:'free'};gh.g.visible=false;$('strip').hidden=true;const p=W.pads.find(p=>p.id===id);
  if(p){const d=[[0,1],[-1,0],[0,-1],[1,0]][p.rot];safe=[p.x+.5-d[0]*2,1,p.z+.5-d[1]*2,p.rot*90]}else safe=[.5,1,-6.5,180];padOff=null;respawn();if(mode==='play'&&!id)say('עומדים על משטח טורקיז כדי להתחיל תרגיל.')}
function step(d){if(ctx.k==='free'){const a=advise();return enter(a.id)}const L=[...EX.map(e=>e.id),...W.courses.map(c=>c.id),'endless'],i=L.indexOf(ctx.id);enter(L[(i+d+L.length)%L.length])}
/* ---------- results ---------- */
function record(ok){if(counted)return;counted=true;if(!clean)return;const id=ctx.id,b=stars(id),r=S.res[id]??={h:[],ok:0,n:0};r.n++;if(ok)r.ok++;r.h.push(ok?1:0);if(r.h.length>10)r.h.shift();if(r.h.length>=10&&sum(r.h)>=8)r.top=1;save();const s=stars(id);if(s>b){signs[id].redraw(s);return s}}
function win(){const up=record(1);beep([660,880,1180],.09);say(up===3?'שלושה כוכבים! שלטת בקפיצה הזאת. E לבאה.':up===2?'שני כוכבים! חמש הצלחות.':up===1?'כוכב ראשון!':['יש!','נחיתה טובה!','בדיוק!'][R(ctx.id).ok%3],'good');strip(A.log,A.j);if(clean)progressDay(ctx.id);wait=S.auto?24:-1;ui()}
function fail(msg){const tried=A.j||A.log.some(k=>k.w);if(tried)record(0);beep([240,150],.08);const lg=A.log,j=A.j,w=msg||why();respawn();say(w,'bad');strip(lg,j);const r=R(ctx.id),h=r.h;
  if(tried&&h.length>=5&&!sum(h.slice(-5))&&r.n%5===0)setTimeout(()=>say(byId[ctx.id]?.easier?'קשה? G מראה הדגמה, Y עובר לגרסה קלה יותר.':'קשה? G מראה הדגמה, T מפעיל הילוך איטי.','warn'),1500)}
function why(){const j=A.j,p=A.p,q=ctx.q;if(!j)return'נפלת בלי לקפוץ. לחץ רווח ממש לפני הקצה.';
  if(q.sprint&&!j.sprint&&q.need!=='pessi')return'קפצת בלי ספרינט. לחץ פעמיים על W או החזק '+keyName(S.sprintKey)+'.';
  const g=q.l.blocks.filter(b=>b[6]==='goal')[0],[,z]=q.local(p.x,p.z);if(z>g[5]+1.3)return'עפת רחוק מדי. שחרר W קצת קודם.';
  if(q.straight&&j.rem>.5)return`קפצת מוקדם: נשארו לך ${j.rem.toFixed(1)} בלוקים עד הקצה.`;
  if(q.straight)return'התזמון היה טוב. בדוק שרצת ישר ובמהירות מלאה.';return q.tip}
function startDemo(){if(ctx.race)return say('אין הדגמות באמצע מרוץ.');if(ctx.k==='free')return say('נכנסים לתרגיל כדי לראות הדגמה.');const q=seg();if(!q)return;const d=DEMOS[q.l.id];B.put(q.start,q.yaw);A.put(q.start,q.yaw);yaw=q.yaw;demo={i:0,seq:d.seq,end:0,yaw:q.yaw,q};if(ctx.k==='course')ctx.used=1;say('הדגמה בחצי מהירות. G מחזיר אליך.');ui()}
function endDemo(){const l=B.log,j=B.j;demo=null;respawn();strip(l,j,1);say('עכשיו אתה.')}
const fmt=t=>{const s=t/20;return(s>=60?Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0'):s.toFixed(1))};
function courseTick(p){const c=ctx,q=seg();if(c.race&&!c.on)c.on=performance.now()>=c.race.at;else if(!c.on&&(down.has('KeyW')||down.has('Space')||down.has('KeyA')||down.has('KeyD')||down.has('KeyS')))c.on=true;
  if(c.on){c.t++;c.path.push(Math.round(p.x*50),Math.round(p.y*50),Math.round(p.z*50),Math.round(yaw)%360);if(c.t>20*600)c.path=[]}
  const[x,z]=q.local(p.x,p.z);
  if(q.done(p,x,z,q.oy)){c.i++;beep([740,980],.07);if(c.i>=c.c.segs.length)return finish();ui()}
  else if(p.y<q.kill){c.falls++;beep([240,150],.08);respawn();say('חזרה לנקודת השמירה. השעון ממשיך.','bad')}}
function finish(){const c=ctx,b=S.course[c.id],best=!b||c.t<b.t;c.i=c.c.segs.length-1;wait=-1;beep([660,880,1100,1320],.12);
  if(best){S.course[c.id]={t:c.t,falls:c.falls,n:(b?.n||0)+1,path:c.path.length?c.path:undefined};save()}else{b.n=(b.n||0)+1;save()}
  c.best=S.course[c.id];progressDay(c.id);if(c.race&&room){c.race.t=c.t;room.ev({k:'fin',r:c.race.r,t:c.t})}say((best?b?'שיא חדש! ':'סיימת! ':'סיימת! ')+fmt(c.t)+' שניות, '+c.falls+' נפילות. F לסיבוב נוסף.','good');ui()}
function endlessTick(p){const c=ctx,q=seg();if(!q)return;c.t++;const[x,z]=q.local(p.x,p.z);
  if(q.done(p,x,z,q.oy)){c.i++;beep([740,980],.07);grow();const g=c.i>S.endless;if(g){S.endless=c.i;save()}if(c.i%5===0)say(c.i+' ברצף!'+(g?' שיא חדש.':''),'good');if(c.i===5)progressDay('endless');ui()}
  else if(p.y<q.kill){const n=c.i;beep([240,150],.08);enter('endless');say(`הגעת ל-${n}. השיא שלך: ${S.endless}.`,n&&n===S.endless?'good':'bad')}}
function tick(){
  if(demo){const k=demo.seq[demo.i++],y=demo.q.yaw;if(k){B.step({f:k[0],s:k[1],jump:!!k[2],sprint:!!k[4],sneak:false,yaw:k[3]+y});demo.k=k;demo.yaw=k[3]+y}else{B.step({f:0,s:0,jump:false,sprint:false,sneak:false,yaw:demo.yaw});demo.k=[0,0,0];if(++demo.end>16)endDemo()}keys();return}
  const held=ctx.race&&!ctx.on&&performance.now()<ctx.race.at; // everyone waits for the countdown
  A.step(held?{f:0,s:0,jump:false,sneak:false,sprint:false,yaw}:input());const p=A.p;keys();room?.sample(p,yaw,pitch,{x:ctx.id||'free',g:ctx.i||0,r:ctx.race?.r||''});if(p.bounced)beep([300,520],.07);
  if(ctx.k==='free'){const b=p.ground&&W.w.get(Math.floor(p.x),Math.floor(p.y-.5),Math.floor(p.z));
    if(p.ground&&b&&p.y===1){queue.push([p.x,1,p.z,yaw]);if(queue.length>12)safe=queue.shift()}
    if(b==='pad'){const d=W.pads.find(d=>d.x===Math.floor(p.x)&&d.z===Math.floor(p.z));if(d&&d!==padOff){padOff=d;return enter(d.id)}}else if(b)padOff=null;
    if(p.y<-14){queue=[];respawn()}return}
  if(wait>0){if(--wait===0)respawn();else if(p.y<seg().kill)respawn();return}
  if(wait<0){if(p.y<seg().kill){if(ctx.k==='ex')respawn();else{const q=seg();A.put(q.start,q.yaw);yaw=q.yaw}}return}
  if(ctx.k==='course')return courseTick(p);if(ctx.k==='endless')return endlessTick(p);
  const q=ctx.q,[x,z]=q.local(p.x,p.z);
  if(q.done(p,x,z,q.oy)){if(q.need){const t=technique(A.log);if(!t[q.need])return fail('נחתת, אבל לא בטכניקה. '+needText[q.need](t))}win()}
  else if(p.y<q.kill)fail()}
/* ---------- sound ---------- */
let ac;function audio(){try{ac??=new AudioContext;ac.resume()}catch{}}
function beep(fs,d){if(!ac||S.mute)return;fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*d;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.0005,t+d*1.6);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d*1.7)})}
/* ---------- on-screen info ---------- */
let sayT;function say(t,c=''){const m=$('msg');m.textContent=t;m.className=c;m.hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>m.hidden=true,c==='bad'?4200:3200)}
const STAR=n=>`<span class="st" role="img" aria-label="${n} מתוך 3 כוכבים">${[0,1,2].map(i=>`<svg viewBox="0 0 20 20" class="${i<n?'on':''}"><path d="M10 1l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L10 14.9 4.4 18l1.3-6.2L1 7.5l6.3-.7z"/></svg>`).join('')}</span>`;
function keys(){const k=demo?.k,i=k?{f:k[0],s:k[1],jump:k[2],sneak:false}:input(),r=demo?B:A,p=r.p;
  for(const[id,on]of[['kW',i.f>0],['kS',i.f<0],['kA',i.s>0],['kD',i.s<0],['kJ',i.jump],['kP',p.sprint],['kN',i.sneak]])$(id).classList.toggle('on',!!on);
  $('spd').textContent=(Math.hypot(p.x-r.pr.x,p.z-r.pr.z)*20).toFixed(1);if(ctx.k==='course')$('clock').textContent=fmt(ctx.t)}
function strip(log,j,d){const el=$('strip');if(!j){el.hidden=true;return}el.hidden=false;$('stripT').textContent=d?'הקפיצה בהדגמה':'הקפיצה האחרונה שלך';
  const need=ctx.q?.need;if(need){const f=log.findIndex(k=>k.J);j={...j,t:f}}
  const a=j.t-14,row=(n,f)=>`<div class="r"><b>${n}</b>${Array.from({length:26},(_,i)=>{const k=log[a+i];return`<i class="${k&&f(k)?'on':''}${a+i===j.t?' j':''}"></i>`}).join('')}</div>`;
  $('stripR').innerHTML=row('W',k=>k.w)+row('ספרינט',k=>k.s)+row('רווח',k=>k.j);
  const t=need&&technique(log);$('stripN').textContent=need&&need!=='s45'&&t.offset!==null?t.offset===0?'W ורווח באותו טיק':t.offset>0?`רווח ${t.offset} טיקים אחרי W`:`רווח ${-t.offset} טיקים לפני W`:`${d?'קפיצה':'קפצת'} ${j.rem.toFixed(2)} בלוקים לפני הקצה${j.sprint?'':', בלי ספרינט'}`}
function ui(){$('emo').hidden=!room||mode!=='play';const k=ctx.k,id=ctx.id,z=id?zoneOf(id):null,h=k==='ex'?R(id).h:[];
  $('hud').hidden=mode!=='play';$('cross').hidden=mode!=='play'||view>0||!!demo;$('slow').hidden=!slow;$('demoTag').hidden=!demo;$('top').hidden=k==='free';
  if(k!=='free'){$('zone').textContent=z.name;$('zone').style.background=z.color;$('name').textContent=nameOf(id);$('tip').textContent=k==='ex'?ctx.q.tip:k==='course'?ctx.c.tip:'קופצים מפלטפורמה לפלטפורמה. נפילה אחת מסיימת.';
    $('stars').innerHTML=k==='ex'?STAR(stars(id)):'';$('dots').hidden=k!=='ex';$('dots').innerHTML=Array.from({length:10},(_,i)=>`<i class="${h[i]===1?'ok':h[i]===0?'no':''}"></i>`).join('');$('dots').ariaLabel=`${sum(h)} הצלחות מתוך ${h.length}`;
    $('race').hidden=k==='ex';$('clock').hidden=k!=='course';if(k==='course'){$('part').textContent=`קטע ${ctx.i+1} מתוך ${ctx.c.segs.length}`;$('best').textContent=ctx.best?'שיא '+fmt(ctx.best.t):'עוד אין שיא'}if(k==='endless'){$('part').textContent=ctx.i+' ברצף';$('best').textContent='שיא '+S.endless}}
  $('foot').innerHTML=(k==='free'?[['E','לתרגיל שהמאמן ממליץ'],['V','מצלמה'],['Esc','תפריט']]:k==='ex'?[['R','שוב'],['G','הדגמה'],['T','איטי'],...(ctx.q.easier?[['Y','קל יותר']]:[]),['E','הבא'],['Q','הקודם'],['H','לעולם']]:[['R','לנקודת השמירה'],['F','מהתחלה'],['G','הדגמה'],['H','לעולם'],['V','מצלמה']].filter(x=>k==='course'||x[0]!=='R')).map(([a,b])=>`<span><kbd>${a}</kbd> ${b}</span>`).join('');
  $('sk').textContent=rebinding?'לחץ על מקש…':keyName(S.sprintKey);document.querySelectorAll('.skn').forEach(e=>e.textContent=keyName(S.sprintKey));
  $('sens').value=S.sens;$('sensV').textContent=S.sens+'%';$('fov').value=S.fov;$('fovV').textContent=S.fov;$('auto').checked=S.auto;$('bob').checked=S.bob}
/* ---------- menu ---------- */
let cur='day';
const total=()=>sum(EX.map(e=>stars(e.id)));
/* ---------- friends ---------- */
let room=null,roomMsg='',mods=null,invite=null;const crew=new Map,places=new Set(['free','endless',...EX.map(e=>e.id),...W.courses.map(c=>c.id)]),LIVE='https://mindmaze23.github.io/Emil-Backgammon/parkour/dist/';
if(S.nick===null||!NICKS[S.nick])S.nick=Math.floor(Math.random()*NICKS.length);if(S.look===null||!LOOKS[S.look])S.look=location.hash.startsWith('#room-')?1+Math.floor(Math.random()*7):0;save();
const invited=()=>{const c=location.hash.slice(6);return location.hash.startsWith('#room-')&&validCode(c)?c:null};
const linkOf=c=>(/^https?:/.test(location.protocol)&&!/claude/.test(location.host+document.referrer)?location.href.split('#')[0]:LIVE)+'#room-'+c;
function openRoom(code){closeRoom();roomMsg='';room=new Room(code,{n:S.nick,c:S.look},places,{
    state:s=>{if(s==='failed'){closeRoom();roomMsg='לא הצלחנו להתחבר. בדקו שיש אינטרנט ושהמשחק פתוח בלינק הרגיל, ונסו שוב.'}social()},
    full:()=>{closeRoom();roomMsg='החדר מלא. אפשר לשחק עד 6 יחד.';social()},
    change:(p,why)=>{if(why==='left'){const c=crew.get(p.id);if(c){dropHero(c.h);dropSign(c.tag);if(c.bub)dropSign(c.bub);crew.delete(p.id)}}
      else if(why!=='place'){const o=crew.get(p.id);if(o){dropHero(o.h);dropSign(o.tag)}const tag=sign(NICKS[p.n],LOOKS[p.c][0],-1);tag.scale.set(1.9,.56,1);scene.add(tag);const h=hero(mods,false,p.c);h.g.visible=tag.visible=false;crew.set(p.id,{h,tag})}
      if(mode==='play'&&why==='joined')say(NICKS[p.n]+' הצטרף למשחק!','good');if(mode==='play'&&why==='left')say(NICKS[p.n]+' יצא.');social()},
    race:(m,p)=>{if(ctx.race&&!ctx.race.t)return;invite={c:m.c,r:m.r,at:performance.now()+m.in,n:NICKS[p.n]};if(courseOf(m.c))say(`${invite.n} מזמין למרוץ: ${nameOf(m.c)}. לחץ J להצטרף!`,'good')},
    fin:(m,p)=>{if(ctx.race?.r===m.r)say(`${NICKS[p.n]} סיים את המרוץ ב-${fmt(m.t)} שניות.`);social()},
    emote:(e,p)=>bubble(crew.get(p.id),e)});
  try{history.replaceState(null,'','#room-'+code)}catch{}social()}
function closeRoom(){if(!room)return;const r=room;room=null;invite=null;for(const c of crew.values()){dropHero(c.h);dropSign(c.tag);if(c.bub)dropSign(c.bub)}crew.clear();r.leave();if(ctx.race)delete ctx.race;try{history.replaceState(null,'',location.pathname+location.search)}catch{}}
addEventListener('pagehide',()=>room?.ev({k:'bye'}));
function bubble(c,e){if(!c)return;if(c.bub)dropSign(c.bub);c.bub=sign(EMOTES[e],'#ffd02e',-1);c.bub.scale.set(2.4,.7,1);c.until=performance.now()+3000;scene.add(c.bub)}
let lastEmo=0;function emote(e){if(!room)return;const n=performance.now();if(n-lastEmo<900)return;lastEmo=n;room.ev({k:'emo',e});say('אמרת: '+EMOTES[e])}
const RACE_WAIT=10000;
function startRace(id){if(!room)return;const r=newCode().slice(0,6);room.ev({k:'race',c:id,r,in:RACE_WAIT});invite=null;goRace({c:id,r,at:performance.now()+RACE_WAIT})}
function joinRace(){if(!invite||performance.now()>invite.at)return say(room?'אין עכשיו מרוץ פתוח.':'מרוצים עובדים כשמשחקים עם חברים.');const i=invite;invite=null;goRace(i)}
function goRace(i){$('msg').hidden=true;enter(i.c);ctx.race={r:i.r,at:i.at};ui();social()}
function place(p){return p.x==='free'?'מסתובב בעולם':p.x==='endless'?`אינסופי, ${p.g} ברצף`:nameOf(p.x)}
function social(){if(!room){$('crew').hidden=true}else{const R=ctx.race,me_={n:S.nick,c:S.look,you:1,rid:R?.r,g:ctx.i||0,fin:R?.t?{r:R.r,t:R.t}:null};let L=[...room.peers.values()];
    if(R)L=[me_,...L.filter(p=>p.rid===R.r||p.fin?.r===R.r)].sort((a,b)=>{const f=p=>p.fin?.r===R.r?p.fin.t:1e7-p.g;return f(a)-f(b)});
    $('crew').hidden=false;$('crew').innerHTML=`<b>${R?'מרוץ: '+nameOf(ctx.id):L.length?'חברים בחדר':room.state==='open'?'מחכים לחברים':'מתחברים…'}</b>`+L.map((p,i)=>`<div><i style="background:${LOOKS[p.c][0]}"></i><span>${R?i+1+'. ':''}${NICKS[p.n]}${p.you?' (אני)':''}</span><small>${R?p.fin?.r===R.r?fmt(p.fin.t)+' שנ׳':'קטע '+(p.g+1):place(p)}</small></div>`).join('')}
  if(cur==='pals'&&mode==='menu')pals()}
function pals(){const inv=invited(),el=$('p-pals');
  const who=`<h2>מי אני?</h2><div class="who"><label for="nick">כינוי<select id="nick">${NICKS.map((n,i)=>`<option value="${i}"${i===S.nick?' selected':''}>${n}</option>`).join('')}</select></label><div class="looks" role="group" aria-label="צבע">${LOOKS.map((l,i)=>`<button data-look="${i}" aria-pressed="${i===S.look}" aria-label="מראה ${i+1}" style="--h:${l[0]};--r:${l[1]}"></button>`).join('')}</div></div>`;
  const err=roomMsg?`<p class="err" role="alert">${roomMsg}</p>`:'';
  if(!room)el.innerHTML=(inv?`<div id="inv"><h2>הזמינו אותך לשחק ביחד!</h2><button data-act="join" class="big">הצטרפות לחדר</button></div>`:`<h2>לשחק עם חברים</h2><p>פותחים חדר, שולחים את הלינק, ורואים אחד את השני בעולם. עד 6 שחקנים.</p><button data-act="new" class="big">פתיחת חדר חדש</button>`)+err+who+`<p class="note">אין צ׳אט ואין שמות אמיתיים, רק כינויים ותגובות מוכנות. רק מי שקיבל את הלינק יכול להיכנס, אז שולחים אותו רק לחברים. הדפדפנים מתחברים ישירות זה לזה, ולכן כתובת הרשת (IP) גלויה למי שבחדר.</p>`;
  else el.innerHTML=`<h2>${room.state==='open'?'החדר פתוח':'מתחברים…'}</h2><p>שולחים את הלינק הזה לחברים:</p><div class="lnk"><input id="rl" readonly dir="ltr" value="${linkOf(room.code)}" aria-label="לינק לחדר"><button data-act="copy">העתקה</button></div>
    <h2>בחדר</h2><div class="pl">${[...room.peers.values()].map(p=>`<div><i style="background:${LOOKS[p.c][0]}"></i><b>${NICKS[p.n]}</b><span>${place(p)}</span>${p.x!=='free'&&p.x!=='endless'?`<button data-go="${p.x}">אליו</button>`:''}</div>`).join('')||'<p>עוד אין כאן אף אחד. אפשר להיכנס לעולם ולחכות שם.</p>'}</div>
    <h2>מרוץ</h2><p>בוחרים מסלול. לכולם מופיעה הזמנה, ואחרי 10 שניות יוצאים יחד.</p><div class="g">${W.courses.map(c=>`<button data-race="${c.id}"><span>${c.name}</span><em>${c.n} קטעים</em></button>`).join('')}</div>${err}${who}<button data-act="leave" class="out">יציאה מהחדר</button>`}
$('p-pals').addEventListener('change',e=>{if(e.target.id==='nick'){S.nick=+e.target.value;save();room?.look({n:S.nick,c:S.look})}});
$('p-pals').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.act;
  if(b.dataset.look){S.look=+b.dataset.look;save();dropHero(me);me=hero(mods,false,S.look);room?.look({n:S.nick,c:S.look});pals()}
  if(b.dataset.race){startRace(b.dataset.race);play()}
  if(a==='new')openRoom(newCode());if(a==='join')openRoom(invited());if(a==='leave'){closeRoom();social()}
  if(a==='copy'){const i=$('rl');try{await navigator.clipboard.writeText(i.value)}catch{i.select();document.execCommand('copy')}b.textContent='הועתק'}});
function drawCrew(dt){const now=performance.now();if(!room)return;for(const p of room.peers.values()){const c=crew.get(p.id);if(!c)continue;const v=p.x==='endless'?null:room.view(p,dt);const near=v&&mode==='play'&&view===0&&!demo&&Math.hypot(v.x-A.p.x,v.y-A.p.y,v.z-A.p.z)<1.4;c.h.g.visible=!!v&&!near;c.tag.visible=!!v&&!near; // never look out from inside a friend's head
   
    if(v){pose(c.h,v,{ground:!v.air,vy:v.air?1:0,sneak:v.sneak},v.yaw,v.pitch);c.tag.position.set(v.x,v.y+2.35,v.z)}
    if(c.bub){if(now>c.until||!v){dropSign(c.bub);c.bub=null}else c.bub.position.set(v.x,v.y+3.05,v.z)}}
  const R=ctx.race;if(R&&!R.gone){const s=Math.ceil((R.at-now)/1000),el=$('count');el.hidden=mode!=='play'||s<-0;el.textContent=s>0?s:'יוצאים!';if(s!==R.s){R.s=s;if(mode==='play'&&s<=3&&s>=0)beep([s?520:1040],.12)}if(s<0){el.hidden=true;R.gone=1}}else if(!R)$('count').hidden=true}
function tab(t){cur=t;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));for(const p of['day','zones','pals','records','set'])$('p-'+p).hidden=p!==t;
  $('total').textContent=total();$('totalM').textContent=EX.length*3;
  if(t==='pals')pals();
  if(t==='day'){const a=advise(),d=day(),L=['חימום','הקפיצה של היום','לסיום'];
    $('adv').innerHTML=`<b>${nameOf(a.id)}</b><span>${a.why}</span>`;$('advB').dataset.go=a.id;
    $('plan').innerHTML=d.plan.map(([id,n],i)=>`<button data-go="${id}" class="${d.p[i]>=n?'ok':''}"><b>${L[i]}: ${nameOf(id)}</b><span>${d.p[i]>=n?'בוצע':byId[id]?`${d.p[i]} מתוך ${n} הצלחות`:id==='endless'?'להגיע ל-5 ברצף':'להגיע לסוף'}</span></button>`).join('')}
  if(t==='zones')$('zl').innerHTML=ZONES.map((z,i)=>{const e=z.ex;return`<section style="--c:${z.color}"><h3>${z.name}<small>${z.about}</small></h3><div class="g">${e.map(x=>`<button data-go="${x.id}"><span>${x.name}</span>${STAR(stars(x.id))}</button>`).join('')}${(z.courses||[]).map(c=>`<button data-go="${c.id}"><span>${c.name}</span><em>${S.course[c.id]?'שיא '+fmt(S.course[c.id].t):c.n+' קטעים'}</em></button>`).join('')}${z.courses?`<button data-go="endless"><span>אינסופי</span><em>שיא ${S.endless}</em></button>`:''}</div></section>`}).join('');
  if(t==='records'){$('rz').innerHTML=ZONES.filter(z=>z.ex.length).map(z=>{const n=sum(z.ex.map(e=>stars(e.id))),m=z.ex.length*3;return`<div class="bar" style="--c:${z.color};--w:${n/m*100}%"><span>${z.name}</span><i></i><b>${n}/${m}</b></div>`}).join('');
    $('rc').innerHTML=W.courses.map(c=>{const b=S.course[c.id];return`<div><span>${c.name}</span><b>${b?fmt(b.t)+' שנ׳':'עוד לא'}</b><small>${b?b.falls+' נפילות בשיא':c.n+' קטעים'}</small></div>`}).join('')+`<div><span>אינסופי</span><b>${S.endless}</b><small>קפיצות ברצף</small></div>`}}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};
$('menu').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)play(b.dataset.go)});
$('play').onclick=()=>play();$('sk').onclick=()=>{rebinding=true;ui();$('sk').blur()};
$('sens').oninput=e=>{S.sens=+e.target.value;save();ui()};$('fov').oninput=e=>{S.fov=+e.target.value;save();ui()};
$('auto').onchange=e=>{S.auto=e.target.checked;save()};$('bob').onchange=e=>{S.bob=e.target.checked;save()};
function report(){return`אקדמיית הפארקור, דוח התקדמות\n${total()} מתוך ${EX.length*3} כוכבים\n`+ZONES.map(z=>`\n${z.name}\n`+[...z.ex.map(e=>{const r=R(e.id);return r.n?`  ${e.name}: ${r.ok}/${r.n} הצלחות, ${stars(e.id)} כוכבים`:null}),...(z.courses||[]).map(c=>S.course[c.id]?`  ${c.name}: שיא ${fmt(S.course[c.id].t)} שניות, ${S.course[c.id].falls} נפילות`:null),z.courses&&S.endless?`  אינסופי: ${S.endless} ברצף`:null].filter(Boolean).join('\n')).filter(t=>t.trim().includes('\n')).join('\n')}
$('rep').onclick=()=>{$('repT').value=report();$('dlg').showModal()};$('repX').onclick=()=>$('dlg').close();
$('repC').onclick=async()=>{const t=$('repT');try{await navigator.clipboard.writeText(t.value)}catch{t.select();document.execCommand('copy')}$('repC').textContent='הועתק';setTimeout(()=>$('repC').textContent='העתקה',1500)};
/* ---------- frame ---------- */
let fovK=1;const menuCam=t=>{const wide=innerWidth>900,a=Math.sin(t/9000)*.16;pose(me,{x:3.4,y:1,z:-7.2,sw:0,sa:0},null,188+Math.sin(t/1700)*6,3);me.g.visible=true;
  // the panel covers the right (wide) or the bottom (narrow), so the picture sits in the free part
  const cx=3.4+Math.sin(a)*5,cz=-7.2-(wide?4.5:6.4);cam.position.set(cx,wide?2.5:2.6,cz);cam.lookAt(wide?1.75:2.6,wide?2.15:.75,-7.2)};
function frame(t){requestAnimationFrame(frame);draw(t)}
function draw(t){
  const w=innerWidth,h=innerHeight;if(rend.domElement.width!==Math.floor(w*rend.getPixelRatio())||rend._h!==h){rend._h=h;rend.setPixelRatio(Math.min(devicePixelRatio,2));rend.setSize(w,h);cam.aspect=w/h}
  let a=1;if(mode==='play'){const st=slow||demo?100:50;acc+=Math.max(0,Math.min(250,t-last));while(acc>=st){tick();acc-=st}a=acc/st}
  const dt=Math.max(0,Math.min(250,t-last));edge(Math.min(50,dt));last=t;anim(t);if(mode==='load')return;drawCrew(dt);
  const sp=mode==='play'&&!demo&&A.p.sprint;fovK+=((sp?1.15:1)-fovK)*.18;cam.fov=demo?60:mode==='menu'?52:Math.min(120,S.fov*fovK);blob.visible=beacon.visible=false;gh.g.visible=!!demo;
  if(mode==='menu')menuCam(t);
  else{const r=demo?B:A,q=r.at(a);me.g.visible=view>0&&!demo;
    if(demo||view>0){let gy=null;for(let b=Math.floor(q.y+.01);b>q.y-7;b--){const tt=W.w.get(Math.floor(q.x),b-1,Math.floor(q.z));if(tt){gy=b-1+shapeOf(tt)[0][4];break}}if(gy!==null&&gy<=q.y+.02){blob.visible=true;blob.position.set(q.x,gy+.012,q.z)}}
    if(demo){pose(gh,q,B.p,demo.yaw,8);const y=demo.q.yaw*Math.PI/180,off=(x,z)=>[x*Math.cos(y)-z*Math.sin(y),x*Math.sin(y)+z*Math.cos(y)],[ox,oz]=off(4.6,-4.2),[lx,lz]=off(0,1.6);cam.position.set(q.x+ox,q.y+3,q.z+oz);cam.lookAt(q.x+lx,q.y+.9,q.z+lz)}
    else{pose(me,q,A.p,yaw,pitch);const ya=yaw*Math.PI/180,pi=pitch*Math.PI/180,ex=q.x,ey=q.y+q.eye,ez=q.z;
      if(view===0){cam.position.set(ex,ey,ez);cam.rotation.set(-pi,Math.PI-ya,0);
        if(S.bob){const f=-q.wd*Math.PI,b=q.bob;cam.translateX(-Math.sin(f)*b*.5);cam.translateY(Math.abs(Math.cos(f)*b));cam.rotateZ(-Math.sin(f)*b*3*Math.PI/180);cam.rotateX(-Math.abs(Math.cos(f-.2)*b)*5*Math.PI/180)}}
      else{const s=view===1?1:-1,cx=-Math.sin(ya)*Math.cos(pi)*s,cy=-Math.sin(pi)*s,cz=Math.cos(ya)*Math.cos(pi)*s;let D=4;for(let d=.4;d<4;d+=.1){const o=W.w.get(Math.floor(ex-cx*d),Math.floor(ey-cy*d),Math.floor(ez-cz*d));if(o&&o!=='solid'){D=d-.3;break}}if(D<.9)me.g.visible=false;cam.position.set(ex-cx*D,ey-cy*D,ez-cz*D);cam.lookAt(ex,ey,ez)}
      if(ctx.k==='course'&&ctx.on&&wait===0&&ctx.best?.path){const P=ctx.best.path,i=Math.min(ctx.t+(a|0),P.length/4-1),j=Math.max(0,i-1),m=k=>(P[j*4+k]+(P[i*4+k]-P[j*4+k])*a)/50;gh.g.visible=true;const x=m(0),yy=m(1),z=m(2),d=Math.hypot(P[i*4]-P[j*4],P[i*4+2]-P[j*4+2])/50;pose(gh,{x,y:yy,z,sw:ctx.t,sa:Math.min(1,d*4)},null,P[i*4+3],5);if(Math.hypot(x-q.x,yy-q.y,z-q.z)<1.6)gh.g.visible=false}
      if(ctx.k==='course'||ctx.k==='endless'){const s=seg();if(s&&wait===0){const g=s.l.to,[bx,bz]=s.P(g[0]+.5,g[2]+.5);beacon.visible=true;beacon.position.set(bx,s.oy+g[1]+21,bz)}}
      else if(ctx.k==='free'){const p=W.pads.find(p=>p.id===adv);if(p){beacon.visible=true;beacon.position.set(p.x+.5,21,p.z+.5)}}}}
  cam.updateProjectionMatrix();sky.position.copy(cam.position);rend.render(scene,cam)}
let adv='b1';setInterval(()=>{if(mode==='play'&&ctx.k==='free')adv=advise().id},1500);
document.fonts?.ready.then(()=>setTimeout(()=>{for(const id in signs)signs[id].redraw(byId[id]?stars(id):-1)},400));
models.then(m=>{mods=m;me=hero(m,false,S.look);gh=hero(m,true);anim=scenery(m,W.gates,SIDE);mode='menu';adv=advise().id;leave();$('play').disabled=false;$('play').textContent='כניסה לעולם';tab(invited()?'pals':'day');ui()}).catch(e=>{console.error(e);$('play').textContent='הטעינה נכשלה. נסו לרענן.'});
requestAnimationFrame(frame);
window.__g={get room(){return room},crew,openRoom,startRace,joinRace,emote,W,A,B,tick,draw,enter,leave,down,startDemo,respawn,DEMOS,advise,tab,menu,play,stars,get S(){return S},get ctx(){return ctx},set mode(m){mode=m;$('menu').hidden=m!=='menu';ui()},get mode(){return mode},set yaw(v){yaw=v},get yaw(){return yaw},set pitch(v){pitch=v},set view(v){view=v;ui()},get demo(){return demo}};
