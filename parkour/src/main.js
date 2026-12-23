import * as T from 'three';
import{World,Player,DRAW,shapeOf}from'./engine.js';
import{LANES,goalTest,killY}from'./lanes.js';
import DEMOS from'./demos.json';
const $=i=>document.getElementById(i),SP=22;
/* ---------- saved state ---------- */
const DEF={sens:100,fov:70,auto:true,bob:true,mute:false,sprintKey:'CapsLock',lane:0,res:{}};
let S={...DEF};try{S={...DEF,...JSON.parse(localStorage.getItem('emil-parkour-1')||'{}')}}catch{}
if(S.ver!==2){for(const n of[7,8,14,16,18,19])delete S.res[n];S.ver=2} // these jumps changed after the first calibration
const save=()=>{try{localStorage.setItem('emil-parkour-1',JSON.stringify(S))}catch{}};
const R=n=>S.res[n]??={h:[],ok:0,n:0,v:0};
const mastered=n=>R(n).h.length>=10&&R(n).h.reduce((a,b)=>a+b,0)>=8;
/* ---------- scene ---------- */
const rend=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
$('view').appendChild(rend.domElement);
const scene=new T.Scene,cam=new T.PerspectiveCamera(70,1,.05,600);cam.rotation.order='YXZ';
scene.fog=new T.Fog(0xcfeaf5,70,330);
{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);
 l.addColorStop(0,'#1573c9');l.addColorStop(.42,'#5bb8ee');l.addColorStop(.52,'#cfeaf5');l.addColorStop(.6,'#ffe9b8');l.addColorStop(1,'#f6c98a');g.fillStyle=l;g.fillRect(0,0,4,256);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.SphereGeometry(500,24,24),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false}));m.name='sky';scene.add(m)}
let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const px=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t};
const COL={base:'#8f9db3',goal:'#ff7a2b',step:'#ffd02e',wall:'#4d5b78',roof:'#a93c46',ice:'#a6e4f7',slime:'#74cf57',honey:'#f0a01e',fence:'#b07a45',ladderZ:'#9a6636'};
const shade=(h,k)=>'#'+new T.Color(h).multiplyScalar(k).getHexString();
function tex(t){return px(16,g=>{const c=COL[t];
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){g.fillStyle=shade(c,.93+rnd()*.1);g.fillRect(x,y,1,1)}
  if(t==='ladderZ'){g.clearRect(0,0,16,16);g.fillStyle=c;for(const y of[1,5,9,13])g.fillRect(1,y,14,2);g.fillStyle=shade(c,.7);g.fillRect(2,0,2,16);g.fillRect(12,0,2,16);return}
  g.fillStyle=shade(c,1.22);g.fillRect(0,0,16,1);g.fillRect(0,0,1,16);g.fillStyle=shade(c,.62);g.fillRect(0,15,16,1);g.fillRect(15,0,1,16);
  if(t==='goal'){g.fillStyle='#fff3d6';for(let i=0;i<5;i++){g.fillRect(3+i,8-i,2,2);g.fillRect(11-i,8-i,2,2)}}
  if(t==='step'){g.fillStyle=shade(c,.8);g.fillRect(5,5,6,6);g.fillStyle=shade(c,1.15);g.fillRect(6,6,4,4)}
  if(t==='ice'){g.fillStyle='#e9fbff';for(let i=0;i<6;i++){g.fillRect(3+i,9-i,1,1);g.fillRect(8+i,13-i,1,1)}}
  if(t==='slime'||t==='honey'){g.fillStyle=shade(c,.78);g.fillRect(4,4,8,8);g.fillStyle=shade(c,1.2);g.fillRect(5,5,3,2)}
  if(t==='wall'||t==='roof'){g.fillStyle=shade(c,.7);g.fillRect(1,7,14,1);g.fillRect(7,1,1,6);g.fillRect(4,8,1,7);g.fillRect(11,8,1,7)}
 })}
