export const SUITS = ['S', 'H', 'C', 'D'];
const TWIN = { S: 'C', C: 'S', H: 'D', D: 'H' };

export const isScrap = (c) => c.enh === 'scrap';
export const rankOf = (c) => (isScrap(c) ? 0 : c.rank);
export const cardPoints = (c) => (isScrap(c) ? 50 : c.rank === 14 ? 11 : Math.min(c.rank, 10));

// The one suit test used everywhere (hands, suit jokers, bosses).
export function suitsOf(card, rules = {}) {
  if (isScrap(card)) return [];
  if (card.enh === 'wild' && !card.disabled) return SUITS;
  return rules.twoTone ? [card.suit, TWIN[card.suit]] : [card.suit];
}

// Returns the cards of the longest run of at least `need` ranks, or null.
function findStraight(cards, need, maxStep) {
  const ranks = new Set(cards.map(rankOf).filter(Boolean));
  if (ranks.has(14)) ranks.add(1);
  const sorted = [...ranks].sort((a, b) => a - b);
  let run = [];
  let best = null;
  for (const r of sorted) {
    if (run.length && r - run[run.length - 1] > maxStep) run = [];
    run.push(r);
    if (run.length >= need && (!best || run.length > best.length)) best = [...run];
  }
  if (!best) return null;
  return cards.filter((c) => {
    const r = rankOf(c);
    return r && (best.includes(r) || (r === 14 && best.includes(1)));
  });
}

function findFlush(cards, need, rules) {
  let best = null;
  for (const s of SUITS) {
    const match = cards.filter((c) => suitsOf(c, rules).includes(s));
    if (match.length >= need && (!best || match.length > best.length)) best = match;
  }
  return best;
}

export function evaluate(played, rules = {}) {
  const need = rules.fourCard ? 4 : 5;
  const step = rules.longJump ? 2 : 1;
  const byRank = new Map();
  for (const c of played) {
    const r = rankOf(c);
    if (r) byRank.set(r, [...(byRank.get(r) || []), c]);
  }
  const groups = [...byRank.entries()].sort((a, b) => b[1].length - a[1].length || b[0] - a[0]).map((e) => e[1]);
  const size = (i) => (groups[i] ? groups[i].length : 0);
  const straight = findStraight(played, need, step);
  const flush = findFlush(played, need, rules);
  const allOneSuit = played.length === 5 && !!findFlush(played, 5, rules);

  let straightFlush = null;
  for (const s of SUITS) {
    const found = findStraight(played.filter((c) => suitsOf(c, rules).includes(s)), need, step);
    if (found && (!straightFlush || found.length > straightFlush.length)) straightFlush = found;
  }

  const contains = {
    pair: size(0) >= 2,
    twoPair: size(0) >= 2 && size(1) >= 2,
    three: size(0) >= 3,
    straight: !!straight,
    flush: !!flush,
    fullHouse: size(0) >= 3 && size(1) >= 2,
    four: size(0) >= 4,
  };

  let type;
  let scoring;
  if (size(0) >= 5 && allOneSuit) [type, scoring] = ['flushFive', played];
  else if (contains.fullHouse && allOneSuit) [type, scoring] = ['flushHouse', played];
  else if (size(0) >= 5) [type, scoring] = ['five', played];
  else if (straightFlush) [type, scoring] = ['straightFlush', straightFlush];
  else if (contains.four) [type, scoring] = ['four', groups[0]];
  else if (contains.fullHouse) [type, scoring] = ['fullHouse', [...groups[0], ...groups[1]]];
  else if (flush) [type, scoring] = ['flush', flush];
  else if (straight) [type, scoring] = ['straight', straight];
  else if (contains.three) [type, scoring] = ['three', groups[0]];
  else if (contains.twoPair) [type, scoring] = ['twoPair', [...groups[0], ...groups[1]]];
  else if (contains.pair) [type, scoring] = ['pair', groups[0]];
  else {
    const ranked = played.filter((c) => !isScrap(c));
    const top = ranked.length ? ranked.reduce((a, b) => (b.rank > a.rank ? b : a)) : null;
    [type, scoring] = ['high', top ? [top] : []];
  }
  const set = new Set(scoring);
  const ordered = played.filter((c) => rules.allScore || set.has(c) || isScrap(c));
  return { type, contains, scoring: ordered, played, ...suitFacts(ordered, rules) };
}

// Lead suit: most common natural suit among scoring cards; Wild cards join it; ties go leftmost.
function suitFacts(scoring, rules) {
  const natural = scoring.filter((c) => !isScrap(c) && !(c.enh === 'wild' && !c.disabled));
  let leadSuit = null;
  let best = 0;
  for (const c of natural) {
    const n = natural.filter((o) => suitsOf(o, rules).includes(c.suit)).length;
    if (n > best) [best, leadSuit] = [n, c.suit];
  }
  if (!leadSuit) leadSuit = scoring.find((c) => !isScrap(c))?.suit ?? null;
  const firstLead = scoring.find((c) => !c.disabled && suitsOf(c, rules).includes(leadSuit)) ?? null;
  const sameSuit = scoring.length > 0 && SUITS.some((s) => scoring.every((c) => suitsOf(c, rules).includes(s)));
  return { leadSuit, firstLead, sameSuit };
}
