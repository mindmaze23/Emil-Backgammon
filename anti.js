// Losing chess (antichess): captures are compulsory, the king is an ordinary piece, no check and no castling.
// A side with no pieces left, or with no legal move, wins. Same small interface as Chess, for app.js and think.js.
(root=>{
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1',N8=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],DI=[[1,1],[1,-1],[-1,1],[-1,-1]],ST=[[1,0],[-1,0],[0,1],[0,-1]],KQ=[...DI,...ST];
const name=i=>'abcdefgh'[i%8]+(8-(i>>3)),index=s=>'abcdefgh'.indexOf(s[0])+8*(8-s[1]);
class Anti{
 constructor(fen=START){
  const [rows,turn,,ep,half]=fen.split(' ');this.b=Array(64).fill(null);let i=0;
  for(const ch of rows){if(ch==='/')continue;if(ch>='1'&&ch<='8')i+=+ch;else this.b[i++]={type:ch.toLowerCase(),color:ch<'a'?'w':'b'}}
  this.turn=turn;this.ep=!ep||ep==='-'?-1:index(ep);this.half=+half||0;this.past=[];
 }
 get(s){return this.b[index(s)]}
 // legal moves with square numbers
 list(){
  const {b,turn}=this,quiet=[],takes=[],up=turn==='w'?-1:1;
  for(let i=0;i<64;i++){
   const p=b[i];if(!p||p.color!==turn)continue;const x=i%8,y=i>>3;
   const add=(j,cap)=>{const m={from:i,to:j,piece:p.type,captured:cap},into=cap?takes:quiet;
    if(p.type==='p'&&(j<8||j>=56))for(const q of 'qrbnk')into.push({...m,promotion:q});else into.push(m)};
   if(p.type==='p'){
    const f=i+8*up;if(!b[f]){add(f);if(y===(turn==='w'?6:1)&&!b[f+8*up])add(f+8*up)}
    for(const d of[-1,1])if(x+d>=0&&x+d<8){const j=f+d;if(b[j]?.color&&b[j].color!==turn)add(j,b[j].type);else if(j===this.ep)add(j,'p')}
    continue}
   const slide='brq'.includes(p.type);
   for(const [dx,dy] of p.type==='n'?N8:p.type==='b'?DI:p.type==='r'?ST:KQ)for(let u=x+dx,v=y+dy;u>=0&&u<8&&v>=0&&v<8;u+=dx,v+=dy){const j=v*8+u,q=b[j];if(q){if(q.color!==turn)add(j,q.type);break}add(j);if(!slide)break}
  }
  return takes.length?takes:quiet;
 }
 make(m){
  const b=this.b,p=b[m.from],hole=p.type==='p'&&m.to===this.ep&&!b[m.to]&&m.captured?m.to+(p.color==='w'?8:-8):m.to;
  this.past.push({m,p,hole,gone:b[hole],ep:this.ep,half:this.half});
  b[hole]=null;b[m.from]=null;b[m.to]=m.promotion?{type:m.promotion,color:p.color}:p;
  this.ep=p.type==='p'&&Math.abs(m.to-m.from)===16?(m.to+m.from)/2:-1;this.half=p.type==='p'||m.captured?0:this.half+1;this.turn=this.turn==='w'?'b':'w';
 }
 undo(){const u=this.past.pop();if(!u)return null;const b=this.b;b[u.m.to]=null;b[u.m.from]=u.p;b[u.hole]=u.gone;if(u.hole===u.m.to&&!u.gone)b[u.m.to]=null;this.ep=u.ep;this.half=u.half;this.turn=u.p.color;return u.m}
 moves(){return this.list().map(m=>({...m,from:name(m.from),to:name(m.to)}))}
 move(m){const f=index(m.from),t=index(m.to),x=this.list().find(q=>q.from===f&&q.to===t&&q.promotion===m.promotion);if(!x)return null;this.make(x);return x}
 place(){let s='';for(let y=0;y<8;y++){let n=0;for(let x=0;x<8;x++){const p=this.b[y*8+x];if(!p){n++;continue}if(n)s+=n;n=0;s+=p.color==='w'?p.type.toUpperCase():p.type}if(n)s+=n;if(y<7)s+='/'}return s}
 fen(){return this.place()+' '+this.turn+' - '+(this.ep<0?'-':name(this.ep))+' '+this.half+' 1'}
 in_check(){return false}
 in_stalemate(){return false}
 in_draw(){
  if(this.half>=100)return true;
  // one bishop each on opposite colours can never meet
  const left=this.b.flatMap((p,i)=>p?[[p,(i+(i>>3))%2]]:[]);
  if(left.length===2&&left.every(([p])=>p.type==='b')&&left[0][0].color!==left[1][0].color&&left[0][1]!==left[1][1])return true;
  if(this.half<8)return false;
  const key=()=>this.place()+this.turn+this.ep,now=key(),back=[];let copies=1;
  for(let n=this.half;n>0&&this.past.length;n--){back.push(this.undo());if(key()===now)copies++}
  while(back.length)this.make(back.pop());
  return copies>=3;
 }
}
const worth={p:100,n:190,b:210,r:290,q:310,k:130};
function searchAnti(game,level){
 const until=performance.now()+[0,1,30,55,90,150,300,550,900,1500,2600][level],cap=[0,60,300,900,2500,7000,2e4,6e4,15e4,4e5,2e6][level],stop={};let count=0;
 const evaluate=ms=>{
  let own=0,his=0,a=0,z=0;for(const p of game.b)if(p)p.color===game.turn?(own+=worth[p.type],a++):(his+=worth[p.type],z++);
  // giving pieces away is the goal; freedom of movement is what makes it possible
  let s=his-own+(z-a)*25;if(level>=4)s+=(ms[0]?.captured?-12:0)+Math.min(ms.length,30)*3;return s;
 };
 const order=ms=>ms.length<2?ms:ms.sort((x,y)=>(worth[y.piece]-worth[x.piece])+(worth[x.captured]||0)-(worth[y.captured]||0));
 function neg(d,ply,a,z){
  if(++count>cap||count%128===0&&performance.now()>until)throw stop;
  const ms=game.list();if(!ms.length)return 1e6-ply;
  if(game.half>=100)return 0;
  if(d<=0&&(!ms[0].captured||ply>24||level<4||d<-6))return evaluate(ms);
  let best=-Infinity;const next=ms.length===1&&ply<20&&level>=5?d:d-1;
  for(const m of order(ms)){game.make(m);let v;try{v=-neg(next,ply+1,-z,-a)}finally{game.undo()}
   if(v>best)best=v;if(v>a)a=v;if(a>=z)break}
  return best;
 }
 let ms=game.list(),best=ms[Math.floor(Math.random()*ms.length)];if(!best)return null;
 const out=m=>({from:name(m.from),to:name(m.to),promotion:m.promotion});
 if(ms.length===1||level<=4&&Math.random()<[0,1,.55,.29,.12][level])return out(best);
 if(!game.past.length||ms.length>15)ms.sort(()=>Math.random()-.5);
 try{for(let d=1;d<=[0,0,1,2,2,3,4,5,7,9,30][level];d++){
  let high=-Infinity,pick;
  for(const m of ms){game.make(m);let v;try{v=-neg(d-1,1,-Infinity,-high)}finally{game.undo()}if(v>high){high=v;pick=m}}
  best=pick;ms=[pick,...ms.filter(m=>m!==pick)];if(Math.abs(high)>9e5)break;
 }}catch(e){if(e!==stop)throw e}
 return out(best);
}
root.Anti=Anti;root.searchAnti=searchAnti;
if(typeof module==='object')module.exports={Anti,searchAnti};
})(globalThis);
