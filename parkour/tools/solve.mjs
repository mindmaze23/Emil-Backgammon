// Finds inputs that complete every exercise and every course link. Usage: node tools/solve.mjs [ids] ; results go to src/demos.json
import fs from'fs';import{World,Player}from'../src/engine.js';import{EX,LINKS,goalTest,lowY,localWorld,technique}from'../src/academy.js';
const I=(yaw,f,s,j,sp=1)=>({yaw,f,s,jump:!!j,sprint:!!sp,sneak:false});
export function runner(l){const w=localWorld(l),g=goalTest(l),k=lowY(l)-2;
  return(pol,max=220,from)=>{const p=new Player(...(from||l.start)),rec=[],log=[];
    for(let t=0;t<max;t++){const i=pol(t,p);if(!i)return null;rec.push(i);p.tick(w,i);log.push({w:i.f>0,s:p.sprint,J:p.jumped,g:p.ground,a:i.s!==0,dy:i.yaw});
      if(g(p,p.x,p.z)&&(!l.need||technique(log)[l.need]))return rec;if(p.y<k)return null}return null}}
function solve(l){const w=localWorld(l),sim=runner(l),types=l.blocks.map(b=>b[6]);let r,win=0;
  if(l.need){for(let a=0;a<30;a++)for(let b=1;b<14;b++){
      const pol={jam:t=>I(0,t>=2?1:0,0,t===2),hh:t=>I(0,t>=2?1:0,0,t===3),pessi:t=>I(0,t>=2+b?1:0,0,t===2),
        fmm:t=>I(0,t>=2?1:0,0,t===2||t===2+a,t>=2+b),s45:t=>I(t>a+b?45:0,1,t>a+b?1:0,t===a)}[l.need];
      r=sim(pol);if(r)return{how:l.need,r,win:0}}return null}
  const tw=[];for(let f=0;f<75;f++){const q=sim(t=>I(0,1,0,t===f));if(q)tw.push([f,q])}
  if(tw.length&&!types.some(t=>t==='step'||t.startsWith('ladder')||t==='honey')){return{how:'timing',r:tw[tw.length>>1][1],win:tw.length}}
  for(const ease of[0,1])for(const d of[.1,.2,.3,.05,.4,.5,.6,.8,1]){ // jump close to every edge; "ease" lets go of W in the air over single blocks
    r=sim((t,p)=>{const a=[p.x-.3,p.y-.6,p.z-.3+d,p.x+.3,p.y,p.z+.3+d];return I(0,ease&&!p.ground&&t%4<1+ease?0:1,0,p.ground&&p.free(w,a))});if(r)return{how:'edge',r,win:0}}
  if(tw.length)return{how:'timing',r:tw[tw.length>>1][1],win:tw.length};
  for(let f=0;f<30;f++){r=sim(t=>I(0,1,0,t>=f));if(r)return{how:'hold',r,win:0}}
  if(types.includes('honey'))for(let f=0;f<30;f++)for(const z of[.3,.8,1.2]){r=sim((t,p)=>I(0,1,p.z>z?-1:0,t===f));if(r)return{how:'honey',r,win:0}}
  for(const B of[700,2500]){r=beam(l,w,B);if(r)return{how:'beam'+B,r,win:0}}return null}
function beam(l,w,B,T=150){const g=goalTest(l),k=lowY(l)-2;
  const pts=l.blocks.filter(b=>['step','fence','bar','slab','trap','ice','slime'].includes(b[6])).map(b=>[(b[0]+b[3]+1)/2,b[4]+1,(b[2]+b[5]+1)/2,Math.max(.9,(b[5]-b[2]+1)/2+.2)]).sort((a,b)=>a[2]-b[2]);
  const G=l.blocks.filter(b=>b[6]==='goal').map(b=>[(b[0]+b[3]+1)/2,b[4]+1,(b[2]+b[5]+1)/2])[0];const lad=l.blocks.find(b=>b[6].startsWith('ladder'));if(lad)pts.push([lad[0]+.5,lad[1],lad[2]+.5,.8]);const way=[...pts,G];
  const act=[];for(const dy of[0,-8,8,-20,20,-40,40])for(const[f,s]of[[1,0],[1,1],[1,-1],[0,0],[-1,0]])for(const j of[0,1])if(f>0||Math.abs(dy)<9)act.push([dy,f,s,j]);
  let S=[{p:new Player(...l.start),k:0}];
  for(let t=0;t<T;t++){const seen=new Map;
    for(const n of S)for(const[dy,f,s,j]of act){if(j&&!n.p.ground)continue;const p=n.p.clone(),i=I(p.yaw+dy,f,s,j);if(Math.abs(i.yaw)>120)continue;p.tick(w,i);if(p.y<k)continue;const m={p,par:n,i,k:n.k};
      if((p.ground||p.climb(w))&&m.k<way.length-1&&Math.hypot(p.x-way[m.k][0],p.z-way[m.k][2])<way[m.k][3])m.k++;
      if(g(p,p.x,p.z)){const r=[];for(let q=m;q.i;q=q.par)r.unshift(q.i);return r}
      const K=((((((Math.round(p.x*12)*631+Math.round(p.y*8))*631+Math.round(p.z*12))*97+Math.round(p.vx*20))*97+Math.round(p.vz*20))*31+Math.round(p.yaw/20))*4+(p.ground?1:0)+(p.jd>0?2:0));
      if(!seen.has(K))seen.set(K,m)}
    const c=[...seen.values()];for(const m of c){const p=m.p,q=way[m.k];m.s=-m.k*8+Math.hypot(p.x-q[0],p.z-q[2])+(p.ground?0:.2)-Math.hypot(p.vx,p.vz)*2+Math.max(0,q[1]-p.y)*.3+Math.random()*1.2}
    c.sort((a,b)=>a.s-b.s);S=c.slice(0,B);if(!S.length)return null}
  return null}
// drop key presses that did nothing, so the demo shows only what matters
function clean(l,rec){const w=localWorld(l),p=new Player(...l.start),J=[];for(const i of rec){p.tick(w,i);J.push(p.jumped)}
  const c=rec.map((i,t)=>({...i,jump:J[t]}));let t=0;return runner(l)(()=>c[t++])?c:rec}
if(process.argv[1].endsWith('solve.mjs')){
  const only=process.argv[2]?.split(','),part=process.argv[3],F=part?`/tmp/demos_${part}.json`:'src/demos.json';
  let D={};try{D=JSON.parse(fs.readFileSync('src/demos.json'))}catch{}if(part)D={};
  for(const l of[...EX,...LINKS]){if(only&&!only.includes(l.id))continue;const t0=Date.now(),s=solve(l);
    console.log(l.id,l.name,s?`OK ${s.how} ${s.r.length}t win ${s.win}`:'FAIL',Date.now()-t0+'ms');
    if(s)D[l.id]={win:s.win,seq:clean(l,s.r).map(i=>[i.f,i.s,+i.jump,Math.round(i.yaw),+i.sprint])};else delete D[l.id]}
  fs.writeFileSync(F,JSON.stringify(D))}
