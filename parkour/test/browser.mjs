// Drives the built game: every demo through the game loop, a full course and endless run on autopilot, progress, and screenshots.
import{chromium}from'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&!/ERR_|Failed to load/.test(m.text())&&console.log('CON',m.text().slice(0,200)));
await p.addInitScript(()=>{window.__raf=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<1?__raf(f):0});
await p.goto(new URL('../dist/index.html',import.meta.url).href,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g?.mode==='menu',null,{timeout:20000});await p.waitForTimeout(500);
const shot=async(n,f='()=>{}')=>{await p.evaluate(`(${f})();window.c=(window.c||1e6);for(let i=0;i<14;i++)__g.draw(c+=1)`);await p.screenshot({path:'test/'+n+'.jpg',type:'jpeg',quality:82})};
await shot('s_menu');await shot('s_zones',"()=>__g.tab('zones')");
console.log(await p.evaluate(()=>{__g.mode='play';const D=__g.DEMOS,bad=[];
  // autopilot: feed the recorded solution as if it were the player's own keys
  const drive=id=>{const K={f:['KeyW','KeyS'],s:['KeyA','KeyD']},d=__g.down;const y=(__g.ctx.q||__g.ctx.c?.segs[__g.ctx.i]||__g.ctx.ch?.segs[__g.ctx.i]).yaw;for(const k of D[id].seq){d.clear();if(k[0])d.add(K.f[k[0]>0?0:1]);if(k[1])d.add(K.s[k[1]>0?0:1]);if(k[2])d.add('Space');if(k[4])d.add('CapsLock');__g.yaw=k[3]+y;__g.tick()}d.clear()};
  let n=0;for(const id in __g.W.ex){__g.enter(id);const o=__g.S.res[id]?.ok||0;drive(id);n++;if((__g.S.res[id]?.ok||0)!==o+1)bad.push(id)}
  const out=[`${n} exercises, failed: ${bad.join()||'none'}`];
  for(const c of __g.W.courses){__g.enter(c.id);for(let i=0;i<c.segs.length;i++){if(__g.ctx.i!==i){out.push(c.id+' stuck at '+i);break}__g.respawn();drive(c.segs[i].l.id)}out.push(c.id+' '+JSON.stringify(__g.S.course[c.id]&&{t:__g.S.course[c.id].t,falls:__g.S.course[c.id].falls,path:__g.S.course[c.id].path?.length}))}
  __g.enter('endless');for(let i=0;i<25;i++){__g.respawn();const s=__g.ctx.ch.segs[__g.ctx.i];if(!s){out.push('no segment');break}drive(s.l.id)}out.push('endless '+__g.S.endless);const m=__g.W.w.m.size;__g.leave();out.push('blocks removed after endless '+(m-__g.W.w.m.size));
  out.push('advice '+JSON.stringify(__g.advise()),'stars '+__g.stars('b1'));
  __g.enter('t1');__g.down.add('KeyW');__g.down.add('CapsLock');for(let i=0;i<4;i++)__g.tick();__g.down.add('Space');for(let i=0;i<14;i++)__g.tick();__g.down.clear();out.push('jam check: '+document.getElementById('msg').textContent);return out.join('\n')}));
await shot('s_ex',"()=>{__g.enter('o3');__g.view=0}");await shot('s_free',"()=>{__g.enter('b1');__g.leave();__g.view=1;__g.yaw=-60;__g.pitch=14}");
await shot('s_hub',"()=>{__g.enter('b1');__g.leave();Object.assign(__g.A.p,{x:.5,z:14.5});__g.A.pr=__g.A.p.clone();__g.view=0;__g.yaw=0;__g.pitch=0}");
await shot('s_course',"()=>{__g.enter('c3');__g.view=1;__g.pitch=20}");await shot('s_demo',"()=>{__g.enter('n1');__g.startDemo();for(let i=0;i<9;i++)__g.tick()}");await shot('s_rec',"()=>{__g.menu();__g.tab('records')}");
await p.setViewportSize({width:720,height:800});await shot('s_m720',"()=>__g.tab('day')");
await b.close();
