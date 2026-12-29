const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{Anti,searchAnti}=require('../anti.js');
const perft=(g,d)=>{if(!d)return 1;let n=0;for(const m of g.list()){g.make(m);n+=perft(g,d-1);g.undo()}return n};
const win=(g,n)=>{const ms=g.list();if(!ms.length)return true;if(!n)return false;return ms.some(m=>{g.make(m);const ok=lose(g,n-1);g.undo();return ok})};
const lose=(g,n)=>{const ms=g.list();return ms.length>0&&ms.every(m=>{g.make(m);const ok=win(g,n);g.undo();return ok})};
test('move generation matches the known losing-chess counts',()=>{for(const[d,n]of[[1,20],[2,400],[3,8067],[4,153299]])assert.equal(perft(new Anti,d),n);const g=new Anti,f=g.fen();perft(g,3);assert.equal(g.fen(),f)});
test('captures are compulsory, the king can be taken, and promotion to a king is allowed',()=>{
 let g=new Anti('8/8/8/3k4/4P3/8/8/R7 w - - 0 1');assert.deepEqual(g.moves().map(m=>m.from+m.to),['e4d5']);g.move({from:'e4',to:'d5'});assert.equal(g.moves().length,0);assert.equal(g.turn,'b');
 g=new Anti('8/P7/8/8/8/8/8/7r w - - 0 1');assert.equal(g.moves().filter(m=>m.promotion==='k').length,1);assert.equal(g.moves().length,5);
});
test('en passant is a compulsory capture and can be undone',()=>{const g=new Anti('8/3p4/8/4P3/8/8/8/8 b - - 0 1');g.move({from:'d7',to:'d5'});const f=g.fen();assert.deepEqual(g.moves().map(m=>m.to),['d6']);g.move({from:'e5',to:'d6'});assert.equal(g.place(),'8/8/3P4/8/8/8/8/8');g.undo();assert.equal(g.fen(),f)});
test('threefold repetition is a draw',()=>{const g=new Anti('n7/8/8/8/8/8/8/7N w - - 0 1');for(let i=0;i<2;i++){assert.ok(!g.in_draw());for(const[a,b]of[['h1','g3'],['a8','b6'],['g3','h1'],['b6','a8']])assert.ok(g.move({from:a,to:b}))}assert.ok(g.in_draw())});
test('every exercise is won in exactly the stated number of moves by one first move',()=>{
 const src=fs.readFileSync(__dirname+'/../app.js','utf8'),block=src.slice(src.indexOf('antiLessons=['),src.indexOf('const questions=['));
 const all=[...block.matchAll(/ב־(\d) מהלכים[^']*','([^']+)'/g)];assert.equal(all.length,8);
 for(const[,n,fen]of all){const g=new Anti(fen);assert.ok(!win(g,n-1),fen);assert.equal(g.list().filter(m=>{g.make(m);const ok=lose(g,n-1);g.undo();return ok}).length,1,fen)}
});
test('the computer plays legal moves at every level and solves an exercise',()=>{
 for(let level=1;level<=10;level++){const g=new Anti;for(let i=0;i<4;i++)assert.ok(g.move(searchAnti(g,level)))}
 assert.deepEqual(searchAnti(new Anti('8/6K1/8/8/1R6/7n/8/8 w - - 0 1'),10),{from:'b4',to:'f4',promotion:undefined});
});
