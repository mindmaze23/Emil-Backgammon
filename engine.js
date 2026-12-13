const sq=i=>'abcdefgh'[i%8]+(8-(i>>3)), ix=s=>'abcdefgh'.indexOf(s[0])+8*(8-Number(s[1]));
const value={p:100,n:320,b:335,r:510,q:925,k:0};
function checkers(b,side){
 const jumps=[],steps=[];
 function walk(pos,i,path,taken){
  let piece=pos[i],more=false;
  for(let dy of [-1,1])for(let dx of [-1,1]){
   if(Math.abs(piece)===1&&dy!==-side)continue;
   let j=i+8*dy+dx,k=2*j-i;
   if(j<0||j>=64||Math.abs(j%8-i%8)!==1)continue;
   if(!pos[j]&&!taken.length)steps.push({path:[i,j],taken:[]});
   if(pos[j]*side>=0||k<0||k>=64||Math.abs(k%8-i%8)!==2||pos[k])continue;
   more=true;
   let n=pos.slice();n[i]=n[j]=0;n[k]=piece;
   walk(n,k,[...path,k],[...taken,j]);
  }
  if(!more&&taken.length)jumps.push({path,taken});
 }
 b.forEach((p,i)=>{if(p*side>0)walk(b,i,[i],[])});
 return jumps.length?jumps:steps
}
function applyD(b,m){
 let n=b.slice(),a=m.path[0],z=m.path.at(-1),p=b[a];n[a]=0;
 for(let j of m.taken)n[j]=0;
 n[z]=z<8||z>=56?2*Math.sign(p):p;
 return n
}
function initD(){return Array.from({length:64},(_,i)=>(i+(i>>3))%2?(i<24?-1:i>=40?1:0):0)}
function search(game,b,side,level){
 const c=game?.fast,until=performance.now()+[0,1,80,180,440,950][level],stop={};
 let count=0;
 function evaluate(pos,t){
  let score=0;
  if(c){
   let board=c.board();
   for(let i=0;i<120;i++){
    let p=board[i];if(!p)continue;
    let y=i>>4,x=i%16,w=p.color==='w';
    score+=(w?1:-1)*(value[p.type]+(p.type==='p'?(w?6-y:y-1)*8:0)+(p.type==='k'?0:4)*(7-Math.abs(3.5-y)-Math.abs(3.5-x)))
   }
  }else pos.forEach((p,i)=>{if(p)score+=Math.sign(p)*(Math.abs(p)===2?182:100+5*(p>0?7-(i>>3):i>>3))});
  return score*t
 }
 function list(pos,t){return c?c.list().sort((a,b)=>(value[b.captured]||0)-(value[a.captured]||0)):checkers(pos,t)}
 function run(pos,t,m,d,a,z){
  if(!c)return -neg(applyD(pos,m),-t,d,-z,-a);
  c.make(m);try{return -neg(null,-t,d,-z,-a)}finally{c.undo()}
 }
 function neg(pos,t,d,a,z){
  if(++count%128===0&&performance.now()>until)throw stop;
  if(!d)return evaluate(pos,t);
  let ms=list(pos,t);if(!ms.length)return c&&!game.in_check()?0:-50000-d;
  let best=-Infinity;
  for(let m of ms){best=Math.max(best,run(pos,t,m,d-1,a,z));a=Math.max(a,best);if(a>=z)break}
  return best
 }
 let ms=list(b,side),best=ms[Math.floor(Math.random()*ms.length)];
 if(!best)return null;
 try{for(let d=1;d<=(c?[0,0,1,2,3,4]:[0,0,1,3,5,8])[level];d++){
  let high=-Infinity,pick;
  for(let m of ms){
   let v=run(b,side,m,d-1,high,Infinity);
   if(v>high){high=v;pick=m}
  }
  best=pick;
 }}catch(e){if(e!==stop)throw e}
 return c?{from:c.square(best.from),to:c.square(best.to),promotion:best.promotion}:best
}
