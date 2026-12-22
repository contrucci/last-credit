import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOKERS } from '../src/data/jokers.js';
import { makeGame } from '../src/engine/game.js';
import { setup, give, ok, play, ids, FILLER } from './helpers.js';

const tested = new Set();
function joker(id, fn) {
  tested.add(id);
  test(id, fn);
}
// Score of playing `cards` (the rest of the hand is filler) with these jokers.
function score(jokers, cards, options = {}) {
  const s = setup({ jokers, ...options, hand: cards + FILLER });
  return play(s, cards.split(' ').length).score;
}
const PAIR = 'KS KH'; // (10+20) x 2 = 60
const FLUSH = '2S 4S 6S 8S 10S'; // (35+30) x 4 = 260
const STRAIGHT = '5S 6H 7D 8C 9S'; // (30+35) x 4 = 260

test('baseline scores', () => {
  assert.equal(score([], PAIR), 60);
  assert.equal(score([], FLUSH), 260);
  assert.equal(score([], STRAIGHT), 260);
});

joker('SHO-02', () => assert.equal(score(['SHO-02'], PAIR), 30 * 5));
joker('SHO-06', () => {
  assert.equal(score(['SHO-06'], FLUSH), 65 * 16);
  assert.equal(score(['SHO-06'], PAIR), 60);
});
joker('SHO-11', () => {
  const s = setup({ jokers: ['SHO-11'], hand: FLUSH + FILLER });
  assert.equal(play(s, 5).score, 260);
  assert.equal(s.jokers[0].data.mult, 2);
  give(s, FLUSH + FILLER);
  assert.equal(play(s, 5).score, 65 * 6);
});
joker('SHO-13', () => {
  assert.equal(score(['SHO-13'], PAIR), (30 + 10) * 2);
  assert.equal(score(['SHO-13'], FLUSH), (65 + 4) * 4);
});
joker('SHO-17', () => assert.equal(score(['SHO-17'], FLUSH), 520));

joker('PLA-01', () => assert.equal(score(['PLA-01'], STRAIGHT), 65 * 14));
joker('PLA-02', () => assert.equal(score(['PLA-02'], STRAIGHT), (65 + 60) * 4));
joker('PLA-12', () => assert.equal(score(['PLA-12'], '2S 4H 6D 8C 10S'), 60 * 4));
joker('PLA-13', () => {
  const s = setup({ jokers: ['PLA-13'], hand: PAIR + FILLER });
  const low = s.round.hand[0];
  play(s, 2);
  assert.equal(s.cards[low].rank, 14);
});
joker('PLA-19', () => assert.equal(score(['PLA-19'], STRAIGHT), Math.floor(65 * 4 * 1.2 ** 4)));

// Destroys two spare cards so the deck is 50.
function thin(s, n = 2) {
  const g = makeGame(s);
  for (let i = 0; i < n; i++) g.destroy(s.cards[s.round.draw[0]]);
}
joker('BRI-01', () => {
  const s = setup({ jokers: ['BRI-01'], hand: PAIR + FILLER });
  thin(s);
  assert.equal(play(s, 2).score, 50 * 2);
});
joker('BRI-05', () => {
  const s = setup({ jokers: ['BRI-05'] });
  const [first] = ids(s, 0);
  ok(s, { type: 'discard', cards: [first] });
  assert.equal(s.cards[first], undefined);
  const [second] = ids(s, 0);
  ok(s, { type: 'discard', cards: [second] });
  assert.ok(s.cards[second]);
});
joker('BRI-11', () => {
  const s = setup({ jokers: ['BRI-11'], hand: `${PAIR} 7D 9C${FILLER}` });
  const [, , seven, nine] = s.round.hand;
  play(s, 4);
  assert.equal(s.cards[seven], undefined);
  assert.ok(s.cards[nine]);
  const before = Object.keys(s.cards).length;
  give(s, `${PAIR} 7D${FILLER}`);
  const count = Object.keys(s.cards).length;
  play(s, 3);
  assert.equal(Object.keys(s.cards).length, count, `only the first hand (deck was ${before})`);
});
joker('BRI-12', () => {
  const s = setup({ jokers: ['BRI-12'], hand: PAIR + FILLER });
  thin(s);
  assert.equal(s.jokers[0].data.mult, 6);
  assert.equal(play(s, 2).score, 30 * 8);
});
joker('BRI-18', () => {
  const s = setup({ jokers: ['BRI-18'], hand: PAIR + FILLER });
  thin(s);
  assert.equal(play(s, 2).score, Math.floor(30 * 2 * 1.2));
});

joker('FIG-01', () => assert.equal(score(['FIG-01'], PAIR), 40 * 2));
joker('FIG-02', () => {
  const s = setup({ jokers: ['FIG-02'], hand: PAIR + FILLER });
  assert.equal(play(s, 2).score, 60);
  give(s, PAIR + FILLER);
  assert.equal(play(s, 2).score, 30 * 6);
  give(s, PAIR + FILLER);
  assert.equal(play(s, 2).score, 30 * 10);
});
joker('FIG-13', () => {
  const s = setup({ jokers: ['FIG-13'] });
  for (let i = 0; i < 3; i++) { give(s, PAIR + FILLER); play(s, 2); }
  assert.equal(s.levels.pair, 2);
});
joker('FIG-15', () => assert.equal(score(['FIG-15'], PAIR), 50 * 2));
joker('FIG-18', () => {
  const s = setup({ jokers: ['FIG-18'], hand: PAIR + FILLER });
  assert.equal(play(s, 2).score, 60);
  give(s, PAIR + FILLER);
  assert.equal(play(s, 2).score, 50 * 2);
});

