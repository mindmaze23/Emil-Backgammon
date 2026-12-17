const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const html=read('backgammon.html'),source=['bg-engine.js','bg-training.js','bg-master.js','bg-routes.js','bg-match.js'].map(read).join('\n');
const M=vm.runInNewContext(source+'\nMatch25');
test('opening ties reroll and doubles require ownership before rolling',()=>{
 const rolls=[2,2,3,6],m=M.next(),s={t:0,rolled:false,win:null};
 assert.deepEqual([...M.opening(()=>rolls.shift())],[3,6]);
 assert.ok(!M.can(m,s));m.opening=false;s.rolled=true;assert.ok(!M.can(m,s));s.rolled=false;
 assert.ok(M.offer(m,s));assert.ok(!M.offer(m,s));M.respond(m,true);
 assert.equal(m.owner,1);assert.equal(m.cube,2);assert.ok(!M.can(m,s));
 s.t=1;M.offer(m,s);M.respond(m,true);assert.equal(m.owner,0);
 M.settle(m,0,2);assert.equal(m.score[0],8);assert.ok(!M.settle(m,0,2));
 const n=M.next(m);assert.equal(n.cube,1);assert.equal(n.owner,null);
});
test('drop pays previous stake; Crawford once, then cube reactivates',()=>{
 let m=M.next();m.score=[22,20];m.opening=false;
 M.offer(m,{t:1,win:null});M.respond(m,true);
 M.offer(m,{t:0,win:null});M.respond(m,false);assert.equal(m.score[0],24);
 m=M.next(m);m.opening=false;assert.ok(m.crawford);assert.ok(!M.can(m,{t:1,win:null}));
 M.settle(m,1,1);m=M.next(m);m.opening=false;
 assert.ok(!m.crawford);assert.ok(M.wantsDouble(m,{t:1,win:null}));
 M.offer(m,{t:1,win:null});M.respond(m,true);M.settle(m,1,3);
 assert.equal(m.score[1],27);assert.ok(m.over);assert.throws(()=>M.next(m));
});
function ui(){
 const el=()=>({style:{},classList:{toggle(){},add(){}},append(){},setAttribute(){},checked:false});
 const elements={level:{value:'3'}},saved={},events=[];
 const c=vm.createContext({
  player:{id:'nur',label:'נור'},playerData:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},
  BGJournal:{newId:()=>Math.random(),ensure(){},record(id,t,d){events.push(t);return Promise.resolve()},snapshot:s=>s,flush:async()=>{},sync(){}},
  document:{getElementById:k=>elements[k]??=el(),createElement:el,querySelectorAll:()=>[]},
  window:{addEventListener(){}},navigator:{},clearTimeout(){},setTimeout(){},confirm:()=>true
 });
 const script=html.slice(html.indexOf('const $=id=>'),html.indexOf('}boot();')+1);
 vm.runInContext(source+'\n'+script+'\nboot()',c);
 return {run:x=>vm.runInContext(x,c),events,saved};
}
test('separate saves, pending offer resumes, refusal and next round',()=>{
 const {run,events,saved}=ui();
 const old=saved['emil.v4.ai'];
 run("$('level').value='11';$('level').onchange();match.opening=false;s.t=1;offerCube(1)");
 assert.equal(run("match.pending"),1);
 run("$('level').value='5';$('level').onchange()");
 assert.equal(run("match"),null);assert.deepEqual(JSON.parse(saved['emil.v4.ai']).s,JSON.parse(old).s);assert.equal(JSON.parse(saved['emil.v4.ai']).journalId,JSON.parse(old).journalId);
 run("$('level').value='11';$('level').onchange()");
 assert.equal(run("$('accept').hidden"),false);
 run('answerCube(false)');assert.equal(run('match.score[1]'),1);
 assert.equal(run('scores.ai[1]'),0);assert.ok(events.includes('result'));
 run('nextRound()');assert.equal(run('match.number'),2);assert.equal(run('match.score[1]'),1);
 run('newGame()');assert.equal(run('match.score[1]'),0);
});
test('match result multiplies single, gammon, backgammon and finishes at 25',()=>{
 for(const base of [1,2,3]){
  const {run}=ui();
  run("$('level').value='11';$('level').onchange();match.cube=4;match.score=[21,2];s.win=0;s.p.fill(0);s.off=[15,"+(base===1?1:0)+"];s.bar[1]="+(base===3?1:0)+";conclude()");
  assert.equal(run('match.award'),4*base);assert.equal(run('match.over'),true);
  run('nextRound()');assert.equal(run('match.number'),1);
 }
});
test('pip counts start at 167 and follow hits, bar, bearoff and score alignment',()=>{
 const {run}=ui();
 assert.equal(run("$('pip0').textContent"),167);
 assert.equal(run("$('pip1').textContent"),167);
 run("s.p.fill(0);s.p[5]=1;s.p[2]=-1;s.off=[14,14];s.d=[3,3];s=apply(s,{a:5,b:2,d:3});draw()");
 assert.equal(run("$('pip0').textContent"),3);
 assert.equal(run("$('pip1').textContent"),25);
 run("s=apply(s,{a:2,b:24,d:3});scores.ai=[8,2];draw()");
 assert.equal(run("$('pip0').textContent"),0);
 assert.equal(run("$('numbers').textContent"),'2   ·   8');
});
test('resignation can be cancelled, stops AI and scores once for the computer',()=>{
 const {run,events}=ui();
 run("s.t=1;s.off[0]=1;confirm=msg=>{promptText=msg;return false};resign()");
 assert.equal(run('s.win'),null);assert.match(run('promptText'),/נקודה אחת/);
 run("confirm=()=>true;bgSearch={cancel(){cancelled=true}};resign();resign()");
 assert.ok(run('cancelled'));assert.equal(run('scores.ai[1]'),1);
 assert.equal(run('result().resignedBy'),0);assert.equal(events.filter(t=>t==='result').length,1);
 run("resumeGame('ai')");assert.equal(run('result().reason'),'resignation');
 run('nextRound()');assert.equal(run('s.win'),null);
});
test('professional resignation pays cube and warns when match ends',()=>{
 const {run}=ui();
 run("$('level').value='11';$('level').onchange();resign()");
 assert.equal(run('s.win'),null);
 run("match.opening=false;match.cube=4;match.score=[10,17];s.p.fill(0);s.p[5]=15;s.p[15]=-15;confirm=msg=>{promptText=msg;return true};resign()");
 assert.match(run('promptText'),/8 נקודות.*ינצח במאץ׳/);
 assert.equal(run('match.score[1]'),25);assert.ok(run('match.over'));
});
test('two player resignation uses turn and training cannot resign',()=>{
 const {run}=ui();
 run("resumeGame('two');s.t=1;resign()");assert.equal(run('s.win'),0);
 run("resumeGame('train');resign()");assert.equal(run('s.win'),null);
});

