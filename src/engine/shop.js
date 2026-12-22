import { CONFIG } from '../data/config.js';
import { JOKER } from '../data/jokers.js';
import * as rng from './rng.js';
import { SUITS } from './hands.js';

const C = CONFIG.shop;

function jokerEdition(g) {
  return rng.weighted(g.s.rng, 'shop', { ...CONFIG.editionChance, none: 1 - Object.values(CONFIG.editionChance).reduce((a, b) => a + b, 0) });
}

function jokerOffer(g, exclude) {
  const id = g.rollJoker('shop', exclude);
  if (!id) return null;
  const edition = jokerEdition(g);
  return { kind: 'joker', id, edition: edition === 'none' ? null : edition, price: CONFIG.rarity[JOKER[id].rarity].cost };
}

function shopCard(g, exclude) {
  const kind = rng.weighted(g.s.rng, 'shop', C.cardMix);
  if (kind === 'joker') {
    const offer = jokerOffer(g, exclude);
    if (offer) return offer;
  }
  const k = kind === 'manual' ? 'manual' : 'cheat';
  return { ...g.randomConsumable(k, 'shop'), price: C.consumableCost };
}

export function fillCards(g) {
  const cards = [];
  for (let i = 0; i < C.cards; i++) {
    cards.push(shopCard(g, cards.filter((c) => c.kind === 'joker').map((c) => c.id)));
  }
  if (C.minJokers && !cards.some((c) => c.kind === 'joker')) {
    const offer = jokerOffer(g, []);
    if (offer) cards[g.randomInt(cards.length, 'shop')] = offer;
  }
  g.s.shop.cards = cards;
}

export function openShop(g) {
  g.s.shop = { cards: [], packs: [], rerollCost: C.rerollBase, freeRerollUsed: false };
  fillCards(g);
  for (let i = 0; i < C.packs; i++) {
    const type = rng.weighted(g.s.rng, 'shop', C.packMix);
    const size = rng.weighted(g.s.rng, 'shop', C.packSize);
    g.s.shop.packs.push({ type, size, price: C.packCost[size] });
  }
}

export function playingCard(g) {
  const m = CONFIG.cardPack;
  const card = { rank: 2 + g.randomInt(13, 'shop'), suit: g.pick('shop', SUITS) };
  if (g.random('shop') < m.enhancement) {
    card.enh = g.pick('shop', ['plated', 'charged', 'wild', 'glass', 'steel', 'scrap', 'gold', 'lucky']);
  }
  if (g.random('shop') < m.edition) card.edition = rng.weighted(g.s.rng, 'shop', m.editionMix);
  if (g.random('shop') < m.sticker) card.sticker = g.pick('shop', ['star', 'coin', 'manual', 'code']);
  return card;
}

export function packOptions(g, pack) {
  const count = (pack.type === 'joker' ? 2 : 3) + (pack.size === 'normal' ? 0 : 2);
  const options = [];
  for (let i = 0; i < count; i++) {
    if (pack.type === 'joker') {
      const offer = jokerOffer(g, options.map((o) => o.id));
      if (offer) options.push(offer);
    } else if (pack.type === 'card') {
      options.push({ kind: 'card', card: playingCard(g) });
    } else {
      const kind = pack.type === 'code' ? 'cheat' : 'manual';
      let item = g.randomConsumable(kind, 'shop');
      for (let t = 0; t < 30 && options.some((o) => o.id === item.id); t++) item = g.randomConsumable(kind, 'shop');
      options.push(item);
    }
  }
  return options;
}
