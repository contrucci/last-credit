// mulberry32 with the state kept in the run, so saves resume the exact sequence.
export const STREAMS = ['deck', 'shop', 'chance', 'boss'];

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function makeStreams(seed) {
  return Object.fromEntries(STREAMS.map((s) => [s, hashSeed(`${seed}:${s}`)]));
}

export function random(streams, name) {
  const a = (streams[name] = (streams[name] + 0x6d2b79f5) >>> 0);
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randomInt = (streams, name, n) => Math.floor(random(streams, name) * n);
export const pick = (streams, name, list) => list[randomInt(streams, name, list.length)];

export function shuffle(streams, name, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(streams, name, i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function weighted(streams, name, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  let r = random(streams, name) * entries.reduce((t, [, w]) => t + w, 0);
  for (const [key, w] of entries) {
    r -= w;
    if (r < 0) return key;
  }
  return entries[entries.length - 1][0];
}
