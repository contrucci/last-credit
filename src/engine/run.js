// The run as a state machine. Every change goes through act(state, action),
// so the same seed and actions always give the same run.
import { CONFIG } from '../data/config.js';
import { HAND_KEYS } from '../data/hands.js';
import { BOSS, BOSSES } from '../data/bosses.js';
import { CHEATS, consumableDef } from '../data/consumables.js';
import { JOKER } from '../data/jokers.js';
import * as rng from './rng.js';
import { SUITS, evaluate } from './hands.js';
import { makeGame } from './game.js';
import { scoreHand, afterHand, markDisabled, baseFor, blockedReason } from './scoring.js';
import { openShop, fillCards, packOptions } from './shop.js';

export function createRun(seed) {
  const s = {
    seed: String(seed),
    rng: rng.makeStreams(String(seed)),
    phase: 'select',
    stage: 1,
    roundIndex: 0,
    tokens: CONFIG.startTokens,
    cards: {},
    nextId: 1,
    jokers: [],
    consumables: [],
    levels: Object.fromEntries(HAND_KEYS.map((k) => [k, 1])),
    handsPlayed: {},
    streak: { type: null, count: 0 },
    lastUsed: null,
    seenBosses: [],
    boss: null,
    round: null,
    shop: null,
    pack: null,
    cashout: null,
    sort: 'rank',
  };
  const g = makeGame(s);
  for (const suit of SUITS) for (let rank = 2; rank <= 14; rank++) g.addCard({ rank, suit });
  s.startDeckSize = 52;
  chooseBoss(g);
  return s;
}

function chooseBoss(g) {
  const { s } = g;
  if (s.stage % 8 === 0) { s.boss = 'landlord'; return; }
  const eligible = BOSSES.filter((b) => !b.final && b.from <= s.stage);
  let pool = eligible.filter((b) => !s.seenBosses.includes(b.id));
  if (!pool.length) pool = eligible;
  s.boss = g.pick('boss', pool).id;
  s.seenBosses.push(s.boss);
}

export function targetFor(s, roundIndex = s.roundIndex) {
  const base = CONFIG.stageBase[s.stage - 1];
  const mult = roundIndex === 2 ? BOSS[s.boss].target || CONFIG.roundMult[2] : CONFIG.roundMult[roundIndex];
  return Math.floor(base * mult);
}

export function rewardFor(s) {
  if (s.roundIndex === 2 && s.stage === 8) return CONFIG.finalReward;
  return CONFIG.rewards[s.roundIndex];
}

function sortHand(s) {
  if (s.sort === 'manual' || !s.round) return;
  const suit = (c) => SUITS.indexOf(c.suit);
  const rank = (c) => (c.enh === 'scrap' ? 0 : c.rank);
  s.round.hand.sort((a, b) => {
    const x = s.cards[a];
    const y = s.cards[b];
    return s.sort === 'suit' ? suit(x) - suit(y) || rank(y) - rank(x) : rank(y) - rank(x) || suit(x) - suit(y);
  });
}

export function handSize(g) {
  return Math.max(1, CONFIG.handSize + g.passive('handSize') + (g.boss()?.handSize || 0));
}

function draw(g, size) {
  const r = g.s.round;
  while (r.hand.length < size && r.draw.length) {
    const id = r.draw.pop();
    r.hand.push(id);
    r.drawn += 1;
    if (g.boss()?.id === 'fogMachine' && g.randomInt(6, 'boss') === 0) r.faceDown.push(id);
  }
  sortHand(g.s);
}

function startRound(g) {
  const { s } = g;
  const boss = s.roundIndex === 2 ? s.boss : null;
  s.round = {
    boss, target: targetFor(s), score: 0, hands: 0, discards: 0, handsPlayed: 0, discardsUsed: 0, played: [],
    drawn: 0, faceDown: [], draw: [], hand: [], discardPile: [], lastHand: null,
  };
  const b = g.boss();
  s.round.hands = b?.id === 'suddenDeath' ? 1 : CONFIG.hands + g.passive('hands');
  s.round.discards = b?.id === 'dryTank' ? 0 : CONFIG.discards + g.passive('discards');
  s.round.draw = rng.shuffle(s.rng, 'deck', Object.keys(s.cards).map(Number));
  markDisabled(g);
  s.phase = 'play';
  draw(g, handSize(g));
}

function checkSelection(s, ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > CONFIG.maxSelect) return 'Select 1 to 5 cards';
  if (new Set(ids).size !== ids.length || !ids.every((id) => s.round.hand.includes(id))) return 'Those cards are not in your hand';
  return null;
}

const inHandOrder = (s, ids) => s.round.hand.filter((id) => ids.includes(id)).map((id) => s.cards[id]);

