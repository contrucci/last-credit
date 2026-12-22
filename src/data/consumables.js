import { HANDS, HAND_KEYS } from './hands.js';

// `pick` is [min, max] cards to select. `can(g)` returns false when it would do nothing,
// and `why(g)` then tells the player what is missing.
const enhance = (name, enh, max) => ({
  name, pick: [1, max], use: (g, cards) => cards.forEach((c) => { c.enh = enh; }),
});
const toSuit = (name, suit) => ({
  name, pick: [1, 3], use: (g, cards) => cards.forEach((c) => { c.suit = suit; }),
});

export const CHEATS = {
  replay: { name: 'Replay', text: 'Creates a copy of the last Cheat Code or Manual used this run (not Replay)',
    can: (g) => !!g.s.lastUsed && g.freeConsumableSlots() > 0,
    why: (g) => (g.s.lastUsed ? 'No free item slot' : 'You have not used a Cheat Code or Manual yet'), use: (g) => g.addConsumable(g.s.lastUsed) },
  luckyStart: { ...enhance('Lucky Start', 'lucky', 2), text: 'Makes up to 2 cards Lucky' },
  libraryCard: { name: 'Library Card', text: 'Creates up to 2 Manuals',
    can: (g) => g.freeConsumableSlots() > 0, why: () => 'No free item slot', use: (g) => g.createRandom('manual', 2) },
  powerUp: { ...enhance('Power-Up', 'charged', 2), text: 'Makes up to 2 cards Charged' },
  cheatSheet: { name: 'Cheat Sheet', text: 'Creates up to 2 Cheat Codes',
    can: (g) => g.freeConsumableSlots() > 0, why: () => 'No free item slot', use: (g) => g.createRandom('cheat', 2) },
  bodyArmour: { ...enhance('Body Armour', 'plated', 2), text: 'Makes up to 2 cards Plated' },
  shapeshift: { ...enhance('Shapeshift', 'wild', 1), text: 'Makes 1 card Wild' },
  ironWill: { ...enhance('Iron Will', 'steel', 1), text: 'Makes 1 card Steel' },
  crystalMode: { ...enhance('Crystal Mode', 'glass', 1), text: 'Makes 1 card Glass' },
  doubleUp: { name: 'Double Up', text: 'Doubles your Tokens (maximum +20)',
    can: (g) => g.s.tokens > 0, why: () => 'You have no Tokens to double', use: (g) => g.addTokens(Math.min(20, Math.max(0, g.s.tokens))) },
  spinWheel: { name: 'Spin the Wheel', text: '1 in 4 chance to give a random joker Neon, Hologram or Chrome',
    can: (g) => g.s.jokers.some((j) => !j.edition),
    why: (g) => (g.s.jokers.length ? 'All your jokers already have an edition' : 'You need a joker first'),
    use: (g) => {
      const plain = g.s.jokers.filter((j) => !j.edition);
      if (g.roll(1, 4)) g.pick('chance', plain).edition = g.pick('chance', ['neon', 'holo', 'chrome']);
    } },
  rankUp: { name: 'Rank Up', text: 'Raises up to 2 cards by one rank (Aces stay)', pick: [1, 2],
    use: (g, cards) => cards.forEach((c) => { if (c.rank < 14) c.rank += 1; }) },
  deleteCards: { name: 'Delete', text: 'Destroys up to 2 cards', pick: [1, 2],
    use: (g, cards) => cards.forEach((c) => g.destroy(c)) },
  clone: { name: 'Clone', text: 'Select 2 cards: the left one becomes the right one', pick: [2, 2],
    use: (g, [left, right]) => {
      Object.assign(left, { rank: right.rank, suit: right.suit, enh: right.enh, edition: right.edition, sticker: right.sticker });
    } },
  cashOut: { name: 'Cash Out', text: 'Gives the total sell value of your jokers (maximum 50)',
    can: (g) => g.s.jokers.length > 0, why: () => 'You need a joker to cash out',
    use: (g) => g.addTokens(Math.min(50, g.s.jokers.reduce((n, j) => n + g.sellValue(j), 0))) },
  midas: { ...enhance('Midas', 'gold', 1), text: 'Makes 1 card Gold' },
  junkyard: { ...enhance('Junkyard', 'scrap', 1), text: 'Makes 1 card Scrap' },
  allDiamonds: { ...toSuit('All Diamonds', 'D'), text: 'Turns up to 3 cards into Diamonds' },
  allClubs: { ...toSuit('All Clubs', 'C'), text: 'Turns up to 3 cards into Clubs' },
  allHearts: { ...toSuit('All Hearts', 'H'), text: 'Turns up to 3 cards into Hearts' },
  allSpades: { ...toSuit('All Spades', 'S'), text: 'Turns up to 3 cards into Spades' },
  newChallenger: { name: 'New Challenger', text: 'Creates a random joker (needs room)',
    can: (g) => g.freeJokerSlots() > 0, why: () => 'No free joker slot', use: (g) => g.createJoker() },
};

export const MANUALS = Object.fromEntries(HAND_KEYS.map((key) => [key, {
  name: `${HANDS[key].name} Manual`,
  text: `Levels up ${HANDS[key].name} (+${HANDS[key].up[0]} Points, +${HANDS[key].up[1]} Mult)`,
  use: (g) => g.level(key, 1),
}]));

export function consumableDef(item) {
  return item.kind === 'manual' ? MANUALS[item.id] : CHEATS[item.id];
}
