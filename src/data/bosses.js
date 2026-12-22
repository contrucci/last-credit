// `suit` and `faces` disable cards. `target` is the multiple of the stage base (default 2).
export const BOSSES = [
  { id: 'frozenFist', name: 'Frozen Fist', text: '-1 hand size', from: 1, handSize: -1 },
  { id: 'blackout', name: 'Blackout', text: 'Clubs are disabled', from: 1, suit: 'C' },
  { id: 'heartbreaker', name: 'Heartbreaker', text: 'Hearts are disabled', from: 1, suit: 'H' },
  { id: 'graveDigger', name: 'Grave Digger', text: 'Spades are disabled', from: 1, suit: 'S' },
  { id: 'jewelThief', name: 'Jewel Thief', text: 'Diamonds are disabled', from: 1, suit: 'D' },
  { id: 'coinEater', name: 'Coin Eater', text: 'Lose 1 Token per card played', from: 1 },
  { id: 'clawMachine', name: 'Claw Machine', text: 'Discards 2 random held cards after each hand', from: 1 },
  { id: 'fiveLanes', name: 'Five Lanes', text: 'You must play 5 cards', from: 2 },
  { id: 'bigWall', name: 'Big Wall', text: 'Target is x4 base', from: 2, target: 4 },
  { id: 'fogMachine', name: 'Fog Machine', text: '1 in 6 cards are drawn face down', from: 2 },
  { id: 'dryTank', name: 'Dry Tank', text: 'Start with 0 discards', from: 2 },
  { id: 'halfPower', name: 'Half Power', text: 'Base Points and Mult are halved', from: 2 },
  { id: 'noRepeats', name: 'No Repeats', text: 'Each hand type can be played only once this round', from: 3 },
  { id: 'oneTrack', name: 'One Track Mind', text: 'Only one hand type can be played this round', from: 3 },
  { id: 'maskOff', name: 'Mask Off', text: 'Face cards are disabled', from: 3, faces: true },
  { id: 'downgrade', name: 'Downgrade', text: 'Lowers the level of each hand you play (minimum 1)', from: 4 },
  { id: 'cutCable', name: 'Cut Cable', text: "Links and Chains don't work", from: 4 },
  { id: 'suddenDeath', name: 'Sudden Death', text: 'Only 1 hand', from: 5 },
  { id: 'landlord', name: 'The Landlord', text: 'Target is x6 base', from: 8, target: 6, final: true },
];
export const BOSS = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