test('training cannot overwrite an in-progress normal or professional game',()=>{
 const {run,saved}=ui();
 run("s.p[23]--;s.p[22]++;s.d=[3,2];s.pair=[3,2];s.rolled=true;draw()");
 const ordinary=JSON.parse(saved['emil.v4.ai']);run("resumeGame('train');draw();resumeGame('ai')");
 assert.equal(run("JSON.stringify(s)"),JSON.stringify(ordinary.s));assert.equal(run("journalId"),ordinary.journalId);
 run("$('level').value='11';$('level').onchange();match.opening=false;s.p[23]--;s.p[22]++;draw()");
 const professional=JSON.parse(saved['emil.v4.match25']);run("resumeGame('train');$('level').value='5';$('level').onchange();resumeGame('ai')");
 assert.equal(run("JSON.stringify(s)"),JSON.stringify(professional.s));assert.equal(run("journalId"),professional.journalId);assert.equal(run("$('level').value"),'11');
});
test('training evaluates the intended alternative and stops without affecting score',()=>{
 const {run,events}=ui();run("resumeGame('train');firstChoice(training.choices[training.goal]);end()");assert.equal(run("training.correct"),1);assert.ok(run("training.firstRisk")>=0);
 run("while(!training.done)end()");assert.equal(run("training.turns"),run("2*training.target"));assert.ok(events.includes('training_result'));assert.equal(run("scores.train[0]+scores.train[1]"),0);
 run("resumeGame('ai');resumeGame('train')");assert.equal(run("training.done"),true);const id=run("training.id");run("start('train',true)");assert.notEqual(run("training.id"),id);
});
