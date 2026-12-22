import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../src/engine/hands.js';
import { specs } from './helpers.js';

const ev = (text, rules) => evaluate(specs(text), rules);
const check = (text, type, scoring, rules) => {
  const h = ev(text, rules);
  assert.equal(h.type, type, text);
  if (scoring !== undefined) assert.equal(h.scoring.length, scoring, `${text} scoring`);
};

test('every poker hand', () => {
  check('KS 9H 4D', 'high', 1);
  check('KS KH 4D', 'pair', 2);
  check('KS KH 4D 4C 9S', 'twoPair', 4);
  check('KS KH KD 4C 9S', 'three', 3);
  check('5S 6H 7D 8C 9S', 'straight', 5);
  check('AS 2H 3D 4C 5S', 'straight', 5);
  check('10S JH QD KC AS', 'straight', 5);
  check('QS KH AD 2C 3S', 'high', 1);
  check('2S 5S 9S JS KS', 'flush', 5);
  check('KS KH KD 4C 4S', 'fullHouse', 5);
  check('KS KH KD KC 4S', 'four', 4);
  check('5S 6S 7S 8S 9S', 'straightFlush', 5);
  check('KS KH KD KC KS', 'five', 5);
  check('KS KS KS 4S 4S', 'flushHouse', 5);
  check('KS KS KS KS KS', 'flushFive', 5);
});

test('contains', () => {
  const full = ev('KS KH KD 4C 4S').contains;
  assert.ok(full.pair && full.twoPair && full.three && full.fullHouse);
  const sf = ev('5S 6S 7S 8S 9S').contains;
  assert.ok(sf.straight && sf.flush);
  assert.ok(!ev('KS KH KD KC 4S').contains.twoPair);
});

test('wild and scrap cards', () => {
  check('2S 5S 9S JS KH:wild', 'flush', 5);
  check('KS KH 4D:scrap', 'pair', 3);
  check('5S:scrap 6H 7D 8C 9S', 'high', 2);
});

test('Long Jump skips one rank at every step', () => {
  check('2S 4H 6D 8C 10S', 'straight', 5, { longJump: true });
  check('2S 5H 6D 8C 10S', 'high', 1, { longJump: true });
});

test('Four-Piece Set', () => {
  check('5S 6H 7D 8C KS', 'straight', 4, { fourCard: true });
  check('2S 5S 9S JS KH', 'flush', 4, { fourCard: true });
  check('5S 6S 7S 8S KH', 'straightFlush', 4, { fourCard: true });
  // The straight and the flush use different cards: not a Straight Flush.
  check('5S 6S 7S 8H KS', 'flush', 4, { fourCard: true });
  // Flush House still needs all five.
  check('KS KS KS 4S 4H', 'fullHouse', 5, { fourCard: true });
});

test('Two-Tone and Tidy Stack', () => {
  check('2H 5D 9H JD KH', 'flush', 5, { twoTone: true });
  check('KS KH 4D 7C 9S', 'pair', 5, { allScore: true });
});

test('lead suit', () => {
  assert.equal(ev('2H 5S 9S JS KH', { allScore: true }).leadSuit, 'S');
  assert.equal(ev('9H 9S', {}).leadSuit, 'H');
  assert.equal(ev('9H:wild 9S', {}).leadSuit, 'S');
  assert.equal(ev('9H 9S').sameSuit, false);
  assert.equal(ev('9H 9H').sameSuit, true);
});
