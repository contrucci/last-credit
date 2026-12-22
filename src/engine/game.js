// Shared operations on a run, plus the glue that runs joker hooks.
import { CONFIG } from '../data/config.js';
import { JOKER, JOKERS } from '../data/jokers.js';
import { BOSS } from '../data/bosses.js';
import { CHEATS, MANUALS } from '../data/consumables.js';
import { FAMILIES } from '../data/families.js';
import * as rng from './rng.js';
import { suitsOf, rankOf } from './hands.js';

export function makeGame(s, events = []) {
  const g = {
    s,
    events,
    random: (stream) => rng.random(s.rng, stream),
    randomInt: (n, stream = 'chance') => rng.randomInt(s.rng, stream, n),
    pick: (stream, list) => rng.pick(s.rng, stream, list),
    card: (id) => s.cards[id],
    boss: () => (s.round && s.round.boss ? BOSS[s.round.boss] : null),
    owned: () => Object.keys(s.cards).length,
    below: () => Math.max(0, s.startDeckSize - g.owned()),

    // ---- jokers ----
    def: (inst) => JOKER[inst.id],
    // What a joker slot currently does: itself, or what The Mimic copies.
    effective(index) {
      const seen = new Set();
      let i = index;
      while (s.jokers[i] && JOKER[s.jokers[i].id].copiesRight) {
        if (seen.has(i)) return null;
        seen.add(i);
        i += 1;
      }
      const source = s.jokers[i];
      return source ? { def: JOKER[source.id], data: source.data, self: s.jokers[index], copied: i !== index } : null;
    },
    // Copyable hooks, left to right.
    each(hook, fn) {
      s.jokers.slice().forEach((inst) => {
        const index = s.jokers.indexOf(inst);
        if (index < 0) return;
        const e = g.effective(index);
        if (e && e.def[hook]) fn(e);
      });
    },
    // Hooks that only ever run on the joker itself (permanent growth).
    eachOwn(hook, extra = {}) {
      s.jokers.slice().forEach((inst) => {
        const def = JOKER[inst.id];
        if (def[hook] && s.jokers.includes(inst)) def[hook](g.ctx({ def, data: inst.data, self: inst }, extra));
      });
    },
    rules() {
      const out = {};
      for (const j of s.jokers) Object.assign(out, JOKER[j.id].rules);
      return out;
    },
    passive(key) {
      return s.jokers.reduce((t, j) => t + (JOKER[j.id].passive?.[key] || 0), 0);
    },

    // ---- chance ----
    roll(num, den, { harmful = false } = {}) {
      let n = num;
      if (!harmful) for (const j of s.jokers) n *= JOKER[j.id].odds || 1;
      let success = g.random('chance') * den < n;
      if (harmful) return success;
      if (!success && s.jokers.some((j) => JOKER[j.id].rerollFailed)) success = g.random('chance') * den < n;
      g.eachOwn('onRoll', { success });
      return success;
    },

    // ---- money, levels, cards ----
    addTokens(n) { s.tokens += n; },
    level(type, n = 1) { s.levels[type] = Math.max(1, s.levels[type] + n); },
    sellValue(inst) {
      return Math.floor(CONFIG.rarity[JOKER[inst.id].rarity].cost / 2) + (inst.sellBonus || 0);
    },
    destroy(card) {
      if (!s.cards[card.id]) return;
      delete s.cards[card.id];
      if (s.round) {
        for (const zone of ['draw', 'hand', 'discardPile']) s.round[zone] = s.round[zone].filter((id) => id !== card.id);
      }
      events.push({ t: 'destroy', card: card.id });
      g.eachOwn('onDestroy', { card });
    },
    addCard(spec) {
      const id = s.nextId++;
      s.cards[id] = { id, rank: spec.rank, suit: spec.suit, enh: spec.enh || null, edition: spec.edition || null, sticker: spec.sticker || null };
      return s.cards[id];
    },

    // ---- consumables and jokers ----
    freeConsumableSlots: () => CONFIG.consumableSlots - s.consumables.filter((c) => c.edition !== 'phantom').length,
    freeJokerSlots: () => CONFIG.jokerSlots - s.jokers.filter((j) => j.edition !== 'phantom').length,
    addConsumable(item) {
      if (g.freeConsumableSlots() <= 0) return false;
      s.consumables.push({ uid: s.nextId++, kind: item.kind, id: item.id });
      return true;
    },
    randomConsumable(kind, stream = 'chance') {
      // Manuals for hidden hands appear only after that hand has been played.
      const ids = kind === 'cheat'
        ? Object.keys(CHEATS)
        : Object.keys(MANUALS).filter((k) => !['five', 'flushHouse', 'flushFive'].includes(k) || s.handsPlayed[k]);
      return { kind, id: g.pick(stream, ids) };
    },
    createRandom(kind, count) {
      for (let i = 0; i < count && g.freeConsumableSlots() > 0; i++) g.addConsumable(g.randomConsumable(kind));
    },
    // Random joker using shop rarity odds, never one already owned or listed in `exclude`.
    rollJoker(stream = 'shop', exclude = []) {
      const taken = new Set([...s.jokers.map((j) => j.id), ...exclude]);
      const pool = JOKERS.filter((j) => !taken.has(j.id) && CONFIG.rarity[j.rarity].weight > 0);
      if (!pool.length) return null;
      const weights = {};
      for (const j of pool) weights[j.rarity] = CONFIG.rarity[j.rarity].weight;
      const rarity = rng.weighted(s.rng, stream, weights);
      return g.pick(stream, pool.filter((j) => j.rarity === rarity)).id;
    },
    addJoker(id, edition = null) {
      const def = JOKER[id];
      const inst = { uid: s.nextId++, id, edition, sellBonus: 0, data: def.init ? def.init() : {} };
      s.jokers.push(inst);
      return inst;
    },
    createJoker() {
      const id = g.rollJoker('chance');
      if (id) g.addJoker(id);
    },
    removeJoker(inst) {
      const i = s.jokers.indexOf(inst);
      if (i >= 0) s.jokers.splice(i, 1);
      events.push({ t: 'jokerGone', uid: inst.uid });
    },

    // ---- hook context ----
    ctx(e, extra = {}) {
      return {
        s,
        def: e.def,
        data: e.data,
        self: e.self,
        hand: g.hand,
        rankOf,
        hasSuit: (card, suit) => suitsOf(card, g.rules()).includes(suit),
        below: g.below,
        sellValue: g.sellValue,
        roll: g.roll,
        randomInt: g.randomInt,
        destroy: g.destroy,
        destroyed: (card) => !s.cards[card.id],
        discardsLeft: () => (s.round ? s.round.discards : 0),
        repeatsPrevious: () => !!s.round && s.round.played.length > 0 && s.round.played[s.round.played.length - 1] === g.hand.type,
        roundStreak: () => {
          let n = 0;
          for (let i = s.round.played.length - 1; i >= 0 && s.round.played[i] === g.hand.type; i--) n++;
          return n;
        },
        levelUp: (type) => { g.level(type, 1); events.push({ t: 'levelUp', uid: e.self.uid, type }); },
        note: (card, text) => events.push({ t: 'note', uid: e.self.uid, card: card.id, text }),
        removeSelf: () => g.removeJoker(e.self),
        ...extra,
      };
    },
    family: (inst) => FAMILIES[JOKER[inst.id].fam],
    // Indices i where joker i is linked to joker i-1.
    links() {
      if (g.boss()?.id === 'cutCable') return [];
      const out = [];
      for (let i = 1; i < s.jokers.length; i++) {
        if (JOKER[s.jokers[i].id].fam === JOKER[s.jokers[i - 1].id].fam) out.push(i);
      }
      return out;
    },
    // 5 neighbours of one family: 4 Links in a row.
    hasChain() {
      const links = g.links();
      let run = 0;
      for (let i = 0; i < links.length; i++) {
        run = i && links[i] === links[i - 1] + 1 ? run + 1 : 1;
        if (run >= 4) return true;
      }
      return false;
    },
  };
  return g;
}
