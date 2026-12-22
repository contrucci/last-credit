// Ordered from weakest to strongest.
export const HANDS = {
  high: { name: 'High Card', points: 5, mult: 1, up: [10, 1] },
  pair: { name: 'Pair', points: 10, mult: 2, up: [15, 1] },
  twoPair: { name: 'Two Pair', points: 20, mult: 2, up: [20, 1] },
  three: { name: 'Three of a Kind', points: 30, mult: 3, up: [20, 2] },
  straight: { name: 'Straight', points: 30, mult: 4, up: [30, 3] },
  flush: { name: 'Flush', points: 35, mult: 4, up: [15, 2] },
  fullHouse: { name: 'Full House', points: 40, mult: 4, up: [25, 2] },
  four: { name: 'Four of a Kind', points: 60, mult: 7, up: [30, 3] },
  straightFlush: { name: 'Straight Flush', points: 100, mult: 8, up: [40, 4] },
  five: { name: 'Five of a Kind', points: 120, mult: 12, up: [35, 3], hidden: true },
  flushHouse: { name: 'Flush House', points: 140, mult: 14, up: [40, 4], hidden: true },
  flushFive: { name: 'Flush Five', points: 160, mult: 16, up: [50, 3], hidden: true },
};
export const HAND_KEYS = Object.keys(HANDS);
