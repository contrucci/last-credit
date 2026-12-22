// One entry per joker: data plus small hooks. The scoring loop knows nothing about individual jokers.
//
// Copyable hooks (The Mimic runs these): retrigger, scored, held, main, afterHand, discard, roundEnd
// Never copied: grow, onDestroy, onRoll, resetHand (permanent growth), rules, passive, odds,
//               rerollFailed, freeReroll
const faces = (c) => c.enh !== 'scrap' && c.rank >= 11 && c.rank <= 13;
const xm = (n) => `x${Math.round(n * 100) / 100} Mult`;

export const JOKERS = [
  // ---------------- Shooters ----------------
  { id: 'SHO-02', name: 'Spade Squadron', text: 'Each scored Spade gives +3 Mult',
    scored: (x) => (x.hasSuit(x.card, 'S') ? { mult: 3 } : null) },
  { id: 'SHO-06', name: 'Wave Counter', text: '+12 Mult if the hand contains a Flush',
    main: (x) => (x.hand.contains.flush ? { mult: 12 } : null) },
  { id: 'SHO-11', name: 'Formation Leader', text: 'Gains +2 Mult when you play a Flush',
    init: () => ({ mult: 0 }), value: (d) => `+${d.mult} Mult`,
    main: (x) => (x.data.mult ? { mult: x.data.mult } : null),
    grow: (x) => { if (x.hand.contains.flush) x.data.mult += 2; } },
  { id: 'SHO-13', name: 'Homing Missile', text: 'Retriggers the first scored card of the lead suit. Twice if the hand contains a Flush',
    retrigger: (x) => (x.card === x.hand.firstLead ? (x.hand.contains.flush ? 2 : 1) : 0) },
  { id: 'SHO-17', name: 'Ace Wing', text: 'x2 Mult if the hand contains a Flush',
    main: (x) => (x.hand.contains.flush ? { xmult: 2 } : null) },

  // ---------------- Platformers ----------------
  { id: 'PLA-01', name: 'Sneaker Kid', text: '+10 Mult if the hand contains a Straight',
    main: (x) => (x.hand.contains.straight ? { mult: 10 } : null) },
  { id: 'PLA-02', name: 'Stair Runner', text: 'Each scored card higher than the scored card on its left gives +15 Points',
    scored: (x) => (x.left && x.rankOf(x.card) > x.rankOf(x.left) && x.rankOf(x.left) ? { points: 15 } : null) },
  { id: 'PLA-12', name: 'Long Jump', text: 'Straights may skip one rank between cards',
    rules: { longJump: true } },
  { id: 'PLA-13', name: 'Elevator Operator', text: 'After scoring, the lowest scoring card permanently goes up one rank (Aces stay)',
    afterHand: (x) => {
      const ranked = x.hand.scoring.filter((c) => x.rankOf(c) && !x.destroyed(c));
      if (!ranked.length) return;
      const low = ranked.reduce((a, b) => (b.rank < a.rank ? b : a));
      if (low.rank < 14) { low.rank += 1; x.note(low, 'Rank up'); }
    } },
  { id: 'PLA-19', name: 'Parallax', text: 'Each scored card exactly one rank above the scored card on its left gives x1.2 Mult',
    scored: (x) => {
      if (!x.left) return null;
      const a = x.rankOf(x.left); const b = x.rankOf(x.card);
      return a && b && (b === a + 1 || (a === 14 && b === 2)) ? { xmult: 1.2 } : null;
    } },

  // ---------------- Brick Breakers ----------------
  { id: 'BRI-01', name: 'Loose Brick', text: '+10 Points per card below starting deck size',
    value: (d, g) => `+${10 * g.below()} Points`,
    main: (x) => (x.below() ? { points: 10 * x.below() } : null) },
  { id: 'BRI-05', name: 'Cracked Tile', text: 'If your first discard of the round is exactly 1 card, destroy it',
    discard: (x) => { if (x.firstDiscard && x.cards.length === 1) x.destroy(x.cards[0]); } },
  { id: 'BRI-11', name: 'Wrecking Crew', text: "Once per round, after the first hand, destroy the leftmost played card that didn't score",
    afterHand: (x) => {
      if (!x.firstHand) return;
      const c = x.hand.played.find((p) => !x.hand.scoring.includes(p) && !x.destroyed(p));
      if (c) x.destroy(c);
    } },
  { id: 'BRI-12', name: 'Rubble Heap', text: 'Gains +3 Mult whenever a card is destroyed',
    init: () => ({ mult: 0 }), value: (d) => `+${d.mult} Mult`,
    main: (x) => (x.data.mult ? { mult: x.data.mult } : null),
    onDestroy: (x) => { x.data.mult += 3; } },
  { id: 'BRI-18', name: 'Zero Wall', text: 'x1 Mult, plus x0.1 per card below starting deck size',
    value: (d, g) => xm(1 + g.below() / 10),
    main: (x) => (x.below() ? { xmult: 1 + x.below() / 10 } : null) },

  // ---------------- Fighters ----------------
  { id: 'FIG-01', name: 'Quick Jab', text: 'Retriggers the first scored card',
    retrigger: (x) => (x.index === 0 ? 1 : 0) },
  { id: 'FIG-02', name: 'Combo Counter', text: '+4 Mult per consecutive earlier hand of the same type this round',
    main: (x) => (x.roundStreak() ? { mult: 4 * x.roundStreak() } : null) },
  { id: 'FIG-13', name: 'Training Montage', text: 'Every third hand in a row of the same type levels up that hand',
    value: (d, g) => (g.s.streak.count ? `Streak: ${g.s.streak.count}` : ''),
    afterHand: (x) => { if (x.s.streak.count % 3 === 0) x.levelUp(x.hand.type); } },
  { id: 'FIG-15', name: 'Double KO', text: 'Retriggers all scored face cards',
    retrigger: (x) => (faces(x.card) ? 1 : 0) },
  { id: 'FIG-18', name: 'Infinite Combo', text: 'Retriggers all scored cards if the hand type matches your previous hand this round',
    retrigger: (x) => (x.repeatsPrevious() ? 1 : 0) },

  // ---------------- Racers ----------------
  { id: 'RAC-01', name: 'Pole Position', text: '+25 Points per discard remaining',
    value: (d, g) => (g.s.round ? `+${25 * g.s.round.discards} Points` : ''),
    main: (x) => (x.discardsLeft() ? { points: 25 * x.discardsLeft() } : null) },
  { id: 'RAC-02', name: 'Clean Lap', text: "+15 Mult if you haven't discarded this round",
    main: (x) => (x.s.round.discardsUsed === 0 ? { mult: 15 } : null) },
  { id: 'RAC-04', name: 'Pit Crew', text: '+1 discard each round',
    passive: { discards: 1 } },
  { id: 'RAC-12', name: 'Nitro Bottle', text: 'x3 Mult. Destroyed after 6 hands',
    init: () => ({ left: 6 }), value: (d) => `${d.left} hands left`,
    main: () => ({ xmult: 3 }),
    grow: (x) => { x.data.left -= 1; if (x.data.left <= 0) x.removeSelf(); } },
  { id: 'RAC-18', name: 'Redline', text: 'x1 Mult, plus x0.4 per discard remaining',
    value: (d, g) => (g.s.round ? xm(1 + 0.4 * g.s.round.discards) : ''),
    main: (x) => (x.discardsLeft() ? { xmult: 1 + 0.4 * x.discardsLeft() } : null) },

  // ---------------- Puzzlers ----------------
  { id: 'PUZ-01', name: 'Block Fitter', text: '+10 Mult if the hand contains Two Pair',
    main: (x) => (x.hand.contains.twoPair ? { mult: 10 } : null) },
  { id: 'PUZ-09', name: 'Tidy Stack', text: 'Every played card scores',
    rules: { allScore: true } },
  { id: 'PUZ-11', name: 'Four-Piece Set', text: 'Straights and Flushes need only 4 cards',
    rules: { fourCard: true } },
  { id: 'PUZ-12', name: 'Two-Tone', text: 'Hearts and Diamonds count as one suit. So do Spades and Clubs',
    rules: { twoTone: true } },
  { id: 'PUZ-19', name: 'Grand Solution', text: 'x1 Mult, plus x0.75 per different hand type already played this round',
    value: (d, g) => (g.s.round ? xm(1 + 0.75 * new Set(g.s.round.played).size) : ''),
    main: (x) => {
      const n = new Set(x.s.round.played).size;
      return n ? { xmult: 1 + 0.75 * n } : null;
    } },

  // ---------------- Dungeon Crawlers ----------------
  { id: 'DUN-01', name: 'Torch Bearer', text: '4 Tokens at the end of the round',
    roundEnd: () => 4 },
  { id: 'DUN-02', name: 'Coin Slime', text: '+1 Mult per 4 Tokens held (maximum +20)',
    value: (d, g) => `+${Math.min(20, Math.max(0, Math.floor(g.s.tokens / 4)))} Mult`,
    main: (x) => {
      const n = Math.min(20, Math.floor(x.s.tokens / 4));
      return n > 0 ? { mult: n } : null;
    } },
  { id: 'DUN-03', name: "Merchant's Cat", text: 'One free reroll per shop',
    freeReroll: true },
  { id: 'DUN-16', name: 'Pawnbroker', text: '+Mult equal to the total sell value of your other jokers',
    main: (x) => {
      const n = x.s.jokers.filter((j) => j !== x.self).reduce((t, j) => t + x.sellValue(j), 0);
      return n ? { mult: n } : null;
    } },
  { id: 'DUN-18', name: 'The Mimic', text: 'Copies the effect of the joker on its right',
    copiesRight: true },

  // ---------------- Pinball ----------------
  { id: 'PIN-01', name: 'Tilt Warning', text: 'Random +1 to +24 Mult',
    main: (x) => ({ mult: 1 + x.randomInt(24) }) },
  { id: 'PIN-02', name: 'Bumper Bea', text: 'Each scored card has a 1 in 4 chance of +40 Points',
    scored: (x) => (x.roll(1, 4) ? { points: 40 } : null) },
  { id: 'PIN-11', name: 'Loaded Flipper', text: 'Doubles the odds of all chance rolls that help you (1 in 4 becomes 2 in 4)',
    odds: 2 },
  { id: 'PIN-14', name: 'Jackpot Counter', text: 'Gains +2 Mult when a chance roll succeeds (maximum +10 per hand)',
    init: () => ({ mult: 0, thisHand: 0 }), value: (d) => `+${d.mult} Mult`,
    main: (x) => (x.data.mult ? { mult: x.data.mult } : null),
    onRoll: (x) => {
      if (x.success && x.data.thisHand < 10) { x.data.mult += 2; x.data.thisHand += 2; }
    },
    resetHand: (x) => { x.data.thisHand = 0; } },
  { id: 'PIN-19', name: 'Gravity Well', text: 'Failed chance rolls that help you are rolled again once',
    rerollFailed: true },
];

const rarityOf = (n) => (n <= 10 ? 'common' : n <= 16 ? 'uncommon' : n <= 19 ? 'rare' : 'legendary');
for (const j of JOKERS) {
  j.fam = j.id.slice(0, 3);
  j.num = Number(j.id.slice(4));
  j.rarity = rarityOf(j.num);
}
export const JOKER = Object.fromEntries(JOKERS.map((j) => [j.id, j]));
