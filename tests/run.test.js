import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, act, preview, targetFor, canUse } from '../src/engine/run.js';
import { makeGame } from '../src/engine/game.js';
import { serialize, deserialize } from '../src/engine/save.js';
import { BOSSES } from '../src/data/bosses.js';
import { CHEATS, MANUALS } from '../src/data/consumables.js';
import { setup, give, ok, play, ids, FILLER } from './helpers.js';

const PAIR = 'KS KH';

test('same seed and actions give the same run', () => {
  const run = () => {
    const s = createRun('abc');
    ok(s, { type: 'startRound' });
    ok(s, { type: 'discard', cards: ids(s, 0, 1) });
    s.round.target = 1;
    ok(s, { type: 'play', cards: ids(s, 0) });
    ok(s, { type: 'cashout' });
    ok(s, { type: 'reroll' });
    return serialize(s);
  };
  assert.equal(run(), run());
});

test('save and resume continues the same run', () => {
  const a = createRun('resume');
  ok(a, { type: 'startRound' });
  const b = deserialize(serialize(a));
  for (const s of [a, b]) ok(s, { type: 'discard', cards: ids(s, 0, 1, 2) });
  assert.equal(serialize(a), serialize(b));
  assert.equal(deserialize('junk'), null);
  assert.equal(deserialize('{"game":"last-credit","version":99}'), null);
});

test('Links, families and the Chain', () => {
  const s = setup({ jokers: ['SHO-02', 'SHO-06', 'SHO-11', 'SHO-13', 'SHO-17'] });
  const g = makeGame(s);
  assert.deepEqual(g.links(), [1, 2, 3, 4]);
  assert.ok(g.hasChain());
  ok(s, { type: 'moveJoker', from: 0, to: 4 });
  assert.ok(g.hasChain());
  s.jokers.splice(2, 0, g.addJoker('RAC-01'));
  s.jokers.pop();
  assert.ok(!g.hasChain());
});

test('Link bonus, edition and Chain order', () => {
  // Pair of Kings, same rank, different suits: no SHO link bonus.
  const s = setup({ jokers: ['SHO-06', 'SHO-17'], hand: 'KS KS' + FILLER });
  s.jokers[1].edition = 'holo';
  assert.equal(play(s, 2).score, 30 * (2 + 10 + 4));
  const c = setup({ jokers: ['SHO-02', 'SHO-06', 'SHO-11', 'SHO-13', 'SHO-17'], hand: 'KD KD' + FILLER });
  // +10 from the retrigger, four Links of +4, then x1.5.
  assert.equal(play(c, 2).score, 40 * (2 + 16) * 1.5);
});

test('copies cannot loop and retriggers stack without chaining', () => {
  const loop = setup({ jokers: ['DUN-18', 'DUN-18'], hand: PAIR + FILLER });
  // Two Mimics form a Dungeon Link but copy nothing.
  assert.equal(play(loop, 2).score, 60);
  const s = setup({ jokers: ['FIG-01', 'DUN-18', 'FIG-15'], hand: 'KS@star KH' + FILLER });
  // First King: 1 + star + Quick Jab + mimicked Double KO + Double KO = 5 times. Second: 3 times.
  assert.equal(play(s, 2).score, (10 + 80) * 2);
});

test('card modifiers and editions', () => {
  const s = setup({ hand: 'KS:plated KH:charged+neon 2C:steel 3D' });
  assert.equal(play(s, 2).score, Math.floor((10 + 20 + 30 + 50) * (2 + 4) * 1.5));
  const coin = setup({ tokens: 0, hand: 'KS@coin KH+chrome' + FILLER });
  assert.equal(play(coin, 2).score, 30 * 3);
  assert.equal(coin.tokens, 3);
});

test('end of round: gold, manual sticker, interest, unused hands', () => {
  const s = setup({ tokens: 12, target: 1, hand: 'KS KH 2C:gold 3D@manual' });
  play(s, 2);
  assert.equal(s.phase, 'won');
  assert.equal(s.cashout.total, 3 + 3 + 2 + 3);
  assert.deepEqual(s.consumables.map((c) => c.id), ['pair']);
  ok(s, { type: 'cashout' });
  assert.equal(s.tokens, 23);
});

test('code sticker creates a Cheat Code on discard', () => {
  const s = setup({ hand: 'KS@code 2C 3D' });
  ok(s, { type: 'discard', cards: ids(s, 0) });
  assert.equal(s.consumables[0].kind, 'cheat');
});

