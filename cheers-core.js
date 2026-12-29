// "Cheers": two phones, two glasses of water, one fish. A clink of both phones moves the fish across.
// A private room is a random code in the link. Only bumps and the fish's place are sent: no names, no text.
(root=>{
const AB='abcdefghjkmnpqrstuvwxyz23456789';
const rand=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>AB[b%AB.length]).join('');
const validCode=c=>/^[a-z2-9]{12}$/.test(c),validId=c=>/^[a-z2-9]{8}$/.test(c);
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<1e7;
// A clink needs a bump on both sides within WINDOW, at least one of them strong.
const LOW=4,HIGH=8,WINDOW=1000,COOL=1300,STALE=15000;

/* The room. The side that holds the fish decides when it jumps. Every move raises v, and the highest v wins,
   so after a lost message or a reload both sides still agree on one fish.
   relay: {send(m)}; h: {peer(on), leap(n), arrive(n,why), gone(), full()}; saved: earlier state of this tab */
class Room{
 constructor(relay,h,{host=false,saved=null,now=()=>Date.now()}={}){
  this.relay=relay;this.h=h;this.now=now;this.id=validId(saved?.id)?saved.id:rand(8);
  this.v=saved?.v||(host?1:0);this.holder=saved?.holder||(host?this.id:null);this.n=saved?.n||0;
  this.peer=null;this.mine=this.theirs=null;this.cool=0;this.pending=null;this.lastTick=now();this.lastHi=0;
 }
 get mineNow(){return this.holder===this.id}
 save(){return {id:this.id,v:this.v,holder:this.holder,n:this.n}}
 send(k,x={}){this.relay.send({k,i:this.id,to:this.peer?.id||null,...x})}
 state(){return {v:this.v,f:this.holder,n:this.n}}
 hi(){this.lastHi=this.now();this.send('hi',this.state())}
 // call about twice a second
 tick(){
  const t=this.now();
  // the phone slept or the page was in the background: give the other side time to answer again
  if(t-this.lastTick>5000&&this.peer)this.peer.seen=t;
  this.lastTick=t;
  if(this.peer&&t-this.peer.seen>STALE)this.drop();
  if(this.pending&&t-this.pending>600){this.pending=t;this.send('fish',this.state())}
  if(t-this.lastHi>3000)this.hi();
 }
 drop(){this.peer=null;this.pending=null;this.mine=this.theirs=null;this.h.peer(false);
  if(this.holder&&!this.mineNow){this.v++;this.holder=this.id;this.h.arrive(this.n,'back')}}
 leave(){this.send('bye')}
 adopt(m){
  if(!count(m.v)||!count(m.n)||!(m.f===this.id||m.f===this.peer.id))return;
  if(m.v<this.v||(m.v===this.v&&!(this.holder&&m.f<this.holder)))return;
  const had=this.mineNow;this.v=m.v;this.holder=m.f;this.n=Math.max(this.n,m.n);this.pending=null;
  if(this.mineNow&&!had){this.cool=this.now()+COOL;this.mine=this.theirs=null;this.h.arrive(this.n,'clink')}
  else if(had&&!this.mineNow)this.h.gone();
 }
 recv(m){
  if(!m||typeof m!=='object'||!validId(m.i)||m.i===this.id||(m.to&&m.to!==this.id))return;
  const t=this.now(),known=this.peer?.id===m.i;
  if(m.k==='hi'){
   if(this.peer&&!known){if(!m.to)this.relay.send({k:'full',i:this.id,to:m.i});return}
   if(!known){this.peer={id:m.i,seen:t};
    // the fish was with someone who is no longer here, or with nobody yet
    if(this.holder&&!this.mineNow&&this.holder!==m.i){this.v++;this.holder=this.id;this.h.arrive(this.n,'back')}
    else if(!this.holder&&!m.f&&this.id<m.i){this.v=1;this.holder=this.id;this.h.arrive(0,'back')}
    this.h.peer(true)}
   this.peer.seen=t;this.adopt(m);
   if(this.pending&&m.v>=this.v)this.pending=null;
   if(!known||!m.to||m.v<this.v)this.hi();
   return;
  }
  if(m.k==='full'){if(!this.peer)this.h.full();return}
  if(!known||!m.to)return;
  this.peer.seen=t;
  if(m.k==='bye')this.drop();
  else if(m.k==='bump'){if(Number.isFinite(m.s)&&m.s>=LOW){this.theirs={t,s:Math.min(m.s,50)};this.clink()}}
  else if(m.k==='fish'){this.adopt(m);this.send('ok',{v:this.v})}
  else if(m.k==='ok'){if(m.v===this.v)this.pending=null}
 }
 bump(s){
  const t=this.now();if(s<LOW||t<this.cool)return;
  if(this.mine&&t-this.mine.t<150&&s<=this.mine.s)return;
  this.mine={t,s};if(this.peer){this.send('bump',{s:Math.round(s*10)/10});this.clink()}
 }
 clink(){
  const {mine:a,theirs:b}=this,t=this.now();
  if(!this.mineNow||!this.peer||t<this.cool||!a||!b||Math.abs(a.t-b.t)>WINDOW||t-Math.min(a.t,b.t)>WINDOW||Math.max(a.s,b.s)<HIGH)return;
  this.v++;this.n++;this.holder=this.peer.id;this.cool=t+COOL;this.mine=this.theirs=null;this.pending=t;
  this.send('fish',this.state());this.h.leap(this.n);
 }
}

/* Supabase Realtime broadcast, the same channel the parkour rooms use. Keeps retrying while the page is open. */
class Relay{
 constructor(config,code,on,state){this.t='realtime:cheers-'+code;this.on=on;this.state=state;this.ref=1;this.tries=0;
  this.url=config.url.replace(/^http/,'ws')+'/realtime/v1/websocket?vsn=1.0.0&apikey='+config.publishableKey;this.open()}
 open(){
  if(this.dead)return;clearTimeout(this.again);let s;
  try{s=this.s=new WebSocket(this.url)}catch{return this.retry()}
  const give=setTimeout(()=>s.close(),9000);
  s.onopen=()=>this.raw('phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}},'1');
  s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.event==='phx_reply'&&m.ref==='1'){clearTimeout(give);if(m.payload?.status==='ok'){this.ok=true;this.tries=0;this.state(true)}else s.close()}
   else if(m.event==='broadcast'&&m.topic===this.t)this.on(m.payload?.payload);
   else if(m.event==='phx_error'||m.event==='phx_close')s.close()};
  s.onclose=()=>{clearTimeout(give);if(this.s!==s)return;clearInterval(this.hb);this.ok=false;if(!this.dead){this.state(false);this.retry()}};
  clearInterval(this.hb);this.hb=setInterval(()=>s.readyState===1&&s.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++this.ref)})),25000);
 }
 retry(){this.again=setTimeout(()=>this.open(),Math.min(8000,700*++this.tries))}
 wake(){if(!this.ok&&this.s?.readyState!==0){this.tries=0;this.open()}}
 raw(event,payload,ref){if(this.s?.readyState===1)this.s.send(JSON.stringify({topic:this.t,event,payload,ref:ref||String(++this.ref),join_ref:'1'}))}
 send(m){if(this.ok)this.raw('broadcast',{type:'broadcast',event:'m',payload:m})}
}