const MAT={};for(const t in COL)MAT[t]=new T.MeshBasicMaterial({map:tex(t),vertexColors:true,...(t==='ladderZ'?{alphaTest:.5,side:T.DoubleSide}:{})});
const FACES=[[0,1,.62],[0,-1,.62],[1,1,1],[1,-1,.48],[2,1,.8],[2,-1,.8]];
function boxes(list,mat){ // list: [x0,y0,z0,x1,y1,z1,skipFaces?]
  const P=[],U=[],C=[],I=[];
  for(const b of list)FACES.forEach(([a,s,k],f)=>{if(b[6]?.[f])return;
    const p=(a+1)%3,q=(a+2)%3,n=P.length/3,at=s>0?b[a+3]:b[a];
    for(const[u,v]of[[0,0],[1,0],[1,1],[0,1]]){const o=[];o[a]=at;o[p]=u?b[p+3]:b[p];o[q]=v?b[q+3]:b[q];P.push(...o);
      const uv=a===0?[o[2],o[1]]:a===1?[o[0],o[2]]:[o[0],o[1]];U.push(...uv);const c=b[7]||[1,1,1];C.push(c[0]*k,c[1]*k,c[2]*k)}
    s>0?I.push(n,n+1,n+2,n,n+2,n+3):I.push(n,n+2,n+1,n,n+3,n+2)});
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
  return new T.Mesh(g,mat)}
for(const t in MAT){MAT[t].map.wrapS=MAT[t].map.wrapT=T.RepeatWrapping}
const label=n=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#ff7a2b';g.fillRect(8,8,112,112);g.fillStyle='#10233f';g.fillRect(16,16,96,96);g.fillStyle='#fff';g.font='700 62px Rubik,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(n,64,68);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,fog:false}));s.scale.set(1.8,1.8,1);return s};
const lanes=LANES.map((l,n)=>{const w=new World;l.blocks.forEach(b=>w.fill(b));
  const g=new T.Group;g.position.x=-n*SP;const by={};
  for(const[k,t]of w.m){const[x,y,z]=k.split(',').map(Number),sh=DRAW[t]||[[0,0,0,1,1,1]],full=sh.length===1&&sh[0][3]-sh[0][0]===1&&!DRAW[t];
    const solid=(a,b,c)=>{const q=w.get(a,b,c);return q&&!DRAW[q]};
    for(const s of sh)(by[t]??=[]).push([x+s[0],y+s[1],z+s[2],x+s[3],y+s[4],z+s[5],full?[solid(x+1,y,z),solid(x-1,y,z),solid(x,y+1,z),solid(x,y-1,z),solid(x,y,z+1),solid(x,y,z-1)]:null])}
  for(const t in by)g.add(boxes(by[t],MAT[t]));
  const goal=l.blocks.filter(b=>b[6]==='goal')[0],s=label(n+1);s.position.set((goal[0]+goal[3]+1)/2,goal[4]+4.4,goal[5]+3);g.add(s);
  scene.add(g);return{...l,w,done:goalTest(l),kill:killY(l),n}});
{ // scenery: floating islands and clouds
  const L=[],c=h=>{const k=new T.Color(h);return[k.r,k.g,k.b]},add=(x,y,z,w,h,d,col)=>L.push([x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,null,c(col)]);
  for(let i=0;i<64;i++){const x=40-rnd()*SP*22,side=rnd()<.62,z=side?38+rnd()*110:-30-rnd()*80,y=-34+rnd()*30,s=8+Math.floor(rnd()*13);
    add(x,y,z,s,1,s,'#6fb44a');add(x,y-1.5,z,s-.01,1.5,s-.01,'#9a6a44');add(x+.5,y-4,z,s*.7,2.5,s*.72,'#7d5a42');add(x,y-8,z+.5,s*.38,4,s*.4,'#66503f');
    for(let k=0;k<s/6;k++){const tx=x+(rnd()-.5)*s*.65,tz=z+(rnd()-.5)*s*.65,h=2+Math.floor(rnd()*3);add(tx,y+1,tz,.8,h,.8,'#7a5230');add(tx,y+h,tz,3.4,2,3.4,'#3f8f3c');add(tx,y+h+2,tz,2,1.2,2,'#56a844')}}
  const m=new T.MeshBasicMaterial({vertexColors:true});scene.add(boxes(L,m));L.length=0;
  for(let i=0;i<46;i++){const x=70-rnd()*620,z=-160+rnd()*330,y=34+rnd()*34;add(x,y,z,14+rnd()*24,2.4,9+rnd()*14,'#ffffff');add(x+4,y+2.4,z,8+rnd()*8,2,6+rnd()*5,'#ffffff')}
  const cl=boxes(L,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.86}));cl.name='clouds';scene.add(cl)}