test('boss rules', () => {
  assert.equal(play(setup({ boss: 'blackout', hand: 'KC KH' + FILLER }), 2).score, 20 * 2);
  assert.equal(play(setup({ boss: 'blackout', hand: 'KH:wild KH' + FILLER }), 2).score, 20 * 2);
  assert.equal(play(setup({ boss: 'maskOff', hand: PAIR + FILLER }), 2).score, 10 * 2);
  assert.equal(play(setup({ boss: 'halfPower', hand: PAIR + FILLER }), 2).score, 25);
  assert.equal(play(setup({ boss: 'heartbreaker', jokers: ['PUZ-12'], hand: 'KD KH' + FILLER }), 2).score, 10 * 2);
  assert.equal(setup({ boss: 'dryTank' }).round.discards, 0);
  assert.equal(setup({ boss: 'suddenDeath' }).round.hands, 1);
  assert.equal(setup({ boss: 'frozenFist' }).round.hand.length, 7);

  const five = setup({ boss: 'fiveLanes' });
  assert.match(act(five, { type: 'play', cards: ids(five, 0) }).error, /Five/);

  const eater = setup({ boss: 'coinEater', tokens: 5, hand: PAIR + FILLER });
  play(eater, 2);
  assert.equal(eater.tokens, 3);

  const claw = setup({ boss: 'clawMachine' });
  play(claw, 1);
  assert.equal(claw.round.discardPile.length, 3);

  const once = setup({ boss: 'noRepeats', hand: PAIR + FILLER });
  play(once, 2);
  give(once, PAIR + FILLER);
  assert.equal(play(once, 2).score, 0);

  const track = setup({ boss: 'oneTrack', hand: PAIR + FILLER });
  play(track, 2);
  give(track, 'KS 2H' + FILLER);
  assert.equal(play(track, 2).score, 0);

  const down = setup({ boss: 'downgrade', hand: PAIR + FILLER });
  down.levels.pair = 3;
  play(down, 2);
  assert.equal(down.levels.pair, 2);

  const cut = setup({ boss: 'cutCable', jokers: ['SHO-06', 'SHO-17'], hand: 'KS KS' + FILLER });
  assert.equal(play(cut, 2).score, 60);

  const fog = setup({ boss: 'fogMachine', seed: 'foggy' });
  for (let i = 0; i < 3 && !fog.round.faceDown.length; i++) ok(fog, { type: 'discard', cards: ids(fog, 0, 1, 2, 3, 4) });
  assert.ok(fog.round.faceDown.length);
  assert.equal(preview(fog, [fog.round.faceDown[0]]), null);
});

test('targets', () => {
  const s = createRun('t');
  assert.equal(targetFor(s, 0), 300);
  assert.equal(targetFor(s, 1), 450);
  s.boss = 'bigWall';
  assert.equal(targetFor(s, 2), 1200);
  s.stage = 8;
  s.boss = 'landlord';
  assert.equal(targetFor(s, 2), 450000);
});

test('every boss can be played', () => {
  for (const b of BOSSES) {
    const s = setup({ boss: b.id });
    ok(s, { type: 'play', cards: s.round.hand.slice(0, 5) });
  }
});

test('every Cheat Code and Manual works from a full hand', () => {
  for (const [kind, table] of [['cheat', CHEATS], ['manual', MANUALS]]) {
    for (const id of Object.keys(table)) {
      const s = setup({ jokers: ['SHO-02'] });
      s.lastUsed = { kind: 'manual', id: 'pair' };
      makeGame(s).addConsumable({ kind, id });
      const n = table[id].pick ? table[id].pick[0] : 0;
      ok(s, { type: 'use', uid: s.consumables[0].uid, cards: ids(s, ...Array.from({ length: n }, (_, i) => i)) });
      assert.ok(!s.consumables.some((c) => c.id === id && kind === 'cheat' && id !== 'cheatSheet'), id);
    }
  }
});

test('Clone turns the left card into the right one', () => {
  const s = setup({ hand: '2C AS:glass 3D' });
  makeGame(s).addConsumable({ kind: 'cheat', id: 'clone' });
  const [left, right] = ids(s, 0, 1);
  ok(s, { type: 'use', uid: s.consumables[0].uid, cards: [right, left] });
  assert.equal(s.cards[left].rank, 14);
  assert.equal(s.cards[left].enh, 'glass');
});