joker('RAC-01', () => assert.equal(score(['RAC-01'], PAIR), (30 + 75) * 2));
joker('RAC-02', () => {
  assert.equal(score(['RAC-02'], PAIR), 30 * 17);
  const s = setup({ jokers: ['RAC-02'] });
  ok(s, { type: 'discard', cards: ids(s, 0) });
  give(s, PAIR + FILLER);
  assert.equal(play(s, 2).score, 60);
});
joker('RAC-04', () => assert.equal(setup({ jokers: ['RAC-04'] }).round.discards, 4));
joker('RAC-12', () => {
  const s = setup({ jokers: ['RAC-12'], hand: PAIR + FILLER });
  s.round.hands = 10;
  assert.equal(play(s, 2).score, 180);
  for (let i = 0; i < 5; i++) { give(s, PAIR + FILLER); play(s, 2); }
  assert.equal(s.jokers.length, 0);
});
joker('RAC-18', () => assert.equal(score(['RAC-18'], PAIR), Math.floor(60 * 2.2)));

joker('PUZ-01', () => assert.equal(score(['PUZ-01'], 'KS KH 4D 4C'), 48 * 12));
joker('PUZ-09', () => assert.equal(score(['PUZ-09'], `${PAIR} 7D`), 37 * 2));
joker('PUZ-11', () => assert.equal(score(['PUZ-11'], '2S 4S 6S 8S'), 55 * 4));
joker('PUZ-12', () => assert.equal(score(['PUZ-12'], '2H 4D 6H 8D 10H'), 260));
joker('PUZ-19', () => {
  const s = setup({ jokers: ['PUZ-19'], hand: PAIR + FILLER });
  assert.equal(play(s, 2).score, 60);
  give(s, PAIR + FILLER);
  assert.equal(play(s, 2).score, Math.floor(60 * 1.75));
});

joker('DUN-01', () => {
  const s = setup({ jokers: ['DUN-01'], hand: PAIR + FILLER, target: 1 });
  play(s, 2);
  assert.ok(s.cashout.lines.some((l) => l.label === 'Torch Bearer' && l.tokens === 4));
});
joker('DUN-02', () => {
  assert.equal(score(['DUN-02'], PAIR, { tokens: 9 }), 30 * 4);
  assert.equal(score(['DUN-02'], PAIR, { tokens: 500 }), 30 * 22);
});
joker('DUN-03', () => {
  const s = setup({ jokers: ['DUN-03'], hand: PAIR + FILLER, target: 1 });
  play(s, 2);
  ok(s, { type: 'cashout' });
  const tokens = s.tokens;
  ok(s, { type: 'reroll' });
  assert.equal(s.tokens, tokens);
  assert.equal(s.shop.rerollCost, 5);
});
joker('DUN-16', () => {
  // Torch Bearer sells for 2, Parallax for 4.
  assert.equal(score(['DUN-16', 'DUN-01', 'PLA-19'], PAIR), 30 * 8);
});
joker('DUN-18', () => {
  assert.equal(score(['DUN-18', 'SHO-02'], PAIR), 30 * 8);
  assert.equal(score(['SHO-02', 'DUN-18'], PAIR), 30 * 5, 'nothing to the right');
  assert.equal(score(['DUN-18', 'DUN-18', 'SHO-02'], PAIR), 30 * 11, 'copies a copy');
  assert.equal(setup({ jokers: ['DUN-18', 'RAC-04'] }).round.discards, 4, 'passives are not copied');
});

joker('PIN-01', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const extra = score(['PIN-01'], PAIR, { seed: `s${i}` }) / 30 - 2;
    assert.ok(extra >= 1 && extra <= 24 && Number.isInteger(extra));
    seen.add(extra);
  }
  assert.ok(seen.size > 10);
});
// Average number of successes over many seeds.
function rate(jokers, num, den, runs = 400) {
  let hits = 0;
  for (let i = 0; i < runs; i++) {
    const g = makeGame(setup({ jokers, seed: `r${i}` }));
    if (g.roll(num, den)) hits++;
  }
  return hits / runs;
}
joker('PIN-02', () => {
  const scores = new Set();
  for (let i = 0; i < 60; i++) scores.add(score(['PIN-02'], PAIR, { seed: `b${i}` }));
  assert.deepEqual([...scores].sort((a, b) => a - b), [60, 140, 220]);
});
joker('PIN-11', () => {
  assert.ok(Math.abs(rate([], 1, 4) - 0.25) < 0.07);
  assert.ok(Math.abs(rate(['PIN-11'], 1, 4) - 0.5) < 0.07);
  const g = makeGame(setup({ jokers: ['PIN-11'] }));
  let hits = 0;
  for (let i = 0; i < 2000; i++) if (g.roll(1, 4, { harmful: true })) hits++;
  assert.ok(Math.abs(hits / 2000 - 0.25) < 0.05, 'harmful odds are unchanged');
});
joker('PIN-14', () => {
  const s = setup({ jokers: ['PIN-14'] });
  const g = makeGame(s);
  for (let i = 0; i < 20; i++) g.roll(1, 1);
  assert.equal(s.jokers[0].data.mult, 10, 'capped at +10 per hand');
  g.roll(1, 1, { harmful: true });
  give(s, PAIR + FILLER);
  assert.equal(play(s, 2).score, 30 * 12);
  g.roll(1, 1);
  assert.equal(s.jokers[0].data.mult, 12);
});
joker('PIN-19', () => assert.ok(Math.abs(rate(['PIN-19'], 1, 4) - 0.4375) < 0.07));

test('every joker has a test', () => {
  assert.deepEqual(JOKERS.map((j) => j.id).filter((id) => !tested.has(id)), []);
  assert.equal(JOKERS.length, 40);
});
