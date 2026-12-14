const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});
vm.runInContext(['chess.js','lessons.js'].map(p=>fs.readFileSync(__dirname+'/../'+p,'utf8')).join('\n')+'\nthis.course=course;this.Chess=Chess',ctx);
for(const [title,_,tasks] of ctx.course)test(title,()=>{
 assert.equal(tasks.length,3);
 for(const a of tasks){
  const g=ctx.lessonPosition(a),m=a[1];
  assert.ok(!new ctx.Chess(g.fen().replace(' w ',' b ').replace(' d6 ',' - ')).in_check(),m);
  if(!m){assert.equal(g.history().length,4);continue}
  assert.ok(g.move({from:m.slice(0,2),to:m.slice(2),promotion:'q'}),m);
  if(title==='שח ומט')assert.ok(g.in_checkmate());
 }
});
