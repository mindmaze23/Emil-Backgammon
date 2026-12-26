// Two and three players in one room: see each other, change place, react, race, leave. Runs once with direct links and once through the relay only.
import{chromium}from'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
for(const direct of[true,false]){const c=await b.newContext({viewport:{width:760,height:520}}),P=[];await c.addInitScript(d=>{globalThis.__localRelay=1;if(!d)globalThis.__noDirect=1;let L;try{L=sessionStorage}catch{}},direct);
  const u=new URL('../dist/index.html',import.meta.url).href;
  for(let i=0;i<3;i++){const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',i,e.message));await p.goto(u+(i?'#room-abcdefghjkmn':''),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g?.mode==='menu',null,{timeout:30000});P.push(p)}
  // hidden tabs do not animate, so the test drives the ticks itself
  const go=async(p,n,keys=[])=>p.evaluate(async([n,keys])=>{__g.down.clear();keys.forEach(k=>__g.down.add(k));for(let i=0;i<n;i++){__g.tick();await new Promise(r=>setTimeout(r,20))}__g.down.clear()},[n,keys]);
  await P[0].evaluate(()=>{__g.S.nick=0;__g.S.look=0;__g.openRoom('abcdefghjkmn')});await P[1].click('[data-act=join]');await P[2].evaluate(()=>__g.openRoom('abcdefghjkmn'));
  for(const p of P)await p.waitForFunction(()=>__g.room.peers.size===2,null,{timeout:8000});
  if(direct)for(const p of P)await p.waitForFunction(()=>[...__g.room.peers.values()].every(p=>p.dc?.readyState==='open'),null,{timeout:15000}).catch(()=>console.log('no direct link'));
  for(const p of P)await p.evaluate(()=>{__g.mode='play'});
  await P[0].evaluate(()=>__g.enter('b4'));await go(P[0],50,['KeyW']);await new Promise(r=>setTimeout(r,400));
  console.log(direct?'direct':'relay',await P[1].evaluate(()=>[...__g.room.peers.values()].map(p=>[p.x,!!p.direct,p.s.length])),'sent by relay',await P[0].evaluate(()=>__g.room.q.n));
  const at=await P[0].evaluate(()=>[__g.A.p.x,__g.A.p.z]);await go(P[0],60);const seen=await P[1].evaluate(()=>{const p=[...__g.room.peers.values()].find(p=>p.x==='b4');let v;for(let i=0;i<200;i++)v=__g.room.view(p,16);return[v.x,v.z]}),end=await P[0].evaluate(()=>[__g.A.p.x,__g.A.p.z]);
  console.log('position error in blocks',Math.hypot(seen[0]-end[0],seen[1]-end[1]).toFixed(3));
  await P[0].evaluate(()=>__g.emote(0));await P[0].waitForTimeout(200);console.log('reaction shown',await P[1].evaluate(()=>[...__g.crew.values()].some(c=>c.bub)));
  await P[0].evaluate(()=>__g.startRace('c1'));await P[1].waitForFunction(()=>/מרוץ/.test(document.getElementById('msg').textContent));await P[1].evaluate(()=>__g.joinRace());
  const held=await P[1].evaluate(()=>{const z=__g.A.p.z,x=__g.A.p.x;__g.down.add('KeyW');for(let i=0;i<10;i++)__g.tick();__g.down.clear();return Math.hypot(__g.A.p.z-z,__g.A.p.x-x)});
  if(direct){await P[1].bringToFront();await P[1].waitForTimeout(600);await P[1].screenshot({path:'test/s_race.jpg',type:'jpeg'})}
  for(const p of[P[0],P[1]])await p.evaluate(()=>{__g.ctx.race.at=performance.now()-1});
  await P[0].evaluate(()=>{const drive=id=>{const y=__g.ctx.c.segs[__g.ctx.i].yaw,d=__g.down;for(const k of __g.DEMOS[id].seq){d.clear();if(k[0])d.add(k[0]>0?'KeyW':'KeyS');if(k[1])d.add(k[1]>0?'KeyA':'KeyD');if(k[2])d.add('Space');if(k[4])d.add('CapsLock');__g.yaw=k[3]+y;__g.tick()}d.clear()};const S=__g.ctx.c.segs;for(let i=0;i<S.length;i++){__g.respawn();drive(S[i].l.id)}});
  await go(P[1],10);await P[0].waitForTimeout(500);console.log('held at start',held.toFixed(3),'| table on friend:',(await P[1].evaluate(()=>document.getElementById('crew').innerText)).replace(/\s+/g,' '));
  await P[2].evaluate(()=>__g.room.leave());await P[0].waitForTimeout(500);console.log('after one left',await P[0].evaluate(()=>[__g.room.peers.size,__g.crew.size]));
  if(direct){await P[0].bringToFront();await P[0].evaluate(()=>{__g.leave();__g.A.p.x=1;__g.A.p.z=-10.5;__g.A.pr=__g.A.p.clone()});await P[1].evaluate(()=>{__g.S.look=1;__g.room.look({n:9,c:1});__g.leave();Object.assign(__g.A.p,{x:2.2,z:-6});__g.yaw=170});await go(P[1],60);await P[0].evaluate(()=>{__g.view=0;__g.yaw=0;__g.pitch=8});await P[0].evaluate(()=>{const p=[...__g.room.peers.values()][0];__g.emote(1)});await P[1].evaluate(()=>__g.emote(1));await P[0].waitForTimeout(500);await P[0].screenshot({path:'test/s_pal.jpg',type:'jpeg'});await P[0].evaluate(()=>{__g.menu();__g.tab('pals')});await P[0].setViewportSize({width:1280,height:900});await P[0].waitForTimeout(500);await P[0].screenshot({path:'test/s_pals.jpg',type:'jpeg'})}
  await c.close()}
await b.close();
