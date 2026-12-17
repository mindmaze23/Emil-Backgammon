const ChessPuzzles=(()=>{
 const sq=i=>'abcdefgh'[i%8]+(8-(i>>3));
 function fen(pieces,turn='w'){const a=Array(64).fill('');for(const [i,p] of pieces)a[i]=p;let rows=[];for(let y=0;y<8;y++){let row='',n=0;for(let x=0;x<8;x++){const p=a[y*8+x];if(!p)n++;else{if(n)row+=n;n=0;row+=p}}if(n)row+=n;rows.push(row)}return rows.join('/')+' '+turn+' - - 0 1'}
 const near=(a,b)=>Math.max(Math.abs(a%8-b%8),Math.abs((a>>3)-(b>>3)));
 function force(game,remaining,memo){
  const m=game.fast.list(),turn=game.turn();
  if(!m.length)return turn==='b'&&game.in_check();
  if(remaining<=0)return false;
  const k=game.fen().split(' ').slice(0,4).join(' ')+'|'+remaining;if(memo.has(k))return memo.get(k);
  if(turn==='w'){
   for(const mv of m){game.fast.make(mv);let ok;try{ok=force(game,remaining-1,memo)}finally{game.fast.undo()}if(ok){memo.set(k,true);return true}}
   memo.set(k,false);return false;
  }
  for(const mv of m){game.fast.make(mv);let ok;try{ok=force(game,remaining,memo)}finally{game.fast.undo()}if(!ok){memo.set(k,false);return false}}
  memo.set(k,true);return true;
 }
 function winning(game,n){const result=[],memo=new Map();for(const m of game.fast.list()){game.fast.make(m);let ok;try{ok=force(game,n-1,memo)}finally{game.fast.undo()}if(ok)result.push({from:game.fast.square(m.from),to:game.fast.square(m.to),promotion:m.promotion})}return result}
 function defense(game,n){const ms=game.fast.list(),memo=new Map();let best=null,delay=-1;for(const m of ms){game.fast.make(m);let d=n+1;try{for(let j=1;j<=n;j++)if(force(game,j,memo)){d=j;break}}finally{game.fast.undo()}if(d>delay){delay=d;best=m}}return best?{from:game.fast.square(best.from),to:game.fast.square(best.to),promotion:best.promotion}:null}
 function generate(depth,rng=Math.random,seen=[]){
  const visited=new Set(seen),rand=()=>Math.floor(rng()*64);
  const edges=Array.from({length:64},(_,i)=>i).filter(i=>[0,1,6,7].includes(i%8)||[0,1,6,7].includes(i>>3));
  for(let tries=0;tries<500;tries++){
   const bk=edges[Math.floor(rng()*edges.length)],wk=rand(),piece=rand();
   if(near(bk,wk)<2||near(bk,wk)>4||piece===bk||piece===wk)continue;
   const pieces=[[bk,'k'],[wk,'K'],[piece,rng()<.72?'Q':'R']];
   if(rng()<.28){const extra=rand();if(extra!==bk&&extra!==wk&&extra!==piece)pieces.push([extra,rng()<.65?'R':'B'])}
   const f=fen(pieces);if(visited.has(f))continue;
   const test=new Chess(fen(pieces,'b'));if(test.in_check()||!test.fast.list().length)continue;
   const game=new Chess(f);
   if(force(game,depth-1,new Map())||!force(game,depth,new Map()))continue;
   const wins=winning(game,depth);if(wins.length&&wins.length<game.fast.list().length)return {fen:f,depth,wins};
  }return null;
 }
 return {generate,winning,defense,force,sq};
})();