// Replays every demo inside the full world (turned to its zone's direction), every course link, and 300 endless links.
import fs from'fs';import{buildWorld,Chain,replay}from'../src/academy.js';import{World}from'../src/engine.js';
const D=JSON.parse(fs.readFileSync(new URL('../src/demos.json',import.meta.url))),W=buildWorld(D);let bad=[],n=0;
const play=(w,q,id)=>{n++;return replay(w,q,D[id])};
for(const id in W.ex)if(!play(W.w,W.ex[id],id))bad.push(id+'@rot'+W.ex[id].rot);
for(const c of W.courses){if(c.segs.length<c.n)bad.push(c.id+' short '+c.segs.length);c.segs.forEach((s,i)=>play(W.w,s,s.l.id)||bad.push(`${c.id}#${i} ${s.l.id} rot${s.rot}`))}
for(let seed=1;seed<=10;seed++){const w=new World;w.fill([-1,90,-1,1,90,1,'base']);const c=new Chain(w,0,90,0,0,seed*7919,{demos:D,box:[-60,-60,60,60,60,130]});for(let i=0;i<30;i++){const s=c.add(1+i%3,2+i%3);if(!s){bad.push('endless stuck '+seed+'#'+i);break}if(!play(w,s,s.l.id))bad.push('endless '+s.l.id+' rot'+s.rot)}}
console.log(n,'replays,',bad.length?'FAILED '+bad.join(', '):'all succeed');if(bad.length)process.exitCode=1;
