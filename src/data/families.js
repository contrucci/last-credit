// Link bonuses. `link(x)` runs once per Link during scoring, `linkRoundEnd` once per Link after a round.
export const FAMILIES = {
  SHO: { name: 'Shooters', color: '#2ee6f6', text: '+4 Mult if all scoring cards share a suit',
    link: (x) => (x.hand.sameSuit ? { mult: 4 } : null) },
  PLA: { name: 'Platformers', color: '#53e06b', text: '+30 Points if the hand contains a Straight',
    link: (x) => (x.hand.contains.straight ? { points: 30 } : null) },
  BRI: { name: 'Brick Breakers', color: '#ff9a3c', text: '+1 Mult per 4 cards below starting deck size',
    link: (x) => (x.below() >= 4 ? { mult: Math.floor(x.below() / 4) } : null) },
  FIG: { name: 'Fighters', color: '#ff4d5e', text: '+3 Mult if the hand type matches your previous hand this round',
    link: (x) => (x.repeatsPrevious() ? { mult: 3 } : null) },
  RAC: { name: 'Racers', color: '#ffe14a', text: '+2 Mult per discard remaining',
    link: (x) => (x.discardsLeft() > 0 ? { mult: 2 * x.discardsLeft() } : null) },
  PUZ: { name: 'Puzzlers', color: '#b97bff', text: '+3 Mult if 4 or more cards score',
    link: (x) => (x.hand.scoring.length >= 4 ? { mult: 3 } : null) },
  DUN: { name: 'Dungeon Crawlers', color: '#e0ac2b', text: '1 Token at the end of the round',
    linkRoundEnd: () => 1 },
  PIN: { name: 'Pinball', color: '#c9d3e0', text: '1 in 4 chance of +12 Mult',
    link: (x) => (x.roll(1, 4) ? { mult: 12 } : null) },
};
