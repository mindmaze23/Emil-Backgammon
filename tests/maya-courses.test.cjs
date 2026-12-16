const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({});for(const file of ['engine.js','bg-engine.js','maya-courses.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+file,'utf8'),ctx);
const courses=vm.runInContext('mayaCourses',ctx);
for(const [game,lessons] of Object.entries(courses))for(let i=0;i<lessons.length;i++)test(game+': '+lessons[i].title,()=>{
 assert.equal(lessons.length,10);assert.equal(lessons[i].tasks.length,3);
 for(let j=0;j<3;j++){
  const task=lessons[i].tasks[j];
  if(task.kind==='choice'){assert.ok(task.answer>=0&&task.answer<task.options.length);continue}
  const name=`mayaCourses.${game}[${i}].tasks[${j}]`;
  if(game==='draughts')assert.ok(vm.runInContext(`checkers(mayaDPosition(${name}),1).some(m=>m.path.map(sq).join(',')===${name}.path.join(','))`,ctx),JSON.stringify(task));
  else assert.ok(vm.runInContext(`sequences(mayaBPosition(${name})).some(turn=>JSON.stringify(turn.map(m=>[m.a===-1?0:m.a+1,m.b===24?25:m.b+1]))===JSON.stringify(${name}.route))`,ctx),JSON.stringify(task));
 }
});
