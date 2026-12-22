// Placeholder art drawn in code. Final art replaces jokerArt in Phase 4.
import { FAMILIES } from '../data/families.js';
import { hashSeed } from '../engine/rng.js';

const SUIT_PATH = {
  S: 'M50 4C50 4 8 40 8 62c0 15 11 23 22 23 8 0 13-4 16-8-1 9-5 16-12 19h32c-7-3-11-10-12-19 3 4 8 8 16 8 11 0 22-8 22-23C92 40 50 4 50 4z',
  H: 'M50 94C50 94 6 62 6 32 6 17 17 7 29 7c10 0 18 6 21 14 3-8 11-14 21-14 12 0 23 10 23 25 0 30-44 62-44 62z',
  D: 'M50 3 88 50 50 97 12 50z',
  C: 'M50 6a20 20 0 0 1 17 30 20 20 0 1 1-12 37c1 11 5 20 12 23H33c7-3 11-12 12-23a20 20 0 1 1-12-37A20 20 0 0 1 50 6z',
};
export const suitSvg = (suit, cls = '') => `<svg class="suit ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT_PATH[suit]}" fill="currentColor"/></svg>`;

/* global ART */
export const artImg = (key, cls = '') => (ART[key] ? `<img class="${cls}" src="${ART[key]}" alt="" draggable="false">` : '');
// Backgrounds become CSS variables once, so redraws don't repeat the data.
export function setBackgrounds() {
  for (const name of ['title', 'play', 'shop']) {
    if (ART[`backgrounds/${name}`]) document.documentElement.style.setProperty(`--bg-${name}`, `url(${ART[`backgrounds/${name}`]})`);
  }
}

// A small original creature per joker, varied by its id.
export function jokerArt(def) {
  const final = artImg(`jokers/${def.id}`);
  if (final) return final;
  const h = hashSeed(def.id);
  const pickBit = (shift, n) => (h >>> shift) % n;
  const color = FAMILIES[def.fam].color;
  const head = [
    '<circle cx="50" cy="52" r="23"/>',
    '<rect x="27" y="30" width="46" height="42" rx="9"/>',
    '<path d="M50 24 76 72H24z"/>',
    '<path d="M28 42q22-34 44 0v26q-22 14-44 0z"/>',
  ][pickBit(0, 4)];
  const body = [
    '<path d="M18 130q4-52 32-52t32 52z"/>',
    '<path d="M28 130V92l22-14 22 14v38z"/>',
    '<path d="M12 130 34 82h32l22 48z"/>',
  ][pickBit(3, 3)];
  const extra = [
    '<path d="M32 34 22 12l20 16zM68 34l10-22-20 16z"/>',
    '<path d="M48 30V10h4v20z"/><circle cx="50" cy="9" r="6"/>',
    '<path d="M22 46h56v-6H22zM34 40l4-18h24l4 18z"/>',
    '<circle cx="24" cy="50" r="8"/><circle cx="76" cy="50" r="8"/>',
    '',
  ][pickBit(6, 5)];
  const eyes = [
    '<circle cx="41" cy="51" r="5"/><circle cx="59" cy="51" r="5"/>',
    '<rect x="35" y="47" width="30" height="7" rx="3"/>',
    '<circle cx="50" cy="51" r="8"/>',
    '<path d="m34 46 13 6-13 3zM66 46l-13 6 13 3z"/>',
  ][pickBit(9, 4)];
  const stars = Array.from({ length: 6 }, (_, i) => {
    const v = hashSeed(`${def.id}${i}`);
    return `<circle cx="${v % 100}" cy="${(v >>> 8) % 70}" r="${1 + ((v >>> 16) % 2)}" fill="#fff" opacity=".35"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="100" height="130" fill="#151233"/>
    <circle cx="50" cy="55" r="42" fill="${color}" opacity=".22"/>${stars}
    <g fill="${color}">${body}${extra}${head}</g>
    <g fill="#151233">${eyes}</g>
  </svg>`;
}
