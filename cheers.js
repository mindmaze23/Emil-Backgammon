(()=>{
const $=id=>document.getElementById(id),{Room,Relay,hitMeter,facing,qr,rand,validCode}=Cheers;
const joining=validCode(location.hash.slice(1));
const code=joining?location.hash.slice(1):rand(12),store='emil.cheers.'+code;
let saved=null;try{saved=JSON.parse(sessionStorage.getItem(store))}catch{}
let room=null,relay=null,online=false,together=false,full=false,motion=false,flash='';
const keep=()=>{try{sessionStorage.setItem(store,JSON.stringify(room.save()))}catch{}};

/* ---- water and fish movement (drawn by cheers/scene.js) ---- */
const cv=$('glass');let W=0,H=0,G={},view=null,scale=1;
const COLS=48,wave=new Float32Array(COLS),vel=new Float32Array(COLS);let tilt=0,tiltTo=0,time=0,ring=0;
const drops=[],bubbles=[],fish={on:false,mode:'swim',wet:true,x:0,y:0,vx:0,vy:0,tx:0,ty:0,next:0,dir:1,face:1,rot:0,t:0};
function size(){
 W=innerWidth;H=innerHeight;const half=Math.min(W/2,H*.36);G={cx:W/2,half,bot:H,level:H*.2,s:Math.min(half*1.24,H*.42)};view?.size(W,H,scale);
 if(fish.mode==='swim'){fish.x=G.cx;fish.y=H*.52;aim()}
}
function surface(x){const k=Math.max(0,Math.min(COLS-1.001,(x-(G.cx-G.half))/(2*G.half)*(COLS-1))),i=k|0;return G.level+(x-G.cx)*tilt+wave[i]+(wave[i+1]-wave[i])*(k-i)}
function splash(x,power){
 const c=(x-(G.cx-G.half))/(2*G.half)*(COLS-1);for(let i=0;i<COLS;i++)vel[i]+=power*(11*Math.exp(-((i-c)**2)/9)-5*Math.exp(-((i-c)**2)/50))*34;
 for(let i=0;i<power*60;i++){const q=Math.random();drops.push({x:x+(Math.random()-.5)*G.s*.45,y:surface(x)-4,vx:(Math.random()-.5)*520*(.4+q),vy:-(180+Math.random()*640)*Math.sqrt(power),r:1.5+(1-q)*(1-q)*7,kind:0,stick:Math.random()<.4,life:3+Math.random()*4})}
 for(let i=0;i<power*26;i++)bubbles.push({x:x+(Math.random()-.5)*G.s*.5,y:surface(x)+10+Math.random()*H*.26*power,r:1+Math.random()**3*7,kind:2,w:Math.random()*7});
}
function aim(x,y){const r=G.half-G.s*.52;fish.tx=x??G.cx+(Math.random()<.5?-1:1)*r*(.35+Math.random()*.65);fish.ty=y??H*(.38+Math.random()*.42);fish.next=time+1.6+Math.random()*3}
function leap(high){if(!fish.on)return;fish.mode='out';fish.high=high;fish.t=0;fish.sx=fish.x;fish.sy=fish.y;fish.wet=true}
function drop(){fish.on=true;fish.mode='in';fish.t=0;fish.x=G.cx+(Math.random()-.5)*G.half*.3;fish.y=-G.s*.7;fish.vy=H*.3;fish.vx=0;fish.wet=false;fish.dir=Math.random()<.5?-1:1;fish.face=fish.dir}
function step(dt){
 time+=dt;ring=Math.max(0,ring-dt*2.2);tilt+=(tiltTo-tilt)*Math.min(1,dt*5);
 const sub=4,h=dt/sub;
 for(let n=0;n<sub;n++){let sum=0;for(let i=0;i<COLS;i++){const l=wave[i?i-1:0],r=wave[i<COLS-1?i+1:i];vel[i]+=((l+r-2*wave[i])*2600-wave[i]*30)*h;vel[i]*=1-2.1*h}for(let i=0;i<COLS;i++){wave[i]=Math.max(-H*.07,Math.min(H*.07,wave[i]+vel[i]*h));sum+=wave[i]}sum/=COLS;for(let i=0;i<COLS;i++)wave[i]-=sum*.05}
 for(let i=drops.length;i--;){const d=drops[i];
  if(d.kind===1){d.life-=dt;d.y+=d.run*dt;if(d.r>4)d.run+=dt*7;if(d.life<0)d.r-=dt*5;if(d.r<.8||d.y>surface(d.x)-6)drops.splice(i,1);continue}
  d.vy+=1700*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;
  if(d.stick&&d.vy>0&&d.y>12&&d.y<surface(d.x)-30&&Math.random()<dt*7){d.kind=1;d.r*=1.15;d.run=d.r>4?9:0;continue}
  const inside=Math.abs(d.x-G.cx)<G.half;if(d.y>H||(!inside&&W/2-G.half<2)||(inside&&d.vy>0&&d.y>surface(d.x))){if(inside&&d.vy>0){const k=Math.round((d.x-G.cx+G.half)/(2*G.half)*(COLS-1));if(vel[k]!==undefined)vel[k]+=d.r*7}drops.splice(i,1)}
 }
 if(bubbles.length<9&&Math.random()<dt*1.1)bubbles.push({x:G.cx+(Math.random()-.5)*G.half*1.7,y:H*.95,r:1+Math.random()*2.4,kind:2,w:Math.random()*7});
 if(fish.on&&fish.mode==='swim'&&Math.random()<dt*.35)bubbles.push({x:fish.x+Math.cos((1-fish.face)*1.57)*G.s*.38,y:fish.y,r:1.5+Math.random()*2.5,kind:2,w:0});
 for(let i=bubbles.length;i--;){const b=bubbles[i];b.y-=(34+b.r*19)*dt;b.x+=Math.sin(time*5+b.w)*b.r*4*dt;if(b.y<surface(b.x)+4)bubbles.splice(i,1)}
 const f=fish;if(!f.on)return;f.t+=dt;
 if(f.mode==='swim'){
  if(time>f.next)aim();
  // short tail strokes and glides, not a constant speed
  const dx=f.tx-f.x,dy=f.ty-f.y,kick=.55+.75*Math.max(0,Math.sin(time*1.9));f.vx+=(dx*1.5*kick-f.vx*1.25)*dt;f.vy+=(dy*1.1*kick-f.vy*1.6)*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;
  if(Math.abs(dx)>12&&Math.abs(f.vx)>7)f.dir=Math.sign(f.vx);f.rot+=(Math.max(-.45,Math.min(.45,f.vy/190))-f.rot)*dt*3;
  const lim=G.half-G.s*.46;f.x=Math.max(G.cx-lim,Math.min(G.cx+lim,f.x));f.y=Math.max(surface(f.x)+G.half*.105+G.s*.3,Math.min(H*.955-G.s*.26,f.y));
 }else if(f.mode==='out'){
  const k=f.t/.55;f.y=f.sy+(k<.2?k/.2*18:18-(f.sy+G.s*.8+18)*((k-.2)/.8)**1.5);f.x=f.sx+(G.cx-f.sx)*Math.min(1,k);f.rot+=(-1.45-f.rot)*Math.min(1,dt*18);
  if(f.wet&&f.y-G.s*.3<surface(f.x)){f.wet=false;splash(f.x,1);plop(.7)}
  if(k>=1){f.on=false;f.mode='swim';f.rot=0;f.vx=f.vy=0}
 }else{
  f.vy+=(f.wet?-H*3:H*2.4)*dt;f.y+=f.vy*dt;f.rot=f.wet?f.rot*(1-dt*2.6):1.2;
  if(!f.wet&&f.y+G.s*.3>surface(f.x)){f.wet=true;splash(f.x,1.35);plop(1)}
  if(f.wet&&(f.vy<30||f.y>H*.8)){f.mode='swim';f.vx=f.dir*70;f.vy=20;aim()}
 }
 f.face+=(f.dir-f.face)*Math.min(1,dt*4.5);
}
let prev=0,slow=0,all=[];
function frame(t){
 const real=(t-prev)/1000||0,dt=Math.min(.033,real);prev=t;step(dt);all=drops.concat(bubbles);
 view.render({G,fish,level:G.level,tilt,time,ring,wave,drops:all,dt});
 // a weak phone gets a softer picture instead of a slow one
 if(real<.3){slow+=real>.028?1:-1;slow=Math.max(0,slow);if(slow>50&&scale>.5){scale-=.17;slow=0;view.size(W,H,scale)}}
 requestAnimationFrame(frame);
}
try{view=CheersScene.create(cv)}catch(e){console.error(e);$('intro').textContent='הטלפון הזה לא מצליח להציג את המשחק. כדאי לעדכן את הדפדפן.'}
addEventListener('resize',size);size();fish.on=!joining;if(view)requestAnimationFrame(frame);
// a tap calls the fish; a quick swipe up throws it the way the phone points
let down=null;
cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:e.timeStamp};if(fish.mode==='swim'&&e.clientY>surface(e.clientX))aim(e.clientX,e.clientY)});
addEventListener('pointerup',e=>{if(!down||!room)return;const dy=down.y-e.clientY,dt=Math.max(1,e.timeStamp-down.t);if(dy>60&&dy>Math.abs(e.clientX-down.x)&&dy/dt>.3&&fish.mode==='swim'&&fish.on)room.throwFish();down=null});
addEventListener('pointercancel',()=>down=null);

