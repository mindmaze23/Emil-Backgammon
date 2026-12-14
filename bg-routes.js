// Only prefixes of complete legal turns are clickable; intermediate points count.
let bgRouteCache={key:null,sequences:null,origins:new Map()};
function legalTurnSequences(pos){
 const key=pos.t+':'+pos.p+':'+pos.bar+':'+pos.off+':'+pos.d;
 if(bgRouteCache.key!==key)bgRouteCache={key,sequences:sequences(pos),origins:new Map()};
 return bgRouteCache.sequences;
}
function routesFor(pos,from){
 const all=legalTurnSequences(pos);
 if(bgRouteCache.origins.has(from))return bgRouteCache.origins.get(from);
 const targets=new Map();
 for(const complete of all){
  if(!complete.length||complete[0].a!==from)continue;
  let current=from,n=pos,total=0;
  for(let step=0;step<complete.length;step++){
   const move=complete[step];if(move.a!==current)break;
   n=apply(n,move);current=move.b;total+=move.d;
   const route={b:current,total,seq:complete.slice(0,step+1),hits:n.bar[1-pos.t]-pos.bar[1-pos.t]};
   const old=targets.get(current);
   if(!old||route.seq.length<old.seq.length||route.seq.length===old.seq.length&&route.hits>old.hits)targets.set(current,route);
   if(current===24)break;
  }
 }
 const out=[...targets.values()];bgRouteCache.origins.set(from,out);return out;
}
