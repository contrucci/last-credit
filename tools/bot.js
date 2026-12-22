// Smoke test: a simple bot plays many seeded runs to catch crashes and dead ends.
// The balance report with pick rates is Phase 2.
import { createRun, act, preview } from '../src/engine/run.js';

const RUNS = Number(process.argv[2]) || 300;

function combos(list, max) {
  const out = [];
  const walk = (start, chosen) => {
    for (let i = start; i < list.length; i++) {
      const next = [...chosen, list[i]];
      out.push(next);
      if (next.length < max) walk(i + 1, next);
    }
  };
  walk(0, []);
  return out;
}

// Strongest hand by its base value; ignores jokers on purpose.
function bestPlay(s) {
  let best = null;
  const min = s.round.boss === 'fiveLanes' ? Math.min(5, s.round.hand.length) : 1;
  for (const cards of combos(s.round.hand, 5)) {
    if (cards.length < min) continue;
    const p = preview(s, cards) || { points: 0, mult: 1, type: 'high' };
    const pips = cards.reduce((t, id) => t + Math.min(s.cards[id].rank, 10), 0);
    const value = p.blocked ? 0 : (p.points + pips) * p.mult;
    if (!best || value > best.value) best = { cards, value, type: p.type };
  }
  return best;
}

function step(s) {
  const must = (action) => {
    const r = act(s, action);
    if (!r.ok) throw new Error(`${s.seed} ${action.type}: ${r.error}`);
  };
  if (s.phase === 'select') return must({ type: 'startRound' });
  if (s.phase === 'play') {
    const best = bestPlay(s);
    if (['high', 'pair'].includes(best.type) && s.round.discards > 0) {
      const toss = s.round.hand.filter((id) => !best.cards.includes(id)).slice(0, 5);
      if (toss.length) return must({ type: 'discard', cards: toss });
    }
    return must({ type: 'play', cards: best.cards });
  }
  if (s.phase === 'won') return must({ type: 'cashout' });
  if (s.phase === 'shop') {
    for (let i = 0; i < s.shop.cards.length; i++) if (s.shop.cards[i]) act(s, { type: 'buy', index: i });
    for (const c of [...s.consumables]) act(s, { type: 'use', uid: c.uid, cards: [] });
    for (let i = 0; i < s.shop.packs.length; i++) {
      if (s.shop.packs[i] && act(s, { type: 'buyPack', index: i }).ok) return null;
    }
    return must({ type: 'nextRound' });
  }
  if (s.phase === 'pack') {
    for (let i = 0; i < s.pack.options.length; i++) {
      if (s.pack?.options[i] && act(s, { type: 'pickPack', index: i, cards: s.pack.hand.slice(0, 1) }).ok) return null;
    }
    return must({ type: 'skipPack' });
  }
  return null;
}

let wins = 0;
let stages = 0;
const started = Date.now();
for (let n = 0; n < RUNS; n++) {
  const s = createRun(`bot-${n}`);
  let steps = 0;
  while (s.phase !== 'lost' && s.phase !== 'victory') {
    step(s);
    if (++steps > 2000) throw new Error(`bot-${n} is stuck in ${s.phase}`);
  }
  if (s.phase === 'victory') wins++;
  stages += s.stage;
}
console.log(`${RUNS} runs, no crashes. Win rate ${((100 * wins) / RUNS).toFixed(1)}%, average stage reached ${(stages / RUNS).toFixed(2)}, ${((Date.now() - started) / 1000).toFixed(0)}s`);
