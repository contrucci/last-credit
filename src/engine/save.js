import { JOKER } from '../data/jokers.js';

export const SAVE_VERSION = 1;

export const serialize = (s) => JSON.stringify({ game: 'last-credit', version: SAVE_VERSION, state: s });

// Returns the run, or null when the text is not a usable save.
export function deserialize(text) {
  try {
    const data = JSON.parse(text);
    if (data?.game !== 'last-credit' || data.version !== SAVE_VERSION) return null;
    const s = data.state;
    const shaped = s && typeof s.seed === 'string' && s.cards && s.rng && s.levels
      && Array.isArray(s.jokers) && Array.isArray(s.consumables) && s.jokers.every((j) => JOKER[j.id]);
    return shaped ? s : null;
  } catch {
    return null;
  }
}
