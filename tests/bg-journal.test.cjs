const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createJournal}=require('../bg-journal.js');
const pos=()=>({p:Array(24).fill(0),bar:[0,0],off:[0,0],t:0,d:[],rolled:false,win:null});
function memory(){
 const data=new Map();return {data,async all(){return structuredClone([...data.values()])},async change(id,fn){
  const next=fn(structuredClone(data.get(id)));if(next)data.set(id,structuredClone(next));return structuredClone(next);
 }};
}
function setup(extra={}){
 const store=extra.store||memory(),secrets=new Map();let n=0,time=1000000;
 const storage={getItem:k=>secrets.get(k)||null,setItem:(k,v)=>secrets.set(k,v)};
 const journal=createJournal({store,storage,uuid:()=>`event-${++n}`,now:()=>++time,...extra});
 return {journal,store,secrets};
}
const meta={profile:'dad',mode:'ai',level:10};

test('snapshots capture positions immediately and preserve separate player histories',async()=>{
 const {journal:j}=setup();const s=pos();s.p[3]=2;
 j.ensure('dad-game',s,meta);s.p[3]=8;
 const move={a:3,b:1,d:2};const saved=j.record('dad-game','move',{before:pos(),move,after:s});s.p[3]=10;move.a=9;
 j.ensure('emil-game',pos(),{...meta,profile:'emil'});await saved;
 const dad=await j.exported('dad'),emil=await j.exported('emil');
 assert.equal(dad.games.length,1);assert.equal(emil.games.length,1);
 assert.equal(dad.games[0].events[0].data.position.p[3],2);
 assert.equal(dad.games[0].events[1].data.after.p[3],8);
 assert.equal(dad.games[0].events[1].data.move.a,3);
});

test('a resumed game retains its events and revision instead of being restarted',async()=>{
 const x=setup(),j=x.journal;j.ensure('game',pos(),meta);await j.record('game','roll',{pair:[3,1]});
 const again=setup({store:x.store}).journal;again.ensure('game',pos(),meta);
 await again.record('game','resume',{position:pos()});
 const [game]=await again.games();assert.equal(game.events.length,3);assert.equal(game.resumes,1);
 assert.deepEqual(game.events.map(e=>e.seq),[1,2,3]);
});

test('flagging targets the most recent computer decision and duplicate flags are idempotent',async()=>{
 const {journal:j}=setup();j.ensure('game',pos(),meta);
 assert.equal(await j.flag('game',pos()),false);
 const first=await j.record('game','decision',{position:pos(),sequence:[{a:3,b:2,d:1}]});
 await j.flag('game',pos());await j.flag('game',pos());
 assert.equal((await j.summary('dad')).flags,1);
 const second=await j.record('game','decision',{position:pos(),sequence:[]});
 await j.flag('game',pos());
 const [game]=await j.games();const flags=game.events.filter(e=>e.type==='flag');
 assert.deepEqual(flags.map(e=>e.data.decisionId),[first.id,second.id]);
});

test('wins, losses, abandoned rounds and training are counted separately',async()=>{
 const {journal:j}=setup();
 for(const [id,mode,winner,points] of [['a','ai',0,2],['b','ai',1,3],['c','train',0,1]]){
  j.ensure(id,pos(),{...meta,mode});await j.record(id,'result',{winner,points});
 }
 j.ensure('abandoned',pos(),meta);await j.record('abandoned','abandon',{});
 const sum=await j.summary('dad');assert.equal(sum.complete,2);assert.equal(sum.wins,1);assert.equal(sum.losses,1);
 assert.equal(sum.eligible,2);assert.equal((await j.games()).find(g=>g.id==='abandoned').status,'abandoned');
});

test('undo, changed difficulty and partial old saves are excluded from strength assessment',async()=>{
 const {journal:j}=setup();
 for(const [id,event,partial] of [['a','undo',false],['b','level',false],['c','resume',true]]){
  j.ensure(id,pos(),{...meta,partial});await j.record(id,event,{position:pos(),level:9});
  await j.record(id,'result',{winner:0,points:1});
 }
 const sum=await j.summary('dad');assert.equal(sum.complete,3);assert.equal(sum.eligible,0);
});