/* ---- sound: glass partials, and noise with bubbles for water ---- */
let ac=null,noise=null;
function tone(freq,at,len,vol,to){const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+at;o.frequency.setValueAtTime(freq,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.003);v.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+len)}
function hiss(at,len,vol,from,to){
 if(!noise){noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain(),t=ac.currentTime+at;s.buffer=noise;b.type='bandpass';b.Q.value=.8;b.frequency.setValueAtTime(from,t);b.frequency.exponentialRampToValueAtTime(to,t+len);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(v).connect(ac.destination);s.start(t,Math.random()*.3);s.stop(t+len);
}
function clink(){
 ring=1;for(let i=0;i<COLS;i++)vel[i]+=Math.sin(i*.9)*150;try{navigator.vibrate?.(60)}catch{}
 if(!ac)return;hiss(0,.025,.3,6000,4000);for(const[f,v,l]of[[1480,.1,1.1],[2217,.16,1.5],[2229,.1,1.4],[3790,.09,.9],[5630,.06,.55],[7840,.035,.3]])tone(f*(1+(Math.random()-.5)*.012),0,l,v);
}
function whoosh(){if(ac)hiss(0,.55,.16,500,2400)}
function plop(p){if(!ac)return;hiss(0,.5,.5*p,900,2600);hiss(.05,.9,.16*p,3200,1200);tone(170,0,.13,.5*p,420);for(let i=0;i<9;i++){const f=380+Math.random()*900;tone(f,.09+Math.random()*.6,.04+Math.random()*.06,.09*p,f*1.7)}}

/* ---- words on screen ---- */
function show(){
 const alone=!together;
 $('invite').hidden=!room||!alone||joining||full;
 $('tap').hidden=!room||alone;
 const many=(n,one,more)=>n?[n===1?one:n+' '+more]:[],score=room?[...many(room.n,'לחיים אחד','לחיים'),...many(room.c,'תפיסה אחת','תפיסות')].join(' · '):'';
 $('count').hidden=!score;$('count').textContent=score;
 const ready=room&&room.off!==null,sense=room&&room.dir!==null;
 $('aim').hidden=alone||!sense||!!room?.flight;$('aim').textContent=ready?'כיוון מחדש':'מצב זריקה';$('aim').classList.toggle('small',!!ready);
 $('radar').hidden=alone||!ready;
 $('say').textContent=!room?'':full&&alone?'כבר יש שניים בחדר הזה.':!online?'מתחברים…':alone?(joining?'מחכים לכוס השנייה…':''):flash||(room.flight?'הדג באוויר…':room.coming?'הדג בדרך! פונים אל החבר':room.myAim?'מחכים שגם החבר ילחץ…':room.theirAim?'החבר מוכן. מכוונים אליו את גב הטלפון ולוחצים':ready?(room.mineNow?'מכוונים אל החבר ומחליקים למעלה':'פונים אל החבר כדי לתפוס'):room.mineNow?'הדג אצלכם. משיקים!':'הדג בכוס השנייה. משיקים!');
}
let flashTimer;function tell(text){flash=text;show();clearTimeout(flashTimer);flashTimer=setTimeout(()=>{flash='';show()},2200)}

/* ---- where the friend is: a mark that slides along the top, in line when it is in the middle ---- */
function radar(){
 const e=room?.error(room.coming?.h);if(e===null||e===undefined||$('radar').hidden)return;
 const on=Math.abs(e)<=Cheers.TOL,x=Math.max(-1,Math.min(1,-e/70));
 $('radar').classList.toggle('on',on);$('mark').style.transform=`translateX(${x*($('radar').clientWidth/2-26)}px)`;
 $('mark').textContent=Math.abs(e)>70?(e>0?'◀':'▶'):room.coming?'🐟':'🙋';
}

/* ---- phone movement ---- */
function listen(){
 const hit=hitMeter();
 addEventListener('devicemotion',e=>{
  const a=e.accelerationIncludingGravity,pure=e.acceleration;
  if(a&&Number.isFinite(a.x)&&Number.isFinite(a.y)){motion=true;
   // iOS and Android report opposite signs; the ratio is the same, and lying flat levels the water
   const land=(screen.orientation?.angle??window.orientation??0)%180!==0;
   const upright=land?0:Math.min(1,Math.abs(a.y)/4);tiltTo=Math.max(-.45,Math.min(.45,a.x/(Math.abs(a.y)<.5?.5*Math.sign(a.y||1):a.y)))*upright}
  const s=hit(Number.isFinite(pure?.x)?pure:a);
  if(s>=Cheers.LOW)room.bump(s);
 });
}
function watch(){
 let had=false;
 addEventListener('deviceorientation',e=>{
  const h=facing(e.alpha,e.beta,e.gamma,screen.orientation?.angle??window.orientation??0);if(h===null)return;
  room.face(h);if(!had){had=true;show()}
 });
 const loop=()=>{radar();requestAnimationFrame(loop)};loop();
}
let lock;async function awake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}

