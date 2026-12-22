// Cards, jokers, consumables and their tooltips.
import { h, format } from './dom.js';
import { artImg, suitIcon, icon } from './art.js';
import { JOKER } from '../data/jokers.js';
import { FAMILIES } from '../data/families.js';
import { consumableDef } from '../data/consumables.js';
import { cardPoints, isScrap } from '../engine/hands.js';
import { makeGame } from '../engine/game.js';
import { tip } from './tooltip.js';

export const RANK = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
const SUIT_NAME = { S: 'Spades', H: 'Hearts', C: 'Clubs', D: 'Diamonds' };

const ENH = {
  plated: ['Plated', '+30 Points'], charged: ['Charged', '+4 Mult'], wild: ['Wild', 'Counts as every suit'],
  glass: ['Glass', 'x2 Mult. 1 in 4 chance to break after scoring'], steel: ['Steel', 'x1.5 Mult while held in hand'],
  scrap: ['Scrap', '+50 Points, no rank or suit, always scores'], gold: ['Gold', '3 Tokens if held at the end of the round'],
  lucky: ['Lucky', '1 in 5 chance of +20 Mult, 1 in 15 chance of 20 Tokens'],
};
const STICKER = {
  star: ['Star', 'Retriggers the card'], coin: ['Coin', '3 Tokens when scored'],
  manual: ['Manual', 'If held at the end of the round, creates the Manual for the final hand played'],
  code: ['Code', 'Creates a Cheat Code when discarded (needs room)'],
};
const EDITION = {
  neon: ['Neon', '+50 Points'], holo: ['Hologram', '+10 Mult'], chrome: ['Chrome', 'x1.5 Mult'], phantom: ['Phantom', "Doesn't use a slot"],
};

const extraLine = (table, key) => (table[key] ? h('div', { class: 'tip-mod' }, h('b', {}, table[key][0]), `: ${table[key][1]}`) : null);

export function cardTip(c) {
  return () => [
    h('div', { class: 'tip-title' }, isScrap(c) ? 'Scrap card' : `${RANK(c.rank)} of ${SUIT_NAME[c.suit]}`),
    h('div', {}, `+${cardPoints(c)} Points when scored`),
    isScrap(c) ? null : extraLine(ENH, c.enh),
    isScrap(c) ? extraLine(ENH, 'scrap') : null,
    extraLine(EDITION, c.edition),
    extraLine(STICKER, c.sticker),
    c.disabled ? h('div', { class: 'tip-bad' }, 'Disabled by the boss: no Points or modifiers') : null,
  ];
}

export function cardEl(card, { faceDown = false, selected = false } = {}) {
  if (faceDown) return tip(h('div', { class: `card back${selected ? ' selected' : ''}`, 'data-card': card.id }), () => [h('div', {}, 'Face down')]);
  const scrap = isScrap(card);
  const el = h('div', {
    class: ['card', `s-${card.suit}`, card.enh && `enh-${card.enh}`, card.edition && `ed-${card.edition}`, card.disabled && 'disabled', selected && 'selected'].filter(Boolean).join(' '),
    'data-card': card.id,
    'aria-label': scrap ? 'Scrap card' : `${RANK(card.rank)} of ${SUIT_NAME[card.suit]}`,
  });
  const middle = card.rank > 10 ? `<i class="court" style="background-image:var(--courts-${card.suit}${card.rank})"></i>` : suitIcon(card.suit, 'big');
  el.innerHTML = scrap
    ? '<div class="scrap-mark">SCRAP</div>'
    : `<div class="corner"><span>${RANK(card.rank)}</span>${suitIcon(card.suit)}</div>${middle}`;
  if (card.enh && !scrap) el.append(h('div', { class: 'enh-label' }, ENH[card.enh][0]));
  if (card.sticker) el.append(h('div', { class: `sticker st-${card.sticker}`, role: 'img', 'aria-label': `${STICKER[card.sticker][0]} sticker` }));
  return tip(el, cardTip(card));
}

export function jokerTip(state, joker, { price = null } = {}) {
  const def = JOKER[joker.id];
  const fam = FAMILIES[def.fam];
  return () => {
    const owned = joker.uid !== undefined;
    const g = state ? makeGame(state) : null;
    const value = owned && def.value ? def.value(joker.data, g) : '';
    return [
      h('div', { class: 'tip-title' }, def.name),
      h('div', { class: 'tip-sub', style: `color:${fam.color}` }, `${fam.name} · `, h('span', { class: 'tip-rarity' }, def.rarity)),
      h('div', {}, def.text),
      value ? h('div', { class: 'tip-value' }, `Now: ${value}`) : null,
      extraLine(EDITION, joker.edition),
      h('div', { class: 'tip-link' }, `Link: ${fam.text}`),
      owned ? h('div', { class: 'tip-sub' }, `Sells for ${g.sellValue(joker)}`) : null,
      price !== null ? h('div', { class: 'tip-sub' }, `Costs ${price}`) : null,
    ];
  };
}

export function jokerEl(state, joker, options) {
  const def = JOKER[joker.id];
  const el = h('div', {
    class: ['joker', `r-${def.rarity}`, joker.edition && `ed-${joker.edition}`].filter(Boolean).join(' '),
    'data-uid': joker.uid, 'data-id': joker.id, style: `--fam:${FAMILIES[def.fam].color};--frame:var(--frames-${def.fam})`,
  });
  el.innerHTML = artImg(`jokers/${def.id}`);
  el.append(h('div', { class: 'joker-name' }, def.name));
  return tip(el, jokerTip(state, joker, options));
}

export function itemEl(item) {
  const def = consumableDef(item);
  const el = h('div', { class: `item ${item.kind}`, 'data-uid': item.uid, html: item.kind === 'cheat' ? artImg(`items/${item.id}`) : '' });
  if (item.kind === 'manual') el.style.setProperty('--picture', `var(--manuals-${item.id})`);
  el.append(
    h('div', { class: 'item-kind' }, item.kind === 'manual' ? 'Manual' : 'Cheat Code'),
    h('div', { class: 'item-name' }, def.name.replace(' Manual', '')));
  return tip(el, () => [h('div', { class: 'tip-title' }, def.name), h('div', {}, def.text)]);
}

export function packEl(pack) {
  const names = { card: 'Card', code: 'Code', manual: 'Manual', joker: 'Joker' };
  const sizes = { normal: '', jumbo: 'Jumbo ', mega: 'Mega ' };
  const label = { normal: 'Pack', jumbo: 'Jumbo pack', mega: 'Mega pack' };
  const count = (pack.type === 'joker' ? 2 : 3) + (pack.size === 'normal' ? 0 : 2);
  const el = h('div', { class: `pack p-${pack.type}`, html: artImg(`packs/${pack.type}`) });
  el.append(h('div', { class: 'item-kind' }, label[pack.size]), h('div', { class: 'item-name' }, names[pack.type]));
  return tip(el, () => [h('div', { class: 'tip-title' }, `${sizes[pack.size]}${names[pack.type]} pack`), h('div', {}, `Choose ${pack.size === 'mega' ? 2 : 1} of ${count}`)]);
}

export const coin = () => h('span', { html: icon('token', 'Tokens') });
export const money = (n) => h('span', { class: 'tokens' }, format(n), ' ', coin());