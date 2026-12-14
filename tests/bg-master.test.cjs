const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const engine = vm.createContext({ performance });
vm.runInContext(source('bg-engine.js') + '\n' + source('bg-master.js'), engine);
const run = code => vm.runInContext(code, engine);
const plain = value => JSON.parse(JSON.stringify(value));

function turns(pos) {
  engine.pos = pos;
  return plain(run('masterTurns(pos, {turns:new Map(),check(){}})'));
}
function legalSequence(pos, seq) {
  engine.pos = pos;
  const legal = plain(run('sequences(pos)'));
  assert.ok(legal.some(s => JSON.stringify(s) === JSON.stringify(seq)), 'complete sequence must be legal');
}
function empty(t = 0) {
  return {p:Array(24).fill(0),bar:[0,0],off:[0,0],t,d:[],rolled:true,win:null};
}

test('21 weighted dice pairs account for all 36 equally likely outcomes', () => {
  assert.equal(run('MASTER_ROLLS.length'), 21);
  assert.equal(run('MASTER_ROLLS.reduce((n,r)=>n+r.weight,0)'), 36);
  assert.equal(run('MASTER_ROLLS.filter(r=>r.dice.length===4).length'), 6);
});

test('complete turns use both dice before bearing off when possible', () => {
  const p = empty(); p.p[1] = 1; p.off = [14,14]; p.p[23] = -1; p.d = [1,2];
  const choices = turns(p);
  assert.ok(choices.length);
  for (const item of choices) {
    assert.equal(item.seq.length, 2);
    assert.equal(item.n.off[0], 15);
    legalSequence(p, item.seq);
  }
});

test('bar entry uses the higher die when only one die can be played', () => {
  const p = empty(); p.bar[0] = 1; p.off = [14,13]; p.p[17] = -2; p.d = [2,5];
  const choices = turns(p);
  assert.equal(choices.length, 1);
  assert.deepEqual(choices[0].seq, [{a:-1,b:19,d:5}]);
});

test('blocked turns pass, bar entries have priority and doubles remain complete', () => {
  const p = empty(); p.bar[0] = 1; p.p[22] = -2; p.p[19] = -2; p.d = [2,5];
  assert.deepEqual(turns(p)[0].seq, []);
  p.p[22] = 0;
  const choices = turns(p);
  assert.ok(choices.every(item => item.seq[0].a === -1));
  const start = plain(run('({...initial(),d:[3,3,3,3]})'));
  assert.ok(turns(start).every(item => item.seq.length === 4));
});

test('terminal evaluation honors single wins, gammons and Turkish gammons for both colors', () => {
  for (const winner of [0,1]) for (const points of [1,2,3]) {
    const p = empty(winner), loser = 1-winner;
    p.off[winner] = 15;
    p.off[loser] = points === 1 ? 1 : 0;
    p.p[points === 3 ? (winner ? 20 : 3) : (winner ? 3 : 20)] = loser ? -14 : 14;
    engine.pos = p; engine.winner = winner;
    assert.equal(run('masterEquity(pos,winner)'), points*1000);
    assert.equal(run('masterEquity(pos,1-winner)'), -points*1000);
  }
});

test('generator agrees with existing legal turns across seeded reachable positions and all dice', () => {
  engine.seed = 91;
  run('function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}');
  let pos = plain(run('initial()'));
  for (let ply = 0; ply < 36; ply++) {
    if (ply % 6 === 0) {
      for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) {
        const p = {...pos,d:a===b?[a,a,a,a]:[a,b]}; engine.pos=p;
        const expected = plain(run('sequences(pos).map(seq=>masterKey(seq.reduce(apply,pos)))'));
        assert.deepEqual([...new Set(turns(p).map(x => {
          engine.after=x.n; return run('masterKey(after)');
        }))].sort(), [...new Set(expected)].sort());
      }
    }
    engine.pos = pos;
    pos = plain(run(`(()=>{
      const a=1+Math.floor(random()*6),b=1+Math.floor(random()*6),p={...pos,d:dicePair(a,b)};
      const all=sequences(p),seq=all[Math.floor(random()*all.length)];
      const n=seq.reduce(apply,p);return {...n,t:1-pos.t,d:[]};
    })()`));
  }
});

test('deadline returns a complete legal move, preserves the input and never uses random sampling', () => {
  const p = plain(run('({...initial(),t:1,d:[1,1,1,1]})'));
  engine.pos = p;
  const before = JSON.stringify(p);
  run('Math.random=()=>{throw Error("master must not sample randomly")}');
  const ranked = run('rankMaster(pos,{budgetMs:80})');
  assert.ok(ranked[0]?.seq.length);
  legalSequence(p, plain(ranked[0].seq));
  assert.equal(JSON.stringify(p), before);
  assert.ok(ranked.stats.elapsedMs < 1000);
});

test('forced wins finish promptly and color reversal preserves equity', () => {
  const p = empty(); p.p[5]=1; p.p[0]=1; p.p[23]=-1; p.off=[13,14]; p.d=[6,1];
  engine.pos=p;
  const ranked=run('rankMaster(pos)');
  assert.equal(ranked[0].n.off[0],15);
  assert.ok(ranked.stats.elapsedMs < 500);
  engine.pos=plain(run('initial()'));
  for(let i=0;i<10;i++) {
    run('pos.d=[3,1];pos=sequences(pos)[0].reduce(apply,pos);pos.t=1-pos.t');
    assert.ok(Math.abs(run(`masterEquity(pos,0)+masterEquity({
      ...pos,p:pos.p.slice().reverse().map(v=>-v),off:pos.off.slice().reverse(),bar:pos.bar.slice().reverse()
    },0)`))<1e-8);
  }
});

test('6-5 opening frees a rear checker instead of scattering the midpoint', () => {
  engine.pos=plain(run('({...initial(),t:1,d:[6,5]})'));
  const best=run('rankMaster(pos,{budgetMs:1})')[0];
  assert.equal(best.n.p[0],-1);
  assert.equal(best.n.p[11],-6);
});

test('worker loads its offline dependencies and publishes progress followed by a complete result', () => {
  const messages=[];
  const worker=vm.createContext({performance,postMessage:m=>messages.push(plain(m))});
  worker.importScripts=(...files)=>files.forEach(file=>vm.runInContext(source(file.replace('./','')),worker));
  vm.runInContext(source('bg-worker.js'),worker);
  const p=empty();p.p[5]=1;p.p[0]=1;p.p[23]=-1;p.off=[13,14];p.d=[6,1];
  worker.data={pos:p,level:10};
  vm.runInContext('onmessage({data})',worker);
  assert.equal(messages[0].done,false);
  assert.equal(messages.at(-1).done,true);
  legalSequence(p,messages.at(-1).seq);
  const cacheSource=source('sw.js');
  for(const dependency of ['bg-worker.js','bg-engine.js','bg-master.js'])assert.ok(cacheSource.includes("'"+dependency+"'"));
});
