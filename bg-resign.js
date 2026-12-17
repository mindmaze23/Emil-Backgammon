// A resignation is a proof, not an equity estimate. Both players and all dice
// cooperate to obtain the best possible result for black. If even one better
// legal continuation is possible (or the proof budget runs out), keep playing.
const BGResign=(()=>{
 const rolls=[];
 for(let a=1;a<=6;a++)for(let b=a;b<=6;b++)rolls.push(dicePair(a,b));
 // Try low rolls first when enumerating the slowest possible white finish.
 rolls.sort((a,b)=>a.reduce((x,y)=>x+y,0)-b.reduce((x,y)=>x+y,0));
 const loss=n=>n.off[1]>0?1:n.bar[1]||n.p.slice(0,6).some(v=>v<0)?3:2;
 const whitePips=n=>n.p.reduce((sum,v,i)=>sum+(v>0?v*(i+1):0),0)+25*n.bar[0];
 function prove(pos,options={}){
  if(pos.win!==null||pos.off.includes(15))return 0;
  const target=loss(pos),deadline=performance.now()+(options.ms??110),limit=options.nodes??20000;
  const STOP=Symbol('unproven');let nodes=0;
  const ctx={turns:new Map(),check(){if(++nodes>limit||performance.now()>deadline)throw STOP}};
  const memo=new Map(),whiteMemo=new Map();
  // With no contact, double six attains the minimum number of individual
  // moves for each black objective. The slower white can finish, the more
  // turns black could possibly have. Each nonfinal white turn consumes at
  // least two pips, even when overshooting on bear-off.
  function raceBound(n,whiteTurns){
   let winMoves=0,enterMoves=0,escapeMoves=0;
   for(let i=0;i<24;i++)if(n.p[i]<0){
    const count=-n.p[i],distance=24-i;
    winMoves+=count*Math.ceil(distance/6);
    enterMoves+=count*Math.max(0,Math.ceil((distance-6)/6));
    if(i<6)escapeMoves+=count;
   }
   const turns=Math.max(0,whiteTurns-(n.t===0?1:0));
   if(winMoves<=turns*4)return 0;
   if(n.off[1]>0||enterMoves+1<=turns*4)return 1;
   if(escapeMoves<=turns*4)return 2;
   return 3;
  }
  // Exact maximum white turns in a separated race. Dice and choices are
  // exhaustively enumerated; a pip bound allows early completion.
  function maxWhite(n){
   if(n.off[0]===15)return 0;
   ctx.check();
   const key=n.p.join(','),cached=whiteMemo.get(key);
   if(cached!==undefined)return cached;
   const upper=Math.ceil(whitePips(n)/2);let best=0;
   for(const d of rolls){
    for(const item of masterTurns({...n,t:0,d},ctx)){
     best=Math.max(best,1+maxWhite(item.n));
     if(best===upper){whiteMemo.set(key,best);return best}
    }
   }
   whiteMemo.set(key,best);return best;
  }
  function raceProved(n){
   const pips=whitePips(n),upper=Math.ceil(pips/2);
   if(raceBound(n,upper)>=target)return true;
   // Do the exact independent calculation close to the finish; otherwise
   // retain the conservative upper bound and defer an uncertain resignation.
   if(pips>36)return false;
   const solo={...n,p:n.p.map(v=>Math.max(0,v)),bar:[0,0],off:[n.off[0],0]};
   return raceBound(n,maxWhite(solo))>=target;
  }
  // Every complete turn obeys the maximum-dice and higher-die rules.
  // Search contact positions close to the finish; no truncated branch
  // may ever be treated as a forced loss.
  function allLose(n,depth,known){
   ctx.check();
   if(n.off[1]===15)return false;
   if(n.off[0]===15)return loss(n)>=target;
   if(!known&&masterRace(n))return raceProved(n);
   if(depth===0)return false;
   const key=masterKey(n)+':'+n.t+':'+depth+':'+(known?n.d.slice().sort().join(''):'?');
   if(memo.has(key))return memo.get(key);
   for(const d of known?[n.d]:rolls){
    for(const item of masterTurns({...n,d},ctx)){
     const next={...item.n,t:1-n.t,d:[],rolled:false};
     if(!allLose(next,depth-1,false)){memo.set(key,false);return false}
    }
   }
   memo.set(key,true);return true;
  }
  try{
   if(!masterRace(pos)&&whitePips(pos)>45)return 0;
   return allLose(pos,options.depth??5,!!pos.rolled)?target:0;
  }catch(error){if(error===STOP)return 0;throw error}
 }
 return {prove};
})();
