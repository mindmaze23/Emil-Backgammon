import fs from 'fs';import{World,Player}from'../src/engine.js';import{LANES,goalTest,killY}from'../src/lanes.js';
const out=[];
function mk(l){const w=new World;l.blocks.forEach(b=>w.fill(b));return w}
const inp=(yaw,f,s,j,sp=true)=>({yaw,f,s,jump:!!j,sprint:sp,sneak:false});
function sim(l,w,pol,max=160){const p=new Player(...l.start),g=goalTest(l),k=killY(l),rec=[];
 for(let t=0;t<max;t++){const i=pol(t,p);rec.push(i);p.tick(w,i);if(g(p))return rec;if(p.y<k)return null}return null}
function windowOf(l,w,sprint=true){const r=[];for(let f=0;f<70;f++)if(sim(l,w,t=>inp(0,1,0,t===f,sprint)))r.push(f);return r}
function edge(l,w){ // jump when next tick's position leaves support by less than d
 for(const d of[.1,.2,.3,.05,.4,.5,.6,.8,1]){const r=sim(l,w,(t,p)=>{const a=[p.x-.3,p.y-.6,p.z-.3+d,p.x+.3,p.y,p.z+.3+d];return inp(0,1,0,p.ground&&p.free(w,a))});if(r)return r}}
function beam(l,w,B=2500,T=110){const g=goalTest(l),k=killY(l);
 const steps=l.blocks.filter(b=>['step','fence','slime','goal','ladderZ'].includes(b[6])).map(b=>[(b[0]+b[3]+1)/2,b[4]+1,(b[2]+b[5]+1)/2]);
 const G=steps.at(-1);const way=l.blocks.filter(b=>['step','fence'].includes(b[6])).map(b=>[b[0]+.5,b[4]+1,b[2]+.5]).concat([G]);let S=[{p:new Player(...l.start),par:null,i:null}];
 const act=[];for(const dy of[0,-8,8,-20,20,-40,40])for(const[f,s]of[[1,0],[1,1],[1,-1],[0,0],[-1,0]])for(const j of[0,1])if(f>0||Math.abs(dy)<9)act.push([dy,f,s,j]);
 for(let t=0;t<T;t++){const seen=new Map;
  for(const n of S)for(const[dy,f,s,j]of act){const p=n.p.clone(),i=inp(p.yaw+dy,f,s,j);if(Math.abs(i.yaw)>120)continue;p.tick(w,i);if(p.y<k)continue;const m={p,par:n,i,k:n.k||0};if(p.ground&&m.k<way.length-1&&Math.hypot(p.x-way[m.k][0],p.z-way[m.k][2])<.8)m.k++;
   if(g(p)){const r=[];for(let q=m;q.i;q=q.par)r.unshift(q.i);return r}
   const K=[Math.round(p.x*12),Math.round(p.y*8),Math.round(p.z*12),Math.round(p.vx*20),Math.round(p.vz*20),Math.round(p.yaw/20),p.ground,p.jd>0].join();
   if(!seen.has(K))seen.set(K,m)}
  const c=[...seen.values()];for(const m of c){const p=m.p;const q=way[m.k];m.s=-m.k*6+Math.hypot(p.x-q[0],p.z-q[2])+(p.ground?0:.2)-Math.hypot(p.vx,p.vz)*2+Math.max(0,G[1]-p.y)*.3+Math.random()*1.2}
  c.sort((a,b)=>a.s-b.s);S=c.slice(0,B);if(!S.length)return null}
 return null}
const only=process.argv[2]?.split(',').map(Number);for(const[n,l]of LANES.entries()){if(only&&!only.includes(n+1))continue;const w=mk(l),win=windowOf(l,w);
 let r=null,how='';
 if(win.length&&!l.blocks.some(b=>['step','ladderZ','honey'].includes(b[6]))){const f=win[win.length>>1];r=sim(l,w,t=>inp(0,1,0,t===f));how='timing'}
 if(!r)for(let f=0;f<30&&!r;f++){r=sim(l,w,t=>inp(0,1,0,t>=f));how='hold'} if(!r&&l.blocks.some(b=>b[6]==='honey'))for(let f=0;f<30&&!r;f++){r=sim(l,w,(t,p)=>inp(0,1,p.z>.8?-1:0,t===f));how='honey '+f} if(!r){r=edge(l,w);how='edge'} if(!r){r=beam(l,w);how='beam'}
 const walk=windowOf(l,w,false).length;
 console.log(n+1,l.name,r?`OK ${how} ${r.length}t`:'FAIL','sprintwin',win.join(' '),'walk',walk);
 out.push(r&&{win:how==='timing'?win.length:0,seq:r.map(i=>[i.f,i.s,+i.jump,Math.round(i.yaw)])})}
fs.writeFileSync(only?`d_${only.join('_')}.json`:'src/demos.json',JSON.stringify(out));
