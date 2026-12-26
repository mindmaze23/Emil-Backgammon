// Old results are carried over; real key presses walk from the plaza's bridge onto a pad and start its exercise.
import{chromium}from'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:500,height:320}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{if(!localStorage.getItem('emil-parkour-2'))localStorage.setItem('emil-parkour-1',JSON.stringify({ver:2,sens:73,res:{0:{h:[1,1,1,1,1,1,1,1,1,1],ok:11,n:13},7:{h:[1],ok:1,n:2},11:{h:[1,1,1],ok:3,n:3}}}))});
await p.goto(new URL('../dist/index.html',import.meta.url).href,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g?.mode==='menu',null,{timeout:30000});
console.log('carried over',await p.evaluate(()=>[__g.S.sens,__g.stars('b1'),__g.stars('m5'),__g.stars('p1'),JSON.stringify(__g.advise())]));
await p.click('#play');await p.waitForFunction(()=>__g.mode==='play',null,{timeout:9000});
await p.evaluate(()=>{const g=__g.W.pads.find(p=>p.id==='b1');Object.assign(__g.A.p,{x:g.x+.5,z:g.z-2.5});__g.yaw=0});
await p.keyboard.down('KeyW');await p.waitForFunction(()=>__g.ctx.k==='ex',null,{timeout:15000});await p.keyboard.up('KeyW');console.log('entered',await p.evaluate(()=>[__g.ctx.id,__g.mode]));
await p.keyboard.press('KeyH');await p.waitForTimeout(300);console.log('left',await p.evaluate(()=>[__g.ctx.k,__g.A.p.y.toFixed(2)]));await b.close();
