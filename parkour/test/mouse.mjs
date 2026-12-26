// Checks that moving the mouse turns the camera without a button: locked, refused, and re-locked.
import{chromium}from'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
for(const refuse of[false,true]){const p=await b.newPage({viewport:{width:900,height:600}});p.on('pageerror',e=>console.log('ERR',e.message));
 if(refuse)await p.addInitScript(()=>{window.__real=Element.prototype.requestPointerLock;Element.prototype.requestPointerLock=()=>Promise.reject(new Error('no'))});
 await p.goto(new URL('../dist/index.html',import.meta.url).href,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g?.mode==='menu',null,{timeout:30000});
 await p.click('#play');await p.waitForFunction(()=>__g.mode==='play',null,{timeout:8000});await p.waitForTimeout(600);
 const st=()=>p.evaluate(()=>({lock:!!document.pointerLockElement,mode:__g.mode,yaw:+__g.yaw.toFixed(1)}));
 await p.mouse.move(400,300);const a=await st();await p.mouse.move(480,300,{steps:5});const c=await st();console.log(refuse?'refused':'normal',a,c,a.yaw!==c.yaw?'turns without a click':'FAIL');
 if(refuse){await p.mouse.move(899,300);const e=await st();await p.waitForTimeout(500);const f=await st();console.log('edge keeps turning',f.yaw>e.yaw+3);
  await p.evaluate(()=>{Element.prototype.requestPointerLock=__real});await p.mouse.click(450,300);await p.waitForFunction(()=>document.pointerLockElement,null,{timeout:8000}).catch(()=>console.log('RELOCK FAILED'));console.log('after click',await st())}
 await p.evaluate(()=>document.exitPointerLock());await p.waitForTimeout(400);console.log('exit ->',(await st()).mode);await p.close()}
await b.close();
