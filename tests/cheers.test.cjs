const {test}=require('node:test'),assert=require('node:assert/strict'),{Room,hitMeter,facing,turn,rand,validCode}=require('../cheers-core.js');
function pair(){
 const w={t:1e6,lose:false,log:[],rooms:[],q:[]};
 w.add=opt=>{const r=new Room({send:m=>{if(!w.lose)w.q.push([r,JSON.parse(JSON.stringify(m))])}},Object.fromEntries(['peer','leap','arrive','gone','full','aim','thrown','incoming','miss'].map(k=>[k,(...a)=>w.log.push([w.rooms.indexOf(r),k,...a])])),{now:()=>w.t,...opt});w.rooms.push(r);return r};
 w.flush=()=>{let n=0;while(w.q.length){assert.ok(++n<200,'message loop');const[from,m]=w.q.shift();for(const r of w.rooms)if(r!==from)r.recv(m)}};
 w.run=ms=>{for(let i=0;i<ms;i+=500){w.t+=500;w.rooms.forEach(r=>r.tick());w.flush()}};
 w.fish=()=>w.rooms.filter(r=>r.mineNow).length;
 return w;
}
function meet(){const w=pair(),a=w.add({host:true}),b=w.add({});a.hi();b.hi();w.flush();assert.ok(a.peer&&b.peer&&a.mineNow&&!b.mineNow);return{w,a,b}}
test('every shared clink moves the one fish to the other glass',()=>{
 const{w,a,b}=meet();
 for(let i=1;i<=10;i++){w.t+=2000;(i%2?a:b).bump(12);w.t+=200;(i%2?b:a).bump(5);w.flush();assert.equal(a.mineNow,i%2===0);assert.equal(w.fish(),1);assert.equal(a.n,i);assert.equal(b.n,i)}
});
test('one side alone, two weak bumps or bumps far apart do nothing',()=>{
 const{w,a,b}=meet();
 a.bump(30);w.flush();assert.ok(a.mineNow);
 w.t+=1500;b.bump(30);w.flush();assert.ok(a.mineNow);
 w.t+=1500;a.bump(5);b.bump(5);w.flush();assert.ok(a.mineNow);
});
test('the ringing of one clink does not send the fish straight back',()=>{
 const{w,a,b}=meet();w.t+=2000;for(let i=0;i<8;i++){a.bump(12);b.bump(12);w.flush();w.t+=120}assert.equal(a.n,1);assert.ok(b.mineNow);
});
test('a lost jump message is sent again',()=>{
 const{w,a,b}=meet();w.t+=2000;b.bump(12);w.flush();w.lose=true;a.bump(12);assert.equal(w.fish(),0);w.lose=false;w.run(1500);assert.ok(b.mineNow);assert.equal(w.fish(),1);
});
test('the fish comes back when the other side leaves, and a new guest can join',()=>{
 const{w,a,b}=meet();w.t+=2000;a.bump(12);b.bump(12);w.flush();b.leave();w.flush();w.rooms.pop();assert.ok(a.mineNow);
 const c=w.add({});c.hi();w.flush();assert.equal(a.peer.id,c.id);assert.equal(w.fish(),1);
});
test('a reload keeps the fish, a third phone is refused, a silent phone is dropped',()=>{
 const{w,a,b}=meet();w.t+=2000;a.bump(12);b.bump(12);w.flush();
 w.rooms.pop();const again=w.add({saved:b.save()});again.hi();w.flush();assert.ok(again.mineNow);assert.equal(w.fish(),1);
 const third=w.add({});third.hi();w.flush();assert.ok(w.log.some(x=>x[0]===2&&x[1]==='full'));assert.equal(a.peer.id,again.id);assert.ok(!third.peer);
 w.rooms.splice(1);w.run(20000);assert.ok(a.mineNow&&!a.peer);
});
test('two sides that both think they hold the fish settle on one',()=>{
 const{w,a,b}=meet();a.v=b.v=5;a.holder=a.id;b.holder=b.id;w.run(7000);assert.equal(w.fish(),1);
});
test('damaged messages are ignored',()=>{
 const{a}=meet();for(const m of[null,1,'x',{},{k:'fish',i:'<img>',v:9},{k:'fish',i:a.peer.id,to:a.id,v:'9',f:a.peer.id,n:1},{k:'fish',i:a.peer.id,to:a.id,v:99,f:'zzzzzzzz',n:1},{k:'bump',i:a.peer.id,to:a.id,s:'big'}])a.recv(m);assert.ok(a.mineNow);
});
test('holding, tilting and walking are quiet; a knock is not',()=>{
 const hit=hitMeter();let top=0;for(let i=0;i<300;i++)top=Math.max(top,hit({x:Math.sin(i/12)*2,y:Math.cos(i/15)*2,z:.3*Math.sin(i)}));assert.ok(top<4,String(top));
 assert.ok(hit({x:14,y:3,z:1})>8);assert.equal(hit({x:null,y:0,z:0}),0);
 assert.ok(validCode(rand(12)));
});
function aimed(){const x=meet();x.a.face(10);x.b.face(77);assert.ok(x.a.aim());x.w.t+=900;x.b.aim();x.w.flush();assert.notEqual(x.a.off,null);assert.notEqual(x.b.off,null);assert.ok(Math.abs(x.a.error())<.01&&Math.abs(x.b.error())<.01);return x}
const fly=w=>{for(let i=0;i<20;i++){w.t+=120;w.rooms.forEach(r=>r.tick());w.flush()}};
test('a throw at the friend lands in the other glass, both ways',()=>{
 const{w,a,b}=aimed();a.throwFish();w.flush();assert.ok(a.mineNow,'still the thrower\'s while in the air');fly(w);assert.ok(b.mineNow);assert.equal(w.fish(),1);assert.equal(a.c,1);assert.equal(b.c,1);assert.ok(w.log.some(x=>x[0]===1&&x[1]==='arrive'&&x[3]==='catch'));
 w.t+=2000;b.throwFish();w.flush();fly(w);assert.ok(a.mineNow);assert.equal(w.fish(),1);
});
test('a throw to the side returns to the thrower and says which side',()=>{
 const{w,a,b}=aimed();for(const[d,side]of[[60,1],[-60,-1]]){a.face(10+d);a.throwFish();w.flush();fly(w);assert.ok(a.mineNow);assert.equal(w.fish(),1);assert.deepEqual(w.log.filter(x=>x[1]==='miss'&&x[0]===0).pop(),[0,'miss',side,true]);w.t+=2000}
});
test('the friend walks around: old aim misses, new aim lands, and moving into line in time catches',()=>{
 const{w,a,b}=aimed();w.t+=500;b.face(77+90);w.flush();assert.ok(Math.abs(a.error()+90)<.2,'friend is 90 degrees to the right');
 a.throwFish();w.flush();fly(w);assert.ok(a.mineNow);
 w.t+=2000;a.face(100);a.throwFish();w.flush();fly(w);assert.ok(b.mineNow);
 w.t+=2000;b.throwFish();w.flush();a.face(10);w.t+=600;a.face(98);fly(w);assert.ok(a.mineNow);
});
test('no throw before aiming, no clink in the air, and the fish returns if the friend is gone',()=>{
 const m=meet();m.a.face(5);assert.equal(m.a.throwFish(),false);
 const{w,a,b}=aimed();a.throwFish();w.flush();a.bump(20);b.bump(20);w.flush();assert.equal(a.n,0);
 w.rooms.pop();w.run(6000);assert.ok(a.mineNow&&!a.flight);assert.ok(w.log.some(x=>x[0]===0&&x[1]==='miss'));
});
test('facing is the same upright, tilted and flat, and turning right adds degrees',()=>{
 for(const beta of[5,45,90,110]){assert.ok(Math.abs(turn(facing(0,beta,0)))<1,'beta '+beta);assert.ok(Math.abs(turn(facing(330,beta,0)-30))<1)}
 assert.ok(Math.abs(turn(facing(90,45,0)+90))<1);assert.equal(facing(null,1,1),null);
});
test('the page asks for scripts of the current release, so a browser cache cannot mix versions',()=>{
 const read=f=>require('node:fs').readFileSync(__dirname+'/../'+f,'utf8'),release=read('sw.js').match(/mobile-(\d+)/)[1],scripts=[...read('cheers.html').matchAll(/src="[^"?]+\.js(?:\?v=(\d+))?"/g)];
 assert.equal(scripts.length,4);for(const s of scripts)assert.equal(s[1],release);
});
