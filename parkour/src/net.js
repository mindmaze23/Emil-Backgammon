// Playing together. A private room is a random code in the link; there is no list of rooms and no typed text.
// Rare events go through a relay (Supabase Realtime broadcast). Movement goes directly between the browsers when
// they can reach each other, and otherwise through the relay at a low rate.
const URL_='wss://ztlucxhbzboyopytpfnq.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_FJDfR64nwAqTdvV5fq_fiA_lx1HVLFl'; // public browser key, as in bg-journal-config.js
export const MAX=6,NICKS=['קפטן קפיצה','ברק','סופה','טורבו','נינג׳ה','פנתר','קפיץ','רעם','שביט','נמר','קרחון','זיקית','כוכב','רוקט','סנאי','עוף החול','דרקון','לביא','דולפין','גיבור על'];
export const EMOTES=['כל הכבוד!','בוא אחריי','עוד פעם!','כמעט!'];
const AB='abcdefghjkmnpqrstuvwxyz23456789',rand=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>AB[b%AB.length]).join('');
export const newCode=()=>rand(12),validCode=c=>/^[a-z2-9]{12}$/.test(c);
const int=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b?Math.round(v):null;
/* ---- relay ---- */
class Relay{
  constructor(code,on,state){this.t='realtime:parkour-'+code;this.on=on;this.state=state;this.ref=1;this.tries=0;this.open()}
  open(){if(this.dead)return;let s;try{s=this.s=new WebSocket(URL_)}catch{return this.state('failed')}
    const give=setTimeout(()=>s.close(),9000);
    s.onopen=()=>this.raw('phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}},'1');
    s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.event==='phx_reply'&&m.ref==='1'){clearTimeout(give);if(m.payload?.status==='ok'){this.ok=true;this.tries=0;this.state('open')}else s.close()}
      else if(m.event==='broadcast'&&m.topic===this.t)this.on(m.payload?.payload);else if(m.event==='phx_error')s.close()};
    s.onclose=()=>{clearTimeout(give);clearInterval(this.hb);this.ok=false;if(this.dead)return;if(++this.tries>6)return this.state('failed');this.state('retry');setTimeout(()=>this.open(),800*this.tries)};
    clearInterval(this.hb);this.hb=setInterval(()=>s.readyState===1&&s.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++this.ref)})),25000)}
  raw(event,payload,ref){if(this.s?.readyState===1)this.s.send(JSON.stringify({topic:this.t,event,payload,ref:ref||String(++this.ref),join_ref:'1'}))}
  send(m){if(this.ok)this.raw('broadcast',{type:'broadcast',event:'m',payload:m})}
  close(){this.dead=true;clearInterval(this.hb);this.s?.close()}
}
// test double: other tabs of the same browser
class LocalRelay{constructor(code,on,state){this.c=new BroadcastChannel('parkour-'+code);this.c.onmessage=e=>on(e.data);setTimeout(()=>{this.ok=true;state('open')},50)}send(m){this.c.postMessage(m)}close(){this.c.close()}}
/* ---- room ---- */
export class Room{
  // me: {n: nickname index, c: look index} ; h: {change(), state(s), race(m,peer), fin(m,peer), emote(e,peer), full()} ; places: allowed place ids
  constructor(code,me,places,h){Object.assign(this,{code,me,h,places,id:rand(8),peers:new Map,tick:0,buf:[],place:'free',prog:0,rid:'',last:null});
    const M=new Date().toISOString().slice(0,7);try{this.q=JSON.parse(localStorage.getItem('emil-parkour-relay'))}catch{}if(this.q?.m!==M)this.q={m:M,n:0};
    this.state='wait';this.relay=new(globalThis.__localRelay?LocalRelay:Relay)(code,m=>this.recv(m,false),s=>{if(this.gone)return;this.state=s;if(s==='open')this.hello(1);h.state(s)});
    this.timer=setInterval(()=>this.beat(),3000);this.n=0}
  leave(){this.gone=true;this.ev({k:'bye'});clearInterval(this.timer);for(const p of this.peers.values())p.pc?.close();this.peers.clear();setTimeout(()=>this.relay.close(),150)}
  ev(m){if(this.gone&&m.k!=='bye'||this.said)return;if(m.k==='bye')this.said=1;m.i=this.id;this.relay.send(m)}
  hello(ask){this.ev({k:'hi',n:this.me.n,c:this.me.c,ask:ask?1:0,x:this.place})}
  look(me){this.me=me;this.hello(0)}
  beat(){if(++this.n%4===0)this.hello(0);const now=performance.now();for(const p of[...this.peers.values()]){if(now-p.seen>40000)this.drop(p);
      else if(p.pc&&!p.dc&&now-p.try>9000&&p.tries<3&&this.id<p.id)this.offer(p)}}
  drop(p){p.pc?.close();this.peers.delete(p.id);this.h.change(p,'left')}
  recv(m,direct){if(this.gone||!m||typeof m!=='object'||typeof m.i!=='string'||!/^[a-z2-9]{8}$/.test(m.i)||m.i===this.id)return;if(m.to&&m.to!==this.id)return;
    if(!direct)this.q.n++;let p=this.peers.get(m.i);
    if(m.k==='full'){if(!this.peers.size)this.h.full();return}
    if(m.k==='bye'){if(p)this.drop(p);return}
    if(m.k==='hi'){const n=int(m.n,0,NICKS.length-1)??0,c=int(m.c,0,7)??0,fresh=!p;
      if(fresh){if(this.peers.size>=MAX-1){if(m.ask)this.ev({k:'full',to:m.i});return}p={id:m.i,s:[],t:null,at:null,x:'free',g:0,rid:'',tries:0};this.peers.set(m.i,p)}
      p.seen=performance.now();const ch=p.n!==n||p.c!==c;p.n=n;p.c=c;if(this.places.has(m.x))p.x=m.x;
      if(m.ask||fresh)this.hello(0);if(fresh&&this.id<p.id)this.offer(p);if(fresh||ch)this.h.change(p,fresh?'joined':'look');return}
    if(!p)return;p.seen=performance.now();
    if(m.k==='sig')this.signal(p,m.d);
    else if(m.k==='d')this.data(p,m,direct);
    else if(m.k==='race'&&this.places.has(m.c)&&/^[a-z2-9]{6}$/.test(m.r)&&int(m.in,0,20000)!==null)this.h.race(m,p);
    else if(m.k==='fin'&&int(m.t,1,72000)!==null){p.fin={r:String(m.r).slice(0,6),t:m.t};this.h.fin(m,p)}
    else if(m.k==='emo'&&int(m.e,0,EMOTES.length-1)!==null){const now=performance.now();if(now-(p.et||0)>700){p.et=now;this.h.emote(m.e,p)}}}
  /* movement: 20 samples a second, sent in small packets */
  sample(p,yaw,pitch,extra){const s=[Math.round(p.x*50),Math.round(p.y*50),Math.round(p.z*50),Math.round(((yaw%360)+360)%360),Math.round(pitch),(p.sneak?1:0)|(p.ground?0:2)];
    this.tick++;const ch=extra.x!==this.place||extra.g!==this.prog||extra.r!==this.rid;this.place=extra.x;this.prog=extra.g;this.rid=extra.r;if(!this.peers.size)return;
    const still=this.last&&s.every((v,i)=>v===this.last[i])&&!ch;this.last=s;this.still=still?(this.still||0)+1:0;
    this.buf.push(s);if(this.buf.length>10)this.buf.shift();
    const pk=n=>({k:'d',i:this.id,t:this.tick,s:this.buf.slice(-n),x:this.place,g:this.prog,r:this.rid});
    const slow=this.still>10;if(this.tick%(slow?20:2)===0){const j=JSON.stringify(pk(4));for(const p of this.peers.values())if(p.dc?.readyState==='open'&&p.dc.bufferedAmount<20000)p.dc.send(j)}
    if(this.tick%(slow?60:8)===0&&this.q.n<250000&&[...this.peers.values()].some(p=>p.dc?.readyState!=='open')){this.relay.send(pk(10));this.q.n++;if(this.tick%160===0)try{localStorage.setItem('emil-parkour-relay',JSON.stringify(this.q))}catch{}}}
  data(p,m,direct){const t=int(m.t,1,1e9);if(t===null||!Array.isArray(m.s)||m.s.length>10)return;p.direct=direct;
    m.s.forEach((s,k)=>{const tt=t-m.s.length+1+k;if(tt<=(p.t??-1)||!Array.isArray(s)||s.length!==6||s.some(v=>!Number.isFinite(v)||Math.abs(v)>40000))return;p.s.push([tt,...s])});
    if(p.t!==null&&t<p.t-200){p.s=[];p.t=null;p.at=null}p.t=Math.max(p.t??0,t);if(p.s.length>80)p.s.splice(0,p.s.length-80);
    const was=p.x+p.g+p.rid;if(this.places.has(m.x))p.x=m.x;p.g=int(m.g,0,99999)??0;p.rid=typeof m.r==='string'?m.r.slice(0,6):'';if(was!==p.x+p.g+p.rid)this.h.change(p,'place')}
  // where to draw a friend now: a little in the past, so that there is always a next sample to move towards
  view(p,dt){if(!p.s.length)return null;const want=p.t-(p.direct?4:13);if(p.at===null||Math.abs(want-p.at)>40)p.at=want;p.at+=dt/50;p.at+=(want-p.at)*Math.min(1,dt/900);
    while(p.s.length>2&&p.s[1][0]<=p.at)p.s.shift();const a=p.s[0],b=p.s[1]||a,f=b===a?0:Math.max(0,Math.min(1,(p.at-a[0])/(b[0]-a[0])));
    const d=Math.hypot(b[1]-a[1],b[3]-a[3])/50/Math.max(1,b[0]-a[0]),jump=Math.hypot(b[1]-a[1],b[2]-a[2],b[3]-a[3])>200,m=i=>jump?(f<1?a[i]:b[i]):a[i]+(b[i]-a[i])*f,dy=((b[4]-a[4]+540)%360)-180;
    p.sa=(p.sa||0)+(Math.min(1,jump?0:d*4)-(p.sa||0))*Math.min(1,dt/90);p.sw=(p.sw||0)+p.sa*dt/50;
    return{x:m(1)/50,y:m(2)/50,z:m(3)/50,yaw:a[4]+dy*f,pitch:m(5),sneak:!!(b[6]&1),air:!!(b[6]&2),sw:p.sw,sa:p.sa}}
  /* direct connections; the side with the smaller id calls */
  make(p){p.pc?.close();p.dc=null;p.try=performance.now();let pc;try{pc=p.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})}catch{return null}
    const use=c=>{c.onopen=()=>{if(p.pc===pc)p.dc=c};c.onclose=()=>{if(p.dc===c)p.dc=null};c.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>4000)return;let m;try{m=JSON.parse(e.data)}catch{return}if(m?.k==='d'&&m.i===p.id)this.recv(m,true)}};
    pc.ondatachannel=e=>use(e.channel);pc.use=use;return pc}
  async gathered(pc){if(pc.iceGatheringState!=='complete')await new Promise(r=>{const t=setTimeout(r,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});return{type:pc.localDescription.type,sdp:pc.localDescription.sdp}}
  async offer(p){if(globalThis.__noDirect)return;p.tries++;const pc=this.make(p);if(!pc)return;try{pc.use(pc.createDataChannel('m',{ordered:false,maxRetransmits:0}));await pc.setLocalDescription(await pc.createOffer());this.ev({k:'sig',to:p.id,d:await this.gathered(pc)})}catch{}}
  async signal(p,d){if(globalThis.__noDirect||!d||typeof d.sdp!=='string'||d.sdp.length>12000)return;try{
      if(d.type==='offer'&&p.id<this.id){const pc=this.make(p);if(!pc)return;await pc.setRemoteDescription({type:'offer',sdp:d.sdp});await pc.setLocalDescription(await pc.createAnswer());this.ev({k:'sig',to:p.id,d:await this.gathered(pc)})}
      else if(d.type==='answer'&&p.pc?.signalingState==='have-local-offer')await p.pc.setRemoteDescription({type:'answer',sdp:d.sdp})}catch{}}
}
