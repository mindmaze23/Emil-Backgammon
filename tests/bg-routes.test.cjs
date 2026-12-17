const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path');const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
function setup(){const c=vm.createContext({});vm.runInContext(read('bg-engine.js')+'\n'+read('bg-routes.js'),c);return c}
const empty=()=>({p:Array(24).fill(0),bar:[0,0],off:[14,14],t:0,d:[],rolled:true,win:null});
const run=(c,code)=>JSON.parse(JSON.stringify(vm.runInContext(code,c)));

test('5-2 offers 7 using a legal order when the other intermediate point is blocked',()=>{
 const c=setup(),p=empty();p.p[10]=1;p.p[5]=-2;p.off[1]=13;p.d=[5,2];c.pos=p;
 const route=run(c,'routesFor(pos,10).find(r=>r.b===3)');assert.equal(route.total,7);
 assert.deepEqual(route.seq.map(m=>m.d),[2,5]);
});
test('double 3 offers 3, 6, 9 and 12 with maximum legal dice use',()=>{
 const c=setup(),p=empty();p.p[17]=1;p.p[23]=-1;p.d=[3,3,3,3];c.pos=p;
 assert.deepEqual(run(c,'routesFor(pos,17).map(r=>r.total).sort((a,b)=>a-b)'),[3,6,9,12]);
});
test('a combined destination cannot jump a blocked intermediate point',()=>{
 const c=setup(),p=empty();p.p[17]=1;p.p[14]=-2;p.off[1]=13;p.d=[3,3,3,3];c.pos=p;
 assert.deepEqual(run(c,'routesFor(pos,17)'),[]);
});
test('equivalent routes choose the path that hits an intermediate blot',()=>{
 const c=setup(),p=empty();p.p[10]=1;p.p[5]=-1;p.d=[5,2];c.pos=p;
 const r=run(c,'routesFor(pos,10).find(r=>r.b===3)');assert.equal(r.hits,1);assert.equal(r.seq[0].d,5);
});
test('route cache changes after a new roll on the same board object',()=>{
 const c=setup(),p=empty();p.p[17]=1;p.p[23]=-1;p.d=[5,2];c.pos=p;
 run(c,'routesFor(pos,17)');p.d=[3,3,3,3];assert.ok(run(c,'routesFor(pos,17)').some(r=>r.total===12));
});
test('double tapping bears off once and a combined destination plays the complete legal path',()=>{
 const c=setup(),html=read('backgammon.html');
 c.played=[];c.trainingDone=()=>false;c.draw=()=>{};c.isAI=()=>false;c.throwing=false;c.sel=null;c.lastPointTap=null;c.Date=Date;
 vm.runInContext('function legal(){return legalTurnSequences(s).filter(a=>a.length).map(a=>a[0])} function play(m){played.push(m);s=apply(s,m);if(s.off[s.t]===15)s.win=s.t}',c);
 vm.runInContext(html.slice(html.indexOf('function playRoute(route)'),html.indexOf('function name(i)')),c);
 let p=empty();p.p[2]=1;p.p[23]=-1;p.d=[3,1];c.s=p;
 vm.runInContext('pick(2);pick(2)',c);assert.equal(c.s.off[0],15);assert.equal(c.played.length,2);
 p=empty();p.p[10]=1;p.p[23]=-1;p.d=[5,2];c.s=p;c.played=[];c.lastPointTap=null;c.sel=null;
 vm.runInContext('pick(10);pick(3)',c);assert.equal(c.s.p[3],1);assert.equal(c.played.length,2);
});
