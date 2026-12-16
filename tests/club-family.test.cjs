const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const origin='https://mindmaze23.github.io';
const req=(body,token)=>new Request('https://example/functions/v1/club-family',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(token?{'X-Family-Token':token}:{})},body:JSON.stringify(body)});
test('family PIN creates an opaque expiring session, validates and revokes it; bad codes and forged sessions fail',async()=>{
 const {makeHandler}=await import('../supabase/functions/club-family/handler.mjs');
 const sessions=new Map(),salt='fixture-salt',pin_hash=crypto.pbkdf2Sync('123456',salt,210000,32,'sha256').toString('hex');
 const fetcher=async(url,opt)=>{
  const path=new URL(url).pathname,body=opt.body?JSON.parse(opt.body):null;
  if(path.endsWith('club_gate_attempt'))return Response.json(true);
  if(path.endsWith('club_family_config'))return Response.json([{salt,pin_hash,profiles:[{id:'mom',label:'אמא'}]}]);
  if(path.endsWith('club_family_sessions')){
   if(opt.method==='POST'){sessions.set(body.token_hash,body);return Response.json([body])}
   const hash=new URL(url).searchParams.get('token_hash').slice(3),session=sessions.get(hash);
   if(opt.method==='DELETE'){sessions.delete(hash);return Response.json([])}
   return Response.json(session?[session]:[]);
  }throw Error(url);
 };
 const fn=makeHandler({url:'https://example',key:'server-only',fetcher});
 assert.equal((await fn(req({action:'login',pin:'000000'}))).status,401);
 const login=await fn(req({action:'login',pin:'123456'}));assert.equal(login.status,200);const result=await login.json();assert.match(result.token,/^[a-f0-9]{64}$/);assert.ok(result.expiresAt>Date.now());
 assert.ok(!JSON.stringify([...sessions.values()]).includes(result.token));
 assert.equal((await fn(req({action:'validate'},'b'.repeat(64)))).status,401);
 assert.equal((await fn(req({action:'validate'},result.token))).status,200);
 assert.equal((await fn(req({action:'logout'},result.token))).status,200);
 assert.equal((await fn(req({action:'validate'},result.token))).status,401);
});
test('rate limiting, origin and body limits are enforced before PIN verification',async()=>{
 const {makeHandler}=await import('../supabase/functions/club-family/handler.mjs');let calls=0;
 const fn=makeHandler({url:'https://example',key:'server-only',fetcher:async()=>{calls++;return Response.json(false)}});
 assert.equal((await fn(req({action:'login',pin:'123456'}))).status,429);assert.equal(calls,1);
 assert.equal((await fn(new Request('https://example',{method:'POST',body:'{}'}))).status,403);
 assert.equal((await fn(req({padding:'x'.repeat(1025)}))).status,413);assert.equal(calls,1);
});
test('public journal audience is assigned by the server and a family profile requires a valid session',async()=>{
 const {makeHandler}=await import('../supabase/functions/club-journal/handler.mjs');let packet;
 const fn=makeHandler({url:'https://example',key:'server',fetcher:async(url,opt)=>{packet=JSON.parse(opt.body);return Response.json({id:packet.game.id,revision:packet.game.revision})}});
 const journal=(profile,audience)=>new Request('https://example',{method:'POST',headers:{Origin:origin,'X-Upload-Token':'a'.repeat(64)},body:JSON.stringify({game:{id:'test',revision:1,profile,audience,events:[]}})});
 assert.equal((await fn(journal('mom','public'))).status,401);
 assert.equal((await fn(journal('public','family'))).status,200);assert.equal(packet.game.audience,'public');
});
