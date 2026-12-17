const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
test('generated backgammon dilemmas are distinct, legal, and both target choices pass their own assessment',()=>{
 const c=vm.createContext({Math,Date});vm.runInContext(read('bg-engine.js')+'\n'+read('bg-training.js'),c);
 const count=vm.runInContext(`let ids=new Set(),seed=7812;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<100;i++){const x=BGTraining.generate(rng,[...ids],i%5+1);if(!x)throw Error('no dilemma');ids.add(x.id);for(const choice of x.choices){if(!sequences(x.pos).some(y=>JSON.stringify(y)===JSON.stringify(choice.seq)))throw Error('illegal');if(!BGTraining.assess(x.pos,choice.seq.reduce(apply,x.pos),{turns:0,goal:x.choices.indexOf(choice),choices:x.choices}).ok)throw Error('incorrect assessment')}}ids.size`,c);assert.equal(count,100);
});
test('chess puzzle examples have exact forced mate in two and three moves',()=>{
 const c=vm.createContext({Math,Date});vm.runInContext(read('chess.js')+'\n'+read('chess-puzzle-core.js'),c);
 for(const [fen,depth] of [['8/8/8/k7/2K5/8/4Q3/8 w - - 0 1',2],['R7/8/7R/8/2K5/8/6k1/8 w - - 0 1',3]]){
 c.fen=fen;c.depth=depth;assert.equal(vm.runInContext('ChessPuzzles.force(new Chess(fen),depth-1,new Map())',c),false);assert.ok(vm.runInContext('ChessPuzzles.winning(new Chess(fen),depth).length',c))}
});