/* ---- start ---- */
const link=location.href.split(/[?#]/)[0]+'#'+code;
$('intro').textContent=joining?'הזמינו אתכם להשיק. כשמשיקים טלפונים, הדג קופץ אליכם.':'כל טלפון הוא כוס מים, ובאחת מהן יש דג. משיקים, והוא קופץ לכוס השנייה.';
$('go').textContent=joining?'מצטרפים':'מתחילים';
$('go').onclick=async()=>{
 $('go').disabled=true;
 try{ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
 // must be asked from a tap on iPhone; without it the button on screen still works
 await Promise.allSettled([window.DeviceMotionEvent,window.DeviceOrientationEvent].map(async E=>E?.requestPermission?.()));
 awake();history.replaceState(null,'','#'+code);
 let on=()=>{};const state=ok=>{online=ok;if(ok)room?.hi();show()};
 relay=window.__relay?window.__relay(code,m=>on(m),state):new Relay(BG_JOURNAL_CONFIG,code,m=>on(m),state);
 room=new Room(relay,{
  peer(yes){together=yes;if(yes)full=false;else tell('');keep();show()},
  leap(){clink();leap();keep();tell('לחיים!')},
  aim(){show();if(room.off!==null)tell('מכוונים! עכשיו אפשר לזרוק')},
  thrown(){whoosh();leap(true);show()},
  incoming(){whoosh();try{navigator.vibrate?.([40,60,40])}catch{}show()},
  landed(){ring=1;keep();tell('בול! נפל לחבר בכוס')},
  miss(side,back){const where=side>0?'הדג עף ימינה מהחבר':side<0?'הדג עף שמאלה מהחבר':'הדג לא הגיע';
   if(back){fish.on=false;fish.mode='swim';drop();tell(where+' וחזר אליכם')}else tell('פספוס! הדג חזר לזורק')},
  arrive(n,why){keep();if(why==='catch'){drop();ring=1;tell('תפסתם!')}else if(why==='clink'){clink();setTimeout(drop,260);tell('לחיים! הדג אצלכם')}else if(!fish.on){drop();show()}},
  gone(){if(fish.mode==='out')return;fish.on=false;fish.mode='swim';keep();show()},
  full(){full=true;show()}
 },{host:!joining,saved});
 on=m=>{room.recv(m);keep()};fish.on=room.mineNow;keep();
 listen();watch();setInterval(()=>room.tick(),120);room.hi();
 $('start').hidden=true;show();
};
document.querySelectorAll('.helpOpen').forEach(b=>b.onclick=()=>{$('help').showModal();$('help').scrollTop=0});
$('helpClose').onclick=()=>$('help').close();
$('help').onclick=e=>{if(e.target===$('help'))$('help').close()};
$('tap').onclick=()=>room.bump(Cheers.HIGH+1);
$('aim').onclick=()=>{if(room.off!==null){room.unaim(true);tell('מכוונים אל החבר את גב הטלפון ולוחצים שוב')}else if(!room.aim())tell('הטלפון לא נותן כיוון');show()};
const text='לחיים! פותחים, משיקים טלפונים, והדג קופץ אליכם';
$('share').onclick=async()=>{if(navigator.share)try{await navigator.share({title:'לחיים!',text,url:link});return}catch(e){if(e.name==='AbortError')return}open('https://wa.me/?text='+encodeURIComponent(text+'\n'+link),'_blank','noopener')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('copy').textContent='הלינק הועתק'}catch{prompt('הלינק:',link)}setTimeout(()=>$('copy').textContent='העתקת לינק',2000)};
{const m=qr(link),c=$('qr');if(m){const k=6,q=4;c.width=c.height=(m.length+q*2)*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.width);x.fillStyle='#000';m.forEach((r,i)=>r.forEach((b,j)=>b&&x.fillRect((j+q)*k,(i+q)*k,k,k)))}else c.hidden=true}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;ac?.resume();if(room){room.unaim(true);awake();relay.wake?.();room.hi()}});
addEventListener('pagehide',()=>{if(room){keep();room.leave()}});
addEventListener('pageshow',e=>{if(e.persisted&&room){relay.wake?.();room.hi()}});
addEventListener('hashchange',()=>location.reload());
// for tests
window.__cheers={fish,get room(){return room},get tilt(){return tiltTo}};
})();
