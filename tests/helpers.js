import assert from 'node:assert/strict';
import { createRun, act } from '../src/engine/run.js';
import { makeGame } from '../src/engine/game.js';

export const SEED = 'test';

// "AS KH 10D 2C" with optional ":enh" / "+edition" / "@sticker" suffixes.
export function spec(text) {
  const m = /^(10|[2-9JQKA])([SHCD])(?::(\w+))?(?:\+(\w+))?(?:@(\w+))?$/.exec(text);
  assert.ok(m, `bad card ${text}`);
  const rank = { J: 11, Q: 12, K: 13, A: 14 }[m[1]] || Number(m[1]);
  return { rank, suit: m[2], enh: m[3] || null, edition: m[4] || null, sticker: m[5] || null };
}
export const specs = (text) => (text ? text.trim().split(/\s+/).map(spec) : []);

// A run in the play phase with the given hand on top of a normal deck.
export function setup({ jokers = [], hand = '', boss = null, seed = SEED, tokens, target = 1e12 } = {}) {
  const s = createRun(seed);
  const g = makeGame(s);
  for (const id of jokers) g.addJoker(id);
  if (boss) { s.boss = boss; s.roundIndex = 2; }
  ok(s, { type: 'startRound' });
  s.round.target = target;
  if (tokens !== undefined) s.tokens = tokens;
  if (hand) give(s, hand);
  return s;
}

// Swaps the current hand for specific cards, keeping the deck at 52.
export function give(s, text) {
  const g = makeGame(s);
  for (const id of s.round.hand) delete s.cards[id];
  const cards = specs(text).map((c) => g.addCard(c));
  s.round.hand = cards.map((c) => c.id);
  const spare = s.round.draw.length - (52 - cards.length);
  for (let i = 0; i < spare; i++) delete s.cards[s.round.draw.shift()];
  for (let i = spare; i < 0; i++) s.round.draw.unshift(g.addCard(spec('2D')).id);
  s.sort = 'manual';
  return cards;
}

export function ok(s, action) {
  const result = act(s, action);
  assert.equal(result.error, null, `${action.type}: ${result.error}`);
  return result;
}

export const ids = (s, ...positions) => positions.map((i) => s.round.hand[i]);

// Plays the first `n` cards of the hand and returns the score step.
export function play(s, n) {
  const result = ok(s, { type: 'play', cards: s.round.hand.slice(0, n) });
  const score = result.events.find((e) => e.t === 'score');
  return { ...score, events: result.events };
}

// Puts `n` filler cards behind the played ones so the hand is never empty.
export const FILLER = ' 2C 3D 4H';