/* ---------- character (original) ---------- */
function hero(ghost){const u=.9375/16,g=new T.Group;
  const face=px(8,c=>{c.fillStyle='#f2c096';c.fillRect(0,0,8,8);c.fillStyle='#f4cf55';c.fillRect(0,0,8,2);c.fillRect(0,2,1,3);c.fillRect(7,2,1,2);c.fillRect(1,2,3,1);c.fillStyle='#fff';c.fillRect(1,4,1,1);c.fillRect(6,4,1,1);c.fillStyle='#2a6fb0';c.fillRect(2,4,1,1);c.fillRect(5,4,1,1);c.fillStyle='#a8463c';c.fillRect(2,6,4,1);c.fillStyle='#fff';c.fillRect(3,6,2,1)});
  const chest=px(8,c=>{c.fillStyle='#ff7a2b';c.fillRect(0,0,8,8);c.fillStyle='#fff3d6';c.fillRect(0,4,8,1);c.fillStyle='#d9591a';c.fillRect(2,5,4,2);c.fillRect(3,0,2,1)});
  const m=(c,k=1)=>new T.MeshBasicMaterial({color:shade(c,k),transparent:!!ghost,opacity:ghost?.5:1});
  const mt=t=>new T.MeshBasicMaterial({map:t,transparent:!!ghost,opacity:ghost?.5:1});
  const cube=(w,h,d,cols,front)=>{const M=[m(cols[0],.8),m(cols[0],.8),m(cols[1]||cols[0]),m(cols[2]||cols[0],.6),front?mt(front):m(cols[0],.92),m(cols[0],.88)];return new T.Mesh(new T.BoxGeometry(w*u,h*u,d*u),M)};
  const limb=(x,y,w,cols,tip)=>{const p=new T.Group;p.position.set(x*u,y*u,0);const a=cube(w,8,4,cols);a.position.y=-4*u;const b=cube(w+.02,4,4.02,tip);b.position.y=-10*u;p.add(a,b);g.add(p);return p};
  const head=new T.Group;head.position.y=24*u;const hb=cube(8,8,8,['#f0c23c','#f4cf55','#f2c096'],face);hb.position.y=4*u;const fr=cube(8.6,2,2.2,['#f4cf55']);fr.position.set(0,7.4*u,3.4*u);head.add(hb,fr);g.add(head);
  const body=cube(8,12,4,['#ff7a2b'],chest);body.position.y=18*u;g.add(body);
  const parts={g,head,body,la:limb(6,24,4,['#ff7a2b'],['#f2c096']),ra:limb(-6,24,4,['#ff7a2b'],['#f2c096']),ll:limb(2,12,3.98,['#24406e'],['#f7f7f2']),rl:limb(-2,12,3.98,['#24406e'],['#f7f7f2'])};
  scene.add(g);return parts}
