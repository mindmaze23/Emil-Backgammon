import{chromium}from'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}).catch(()=>chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}));
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log('CON',m.text().slice(0,140)));
await p.addInitScript(()=>{window.__raf=requestAnimationFrame;let n=0;window.requestAnimationFrame=f=>n++<1?__raf(f):0});
await p.goto(new URL('../dist/index.html',import.meta.url).href,{waitUntil:'domcontentloaded'});await p.waitForTimeout(800);
const shot=n=>p.screenshot({path:'test/'+n+'.jpg',type:'jpeg',quality:80});
await p.evaluate(()=>{window.c=1e6;__g.draw(c)});await shot('s_menu');
console.log(await p.evaluate(()=>{const r=[];for(let n=0;n<__g.lanes.length;n++){__g.go(n);__g.mode='play';__g.startDemo();const L=__g.DEMOS[n].seq.length;for(let i=0;i<L;i++)__g.tick();r.push((n+1)+':'+__g.lane.done(__g.gh_.p))}return r.join(' ')}));
// real key input through tick(): lane 4 success & fail
console.log(await p.evaluate(()=>{const o=[];__g.go(0);__g.go(3);const d=__g.down;for(const f of[28,18]){__g.respawn();document.getElementById('msg').className='';const c=__g.S.res[3]?.ok||0;for(let t=0;t<60;t++){d.add('KeyW');d.add('CapsLock');t===f?d.add('Space'):d.delete('Space');__g.tick();if(document.getElementById('msg').className.match(/good|bad/)&&t>f+5)break}o.push(f,__g.S.res[3].ok-c,document.getElementById('msg').textContent,document.getElementById('stripN').textContent);d.clear()}return o}));
await p.evaluate(()=>{__g.draw(c+=16)});await shot('s_play');
await p.evaluate(()=>{__g.go(12);__g.startDemo();for(let i=0;i<30;i++)__g.tick();__g.draw(c+=16);__g.draw(c+=16)});await shot('s_demo');
await p.evaluate(()=>{for(let i=0;i<200&&__g.demo;i++)__g.tick();__g.go(19);__g.yaw=25;__g.view=1;__g.tick();for(let i=0;i<20;i++)__g.draw(c+=16)});await shot('s_neo');
await p.evaluate(()=>{__g.go(17);__g.yaw=20;__g.view=0;for(let i=0;i<20;i++)__g.draw(c+=16)});await shot('s_honey');
await p.setViewportSize({width:720,height:800});await p.evaluate(()=>{__g.mode='menu';for(let i=0;i<5;i++)__g.draw(c+=16)});await shot('s_m720');
await b.close();