// What the selected cards would be, for the panel. Null while any of them is face down.
export function preview(s, ids) {
  if (s.phase !== 'play' || !ids.length || ids.some((id) => s.round.faceDown.includes(id))) return null;
  const g = makeGame(s);
  markDisabled(g);
  const hand = evaluate(inHandOrder(s, ids), g.rules());
  const level = g.boss()?.id === 'downgrade' ? Math.max(1, s.levels[hand.type] - 1) : s.levels[hand.type];
  return { type: hand.type, ...baseFor(g, hand.type, level), blocked: blockedReason(g, hand.type) };
}

function playHand(g, ids) {
  const { s, events } = g;
  const r = s.round;
  const bad = checkSelection(s, ids);
  if (bad) return bad;
  if (g.boss()?.id === 'fiveLanes' && ids.length < Math.min(5, r.hand.length)) return 'Five Lanes: you must play 5 cards';
  markDisabled(g);
  const played = inHandOrder(s, ids);
  r.hand = r.hand.filter((id) => !ids.includes(id));
  r.faceDown = r.faceDown.filter((id) => !ids.includes(id));
  if (g.boss()?.id === 'coinEater') s.tokens = Math.max(0, s.tokens - played.length);
  r.hands -= 1;
  const firstHand = r.handsPlayed === 0;
  const held = r.hand.map((id) => s.cards[id]);

  // The streak includes this hand before scoring, so "every third hand" is exact.
  const type = evaluate(played, g.rules()).type;
  s.streak = { type, count: s.streak.type === type ? s.streak.count + 1 : 1 };

  events.push({ t: 'played', cards: played.map((c) => ({ ...c })) });
  const result = scoreHand(g, played, held);
  r.score += result.score;
  events.push({ t: 'score', score: result.score, points: result.points, mult: result.mult, total: r.score });
  afterHand(g, result, firstHand);

  r.played.push(result.hand.type);
  r.lastHand = result.hand.type;
  r.handsPlayed += 1;
  s.handsPlayed[result.hand.type] = (s.handsPlayed[result.hand.type] || 0) + 1;
  r.discardPile.push(...ids.filter((id) => s.cards[id]));

  if (r.score >= r.target) return winRound(g);
  if (r.hands <= 0) return lose(g);
  if (g.boss()?.id === 'clawMachine') {
    for (let i = 0; i < 2 && r.hand.length; i++) {
      const [id] = r.hand.splice(g.randomInt(r.hand.length, 'boss'), 1);
      r.faceDown = r.faceDown.filter((x) => x !== id);
      r.discardPile.push(id);
    }
  }
  draw(g, handSize(g));
  if (!r.hand.length) return lose(g);
  return null;
}

function lose(g) {
  g.s.phase = 'lost';
  g.events.push({ t: 'lost' });
  return null;
}

function winRound(g) {
  const { s, events } = g;
  const r = s.round;
  const lines = [{ label: 'Round reward', tokens: rewardFor(s) }];
  if (r.hands) lines.push({ label: `Unused hands (${r.hands})`, tokens: r.hands });
  const interest = Math.min(CONFIG.interestMax, Math.max(0, Math.floor(s.tokens / CONFIG.interestPer)));
  if (interest) lines.push({ label: 'Interest', tokens: interest });

  // Cards held at the end of the round.
  for (const id of r.hand) {
    const c = s.cards[id];
    if (!c || c.disabled) continue;
    const times = c.sticker === 'star' ? 2 : 1;
    for (let k = 0; k < times; k++) {
      if (c.enh === 'gold') lines.push({ label: 'Gold card', tokens: 3 });
      if (c.sticker === 'manual') g.addConsumable({ kind: 'manual', id: r.lastHand });
    }
  }
  g.each('roundEnd', (e) => {
    const tokens = e.def.roundEnd(g.ctx(e));
    if (tokens) lines.push({ label: e.def.name, tokens });
  });
  for (const i of g.links()) {
    const fam = g.family(s.jokers[i]);
    if (fam.linkRoundEnd) lines.push({ label: `${fam.name} Link`, tokens: fam.linkRoundEnd() });
  }
  s.cashout = { lines, total: lines.reduce((t, l) => t + l.tokens, 0) };
  s.phase = 'won';
  events.push({ t: 'won' });
  return null;
}