const me=hero(),gh=hero(true);
const blob=new T.Mesh(new T.CircleGeometry(.36,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));blob.rotation.x=-Math.PI/2;scene.add(blob);
/* ---------- runner: one simulated player with history ---------- */
class Run{constructor(){this.sw=0;this.sa=0;this.wd=0;this.bobv=0;this.eye=1.62}
  put(l){this.l=l;this.p=new Player(...l.start,0);this.pr=this.p.clone();this.sw=this.sa=this.psw=this.psa=this.wd=this.pwd=this.bobv=this.pbob=0;this.eye=this.peye=1.62;this.log=[];this.jumpInfo=null;this.air=0}
  step(i){const p=this.p;this.pr=p.clone();this.psw=this.sw;this.psa=this.sa;this.pwd=this.wd;this.pbob=this.bobv;this.peye=this.eye;
    const before=p.clone();p.tick(this.l.w,i);
    if(p.jumped){let rem=0;const sp=Math.hypot(p.vx,p.vz)||1,dx=p.vx/sp,dz=p.vz/sp,q=before.clone();for(;rem<6;rem+=.02){q.x=before.x+dx*rem;q.z=before.z+dz*rem;const a=q.bb();if(q.free(this.l.w,[a[0],a[1]-.05,a[2],a[3],a[1],a[5]]))break}
      this.jumpInfo={rem,sprint:p.sprint,t:this.log.length}}
    this.log.push({w:i.f>0,s:p.sprint,j:!!i.jump,n:p.sneak,J:p.jumped,g:p.ground});if(this.log.length>400){this.log.shift();if(this.jumpInfo)this.jumpInfo.t--}
    const d=Math.hypot(p.x-this.pr.x,p.z-this.pr.z);this.sa+=(Math.min(1,d*4)-this.sa)*.4;this.sw+=this.sa;this.wd+=d*.6;
    this.bobv+=((p.ground?Math.min(.1,d):0)-this.bobv)*.4;this.eye+=((p.sneak?1.27:1.62)-this.eye)*.5}
  at(a){const m=(x,y)=>x+(y-x)*a,q=this.pr,p=this.p;return{x:m(q.x,p.x)-this.l.n*SP,y:m(q.y,p.y),z:m(q.z,p.z),eye:m(this.peye,this.eye),sw:m(this.psw,this.sw),sa:m(this.psa,this.sa),wd:m(this.pwd,this.wd),bob:m(this.pbob,this.bobv)}}
}
function pose(h,r,a,yaw,pitch){const q=r.at(a),p=r.p;h.g.position.set(q.x,q.y,q.z);h.g.rotation.y=-yaw*Math.PI/180;
  h.head.rotation.x=pitch*Math.PI/180;const s=Math.cos(q.sw*.6662)*1.2*q.sa;
  const air=!p.ground&&p.vy!==0;h.rl.rotation.x=s;h.ll.rotation.x=-s;h.ra.rotation.x=-s*.9;h.la.rotation.x=s*.9;h.ra.rotation.z=air?-.35:-.05;h.la.rotation.z=air?.35:.05;
  h.body.rotation.x=p.sneak?.35:0;h.g.scale.y=p.sneak?.88:1}
/* ---------- input ---------- */
const down=new Set;let yaw=0,pitch=0,mode='menu',view=0,slow=false,free=false,starting=false,ctrlOk=false,rebinding=false;
const me_=new Run,gh_=new Run;let demo=null,wait=0,acc=0,last=0,lane=lanes[S.lane]||lanes[0],counted=false,clean=true;
const sprintKeys=()=>[S.sprintKey,...(ctrlOk?['ControlLeft']:[])];
const input=()=>({f:(down.has('KeyW')?1:0)-(down.has('KeyS')?1:0),s:(down.has('KeyA')?1:0)-(down.has('KeyD')?1:0),jump:down.has('Space'),sneak:down.has('ShiftLeft'),sprint:sprintKeys().some(k=>down.has(k)),yaw});
const KEYN={CapsLock:'Caps Lock',ControlLeft:'Ctrl',AltLeft:'Alt',Tab:'Tab'};const keyName=k=>KEYN[k]||k.replace(/^Key|^Digit/,'');
addEventListener('keydown',e=>{
  if(rebinding){e.preventDefault();rebinding=false;if(!['Escape','KeyW','KeyA','KeyS','KeyD','Space','ControlLeft'].includes(e.code))S.sprintKey=e.code;save();ui();return}
  if(mode==='menu')return;
  if(e.code==='ControlLeft'&&!ctrlOk)say('Ctrl עובד רק במסך מלא. עכשיו הספרינט הוא '+keyName(S.sprintKey)+' או לחיצה כפולה על W.','warn');
  if(!e.code.startsWith('F1')&&e.code!=='Escape')e.preventDefault();
  if(e.repeat)return;down.add(e.code);
  if(demo){if(['KeyG','KeyR','Space'].includes(e.code))endDemo();return}
  ({KeyR:()=>respawn(),KeyE:()=>go(lane.n+1),KeyQ:()=>go(lane.n-1),KeyG:startDemo,KeyT:()=>{slow=!slow;clean=false;say(slow?'הילוך איטי. ניסיונות לא נספרים.':'מהירות רגילה.');ui()},
    KeyV:()=>view=(view+1)%3,F5:()=>view=(view+1)%3,KeyM:()=>{S.mute=!S.mute;save();say(S.mute?'הצליל כבוי':'הצליל פועל')},Digit1:()=>verdict(1),Digit2:()=>verdict(2),Digit3:()=>verdict(3)})[e.code]?.()});
