// One match, multiple games. A drop pays the value BEFORE the proposed double.
const Match25=(()=>{
 const target=25;
 function next(previous){
  const score=previous?previous.score.slice():[0,0];
  if(Math.max(...score)>=target)throw Error('Match complete');
  const used=!!(previous?.used||previous?.crawford);
  return {score,number:(previous?.number||0)+1,used,crawford:!used&&score.includes(target-1),
   cube:1,owner:null,pending:null,opening:true,award:0,over:false,drop:false};
 }
 function can(m,s){
  return !m.opening&&!m.crawford&&!m.award&&m.pending===null&&!s.rolled&&s.win===null&&
   (m.owner===null||m.owner===s.t);
 }
 function offer(m,s){
  if(!can(m,s))return false;
  m.pending=s.t;return true;
 }
 function settle(m,winner,base,drop=false){
  if(m.award)return false;
  m.award=m.cube*base;m.score[winner]+=m.award;m.drop=drop;m.pending=null;
  m.over=m.score[winner]>=target;return true;
 }
 function respond(m,accept){
  if(m.pending===null)return false;
  const who=m.pending;
  if(!accept)return settle(m,who,1,true);
  m.cube*=2;m.owner=1-who;m.pending=null;return true;
 }
 function opening(random){
  let a,b;do{a=random();b=random()}while(a===b);
  return [a,b];
 }
 // Approximate win chance from the same positional features used by the master.
 function chance(s){
  const race=masterRace(s),a=masterFeatures(s,1,race),b=masterFeatures(s,0,race);
  const scale=Math.max(12,Math.sqrt((a.pip+b.pip)*1.6+64));
  return 1/(1+Math.exp((b.value-a.value)/scale));
 }
 function wantsDouble(m,s){
  if(!can(m,s)||m.score[1]+m.cube>=target)return false;
  if(m.used&&m.score[0]===24)return true;
  return chance(s)>=.71;
 }
 function take(m,s){
  const need=target-m.score[0],mine=target-m.score[1];
  if(need<=m.cube)return true;
  const loss=Math.min(need,2*m.cube)-m.cube;
  return chance(s)>=loss/(Math.min(mine,2*m.cube)+Math.min(need,2*m.cube));
 }
 return {next,can,offer,settle,respond,opening,wantsDouble,take};
})();

// White bears off beyond index 0, black beyond index 23.
function pipCount(pos,t){
 let n=25*pos.bar[t];
 for(let i=0;i<24;i++)n+=Math.max(0,pos.p[i]*sign(t))*(t?24-i:i+1);
 return n;
}