function discard(g, ids) {
  const { s, events } = g;
  const r = s.round;
  const bad = checkSelection(s, ids);
  if (bad) return bad;
  if (r.discards <= 0) return 'No discards left';
  const cards = inHandOrder(s, ids);
  const firstDiscard = r.discardsUsed === 0;
  r.discards -= 1;
  r.discardsUsed += 1;
  r.hand = r.hand.filter((id) => !ids.includes(id));
  r.faceDown = r.faceDown.filter((id) => !ids.includes(id));
  r.discardPile.push(...ids);
  events.push({ t: 'discard', cards: ids });
  for (const c of cards) {
    if (c.sticker === 'code' && !c.disabled) g.createRandom('cheat', 1);
  }
  g.each('discard', (e) => e.def.discard(g.ctx(e, { cards: cards.filter((c) => s.cards[c.id]), firstDiscard })));
  draw(g, handSize(g));
  if (!r.hand.length) return lose(g);
  return null;
}

function leaveRound(s) {
  for (const c of Object.values(s.cards)) c.disabled = false;
  s.round = null;
}

function nextRound(g) {
  const { s } = g;
  s.shop = null;
  if (s.roundIndex === 2) {
    s.stage += 1;
    s.roundIndex = 0;
    chooseBoss(g);
  } else s.roundIndex += 1;
  s.phase = 'select';
}

// Checks a consumable and returns the cards it would act on, or an error string.
function targetsFor(g, item, ids = []) {
  const { s } = g;
  const def = consumableDef(item);
  let cards = [];
  if (def.pick) {
    const hand = s.phase === 'pack' ? s.pack.hand : s.phase === 'play' ? s.round.hand : null;
    if (!hand) return 'Use this while you hold a hand';
    const [min, max] = def.pick;
    cards = hand.filter((id) => ids.includes(id)).map((id) => s.cards[id]);
    if (cards.length < min || cards.length > max || cards.length !== ids.length) {
      return min === max ? `Select exactly ${min} cards` : `Select ${min} to ${max} cards`;
    }
  }
  return cards;
}

function applyConsumable(g, item, cards) {
  const { s } = g;
  consumableDef(item).use(g, cards);
  if (!(item.kind === 'cheat' && item.id === 'replay')) s.lastUsed = { kind: item.kind, id: item.id };
  if (s.round) {
    markDisabled(g);
    sortHand(s);
  }
  g.events.push({ t: 'used', kind: item.kind, id: item.id });
}

export function canUse(s, item, ids = []) {
  const g = makeGame(s);
  const cards = targetsFor(g, item, ids);
  if (typeof cards === 'string') return cards;
  const def = consumableDef(item);
  // The used consumable frees its own slot first.
  const i = s.consumables.findIndex((c) => c.uid === item.uid);
  const [taken] = i >= 0 ? s.consumables.splice(i, 1) : [null];
  const reason = !def.can || def.can(g) ? null : def.why?.(g) || 'It would do nothing right now';
  if (taken) s.consumables.splice(i, 0, taken);
  return reason;
}

function useConsumable(g, uid, ids) {
  const { s } = g;
  if (!['play', 'shop', 'select'].includes(s.phase)) return 'You cannot use that now';
  const i = s.consumables.findIndex((c) => c.uid === uid);
  if (i < 0) return 'No such consumable';
  const item = s.consumables[i];
  const reason = canUse(s, item, ids);
  if (reason) return reason;
  const cards = targetsFor(g, item, ids);
  s.consumables.splice(i, 1);
  applyConsumable(g, item, cards);
  return null;
}

function buy(g, index) {
  const { s } = g;
  const offer = s.shop.cards[index];
  if (!offer) return 'Already sold';
  if (offer.price > s.tokens) return 'Not enough Tokens';
  if (offer.kind === 'joker') {
    if (offer.edition !== 'phantom' && g.freeJokerSlots() <= 0) return 'No joker slot free';
    g.addJoker(offer.id, offer.edition);
  } else if (!g.addConsumable(offer)) return 'No consumable slot free';
  s.tokens -= offer.price;
  s.shop.cards[index] = null;
  g.events.push({ t: 'coin' });
  return null;
}

function buyPack(g, index) {
  const { s } = g;
  const pack = s.shop.packs[index];
  if (!pack) return 'Already sold';
  if (pack.price > s.tokens) return 'Not enough Tokens';
  s.tokens -= pack.price;
  s.shop.packs[index] = null;
  let hand = [];
  if (pack.type === 'code') {
    const size = Math.max(1, CONFIG.handSize + g.passive('handSize'));
    hand = rng.shuffle(s.rng, 'shop', Object.keys(s.cards).map(Number)).slice(0, size);
  }
  s.pack = { type: pack.type, size: pack.size, options: packOptions(g, pack), picks: pack.size === 'mega' ? 2 : 1, hand };
  s.phase = 'pack';
  g.events.push({ t: 'coin' });
  return null;
}

function closePack(s) {
  s.pack = null;
  s.phase = 'shop';
}

