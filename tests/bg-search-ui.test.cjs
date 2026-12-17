const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','backgammon.html'),'utf8');
const ai=html.slice(html.indexOf('function ai(){'),html.indexOf('function playRoute(route)'));
function setup(level=10){
 const workers=[],timers=new Map(),played=[];
 const move={a:1,b:4,d:3},status={textContent:''};
 const c=vm.createContext({
  mode:'ai',trainingDone:()=>false,s:{rolled:true,win:null,t:1},epoch:1,waiting:false,planned:[],bgSearch:null,
  BGJournal:{snapshot:x=>x},logGameEvent:()=>{},isAI:()=>true,legal:()=>[move],$:id=>id==='level'?{value:String(level)}:status,
  play:m=>played.push(m),end:()=>played.push('pass'),
  rankBG:()=>[{seq:[move]}],
  Worker:class {constructor(){workers.push(this)}terminate(){this.terminated=true}postMessage(data){this.data=data}},
  setTimeout:fn=>{const key=timers.size+1;timers.set(key,fn);return key},
  clearTimeout:key=>timers.delete(key)
 });
 vm.runInContext(ai,c);return {c,workers,timers,played,move,status,run:code=>vm.runInContext(code,c)};
}

test('master progress keeps the UI free and duplicate AI calls cannot start a second worker',()=>{
 const x=setup();x.run('ai();ai()');assert.equal(x.workers.length,1);
 assert.match(x.status.textContent,/6/);
 x.workers[0].onmessage({data:{seq:[x.move],done:false}});
 assert.equal(x.played.length,0);
 x.workers[0].onmessage({data:{seq:[x.move],done:true}});
 assert.deepEqual(x.played,[x.move]);assert.equal(x.c.bgSearch,null);
 assert.equal(x.workers[0].terminated,true);assert.equal(x.timers.size,0);
});

test('a watchdog uses the most recent complete search result',()=>{
 const x=setup();x.run('ai()');
 const best={a:4,b:10,d:6};
 x.workers[0].onmessage({data:{seq:[best],done:false}});
 [...x.timers.values()][0]();assert.deepEqual(x.played,[best]);
});

test('cancelled and stale search results never play in a new game',()=>{
 for(const change of ['bgSearch.cancel()','epoch++','s={...s}']){
  const x=setup();x.run('ai();'+change);
  x.workers[0].onmessage({data:{seq:[x.move],done:true}});
  assert.deepEqual(x.played,[]);assert.equal(x.workers[0].terminated,true);
 }
 for(const prefix of ['function resumeGame(m,explicit=false){','function start(m,reset=false,slot=null){','function quiz(){']){
  const start=html.indexOf(prefix);assert.ok(start>=0&&html.slice(start,start+600).includes('bgSearch?.cancel();'));
 }
 assert.match(html,/function undo\(\)\{[^\n]*bgSearch\?\.cancel\(\)/);
});

test('older difficulty responses and worker failures still produce a legal fallback',()=>{
 const x=setup(9);x.run('ai()');x.workers[0].onmessage({data:[x.move]});
 assert.deepEqual(x.played,[x.move]);
 const y=setup();y.run('ai()');y.workers[0].onerror();
 assert.deepEqual(y.played,[y.move]);
});

test('professional sends exactly level ten to the existing master worker',()=>{
 const x=setup(11);x.run('ai()');assert.equal(x.workers[0].data.level,10);
 assert.match(x.status.textContent,/6/);
});