addEventListener('keyup',e=>down.delete(e.code));addEventListener('blur',()=>down.clear());
const turn=(dx,dy)=>{if(mode!=='play'||demo||Math.abs(dx)>500||Math.abs(dy)>500)return;const s=S.sens/200*.6+.2,d=s*s*s*8*.15;yaw+=dx*d;pitch=Math.max(-90,Math.min(90,pitch+dy*d))};
// Pointer lock is the normal mode. If the browser refuses it, moving the mouse still turns the camera, and holding it at the window's edge keeps turning.
let mx=0,my=0;const locked=()=>!!document.pointerLockElement;
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;if(locked()||free)turn(e.movementX,e.movementY)});
addEventListener('mousedown',e=>{if(mode==='play'&&!locked()&&e.target.closest('#view,#hud')){e.preventDefault();lock()}});
addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()});
function edge(dt){if(!free||locked()||mode!=='play'||demo||!document.hasFocus())return;const k=dt*.9,W=innerWidth,H=innerHeight;turn(mx<=3?-k:mx>=W-4?k:0,my<=3?-k*.5:my>=H-4?k*.5:0)}
async function lock(){const el=rend.domElement;
  for(const o of[{unadjustedMovement:true},undefined]){try{await el.requestPointerLock(o)}catch{}
    for(let i=0;i<10&&!locked();i++)await new Promise(r=>setTimeout(r,25));if(locked())break}
  free=!locked();document.body.classList.toggle('free',free&&mode==='play');return!free}
