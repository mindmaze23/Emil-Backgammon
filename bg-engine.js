function initial(){let p=Array(24).fill(0);for(let [i,n] of [[23,2],[12,5],[7,3],[5,5],[0,-2],[11,-5],[16,-3],[18,-5]])p[i]=n;return {p,bar:[0,0],off:[0,0],t:0,d:[],rolled:false,win:null};}const sign=t=>t===0?1:-1;function moves(s,d){let t=s.t,k=sign(t),out=[],home=s.bar[t]===0&&s.p.every((v,i)=>v*k<=0||(t===0?i<6:i>=18));let from=s.bar[t]?[-1]:s.p.map((v,i)=>v*k>0?i:-2).filter(i=>i>=0);for(let a of from){let b=a===-1?(t===0?24-d:d-1):a-k*d;if(b<0||b>23){if(a<0||!home)continue;let dist=t===0?a+1:24-a;if(d!==dist&&(d<dist||s.p.some((v,i)=>v*k>0&&(t===0?i>a:i<a))))continue;b=24;}else if(s.p[b]*k<=-2)continue;out.push({a,b,d});}return out;}function apply(s,m){let n={...s,p:s.p.slice(),bar:s.bar.slice(),off:s.off.slice(),d:s.d.slice()},t=n.t,k=sign(t);if(m.a===-1)n.bar[t]--;else n.p[m.a]-=k;if(m.b===24)n.off[t]++;else{if(n.p[m.b]===-k){n.p[m.b]=0;n.bar[1-t]++;}n.p[m.b]+=k;}n.d.splice(n.d.indexOf(m.d),1);return n;}function sequences(s){let all=[];for(let d of new Set(s.d))for(let m of moves(s,d)){let n=apply(s,m);for(let tail of sequences(n))all.push([m,...tail]);}if(!all.length)return [[]];let max=Math.max(...all.map(a=>a.length));all=all.filter(a=>a.length===max);if(max===1){let high=Math.max(...all.map(a=>a[0].d));all=all.filter(a=>a[0].d===high);}return all;}
function strength(n,t,l){
 const k=sign(t);
 if(n.off[t]===15)return 10000+(n.off[1-t]?0:1000+(n.bar[1-t]||n.p.slice(t?18:0,t?24:6).some(v=>v*k<0)?1000:0));
 let pip=25*n.bar[t],blots=0,inner=0,points=0,run=0,wall=0,stacks=0;
 for(let i=0;i<24;i++){
  const z=n.p[i]*k,d=t?24-i:i+1;
  if(z>0)pip+=z*d;
  if(z===1)blots++;
  if(z>=2){points++;run++;wall=Math.max(run,wall);if(d<=6)inner++;stacks+=Math.max(z-4,0)}
  else run=0
 }
 let race=n.bar[0]+n.bar[1]===0&&n.p.map(x=>x>0).lastIndexOf(true)<n.p.findIndex(x=>x<0);
 let v=-pip+5*n.off[t];
 if(l>=3&&!race)v+=points*3-blots*3-n.bar[t]*5;
 if(l>=4&&!race)v+=inner*(3+2*n.bar[1-t])+wall*wall-stacks*1.5;
 return v
}
function equity(n,t,l){return strength(n,t,l)-strength(n,1-t,l)}
function dicePair(a,b){return a===b?[a,a,a,a]:[a,b]}
function danger(n,t){
 if(n.off[t]===15||!n.p.some(z=>z===sign(t)))return 0;
 let total=0;
 // A hit counts only on a legal turn using the maximum dice, higher die first if only one fits.
 function explore(pos,seen){
  if(!pos.d.length)return [0,0,pos.bar[t]>n.bar[t]];
  let key=pos.p.join(',')+':'+pos.d.join(',')+':'+pos.bar;
  if(seen.has(key))return seen.get(key);
  let ans=[0,0,pos.bar[t]>n.bar[t]];
  for(const d of new Set(pos.d))for(const m of moves(pos,d)){
   const [len,,hit]=explore(apply(pos,m),seen);
   const score=len+1,hi=len?0:d;
   if(score>ans[0]||score===ans[0]&&hi>ans[1])ans=[score,hi,hit];
   else if(score===ans[0]&&hi===ans[1])ans[2] ||= hit;
   if(hit&&score===pos.d.length)return ans
  }
  seen.set(key,ans);return ans
 }
 for(let a=1;a<=6;a++)for(let b=a;b<=6;b++){
  if(explore({...n,t:1-t,d:dicePair(a,b)},new Map())[2])total+=a===b?1:2
 }
 return total
}
function candidates(pos,l){
 const map=new Map();
 for(let seq of sequences(pos)){
  if(!seq.length)continue;
  const n=seq.reduce(apply,pos),key=n.p.join(',');
  if(!map.has(key))map.set(key,{seq,n,v:equity(n,pos.t,l)})
 }
 return [...map.values()].sort((a,b)=>b.v-a.v)
}
function rollOut(start,dice,t,l){
 let n=start;
 for(const pair of dice){
  if(n.off.includes(15))break;
  let pos={...n,t:1-n.t,d:pair};
  // Sample a legal continuation, preferring constructive moves.
  let best=null;
  function walk(x,first){
   let any=false;
   for(let d of new Set(x.d)){
    let opts=moves(x,d);
    if(!opts.length)continue;
    any=true;
    let chosen=opts[Math.floor(Math.random()*opts.length)];
    let alt=opts[Math.floor(Math.random()*opts.length)];
    if(equity(apply(x,alt),x.t,l)>equity(apply(x,chosen),x.t,l))chosen=alt;
    for(let m of [chosen,...opts.filter(o=>o!==chosen)]){
     walk(apply(x,m),first||d);
     if(best&&!best.n.d.length)return;
    }
   }
   if(!any&&(!best||x.d.length<best.n.d.length||x.d.length===best.n.d.length&&first>best.first))best={n:x,first}
  }
  walk(pos,0);n=best.n
 }
 return equity(n,t,l)
}
function rankBG(pos,l){
 let list=candidates(pos,l),t=pos.t;
 if(list.length<2)return list;
 if(l<=4){
  let frac=[0,1,.55,.28,.12][l],limit=Math.max(1,Math.ceil(list.length*frac));
  let pick=Math.floor(Math.random()*limit);
  list.unshift(...list.splice(pick,1));return list
 }
 if(l===5)return list;
 const deadline=Date.now()+[0,0,0,0,0,0,130,230,450,850,1400][l];
 let pool=list.slice(0,[0,0,0,0,0,0,2,4,5,7,9][l]);
 for(let item of pool){
  item.risk=danger(item.n,t);item.v-=item.risk*(l===6?.45:.72);
  if(Date.now()>deadline){pool=pool.slice(0,pool.indexOf(item)+1);break}
 }
 if(l>=8){
  let rounds=0,limit=[36,96,180][l-8];
  for(let item of pool)item.sum=0;
  while(rounds<limit&&Date.now()<deadline){
   let dice=Array.from({length:l-6},()=>dicePair(1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)));
   for(let item of pool)item.sum+=rollOut(item.n,dice,t,l);
   rounds++
  }
  if(rounds)for(let item of pool)item.v=.65*item.v+.35*item.sum/rounds
 }
 return pool.sort((a,b)=>b.v-a.v)
}