function pickFromPack(g, index, ids) {
  const { s } = g;
  const option = s.pack.options[index];
  if (!option) return 'Already taken';
  if (option.kind === 'card') g.addCard(option.card);
  else if (option.kind === 'joker') {
    if (option.edition !== 'phantom' && g.freeJokerSlots() <= 0) return 'No joker slot free';
    g.addJoker(option.id, option.edition);
  } else {
    const def = consumableDef(option);
    const cards = targetsFor(g, option, ids);
    if (typeof cards === 'string') return cards;
    if (def.can && !def.can(g)) return def.why?.(g) || 'It would do nothing right now';
    applyConsumable(g, option, cards);
    s.pack.hand = s.pack.hand.filter((id) => s.cards[id]);
  }
  s.pack.options[index] = null;
  s.pack.picks -= 1;
  if (s.pack.picks <= 0 || s.pack.options.every((o) => !o)) closePack(s);
  return null;
}

const moveTo = (list, from, to) => {
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return 'Cannot move there';
  list.splice(to, 0, ...list.splice(from, 1));
  return null;
};

const ACTIONS = {
  startRound: { phase: ['select'], run: (g) => startRound(g) },
  play: { phase: ['play'], run: (g, a) => playHand(g, a.cards) },
  discard: { phase: ['play'], run: (g, a) => discard(g, a.cards) },
  cashout: { phase: ['won'], run: (g) => {
    const { s } = g;
    s.tokens += s.cashout.total;
    s.cashout = null;
    const bossBeaten = s.roundIndex === 2;
    if (bossBeaten) g.eachOwn('bossBeaten');
    leaveRound(s);
    if (bossBeaten && s.stage === 8) s.phase = 'victory';
    else { openShop(g); s.phase = 'shop'; }
    g.events.push({ t: 'coin' });
  } },
  buy: { phase: ['shop'], run: (g, a) => buy(g, a.index) },
  buyPack: { phase: ['shop'], run: (g, a) => buyPack(g, a.index) },
  reroll: { phase: ['shop'], run: (g) => {
    const { s } = g;
    const free = !s.shop.freeRerollUsed && s.jokers.some((j) => JOKER[j.id].freeReroll);
    if (free) s.shop.freeRerollUsed = true;
    else {
      if (s.shop.rerollCost > s.tokens) return 'Not enough Tokens';
      s.tokens -= s.shop.rerollCost;
      s.shop.rerollCost += CONFIG.shop.rerollStep;
    }
    fillCards(g);
    return null;
  } },
  pickPack: { phase: ['pack'], run: (g, a) => pickFromPack(g, a.index, a.cards) },
  skipPack: { phase: ['pack'], run: (g) => closePack(g.s) },
  nextRound: { phase: ['shop'], run: (g) => nextRound(g) },
  use: { run: (g, a) => useConsumable(g, a.uid, a.cards) },
  sellJoker: { run: (g, a) => {
    const inst = g.s.jokers.find((j) => j.uid === a.uid);
    if (!inst) return 'No such joker';
    g.addTokens(g.sellValue(inst));
    g.removeJoker(inst);
    if (g.s.round) markDisabled(g);
    g.events.push({ t: 'coin' });
    return null;
  } },
  sellConsumable: { run: (g, a) => {
    const i = g.s.consumables.findIndex((c) => c.uid === a.uid);
    if (i < 0) return 'No such consumable';
    g.s.consumables.splice(i, 1);
    g.addTokens(CONFIG.shop.consumableSell);
    g.events.push({ t: 'coin' });
    return null;
  } },
  moveJoker: { run: (g, a) => {
    const error = moveTo(g.s.jokers, a.from, a.to);
    if (!error && g.s.round) markDisabled(g);
    return error;
  } },
  moveCard: { phase: ['play'], run: (g, a) => {
    const error = moveTo(g.s.round.hand, a.from, a.to);
    if (!error) g.s.sort = 'manual';
    return error;
  } },
  sort: { phase: ['play'], run: (g, a) => { g.s.sort = a.by === 'suit' ? 'suit' : 'rank'; sortHand(g.s); } },
};

export function act(s, action) {
  const spec = ACTIONS[action.type];
  if (!spec) return { ok: false, error: `Unknown action ${action.type}`, events: [] };
  if (spec.phase && !spec.phase.includes(s.phase)) return { ok: false, error: 'You cannot do that now', events: [] };
  if (s.phase === 'lost' || s.phase === 'victory') return { ok: false, error: 'The run is over', events: [] };
  const events = [];
  const error = spec.run(makeGame(s, events), action) || null;
  return { ok: !error, error, events };
}

export { CHEATS, consumableDef };