document.addEventListener('pointerlockchange',()=>{if(locked()){free=false;document.body.classList.remove('free')}else if(!starting&&!free&&mode==='play')menu()});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){ctrlOk=false;if(mode==='play'&&!starting&&!locked())menu()}});
addEventListener('beforeunload',e=>{if(mode==='play')e.preventDefault()});
async function play(){if(starting)return;starting=true;audio();
  // lock the mouse first: asking for full screen uses up the click that the browser requires for it
  let ok=await lock();
  try{await document.documentElement.requestFullscreen();try{await navigator.keyboard.lock(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','KeyQ','KeyT','KeyG','KeyV','Space','ControlLeft','ShiftLeft','Tab']);ctrlOk=true}catch{}}catch{}
  if(!locked())ok=await lock();
  $('menu').hidden=true;mode='play';document.body.classList.toggle('free',!ok);down.clear();last=performance.now();acc=0;respawn();ui();starting=false;
  if(!ok)say('לחיצה אחת על המסך נועלת את העכבר.','warn')}
function menu(){mode='menu';free=false;document.body.classList.remove('free');down.clear();demo=null;$('menu').hidden=false;grid();ui();if(document.pointerLockElement)document.exitPointerLock()}
/* ---------- rounds ---------- */
function respawn(){me_.put(lane);yaw=0;pitch=12;wait=0;counted=false;clean=!slow;ui()}
function go(n){demo=null;lane=lanes[(n+lanes.length)%lanes.length];S.lane=lane.n;save();$('strip').hidden=true;respawn();hint(lane.tip);ui();grid()}
function record(ok){if(counted)return;counted=true;if(!clean)return;const r=R(lane.n);r.n++;if(ok)r.ok++;r.h.push(ok?1:0);if(r.h.length>10)r.h.shift();save()}
function win(){record(1);beep([660,880,1180],.09);const r=R(lane.n);say(mastered(lane.n)?'שלטת בקפיצה הזאת! לחץ E לבאה.':['יש!','נחיתה טובה!','בדיוק!'][r.ok%3],'good');strip(me_.log,me_.jumpInfo);wait=S.auto?24:-1;ui()}
function fail(){const tried=me_.jumpInfo||me_.log.some(k=>k.w);if(tried)record(0);beep([240,150],.08);say(why(),'bad');const lg=me_.log,ji=me_.jumpInfo;respawn();strip(lg,ji);const h=R(lane.n).h;if(tried&&h.length>=5&&h.slice(-5).every(x=>!x)&&R(lane.n).n%5===0)say('קשה? לחץ G לראות הדגמה, או T להילוך איטי.','warn')}
function why(){const j=me_.jumpInfo,p=me_.p,d=DEMOS[lane.n];
  if(!j)return'נפלת בלי לקפוץ. לחץ רווח ממש לפני הקצה.';
  if(lane.needSprint&&!j.sprint)return'קפצת בלי ספרינט. לחץ פעמיים על W או החזק '+keyName(S.sprintKey)+'.';
  const g=lane.blocks.filter(b=>b[6]==='goal')[0];if(p.z>g[5]+1.3)return'עפת רחוק מדי. שחרר W קצת קודם.';
  if((lane.n<9||lane.straight)&&j.rem>.5)return`קפצת מוקדם: נשארו לך ${j.rem.toFixed(1)} בלוקים עד הקצה.`;
  if(lane.n<9)return'התזמון היה טוב. בדוק שרצת ישר ובמהירות מלאה.';
  return lane.tip}
function verdict(v){R(lane.n).v=v;save();say(['','סימנת: כמו במיינקראפט','סימנת: כאן קל יותר','סימנת: כאן קשה יותר'][v],'good');ui()}
function startDemo(){gh_.put(lane);demo={i:0,seq:DEMOS[lane.n].seq,end:0};me_.put(lane);say('הדגמה בחצי מהירות. לחץ G כדי לחזור.');ui()}
function endDemo(){const l=gh_.log,j=gh_.jumpInfo;demo=null;respawn();strip(l,j,1);say('עכשיו אתה.')}
function tick(){
  if(demo){const k=demo.seq[demo.i++];if(k){gh_.step({f:k[0],s:k[1],jump:!!k[2],sprint:true,sneak:false,yaw:k[3]});demo.k=k;demo.yaw=k[3]}else{gh_.step({f:0,s:0,jump:false,sprint:false,sneak:false,yaw:demo.yaw});demo.k=[0,0,0];if(++demo.end>16)endDemo()}keys();return}
  me_.step(input());const p=me_.p;keys();
  if(p.bounced)beep([300,520],.07);
  if(wait>0){if(--wait===0)respawn();else if(p.y<lane.kill)respawn();return}
  if(wait<0){if(p.y<lane.kill)respawn();return}
  if(lane.done(p))win();else if(p.y<lane.kill)fail()}
/* ---------- sound ---------- */
let ac;function audio(){try{ac??=new AudioContext;ac.resume()}catch{}}
function beep(fs,d){if(!ac||S.mute)return;fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*d;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.0005,t+d*1.6);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d*1.7)})}
/* ---------- HUD ---------- */
let sayT;function say(t,c=''){const m=$('msg');m.textContent=t;m.className=c;m.hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>m.hidden=true,c==='bad'?4200:3000)}
const hint=t=>{$('tip').textContent=t};
function keys(){const k=demo?.k,i=k?{f:k[0],s:k[1],jump:k[2],sneak:false}:input(),p=demo?gh_.p:me_.p;
  for(const[id,on]of[['kW',i.f>0],['kS',i.f<0],['kA',i.s>0],['kD',i.s<0],['kJ',i.jump],['kP',p.sprint],['kN',i.sneak]])$(id).classList.toggle('on',!!on);
  const r=demo?gh_:me_;$('spd').textContent=(Math.hypot(p.x-r.pr.x,p.z-r.pr.z)*20).toFixed(1)}