test('offline records survive sync failures and only a valid acknowledgment clears the queue',async()=>{
 let online=false,fail=true,calls=0;
 const {journal:j}=setup({config:{url:'https://emil-test.supabase.co',publishableKey:'sb_publishable_test'},online:()=>online,
 fetch:async(url,options)=>{
  calls++;if(url.includes('/auth/'))return {ok:true,json:async()=>({access_token:'test-access-secret',refresh_token:'test-refresh-secret',expires_in:3600})};
  if(fail)return {ok:false,status:503};
  const game=JSON.parse(options.body).game;return {ok:true,json:async()=>({id:game.id,revision:game.revision})};
 }});
 j.ensure('game',pos(),meta);await j.flush();assert.deepEqual(await j.sync(),{skipped:true});assert.equal(calls,0);
 online=true;assert.ok((await j.sync()).error);assert.equal((await j.summary('dad')).pending,1);
 fail=false;assert.equal((await j.sync()).sent,1);assert.equal((await j.summary('dad')).pending,0);
 assert.equal((await j.games()).length,1);
 const exported=JSON.stringify(await j.exported());assert.ok(!exported.includes('test-access-secret'));assert.ok(!exported.includes('test-refresh-secret'));
});

test('events written during an upload remain pending for the next synchronization',async()=>{
 let release,started;
 const uploading=new Promise(r=>started=r),hold=new Promise(r=>release=r);
 const {journal:j}=setup({config:{url:'https://emil-test.supabase.co',publishableKey:'sb_publishable_test'},
 fetch:async(url,options)=>{
  if(url.includes('/auth/'))return {ok:true,json:async()=>({access_token:'a',refresh_token:'b',expires_in:3600})};
  const game=JSON.parse(options.body).game;started();await hold;
  return {ok:true,json:async()=>({id:game.id,revision:game.revision})};
 }});
 j.ensure('game',pos(),meta);const syncing=j.sync();await uploading;
 await j.record('game','move',{position:pos()});release();await syncing;
 assert.equal((await j.summary('dad')).pending,1);
 assert.equal((await j.games())[0].ackedRevision,1);
});

test('missing or incorrect acknowledgments never mark data as synchronized',async()=>{
 const {journal:j}=setup({config:{url:'https://emil-test.supabase.co',publishableKey:'sb_publishable_test'},
 fetch:async url=>({ok:true,json:async()=>url.includes('/auth/')?{access_token:'a',refresh_token:'b',expires_in:3600}:{id:'different-game',revision:999}})
 });
 j.ensure('game',pos(),meta);assert.ok((await j.sync()).error);assert.equal((await j.summary('dad')).pending,1);
});

test('unconfigured sync and server-secret configurations never send journals',async()=>{
 for(const config of [{},{url:'https://emil-test.supabase.co',publishableKey:'sb_secret_never-public'},{url:'https://unrelated.example',publishableKey:'sb_publishable_test'}]){
  let calls=0;const {journal:j}=setup({config,fetch:async()=>{calls++;throw Error('must not send')}});
  j.ensure('game',pos(),meta);assert.deepEqual(await j.sync(),{skipped:true});assert.equal(calls,0);
  assert.equal((await j.summary('dad')).configured,false);
 }
});

test('the same device keeps its upload credential across sessions and profiles',async()=>{
 const tokens=[];
 const fetcher=async(url,options)=>{
  tokens.push(options.headers['X-Upload-Token']);
  return {ok:true,json:async()=>({id:'game',revision:JSON.parse(options.body).game.revision})};
 };
 const config={url:'https://emil-test.supabase.co',publishableKey:'sb_publishable_test'};
 const x=setup({config,fetch:fetcher});
 x.journal.ensure('game',pos(),meta);await x.journal.sync();
 const storage={getItem:k=>x.secrets.get(k),setItem:(k,v)=>x.secrets.set(k,v)};
 const second=setup({store:x.store,storage,config,fetch:fetcher}).journal;
 await second.record('game','resume',{});await second.sync();
 assert.match(tokens[0],/^[a-f0-9]{64}$/);assert.equal(tokens[0],tokens[1]);
 assert.ok(!JSON.stringify(await second.exported()).includes(tokens[0]));
});
