const {test}=require('node:test');
const assert=require('node:assert/strict');
const handler=()=>import('../supabase/functions/bg-journal/handler.mjs');
const origin='https://mindmaze23.github.io',token='a'.repeat(64);
const request=(body,headers={})=>new Request('https://example.supabase.co/functions/v1/bg-journal',{
 method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Upload-Token':token,...headers},body:JSON.stringify(body)
});

test('upload credential is hashed and never stored with the journal',async()=>{
 const {makeHandler}=await handler();let packet;
 const fn=makeHandler({url:'https://example.supabase.co',key:'server-only',fetcher:async(url,options)=>{
  packet=JSON.parse(options.body);assert.equal(options.headers.Authorization,'Bearer server-only');
  return Response.json({id:packet.game.id,revision:packet.game.revision});
 }});
 const result=await fn(request({game:{id:'game-id',revision:1,events:[]}}));
 assert.equal(result.status,200);assert.match(packet.owner_key,/^[a-f0-9]{64}$/);assert.notEqual(packet.owner_key,token);
 assert.ok(!JSON.stringify(packet).includes(token));
 assert.deepEqual(await result.json(),{id:'game-id',revision:1});
});

test('wrong origins, missing credentials and invalid packets cannot reach the database',async()=>{
 const {makeHandler}=await handler();let calls=0;
 const fn=makeHandler({url:'https://example.supabase.co',key:'secret',fetcher:async()=>{calls++;throw Error()}});
 assert.equal((await fn(request({}, {Origin:'https://other.example'}))).status,403);
 assert.equal((await fn(request({}, {'X-Upload-Token':''}))).status,401);
 assert.equal((await fn(request({}))).status,400);assert.equal(calls,0);
});

test('CORS preflight works and database failures are never reported as successful uploads',async()=>{
 const {makeHandler}=await handler();
 const fn=makeHandler({url:'https://example.supabase.co',key:'secret',fetcher:async()=>new Response('private database details',{status:500})});
 const cors=await fn(new Request('https://example.supabase.co/functions/v1/bg-journal',{method:'OPTIONS',headers:{Origin:origin}}));
 assert.equal(cors.status,204);assert.equal(cors.headers.get('Access-Control-Allow-Origin'),origin);
 const result=await fn(request({game:{events:[]}}));assert.equal(result.status,503);
 assert.ok(!(await result.text()).includes('private database details'));
});