function strip(log,j,d){const el=$('strip');if(!j){el.hidden=true;return}el.hidden=false;$('stripT').textContent=d?'הקפיצה בהדגמה':'הקפיצה האחרונה שלך';
  const a=j.t-14,row=(n,f)=>`<div class="r"><b>${n}</b>${Array.from({length:26},(_,i)=>{const k=log[a+i];return`<i class="${k&&f(k)?'on':''}${a+i===j.t?' j':''}"></i>`}).join('')}</div>`;
  $('stripR').innerHTML=row('W',k=>k.w)+row('ספרינט',k=>k.s)+row('רווח',k=>k.j);
  $('stripN').textContent=`קפצת ${j.rem.toFixed(2)} בלוקים לפני הקצה${j.sprint?'':', בלי ספרינט'}`.replace('קפצת',d?'קפיצה':'קפצת')}
function ui(){$('num').textContent=lane.n+1;$('name').textContent=lane.name;hint(lane.tip);const h=R(lane.n).h;
  $('dots').innerHTML=Array.from({length:10},(_,i)=>`<i class="${h[i]===1?'ok':h[i]===0?'no':''}"></i>`).join('');$('dots').ariaLabel=`${h.filter(x=>x).length} הצלחות מתוך ${h.length}`;
  $('hud').hidden=mode!=='play';$('cross').hidden=mode!=='play'||view>0||!!demo;$('slow').hidden=!slow;$('demoTag').hidden=!demo;
  const v=R(lane.n).v;[1,2,3].forEach(i=>$('v'+i).classList.toggle('on',v===i));
  $('sk').textContent=rebinding?'לחץ על מקש…':keyName(S.sprintKey);document.querySelectorAll('.skn').forEach(e=>e.textContent=keyName(S.sprintKey));
  $('sens').value=S.sens;$('sensV').textContent=S.sens+'%';$('fov').value=S.fov;$('fovV').textContent=S.fov;$('auto').checked=S.auto;$('bob').checked=S.bob}
function grid(){$('grid').innerHTML=lanes.map(l=>{const r=R(l.n);return`<button data-n="${l.n}" class="${l.n===lane.n?'cur':''} ${mastered(l.n)?'m':r.ok?'s':''}"><b>${l.n+1}</b><span>${l.name}</span></button>`}).join('');
  $('done').textContent=lanes.filter(l=>R(l.n).ok).length}
