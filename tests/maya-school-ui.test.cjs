const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function launch(game='draughts',family=false,active='mom',storage={}){
 const elements={};function element(){return {dataset:{},classList:{add(){}},setAttribute(){},append(...items){(this.children??=[]).push(...items)},after(){},replaceChildren(){this.children=[]},querySelector(){return element()},querySelectorAll(){return []}}}
 const ctx=vm.createContext({localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},document:{addEventListener(){},getElementById:id=>elements[id]??=element(),createElement:element,querySelector:element},location:{search:'?game='+game},navigator:{onLine:false},URLSearchParams,performance,crypto:require('node:crypto').webcrypto,setTimeout(){},setInterval(){},addEventListener(){},scrollTo(){},MayaVoice:{stop(){},speak(){}}});
 ctx.window=ctx;ctx.FamilyAccess={isFamily:family,analytics:false,profiles:[{id:'emil',label:'אמיל'},{id:'mom',label:'אמא'}]};storage['emil.club.active.v1']=active;
 for(const f of ['profiles','practice','engine','bg-engine','maya-courses','maya-school'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),ctx);
 return code=>vm.runInContext(code,ctx);
}
for(const game of ['draughts','backgammon'])test('complete every '+game+' lesson with actual move and answer handlers',()=>{
 const run=launch(game);assert.equal(run('player.id'),'public');
 for(let n=0;n<30;n++){
  run('openTask('+n+')');
  if(run('current.kind')==='choice')run("choices.children[current.answer].onclick()");
  else if(game==='draughts')run("for(const square of current.path)tapD(square)");
  else run("for(const [a,b] of current.route){tapB(a);tapB(b)}");
  assert.equal(run('done'),true,'task '+n);assert.equal(run('stat('+n+').clean'),true);
 }
 run('home()');assert.equal(run("el('meter').value"),30);
});
test('public storage does not reuse family scores; mother and Emil keep separate progress',()=>{
 const storage={};let run=launch('draughts',true,'mom',storage);run('openTask(0);choices.children[current.answer].onclick()');
 run=launch('draughts',true,'emil',storage);assert.equal(run("el('meter').value"),0);
 run=launch('draughts',false,'mom',storage);assert.equal(run("el('meter').value"),0);
 run=launch('draughts',true,'mom',storage);assert.equal(run("el('meter').value"),1);
});
