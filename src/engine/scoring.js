// DESIGN.md section 4. Joker behaviour comes only from hooks.
import { CONFIG } from '../data/config.js';
import { HANDS } from '../data/hands.js';
import { FAMILIES } from '../data/families.js';
import { JOKER } from '../data/jokers.js';
import { evaluate, suitsOf, isScrap, cardPoints } from './hands.js';

export function isDisabled(g, card) {
  const boss = g.boss();
  if (!boss) return false;
  if (boss.faces) return !isScrap(card) && card.rank >= 11 && card.rank <= 13;
  if (boss.suit) return suitsOf({ ...card, disabled: false }, g.rules()).includes(boss.suit);
  return false;
}

export function markDisabled(g) {
  for (const c of Object.values(g.s.cards)) c.disabled = isDisabled(g, c);
}

// Base values for a hand at its current level, after the boss rule.
export function baseFor(g, type, level = g.s.levels[type]) {
  const h = HANDS[type];
  let points = h.points + h.up[0] * (level - 1);
  let mult = h.mult + h.up[1] * (level - 1);
  if (g.boss()?.id === 'halfPower') { points /= 2; mult /= 2; }
  return { points, mult, level };
}

// Why a hand would score nothing under the current boss, or null.
export function blockedReason(g, type) {
  const r = g.s.round;
  const id = g.boss()?.id;
  if (id === 'noRepeats' && r.played.includes(type)) return `${HANDS[type].name} was already played`;
  if (id === 'oneTrack' && r.played.length && r.played[0] !== type) return `Only ${HANDS[r.played[0]].name} can be played`;
  return null;
}

export function scoreHand(g, played, held) {
  const { s, events } = g;
  const hand = evaluate(played, g.rules());
  g.hand = hand;

  if (g.boss()?.id === 'downgrade') g.level(hand.type, -1);
  const base = baseFor(g, hand.type);
  let { points, mult } = base;
  const blocked = blockedReason(g, hand.type);
  events.push({ t: 'hand', type: hand.type, level: base.level, points, mult, scoring: hand.scoring.map((c) => c.id), blocked });
  if (blocked) return { hand, blocked, score: 0, points: 0, mult: 0 };

  const apply = (effect, source) => {
    if (!effect) return;
    if (effect.points) points += effect.points;
    if (effect.mult) mult += effect.mult;
    if (effect.xmult) mult *= effect.xmult;
    if (effect.tokens) g.addTokens(effect.tokens);
    events.push({ ...source, ...effect, total: [points, mult] });
  };
  const edition = (name) => (name === 'neon' ? { points: 50 } : name === 'holo' ? { mult: 10 } : name === 'chrome' ? { xmult: 1.5 } : null);

  const triggers = (hook, extra) => {
    let n = 1 + (extra.card.sticker === 'star' ? 1 : 0);
    g.each(hook, (e) => { n += e.def[hook](g.ctx(e, extra)) || 0; });
    return n;
  };

  // 3. Scoring cards, left to right.
  hand.scoring.forEach((card, index) => {
    if (card.disabled) { events.push({ t: 'card', card: card.id, disabled: true, total: [points, mult] }); return; }
    const extra = { card, index, left: hand.scoring[index - 1] || null };
    const times = triggers('retrigger', extra);
    for (let k = 0; k < times; k++) {
      const source = { t: 'card', card: card.id, again: k > 0 };
      apply({ points: cardPoints(card) }, source);
      if (card.enh === 'plated') apply({ points: 30 }, source);
      if (card.enh === 'charged') apply({ mult: 4 }, source);
      if (card.enh === 'glass') apply({ xmult: 2 }, source);
      if (card.enh === 'lucky') {
        if (g.roll(1, 5)) apply({ mult: 20 }, source);
        if (g.roll(1, 15)) apply({ tokens: 20 }, source);
      }
      apply(edition(card.edition), source);
      if (card.sticker === 'coin') apply({ tokens: 3 }, source);
      g.each('scored', (e) => apply(e.def.scored(g.ctx(e, extra)), { ...source, uid: e.self.uid }));
    }
  });

  // 4. Cards held in hand, left to right.
  held.forEach((card) => {
    if (card.disabled) return;
    const extra = { card };
    const times = triggers('retriggerHeld', extra);
    for (let k = 0; k < times; k++) {
      const source = { t: 'held', card: card.id, again: k > 0 };
      if (card.enh === 'steel') apply({ xmult: 1.5 }, source);
      g.each('held', (e) => apply(e.def.held(g.ctx(e, extra)), { ...source, uid: e.self.uid }));
    }
  });

  // 5. Jokers left to right: own effect, edition, Link with the joker on the left.
  const links = g.links();
  s.jokers.forEach((inst, i) => {
    const e = g.effective(i);
    if (e?.def.main) apply(e.def.main(g.ctx(e)), { t: 'joker', uid: inst.uid });
    apply(edition(inst.edition), { t: 'joker', uid: inst.uid });
    if (links.includes(i)) {
      const fam = JOKER[inst.id].fam;
      const link = FAMILIES[fam].link;
      if (link) apply(link(g.ctx({ def: JOKER[inst.id], data: inst.data, self: inst })), { t: 'link', uid: inst.uid, left: s.jokers[i - 1].uid, fam });
    }
  });

  // 6. Chain.
  if (g.hasChain()) apply({ xmult: CONFIG.chainMult }, { t: 'chain' });

  return { hand, score: Math.floor(points * mult + 1e-9), points, mult };
}

// 8. After scoring: growth, conversions, destruction.
export function afterHand(g, result, firstHand) {
  const { s } = g;
  const { hand } = result;
  if (!result.blocked) {
    g.eachOwn('grow');
    g.each('afterHand', (e) => e.def.afterHand(g.ctx(e, { firstHand })));
    for (const card of hand.scoring) {
      if (card.enh === 'glass' && !card.disabled && s.cards[card.id] && g.roll(1, 4, { harmful: true })) g.destroy(card);
    }
  }
  g.eachOwn('resetHand');
  g.hand = null;
}