$('grid').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.n)};
$('play').onclick=play;$('sk').onclick=()=>{rebinding=true;ui();$('sk').blur()};
$('sens').oninput=e=>{S.sens=+e.target.value;save();ui()};$('fov').oninput=e=>{S.fov=+e.target.value;save();ui()};
$('auto').onchange=e=>{S.auto=e.target.checked;save()};$('bob').onchange=e=>{S.bob=e.target.checked;save()};
const V=['לא סומן','כמו במיינקראפט','קל יותר','קשה יותר'];
function report(){return'דוח כיול, אקדמיית הפארקור\n'+lanes.map(l=>{const r=R(l.n);return`${l.n+1}. ${l.name}: ${r.ok}/${r.n} הצלחות, ${V[r.v]}`}).join('\n')}
$('rep').onclick=()=>{$('repT').value=report();$('dlg').showModal()};$('repX').onclick=()=>$('dlg').close();
$('repC').onclick=async()=>{const t=$('repT');try{await navigator.clipboard.writeText(t.value)}catch{t.select();document.execCommand('copy')}$('repC').textContent='הועתק';setTimeout(()=>$('repC').textContent='העתקה',1500)};
/* ---------- frame ---------- */
let fovK=1;
function frame(t){requestAnimationFrame(frame);draw(t)}
function draw(t){
  const W=innerWidth,H=innerHeight;if(rend.domElement.width!==Math.round(W*rend.getPixelRatio())||rend._h!==H){rend._h=H;rend.setPixelRatio(Math.min(devicePixelRatio,2));rend.setSize(W,H);cam.aspect=W/H}
  let a=1;
  if(mode==='play'){const step=slow||demo?100:50;acc+=Math.min(250,t-last);while(acc>=step){tick();acc-=step}a=acc/step}
  edge(Math.min(50,t-last));last=t;
  const r=demo?gh_:me_,q=r.at(a),y=demo?demo.yaw??0:yaw;
  me.g.visible=mode==='menu'||(view>0&&!demo);gh.g.visible=!!demo;
  const sprint=mode==='play'&&!demo&&me_.p.sprint;fovK+=((sprint?1.15:1)-fovK)*.18;cam.fov=demo?60:mode==='menu'?50:Math.min(120,S.fov*fovK);
  blob.visible=false;{let gy=null;for(let b=Math.floor(q.y+.01);b>q.y-7;b--){const lx=q.x+r.l.n*SP,tt=r.l.w.get(Math.floor(lx),b-1,Math.floor(q.z));if(tt){gy=b-1+shapeOf(tt)[0][4];break}}if(gy!==null&&gy<=q.y+.02&&(view>0||demo||mode==='menu')){blob.visible=true;blob.position.set(q.x,gy+.012,q.z)}}
  if(mode==='menu'){pose(me,me_,1,28+Math.sin(t/1500)*8,2);const wide=W>860;cam.position.set(q.x+(wide?.1:-1.6),q.y+2.1,q.z+6.6);cam.lookAt(q.x+(wide?1.9:0),q.y+(wide?.95:-.3),q.z);if(!wide){cam.position.set(q.x-1,q.y+2.2,q.z+7);cam.lookAt(q.x,q.y-.9,q.z)}}
  else if(demo){pose(gh,gh_,a,y,8);cam.position.set(q.x+4.6,q.y+3,q.z-4.2);cam.lookAt(q.x,q.y+.9,q.z+1.6)}
  else{pose(me,me_,a,yaw,pitch);const ya=yaw*Math.PI/180,pi=pitch*Math.PI/180;cam.up.set(0,1,0);
    const ex=q.x,ey=q.y+q.eye,ez=q.z;
    if(view===0){cam.position.set(ex,ey,ez);cam.rotation.set(-pi,Math.PI-ya,0);
      if(S.bob){const f=-q.wd*Math.PI,b=q.bob;cam.translateX(-Math.sin(f)*b*.5);cam.translateY(Math.abs(Math.cos(f)*b));cam.rotateZ(-Math.sin(f)*b*3*Math.PI/180);cam.rotateX(-Math.abs(Math.cos(f-.2)*b)*5*Math.PI/180)}}
    else{const s=view===1?1:-1,cx=-Math.sin(ya)*Math.cos(pi)*s,cy=-Math.sin(pi)*s,cz=Math.cos(ya)*Math.cos(pi)*s;let D=4;
      for(let d=.4;d<4;d+=.1){if(lane.w.get(Math.floor(ex+lane.n*SP-cx*d),Math.floor(ey-cy*d),Math.floor(ez-cz*d))){D=d-.3;break}}
      cam.position.set(ex-cx*D,ey-cy*D,ez-cz*D);cam.lookAt(ex,ey,ez)}}
  cam.updateProjectionMatrix();scene.getObjectByName('sky').position.copy(cam.position);rend.render(scene,cam)}
lanes.forEach(l=>{l.needSprint=l.n>=3&&l.n<=8||l.n===18||l.n>=20&&l.n<=22;l.straight=l.n===18||l.n===21});
respawn();grid();ui();requestAnimationFrame(frame);
window.__g={lanes,me_,gh_,tick,draw,go,down,startDemo,respawn,DEMOS,get S(){return S},set mode(m){mode=m;$('menu').hidden=m!=='menu';ui()},get mode(){return mode},set yaw(v){yaw=v},set view(v){view=v;ui()},get yaw(){return yaw},get lane(){return lane},get demo(){return demo}};
