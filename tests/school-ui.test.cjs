const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const storage={getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}};
function launch(){
 const elements={},timers=[];
 function element(){return {dataset:{},classList:{add(){}},setAttribute(){},append(){},replaceChildren(){}}}
 const context=vm.createContext({localStorage:storage,document:{getElementById:id=>elements[id]??=element(),createElement:element,addEventListener(){}},navigator:{onLine:false},crypto:require('node:crypto').webcrypto,performance,clearTimeout(){},setTimeout(f){timers.push(f)},setInterval(){},addEventListener(){},scrollTo(){}});
 context.window=context;context.MayaVoice={stop(){},speak(){}};context.FamilyAccess={isFamily:true,profiles:[{id:'emil',label:'אמיל',icon:'🎲'},{id:'nur',label:'נור',icon:'🐲'},{id:'dad',label:'אבא',icon:'☕'},{id:'mom',label:'אמא',icon:'🌷'},{id:'guest',label:'אורח',icon:'👋'}]};
 for(const f of ['profiles','practice','chess','engine','lessons','school'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),context);
 return code=>{if(code==='timer')return timers.pop()();return vm.runInContext(code,context)};
}
test('play each lesson, retry mistakes, resume a full game, isolate guests',()=>{
 storage['emil.club.active.v1']='nur';
 let run=launch();
 run("openTask(0);tap('e2');tap('f3');el('hint').onclick();tap('e3')");
 assert.equal(run('stat(0).errors'),1);assert.equal(run('stat(0).clean'),false);
 for(let k=0;k<29;k++)assert.ok(run('openTask('+k+');tap(active[1].slice(0,2));tap(active[1].slice(2));done'));
 assert.equal(run('stat(0).clean'),true);
 run("openTask(29);tap('d2');tap('d4')");run('timer');
 run=launch();assert.equal(run("el('resume').onclick();game.history().length"),6);
 run("game=new Chess('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1');tap('e1');tap('e8');home()");
 assert.equal(run("el('meter').value"),30);
 const pending=()=>Object.keys(storage).filter(k=>k.startsWith('club.practice.')).length;
 const n=pending();assert.ok(n>=30);
 storage['emil.club.active.v1']='guest';run=launch();
 assert.equal(run("el('meter').value"),0);
 run("openTask(0);tap('e2');tap('e3')");assert.equal(pending(),n);
});
