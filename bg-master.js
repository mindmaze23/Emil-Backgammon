// Level 10 only. Runs inside bg-worker.js; lower levels keep their existing engine.
const MASTER_ROLLS = [];
for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) {
  MASTER_ROLLS.push({ dice: dicePair(a, b), weight: a === b ? 1 : 2 });
}
const MASTER_TIMEOUT = Symbol('search deadline');

function masterKey(n) {
  return n.p.join(',') + ':' + n.bar.join(',') + ':' + n.off.join(',');
}

// Merge transpositions while generating complete turns. Enforce maximum dice use
// and the higher-die rule before merging equivalent final positions.
function masterTurns(pos, ctx) {
  const key = masterKey(pos) + ':' + pos.t + ':' + pos.d.slice().sort().join('');
  if (ctx.turns.has(key)) return ctx.turns.get(key);
  let longest = -1, high = 0;
  const seen = new Set(), finals = new Map();
  function walk(n, seq) {
    ctx.check();
    const state = masterKey(n) + ':' + n.d.slice().sort().join('');
    if (seen.has(state)) return;
    seen.add(state);
    let moved = false;
    for (const d of new Set(n.d)) for (const m of moves(n, d)) {
      moved = true;
      walk(apply(n, m), [...seq, m]);
    }
    if (moved) return;
    const die = seq.length === 1 ? seq[0].d : 0;
    if (seq.length < longest || seq.length === longest && die < high) return;
    if (seq.length > longest || die > high) {
      finals.clear(); longest = seq.length; high = die;
    }
    finals.set(masterKey(n), { seq, n });
  }
  walk(pos, []);
  const out = [...finals.values()];
  if (ctx.turns.size < 1800) ctx.turns.set(key, out);
  return out;
}

function masterRace(n) {
  if (n.bar[0] || n.bar[1]) return false;
  let white = -1, black = 24;
  for (let i = 0; i < 24; i++) {
    if (n.p[i] > 0) white = i;
    if (n.p[i] < 0 && black === 24) black = i;
  }
  return white < black;
}

function masterFeatures(n, t, race) {
  const k = sign(t), own = [], enemy = [];
  let pip = n.bar[t] * 25, home = 0, homeMen = 0, value = 0;
  for (let d = 1; d <= 24; d++) {
    const v = n.p[t ? 24 - d : d - 1] * k;
    own[d] = Math.max(0, v); enemy[d] = Math.max(0, -v);
    pip += own[d] * d;
    if (d <= 6) {
      homeMen += own[d];
      if (own[d] >= 2) home++;
    }
  }
  if (race) {
    // Effective pips account for wasted rolls and gaps during bear-off.
    let waste = 0;
    if (homeMen + n.off[t] === 15) {
      waste += Math.max(0, own[1] - 2) * 1.8 + Math.max(0, own[2] - 2) * .8;
      for (let d = 1; d <= 5; d++) {
        if (!own[d] && own.slice(d + 1, 7).some(x => x > 0)) waste += .65;
      }
    }
    return { pip, value: -pip - waste + n.off[t] * 2 };
  }
  value = -pip + n.off[t] * 3 - n.bar[t] * 14;
  let run = 0;
  const enemyHome = Array.from({ length: 6 }, (_, i) => enemy[19 + i] >= 2).filter(Boolean).length;
  const back = n.bar[1 - t] ? 0 : enemy.findIndex(x => x > 0);
  for (let d = 1; d <= 24; d++) {
    const count = own[d];
    if (count >= 2) {
      run++;
      if (d <= 6) value += 5 + n.bar[1 - t] * 4;
      // A prime matters while the opponent still has men behind it.
      if (back >= 0 && back < d && d <= 18) value += 2 + run * 3;
      if (d >= 19) value += 5 + (d <= 21 ? 5 : 0); // advanced anchors
      value -= Math.max(0, count - 4) * 2;
    } else run = 0;
    if (count === 1) {
      let shots = 0;
      if (n.bar[1 - t] && d <= 6) shots += 11 / 36;
      for (let distance = 1; distance <= 12; distance++) {
        if (d - distance < 1 || !enemy[d - distance]) continue;
        shots += distance <= 6 ? 11 / 36 : (13 - distance) / 36;
      }
      value -= Math.min(1, shots) * (8 + (25 - d) * .65 + enemyHome * 3);
    }
    if (count && d >= 19) value -= (d - 18) * 2 * count;
  }
  if (n.bar[t]) value -= n.bar[t] * enemyHome * 5;
  return { pip, value };
}