test('glass breaks about one time in four', () => {
  let broke = 0;
  for (let i = 0; i < 300; i++) {
    const s = setup({ seed: `g${i}`, hand: 'KS:glass 2C 3D' });
    const [king] = ids(s, 0);
    play(s, 1);
    if (!s.cards[king]) broke++;
  }
  assert.ok(Math.abs(broke / 300 - 0.25) < 0.07);
});

test('shop: buy, sell, reroll, packs', () => {
  const s = setup({ target: 1, hand: PAIR + FILLER });
  play(s, 2);
  ok(s, { type: 'cashout' });
  s.tokens = 200;
  assert.equal(s.shop.cards.length, 2);
  assert.equal(s.shop.packs.length, 2);
  ok(s, { type: 'reroll' });
  ok(s, { type: 'reroll' });
  assert.equal(s.tokens, 200 - 5 - 6);
  for (const type of ['card', 'code', 'manual', 'joker']) {
    s.shop.packs[0] = { type, size: 'normal', price: 4 };
    ok(s, { type: 'buyPack', index: 0 });
    assert.equal(s.phase, 'pack');
    ok(s, { type: 'skipPack' });
  }
  s.shop.packs[0] = { type: 'card', size: 'mega', price: 8 };
  const deck = Object.keys(s.cards).length;
  ok(s, { type: 'buyPack', index: 0 });
  assert.equal(s.pack.options.length, 5);
  ok(s, { type: 'pickPack', index: 0 });
  ok(s, { type: 'pickPack', index: 1 });
  assert.equal(s.phase, 'shop');
  assert.equal(Object.keys(s.cards).length, deck + 2);
  s.shop.cards[0] = { kind: 'joker', id: 'DUN-01', edition: null, price: 4 };
  ok(s, { type: 'buy', index: 0 });
  const tokens = s.tokens;
  ok(s, { type: 'sellJoker', uid: s.jokers[0].uid });
  assert.equal(s.tokens, tokens + 2);
  ok(s, { type: 'nextRound' });
  assert.equal(s.roundIndex, 1);
});

test('every shop and reroll offers a joker', () => {
  for (let n = 0; n < 60; n++) {
    const s = setup({ seed: `shop${n}`, target: 1 });
    play(s, 1);
    ok(s, { type: 'cashout' });
    s.tokens = 100;
    for (let i = 0; i < 4; i++) {
      assert.ok(s.shop.cards.some((c) => c.kind === 'joker'), `seed shop${n}`);
      ok(s, { type: 'reroll' });
    }
  }
});

test('joker slots are limited', () => {
  const s = setup({ jokers: ['SHO-02', 'SHO-06', 'SHO-11', 'SHO-13', 'SHO-17'], target: 1 });
  play(s, 1);
  ok(s, { type: 'cashout' });
  s.tokens = 50;
  s.shop.cards[0] = { kind: 'joker', id: 'DUN-01', edition: null, price: 4 };
  assert.match(act(s, { type: 'buy', index: 0 }).error, /slot/);
  s.shop.cards[0].edition = 'phantom';
  ok(s, { type: 'buy', index: 0 });
});

test('a run can be lost and won', () => {
  const lost = setup();
  lost.round.hands = 1;
  play(lost, 1);
  assert.equal(lost.phase, 'lost');
  assert.equal(act(lost, { type: 'sort' }).ok, false);

  const s = createRun('win');
  while (s.phase !== 'victory') {
    ok(s, { type: 'startRound' });
    s.round.target = 0;
    ok(s, { type: 'play', cards: s.round.hand.slice(0, s.round.boss === 'fiveLanes' ? 5 : 1) });
    ok(s, { type: 'cashout' });
    if (s.phase === 'shop') ok(s, { type: 'nextRound' });
  }
  assert.equal(s.stage, 8);
  assert.equal(new Set(s.seenBosses).size, s.seenBosses.length);
});

test('a refused Cheat Code says what is missing', () => {
  const state = createRun('WHY');
  state.consumables = [{ uid: 900, kind: 'cheat', id: 'spinWheel' }];
  assert.equal(canUse(state, state.consumables[0]), 'You need a joker first');
  assert.equal(act(state, { type: 'use', uid: 900 }).error, 'You need a joker first');
});
