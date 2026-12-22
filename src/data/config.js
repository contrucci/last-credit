// All numbers are starting values (DESIGN.md rule 3).
export const CONFIG = {
  handSize: 8,
  hands: 4,
  discards: 3,
  jokerSlots: 5,
  consumableSlots: 2,
  startTokens: 4,
  maxSelect: 5,
  stageBase: [300, 900, 2400, 6000, 13000, 25000, 45000, 75000],
  roundMult: [1, 1.5, 2],
  rewards: [3, 4, 5],
  finalReward: 8,
  interestPer: 5,
  interestMax: 5,
  rarity: {
    common: { cost: 4, weight: 70 },
    uncommon: { cost: 6, weight: 25 },
    rare: { cost: 8, weight: 5 },
    legendary: { cost: 20, weight: 0 },
  },
  editionChance: { neon: 0.02, holo: 0.014, chrome: 0.003, phantom: 0.003 },
  chainMult: 1.5,
  shop: {
    cards: 2,
    minJokers: 1, // every shop and reroll offers at least one joker
    packs: 2,
    consumableCost: 3,
    consumableSell: 1,
    rerollBase: 5,
    rerollStep: 1,
    cardMix: { joker: 70, cheat: 15, manual: 15 },
    packMix: { card: 28, code: 24, manual: 24, joker: 24 },
    packSize: { normal: 70, jumbo: 22, mega: 8 },
    packCost: { normal: 4, jumbo: 6, mega: 8 },
  },
  // Playing cards offered in card packs.
  cardPack: {
    enhancement: 0.3,
    edition: 0.05,
    editionMix: { neon: 60, holo: 30, chrome: 10 },
    sticker: 0.08,
  },
};