/* How hard a motion sample hits: a collision is a jump between neighbouring samples, an air "cheers" is a strong jerk. */
function hitMeter(){
 let last=null,slow=null;
 return a=>{
  if(![a?.x,a?.y,a?.z].every(Number.isFinite))return 0;
  const v=[a.x,a.y,a.z];if(!last){last=v;slow=v;return 0}
  const d=Math.hypot(...v.map((q,i)=>q-last[i])),far=Math.hypot(...v.map((q,i)=>q-slow[i]));
  last=v;slow=slow.map((q,i)=>q+(v[i]-q)*.08);
  return Math.max(d,far*.6);
 };
}

/* QR code, version 5-L (up to 106 bytes), mask 0. Returns rows of booleans. */
function qr(text){
 const data=[...new TextEncoder().encode(text)],N=37;if(data.length>106)return null;
 const bits=[];const put=(v,n)=>{while(n--)bits.push(v>>n&1)};
 put(4,4);put(data.length,8);data.forEach(b=>put(b,8));put(0,Math.min(4,864-bits.length));while(bits.length%8)bits.push(0);
 const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));
 for(let p=0;cw.length<108;p++)cw.push(p%2?17:236);
 const mul=(a,b)=>{let r=0;for(;b;b>>=1){if(b&1)r^=a;a=a<<1^(a&128?285:0)}return r};
 let gen=[1],x=1;for(let i=0;i<26;i++){const g=[...gen,0];gen.forEach((c,j)=>g[j+1]^=mul(c,x));gen=g;x=mul(x,2)}
 const rem=[...cw,...Array(26).fill(0)];for(let i=0;i<108;i++){const f=rem[i];if(f)gen.forEach((c,j)=>rem[i+j]^=mul(c,f))}
 const all=[...cw,...rem.slice(108)],m=Array.from({length:N},()=>Array(N).fill(null));
 const finder=(r,c)=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++)if(m[r+i]?.[c+j]!==undefined){const e=Math.max(Math.abs(i-3),Math.abs(j-3));m[r+i][c+j]=e<2||e===3}};
 finder(0,0);finder(0,N-7);finder(N-7,0);
 for(let i=8;i<N-8;i++)m[6][i]=m[i][6]=i%2===0;
 for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)m[30+i][30+j]=Math.max(Math.abs(i),Math.abs(j))!==1;
 [...'111011111000100'].forEach((b,i)=>{b=b==='1';
  if(i<6)m[8][i]=b;else if(i===6)m[8][7]=b;else if(i===7)m[8][8]=b;else if(i===8)m[7][8]=b;else m[14-i][8]=b;
  if(i<7)m[N-1-i][8]=b;else m[8][N-15+i]=b});
 m[N-8][8]=true;
 let k=0,up=true;
 for(let c=N-1;c>0;c-=2){if(c===6)c--;for(let q=0;q<N;q++){const r=up?N-1-q:q;for(const cc of[c,c-1])if(m[r][cc]===null){const b=k<1072&&all[k>>3]>>(7-k%8)&1;k++;m[r][cc]=!!b!==((r+cc)%2===0)}}up=!up}
 return m;
}
root.Cheers={Room,Relay,hitMeter,qr,rand,validCode,LOW,HIGH};
if(typeof module==='object')module.exports=root.Cheers;
})(globalThis);
