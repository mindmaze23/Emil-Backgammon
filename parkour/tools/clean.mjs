import fs from'fs';import{World,Player}from'../src/engine.js';import{LANES,goalTest}from'../src/lanes.js';
const D=JSON.parse(fs.readFileSync('src/demos.json'));
D.forEach((d,n)=>{const l=LANES[n],w=new World;l.blocks.forEach(b=>w.fill(b));
 const go=q=>{const p=new Player(...l.start),J=[];for(const k of q){p.tick(w,{f:k[0],s:k[1],jump:!!k[2],sprint:true,sneak:false,yaw:k[3]});J.push(p.jumped)}return[goalTest(l)(p),J]};
 const[,J]=go(d.seq);const c=d.seq.map((k,i)=>[k[0],k[1],+J[i],k[3]]);
 if(go(c)[0])d.seq=c;else console.log('kept',n+1)});
fs.writeFileSync('src/demos.json',JSON.stringify(D));