function masterEquity(n, t) {
  if (n.off.includes(15)) {
    const winner = n.off[0] === 15 ? 0 : 1, loser = 1 - winner;
    const home = winner ? 18 : 0;
    const points = n.off[loser] ? 1 : n.bar[loser] ||
      n.p.slice(home, home + 6).some(v => v * sign(loser) > 0) ? 3 : 2;
    return (winner === t ? 1 : -1) * points * 1000;
  }
  const race = masterRace(n), a = masterFeatures(n, t, race), b = masterFeatures(n, 1 - t, race);
  const scale = Math.max(12, Math.sqrt((a.pip + b.pip) * 1.6 + 64));
  const win = 1 / (1 + Math.exp(-(a.value - b.value) / scale));
  const gammon = (loser, lp, wp) => n.off[loser] ? 0 :
    Math.max(0, Math.min(.85, (lp - wp - 25) / 110));
  const gw = gammon(1 - t, b.pip, a.pip), gl = gammon(t, a.pip, b.pip);
  const trapped = loser => n.bar[loser] > 0 || n.p.slice(loser ? 0 : 18, loser ? 6 : 24)
    .some(v => v * sign(loser) > 0);
  return 1000 * (win * (1 + gw + (trapped(1 - t) ? gw * .2 : 0)) -
    (1 - win) * (1 + gl + (trapped(t) ? gl * .2 : 0)));
}

function rankMaster(pos, options = {}) {
  const start = performance.now(), budget = Math.max(1, Math.min(6000, options.budgetMs ?? 6000));
  const ctx = {
    turns: new Map(), values: new Map(), expected: new Map(), nodes: 0,
    check() { if ((++this.nodes & 63) === 0 && performance.now() >= start + budget) throw MASTER_TIMEOUT; }
  };
  const t = pos.t;
  const evaluate = n => {
    const key = masterKey(n);
    if (ctx.values.has(key)) return ctx.values.get(key);
    const v = masterEquity(n, t);
    if (ctx.values.size < 40000) ctx.values.set(key, v);
    return v;
  };
  function expected(n, turn, depth) {
    ctx.check();
    if (n.off.includes(15)) return evaluate(n);
    const key = masterKey(n) + ':' + turn + ':' + depth;
    if (ctx.expected.has(key)) return ctx.expected.get(key);
    let sum = 0;
    for (const roll of MASTER_ROLLS) {
      ctx.check();
      const choices = masterTurns({ ...n, t: turn, d: roll.dice }, ctx)
        .map(item => ({ n: item.n, v: evaluate(item.n) }))
        .sort((a, b) => turn === t ? b.v - a.v : a.v - b.v);
      let best = turn === t ? -Infinity : Infinity;
      // At the last ply, every legal complete turn is evaluated. Deeper plies
      // expand the two strongest replies, always averaging all 36 dice outcomes.
      for (const item of depth === 1 ? choices : choices.slice(0, 2)) {
        const v = depth === 1 ? item.v : expected(item.n, 1 - turn, depth - 1);
        best = turn === t ? Math.max(best, v) : Math.min(best, v);
      }
      sum += best * roll.weight;
    }
    const v = sum / 36;
    if (ctx.expected.size < 12000) ctx.expected.set(key, v);
    return v;
  }
  let ranking = [], completedDepth = 0;
  const publish = () => options.onProgress?.(ranking[0]?.seq || []);
  try {
    // Never abandon root generation halfway: even a short-budget search must
    // return a legal complete turn rather than a partial double or illegal die.
    const rootCtx = { ...ctx, check() {} };
    ranking = masterTurns(pos, rootCtx).map(item => ({ ...item, v: evaluate(item.n) }))
      .sort((a, b) => b.v - a.v);
    publish();
    if (ranking.length > 1 && !ranking[0].n.off.includes(15)) {
      const roots = ranking.slice(0, 24), scores = new Map();
      for (const width of [Math.min(8, roots.length), roots.length]) {
        for (const item of roots.slice(0, width)) {
          if (!scores.has(item)) scores.set(item, expected(item.n, 1 - t, 1));
        }
        // Compare only completed expectations at the same depth. Partial roll
        // averages cannot favor a move just because the deadline interrupted it.
        ranking = roots.slice(0, width).map(item => ({ ...item, v: scores.get(item) }))
          .sort((a, b) => b.v - a.v);
        completedDepth = 1; publish();
      }
      const deeper = ranking.slice(0, 6);
      for (const width of [2, 4, 6]) {
        const pass = deeper.slice(0, width).map(item => ({ ...item, v: expected(item.n, 1 - t, 2) }));
        ranking = pass.sort((a, b) => b.v - a.v);
        completedDepth = 2; publish();
        if (width >= deeper.length) break;
      }
      const pass = ranking.slice(0, 2).map(item => ({ ...item, v: expected(item.n, 1 - t, 3) }));
      ranking = pass.sort((a, b) => b.v - a.v);
      completedDepth = 3; publish();
    }
  } catch (error) {
    if (error !== MASTER_TIMEOUT) throw error;
  }
  ranking.stats = { depth: completedDepth, nodes: ctx.nodes, elapsedMs: performance.now() - start };
  return ranking;
}
