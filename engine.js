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
 const c=game?.fast,until=performance.now()+[0,1,30,55,90,150,240,390,640,1050,1650][level],stop={};
 let count=0;
 const cap=[0,1,200,450,1100,3000,8500,20000,50000,115000,260000][level];
 const advanced=level>=4;
 const book={'':['e2e4','d2d4','g1f3'],'e2e4':['e7e5','c7c5','e7e6'],'d2d4':['d7d5','g8f6'],'c2c4':['e7e5','g8f6'],'g1f3':['d7d5','g8f6'],'e2e4 e7e5 g1f3':['b8c6','g8f6'],'e2e4 c7c5 g1f3':['d7d6','b8c6'],'d2d4 d7d5 c2c4':['e7e6','c7c6'],'e2e4 e7e5 g1f3 b8c6 f1b5':['a7a6','g8f6']};
 function evaluate(pos,t){
  let score=0;
  if(c){
   let board=c.board(),pawns=[Array(8).fill(0),Array(8).fill(0)],bishops=[0,0],material=0;
   for(let i=0;i<120;i++){
    let p=board[i];if(!p)continue;
    let y=i>>4,x=i%16,w=p.color==='w';
    if(advanced){
     let k=w?1:-1,id=+w;
     if(p.type==='p')pawns[id][x]++;
     if(p.type==='b')bishops[id]++;
     if(p.type==='k'){
      if(y===(w?7:0)&&[2,6].includes(x))score+=k*34;
      for(let dx=-1;dx<=1;dx++){let shield=board[i-16*k+dx];if(shield?.type==='p'&&shield.color===p.color)score+=k*9}
     }else material+=value[p.type];
     if('nb'.includes(p.type)&&y===(w?7:0))score-=k*12;
    }
    score+=(w?1:-1)*(value[p.type]+(p.type==='p'?(w?6-y:y-1)*8:0)+(p.type==='k'?0:4)*(7-Math.abs(3.5-y)-Math.abs(3.5-x)))
   }
   if(advanced)for(let id=0;id<2;id++){
    let k=id?1:-1,files=pawns[id];
    if(bishops[id]>=2)score+=k*24;
    files.forEach((n,i)=>{if(n)score-=k*(13*(n-1)+(!files[i-1]&&!files[i+1]?10:0))});
    if(material<2100)for(let j=0;j<120;j++)if(board[j]?.type==='k'&&board[j].color===(id?'w':'b'))score-=k*14*(Math.abs(j%16-3.5)+Math.abs((j>>4)-3.5));
   }
  }else pos.forEach((p,i)=>{if(p)score+=Math.sign(p)*(Math.abs(p)===2?186:100+5*(p>0?7-(i>>3):i>>3))});
  if(!c&&advanced)pos.forEach((p,i)=>{
   if(!p)return;
   const k=Math.sign(p),x=i%8,y=i>>3;
   score+=k*((Math.abs(p)===2?5:2)*(7-Math.abs(3.5-x)-Math.abs(3.5-y))+(y===(k>0?7:0)?8:0));
   if(x<7&&pos[i+9]*k>0)score+=k*5;
   if(x>0&&pos[i+7]*k>0)score+=k*5
  });
  return score*t
 }
 function list(pos,t){return c?c.list().sort((a,b)=>(value[b.captured]||0)-(value[a.captured]||0)):checkers(pos,t)}
 function run(pos,t,m,d,a,z){
  if(!c)return -neg(applyD(pos,m),-t,d,-z,-a);
  c.make(m);try{return -neg(null,-t,d,-z,-a)}finally{c.undo()}
 }
 function neg(pos,t,d,a,z){
  if(++count>cap||count%64===0&&performance.now()>until)throw stop;
  if(d<=0&&c&&!game.in_check()&&level<7)return evaluate(pos,t);
  let ms=list(pos,t);if(!ms.length)return c&&!game.in_check()?0:-50000-d;
  if(d<=0){
   if(d<=-2||level<7)return evaluate(pos,t);
   if(c&&!game.in_check()){
    let stand=evaluate(pos,t);if(stand>=z)return stand;
    ms=ms.filter(m=>m.captured||m.promotion);if(!ms.length)return stand;
    a=Math.max(stand,a)
   }else if(!c&&!ms[0].taken.length)return evaluate(pos,t)
  }
  let best=d<=0&&c&&!game.in_check()?evaluate(pos,t):-Infinity;
  for(let m of ms){best=Math.max(best,run(pos,t,m,d-1,a,z));a=Math.max(a,best);if(a>=z)break}
  return best
 }
 let ms=list(b,side),best=ms[Math.floor(Math.random()*ms.length)];
 if(!best)return null;
 if(c&&level>=6&&game.fen().split(' ').at(-1)<=4){
  let hist=game.history({verbose:true});
  let options=book[hist.map(m=>m.from+m.to).join(' ')];
  if(options&&game.fen().split(' ')[0]==='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'||options&&hist.length){
   let line=options[Math.floor(Math.random()*options.length)];
   let move=ms.find(m=>c.square(m.from)+c.square(m.to)===line);
   if(move)return {from:line.slice(0,2),to:line.slice(2)}
  }
 }
 if(level<=4&&Math.random()<[0,1,.55,.29,.12][level])return c?{from:c.square(best.from),to:c.square(best.to),promotion:best.promotion}:best;
 try{for(let d=1;d<=(c?[0,0,1,1,2,2,3,3,4,5,6]:[0,0,1,2,3,4,5,6,8,10,12])[level];d++){
  let high=-Infinity,pick;
  for(let m of ms){
   let v=run(b,side,m,d-1,high,Infinity);
   if(v>high){high=v;pick=m}
  }
  best=pick;ms=[pick,...ms.filter(m=>m!==pick)];
 }}catch(e){if(e!==stop)throw e}
 return c?{from:c.square(best.from),to:c.square(best.to),promotion:best.promotion}:best
}
