# LAST CREDIT (working title): design document

A poker roguelike in the style of Balatro, set in a haunted 80s arcade after closing time. You play poker hands against possessed cabinets, helped by jokers: characters from arcade games that never existed.

**Owner:** Ricardo. **Platform:** desktop Chrome on PC only, mouse and keyboard, landscape.

---

## 1. Instructions for Claude Code

1. **Work in phases (section 14).** Finish one, let Ricardo play it, and wait for his OK before starting the next.
2. **Ask before changing the design.** Small implementation choices are yours. Rules, joker effects and layout are his.
3. **All numbers are starting values.** Tune them with the simulator (section 13), and list every change you make.
4. **When he reports several issues, answer them one by one** and test each fix in a real browser before saying it is done.
5. **Everything must be original.** Poker mechanics are common ground, but never copy Balatro's joker names, card text, art, music or code. Never draw a character, ship or logo recognisable from a real game.
6. **This is a separate game.** Do not touch the Scaleborn or Ashen Rite projects.

### Technical rules
- Plain JavaScript, no framework and no server. The released game is **one HTML file that opens offline by double-click**.
- Develop in modules and build the single file with a script:
  ```
  src/engine/    rules and scoring, no DOM access
  src/data/      jokers, consumables, upgrades, decks, bosses
  src/ui/        rendering, animation, input, audio
  assets/raw/    generated sheets, untouched
  assets/cards/  cut and compressed images (WebP)
  tools/         sheet cutter, simulator, build script
  tests/
  dist/last-credit.html
  ```
- The engine must run in Node without a browser, so tests and simulations are fast.
- Jokers are **data plus small hook functions**, one entry each. Never put joker logic in the scoring loop.
- All randomness goes through one seeded generator, with separate streams for deck, shop, chance rolls and bosses. The same seed and actions must give the same run.
- Save to `localStorage` after every action, wrapped in try/catch, with a version number. Add export and import of the save as text.
- Show scores above 1 trillion in scientific notation.

---

## 2. Vocabulary

| This game | Role |
|---|---|
| Points × Mult | Hand score |
| Tokens | Money |
| Stage | Set of three rounds (8 per run) |
| Warm-up / Main / Boss Cabinet | The three rounds of a stage |
| Cheat Codes | Consumables that change cards (22) |
| Manuals | Consumables that level up poker hands (12) |
| Glitches | Rare, risky consumables (18) |
| Upgrades | Permanent shop purchases (32) |
| Tickets | Reward for skipping a round (12) |
| DIP Levels | Difficulty levels (8) |

---

## 3. Run structure

- Standard 52-card deck. Hand size 8, 4 hands and 3 discards per round, 5 joker slots, 2 consumable slots, 4 starting Tokens.
- Play or discard 1 to 5 cards at a time, then draw back up to hand size.
- Beat the round's target within your hands. Otherwise the run ends.
- Win by beating the Stage 8 boss. After that, Endless mode is offered.

| Stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Base target | 300 | 900 | 2,400 | 6,000 | 13,000 | 25,000 | 45,000 | 75,000 |

- Warm-up = base ×1, Main = ×1.5, Boss = ×2 unless the boss says otherwise.
- **Endless:** Stage 9 base is 200,000. The growth factor starts at ×4 for Stage 10 and rises by 2 every stage (×4, ×6, ×8...).
- **Round rewards:** Warm-up 3, Main 4, Boss 5, final boss 8 Tokens. Also 1 Token per unused hand, and interest of 1 per 5 Tokens held (maximum 5).
- Warm-up and Main can be skipped for a Ticket. This also skips the shop.

### Poker hands

| Hand | Points | Mult | Per level |
|---|---|---|---|
| High Card | 5 | 1 | +10 / +1 |
| Pair | 10 | 2 | +15 / +1 |
| Two Pair | 20 | 2 | +20 / +1 |
| Three of a Kind | 30 | 3 | +20 / +2 |
| Straight | 30 | 4 | +30 / +3 |
| Flush | 35 | 4 | +15 / +2 |
| Full House | 40 | 4 | +25 / +2 |
| Four of a Kind | 60 | 7 | +30 / +3 |
| Straight Flush | 100 | 8 | +40 / +4 |
| Five of a Kind | 120 | 12 | +35 / +3 |
| Flush House | 140 | 14 | +40 / +4 |
| Flush Five | 160 | 16 | +50 / +3 |

Card Points: number cards give their number, J/Q/K give 10, Aces give 11. Aces are high or low in Straights. The last three hands stay hidden until first played.

---

## 4. Scoring order

1. Identify the poker hand and load its Points and Mult.
2. Apply the boss rule.
3. Score each scoring card, left to right: card Points, enhancement, edition, sticker, then jokers that react to scored cards. Repeat for each retrigger.
4. Resolve cards held in hand, left to right, including their joker effects and retriggers.
5. Resolve jokers left to right. For each: its own effect, then its edition, then its Link with the joker on its left.
6. Apply the Chain bonus.
7. Score = Points × Mult, rounded down.
8. Run after-scoring effects: growth, conversions, destruction, chance to keep the hand.

**Definitions**
- *Contains:* a Full House contains a Pair, Two Pair and Three of a Kind. A Straight Flush contains both a Straight and a Flush.
- *Lead suit:* the most common suit among scoring cards. On a tie, the suit of the leftmost tied card.
- *+Mult* adds. *×Mult* multiplies. "Gains" means permanent growth on that joker.
- *Starting deck size* is the size at the start of the run. Cards below it never count as negative.
- *Chance roll:* any "1 in N" effect.
- A retrigger can never cause another retrigger. Copies cannot copy each other in a loop: a loop does nothing.

---

## 5. Link: the signature mechanic

Two neighbouring jokers of the **same family** form a **Link**. Every Link gives its family's bonus.

| Family | Code | Colour | Bonus per Link |
|---|---|---|---|
| Shooters | SHO | Cyan | +4 Mult if all scoring cards share a suit |
| Platformers | PLA | Green | +30 Points if the hand contains a Straight |
| Brick Breakers | BRI | Orange | +1 Mult per 4 cards below starting deck size |
| Fighters | FIG | Red | +3 Mult if the hand type matches your previous hand this round |
| Racers | RAC | Yellow | +2 Mult per discard remaining |
| Puzzlers | PUZ | Purple | +3 Mult if 4 or more cards score |
| Dungeon Crawlers | DUN | Gold | 1 Token at the end of the round |
| Pinball | PIN | Silver | 1 in 4 chance of +12 Mult |

- **Chain:** 5 neighbours of one family (4 Links in a row) also give **×1.5 Mult**. Only one Chain can count per hand.
- Moving jokers is free at any time outside scoring. Linked jokers are joined by a glowing cable in the family's colour, which pulses when it scores.

---

## 6. Jokers: 160

Each family has 20: numbers 1–10 Common, 11–16 Uncommon, 17–19 Rare, 20 Legendary.

| Rarity | Total | Cost | Shop chance |
|---|---|---|---|
| Common | 80 | 4 | 70% |
| Uncommon | 48 | 6 | 25% |
| Rare | 24 | 8 | 5% |
| Legendary | 8 | 20 | Never. Only from the Kill Screen Glitch |

- Sell value is half the cost, rounded down.
- No duplicates in the shop while you own that joker.
- **Unlocks:** numbers 15–19 of each family start locked (40 jokers). The conditions are the same for every family:
  - 15: beat a round with 2 jokers of the family.
  - 16: reach Stage 4 with 3 of the family.
  - 17: score a hand with 2 Links of the family.
  - 18: score a hand with a Chain of the family.
  - 19: win a run with 3 of the family.

### Shooters: suits and flushes

| ID | Name | Effect |
|---|---|---|
| SHO-01 | Rookie Pilot | Each scored card of the lead suit gives +8 Points |
| SHO-02 | Spade Squadron | Each scored Spade gives +3 Mult |
| SHO-03 | Heart Seeker | Each scored Heart has a 1 in 3 chance to give 1 Token |
| SHO-04 | Club Bomber | Each Club held in hand gives +2 Mult |
| SHO-05 | Diamond Cutter | Each scored Diamond gives +20 Points |
| SHO-06 | Wave Counter | +12 Mult if the hand contains a Flush |
| SHO-07 | Twin Cannons | +60 Points if the scoring cards are exactly two suits |
| SHO-08 | Radar Operator | Names a suit each round. Scored cards of that suit give +4 Mult |
| SHO-09 | Decoy Drone | +15 Mult if 3 or more cards score and none share a suit |
| SHO-10 | Shield Generator | Each card of the lead suit held in hand gives +10 Points |
| SHO-11 | Formation Leader | Gains +2 Mult when you play a Flush |
| SHO-12 | Paint Gunner | After the first hand each round, one random off-suit scoring card becomes the lead suit |
| SHO-13 | Homing Missile | Retriggers the first scored card of the lead suit. Twice if the hand contains a Flush |
| SHO-14 | Red Alert | ×1.5 Mult if all scoring cards are red |
| SHO-15 | Night Raider | Each black card held in hand gives +6 Points and +1 Mult |
| SHO-16 | Ammo Depot | +1 hand size per 6 cards above 13 in your deck's largest suit (maximum +3) |
| SHO-17 | Ace Wing | ×2 Mult if the hand contains a Flush |
| SHO-18 | Mothership | Each scored card of your deck's largest suit gives ×1.15 Mult |
| SHO-19 | Smart Bomb | Once per round, after a Flush scores, all cards held in hand become its suit |
| SHO-20 | Commander Vesper | Gains ×0.2 Mult each time you play a Flush |

### Platformers: straights and climbing ranks

| ID | Name | Effect |
|---|---|---|
| PLA-01 | Sneaker Kid | +10 Mult if the hand contains a Straight |
| PLA-02 | Stair Runner | Each scored card higher than the scored card on its left gives +15 Points |
| PLA-03 | Low Road | Each scored 2, 3, 4 or 5 gives +3 Mult |
| PLA-04 | High Ledge | Each scored 9, 10 or J gives +12 Points and +1 Mult |
| PLA-05 | Double Jump | +6 Mult if the scoring cards include two consecutive ranks |
| PLA-06 | Checkpoint Flag | 3 Tokens if the first hand of the round contains a Straight |
| PLA-07 | Moving Platform | Shows a rank, which climbs by one after each hand. Scored cards of that rank give +10 Mult |
| PLA-08 | Spring Pad | The lowest scored card also gives double the highest scored card's Points |
| PLA-09 | Pond Hopper | Each scored 7 gives +25 Points and +2 Mult |
| PLA-10 | Bonus Room | When you play a Straight, 1 in 2 chance to create a Cheat Code (needs room) |
| PLA-11 | Level Designer | Gains +20 Points when you play a Straight |
| PLA-12 | Long Jump | Straights may have gaps of one rank |
| PLA-13 | Elevator Operator | After scoring, the lowest scoring card permanently goes up one rank (Aces stay) |
| PLA-14 | Late Leap | Once per round, 4 consecutive ranks count as a Straight |
| PLA-15 | Secret Warp | ×2 Mult if the hand is a Straight containing an Ace |
| PLA-16 | Speed Shoes | Retriggers the middle card of a Straight twice |
| PLA-17 | World Map | Gains ×0.25 Mult the first time each different Straight (by top card) is played |
| PLA-18 | Sky Castle | Straights can wrap around, such as Q-K-A-2-3. Wrapped Straights give ×3 Mult |
| PLA-19 | Parallax | Each scored card exactly one rank above the scored card on its left gives ×1.2 Mult |
| PLA-20 | Pip, the Endless Climber | Each scoring card in a Straight permanently gains ×0.1 Mult |

### Brick Breakers: destroying cards and thin decks

| ID | Name | Effect |
|---|---|---|
| BRI-01 | Loose Brick | +10 Points per card below starting deck size |
| BRI-02 | Chip Collector | 2 Tokens whenever a card is destroyed |
| BRI-03 | Rebound Ray | +70 Points if you play 2 cards or fewer |
| BRI-04 | Wall Crawler | +1 Mult per 4 cards drawn this round |
| BRI-05 | Cracked Tile | If your first discard of the round is exactly 1 card, destroy it |
| BRI-06 | Dust Sweeper | +3 Mult per rank missing from your deck |
| BRI-07 | Demolition Permit | Sell value rises by 1 per card destroyed (maximum +15) |
| BRI-08 | Mortar Mixer | Each scored enhanced card gives +20 Points |
| BRI-09 | Narrow Gap | +18 Mult if the draw pile has 20 cards or fewer |
| BRI-10 | Spare Ball | Your first High Card each round doesn't use up a hand |
| BRI-11 | Wrecking Crew | After the first hand each round, destroy the leftmost played card that didn't score |
| BRI-12 | Rubble Heap | Gains +3 Mult whenever a card is destroyed |
| BRI-13 | Ricochet | If exactly one card is played, retrigger it twice |
| BRI-14 | Power Capsule | When a card is destroyed, 1 in 3 chance to create a Cheat Code (needs room) |
| BRI-15 | Brittle Pane | Glass cards give ×3 Mult instead of ×2, but break with a 1 in 2 chance |
| BRI-16 | Level Clear | 6 Tokens when you beat a round with a deck under 40 cards |
| BRI-17 | Last Brick | ×3 Mult if only one card scores |
| BRI-18 | Zero Wall | ×1 Mult, plus ×0.1 per card below starting deck size |
| BRI-19 | Wall Breaker | After beating a boss, destroy up to 3 cards of your choice |
| BRI-20 | Krill, the Vaultbreaker | Gains ×0.15 Mult and the card's Points whenever a card is destroyed |

### Fighters: retriggers and repeated hands

| ID | Name | Effect |
|---|---|---|
| FIG-01 | Quick Jab | Retriggers the first scored card |
| FIG-02 | Combo Counter | +4 Mult per consecutive earlier hand of the same type this round |
| FIG-03 | Heavy Hook | Each scored King gives +5 Mult |
| FIG-04 | Queen of the Ring | Each scored Queen gives +30 Points, and 1 Token if a King also scores |
| FIG-05 | Low Kick | Retriggers each scored 2 and 3 |
| FIG-06 | Tag Team | +9 Mult if both a face card and a number card score |
| FIG-07 | Opening Bell | +60 Points on the first hand of the round |
| FIG-08 | Final Bell | +16 Mult on the last hand of the round |
| FIG-09 | Crowd Favourite | +1 Mult per time this hand type was played this run (maximum +20) |
| FIG-10 | Corner Coach | Each face card held in hand gives +3 Mult |
| FIG-11 | The Rival | Names a poker hand each round. Playing it gives ×2 Mult |
| FIG-12 | Title Belt | Gains +8 Mult when you beat a boss |
| FIG-13 | Training Montage | Every third hand in a row of the same type levels up that hand |
| FIG-14 | Throw Master | Each face card you discard gives +3 Mult to your next hand |
| FIG-15 | Double KO | Retriggers all scored face cards |
| FIG-16 | Second Wind | Survive a lost round if you reached 50% of the target. Then this joker is destroyed |
| FIG-17 | Perfect Victory | Gains ×0.5 Mult when you beat a round with a single hand |
| FIG-18 | Infinite Combo | Retriggers all scored cards if the hand type matches your previous hand this round |
| FIG-19 | Glass Jaw | ×4 Mult. When you change hand type during a round, 1 in 2 chance this is destroyed |
| FIG-20 | Grandmaster Oru | Retriggers the jokers directly to its left and right |

### Racers: unused hands and discards

| ID | Name | Effect |
|---|---|---|
| RAC-01 | Pole Position | +25 Points per discard remaining |
| RAC-02 | Clean Lap | +15 Mult if you haven't discarded this round |
| RAC-03 | Fuel Gauge | +100 Points, minus 10 per hand played. Refills when you beat a boss |
| RAC-04 | Pit Crew | +1 discard each round |
| RAC-05 | Back Road | 4 Tokens when you skip a round |
| RAC-06 | Photo Finish | 5 Tokens if you beat the target by less than 10% |
| RAC-07 | Hairpin Turn | +14 Mult when no discards remain |
| RAC-08 | Draft Rider | +3 Mult per card in your last discard this round |
| RAC-09 | Green Flag | Your first draw each round has 2 extra cards |
| RAC-10 | Toll Booth | 1 Token per unused discard at the end of the round |
| RAC-11 | Turbocharger | Gains +2 Mult per unused hand at the end of the round |
| RAC-12 | Nitro Bottle | ×3 Mult. Destroyed after 6 hands |
| RAC-13 | Rally Navigator | Your first discard each round is free if it has 5 cards |
| RAC-14 | Tyre Smoke | Gains +6 Points per discarded card. Halves when you beat a boss |
| RAC-15 | Night Drive | Gains ×0.25 Mult when you skip a round |
| RAC-16 | Slipstream | Unused discards carry over to the next round (maximum +3) |
| RAC-17 | One-Lap Wonder | ×3 Mult, but 2 fewer hands each round (never below 1) |
| RAC-18 | Redline | ×1 Mult, plus ×0.4 per discard remaining |
| RAC-19 | Ghost Lap | Later hands each round also add 30% of your first hand's score |
| RAC-20 | Zola Redshift | +1 hand and +1 discard. Gains ×0.1 Mult per unused hand or discard at the end of the round |

### Puzzlers: bending the rules

| ID | Name | Effect |
|---|---|---|
| PUZ-01 | Block Fitter | +10 Mult if the hand contains Two Pair |
| PUZ-02 | Corner Piece | +90 Points if the hand contains a Full House |
| PUZ-03 | Tile Matcher | +5 Mult per neighbouring pair of scored cards that share a suit or rank |
| PUZ-04 | Odd One Out | +5 Mult per played card that doesn't score |
| PUZ-05 | Sum Thinker | +15 Mult if the scored cards' base Points add up to a multiple of 5 |
| PUZ-06 | Crossword Clerk | +2 Mult per different hand type played this run |
| PUZ-07 | Sliding Tile | Once per round, swap one card in hand for a new one without discarding |
| PUZ-08 | Mirror Maze | +40 Points and +4 Mult if the first and last of 2 or more scored cards share a suit or rank |
| PUZ-09 | Tidy Stack | Every played card scores |
| PUZ-10 | Hint Book | +5 Mult. Shows the next 3 cards in the draw pile |
| PUZ-11 | Four-Piece Set | Straights and Flushes need only 4 cards |
| PUZ-12 | Two-Tone | Hearts and Diamonds count as one suit. So do Spades and Clubs |
| PUZ-13 | Turned Piece | 6s and 9s count as the same rank for poker hands |
| PUZ-14 | Perfect Fit | Gains +12 Points when 5 cards score |
| PUZ-15 | Wild Block | Jacks count as every suit |
| PUZ-16 | Shared Plans | Two Pair, Three of a Kind and Full House all use the highest level among them |
| PUZ-17 | Master Key | Boss rules don't affect your first hand each round |
| PUZ-18 | Missing Piece | Two Pair counts as a Full House |
| PUZ-19 | Grand Solution | ×1 Mult, plus ×0.75 per different hand type already played this round |
| PUZ-20 | Professor Quill | The rightmost played card becomes whichever rank and suit makes the best poker hand (for that hand only) |

### Dungeon Crawlers: money, shop and loot

| ID | Name | Effect |
|---|---|---|
| DUN-01 | Torch Bearer | 4 Tokens at the end of the round |
| DUN-02 | Coin Slime | +1 Mult per 4 Tokens held (maximum +20) |
| DUN-03 | Merchant's Cat | One free reroll per shop |
| DUN-04 | Loot Imp | Sell value rises by 3 each round |
| DUN-05 | Locked Chest | After 3 rounds, sell it to create a random Uncommon joker |
| DUN-06 | Potion Tester | 2 Tokens when you use any consumable |
| DUN-07 | Map Scribbler | The shop offers 1 extra card |
| DUN-08 | Rusty Blade | +14 Mult. Costs 1 Token per hand played (no effect if you can't pay) |
| DUN-09 | Debt Ledger | You can go down to -15 Tokens |
| DUN-10 | Gold Tooth | Each scored Gold card gives 3 Tokens |
| DUN-11 | Treasure Hoarder | Raises the interest maximum by 5 |
| DUN-12 | Potion Brewer | +2 Mult per Cheat Code used this run |
| DUN-13 | Cursed Idol | ×2 Mult while you hold 5 Tokens or fewer |
| DUN-14 | Receipt Shield | Gains +3 Points per Token spent in the shop |
| DUN-15 | Keymaster | Choose 1 extra card from the first pack opened in each shop |
| DUN-16 | Pawnbroker | +Mult equal to the total sell value of your other jokers |
| DUN-17 | Dragon's Hoard | ×1 Mult, plus ×0.1 per 5 Tokens held (maximum ×4) |
| DUN-18 | The Mimic | Copies the effect of the joker on its right |
| DUN-19 | Black Market | Rare jokers appear 3 times as often, and shop cards cost 25% less |
| DUN-20 | Umbra, Queen of the Vault | The first joker in each shop is free. Gains ×0.15 Mult per joker sold |

### Pinball: luck and huge multipliers

| ID | Name | Effect |
|---|---|---|
| PIN-01 | Tilt Warning | Random +1 to +24 Mult |
| PIN-02 | Bumper Bea | Each scored card has a 1 in 4 chance of +40 Points |
| PIN-03 | Lucky Flipper | 1 in 6 chance that a played hand isn't used up |
| PIN-04 | Skill Shot | Names a rank each round. +20 Mult if the first scored card has that rank |
| PIN-05 | Drain Guard | +3 Mult this hand for each failed chance roll |
| PIN-06 | Silver Ball | +20 Points. After each hand, 1 in 4 chance to double permanently (maximum +320) |
| PIN-07 | Coin Slot | Each discard has a 1 in 3 chance to give 2 Tokens |
| PIN-08 | Replay Ticket | When you beat a round, 1 in 3 chance to create a Manual (needs room) |
| PIN-09 | Extra Ball | Each scored 8 has a 1 in 2 chance to retrigger |
| PIN-10 | Chime Unit | Each scored Ace has a 1 in 2 chance of +11 Mult |
| PIN-11 | Loaded Flipper | Doubles the odds of all chance rolls (1 in 4 becomes 2 in 4) |
| PIN-12 | Multiball | Each scored card has a 1 in 5 chance to retrigger twice |
| PIN-13 | High Voltage | 1 in 3 chance of ×3 Mult |
| PIN-14 | Jackpot Counter | Gains +2 Mult when a chance roll succeeds (maximum +10 per hand) |
| PIN-15 | Scratch Card | 0 to 8 Tokens at the end of the round |
| PIN-16 | Workshop Magnet | At the end of the round, each unenhanced card in hand has a 1 in 8 chance to gain a random enhancement |
| PIN-17 | Wizard Mode | After 10 successful chance rolls in a stage, ×4 Mult until the stage ends |
| PIN-18 | Double or Nothing | Gains ×0.5 Mult at the end of the round, then 1 in 6 chance to reset to ×1 |
| PIN-19 | Gravity Well | Failed chance rolls are rolled again once |
| PIN-20 | Fortuna, the Silver Queen | Each scored card has a 1 in 2 chance of ×1.5 Mult |

**Notes**
- PIN-05 and PIN-14 count rolls made before their own turn in the joker order. PIN-14 also counts rolls outside scoring.
- PIN-11 and PIN-19 never affect chances that hurt the player, such as Glass breaking.
- FIG-20 and DUN-18 ignore passive effects such as extra slots, hands or discards.

---

## 7. Card modifiers

**Enhancements (one per card)**

| Name | Effect |
|---|---|
| Plated | +30 Points |
| Charged | +4 Mult |
| Wild | Counts as every suit |
| Glass | ×2 Mult. 1 in 4 chance to break after scoring |
| Steel | ×1.5 Mult while held in hand |
| Scrap | +50 Points, no rank or suit, always scores |
| Gold | 3 Tokens if held at the end of the round |
| Lucky | 1 in 5 chance of +20 Mult, 1 in 15 chance of 20 Tokens |

**Stickers (one per card)**

| Name | Effect |
|---|---|
| Star | Retriggers the card |
| Coin | 3 Tokens when scored |
| Manual | If held at the end of the round, creates the Manual for the final hand played |
| Code | Creates a Cheat Code when discarded (needs room) |

**Editions (cards and jokers)**

| Name | Effect |
|---|---|
| Neon | +50 Points |
| Hologram | +10 Mult |
| Chrome | ×1.5 Mult |
| Phantom | Jokers and consumables only: doesn't use a slot |

---

## 8. Consumables

### Cheat Codes (22)

| # | Name | Effect |
|---|---|---|
| 1 | Replay | Creates a copy of the last Cheat Code or Manual used this run (not Replay) |
| 2 | Lucky Start | Makes up to 2 cards Lucky |
| 3 | Library Card | Creates up to 2 Manuals |
| 4 | Power-Up | Makes up to 2 cards Charged |
| 5 | Cheat Sheet | Creates up to 2 Cheat Codes |
| 6 | Body Armour | Makes up to 2 cards Plated |
| 7 | Shapeshift | Makes 1 card Wild |
| 8 | Iron Will | Makes 1 card Steel |
| 9 | Crystal Mode | Makes 1 card Glass |
| 10 | Double Up | Doubles your Tokens (maximum +20) |
| 11 | Spin the Wheel | 1 in 4 chance to give a random joker Neon, Hologram or Chrome |
| 12 | Rank Up | Raises up to 2 cards by one rank |
| 13 | Delete | Destroys up to 2 cards |
| 14 | Clone | Select 2 cards: the left one becomes the right one |
| 15 | Cash Out | Gives the total sell value of your jokers (maximum 50) |
| 16 | Midas | Makes 1 card Gold |
| 17 | Junkyard | Makes 1 card Scrap |
| 18 | All Diamonds | Turns up to 3 cards into Diamonds |
| 19 | All Clubs | Turns up to 3 cards into Clubs |
| 20 | All Hearts | Turns up to 3 cards into Hearts |
| 21 | All Spades | Turns up to 3 cards into Spades |
| 22 | New Challenger | Creates a random joker (needs room) |

### Manuals (12)
One per poker hand. Each raises that hand by one level.

### Glitches (18)

| # | Name | Effect |
|---|---|---|
| 1 | Face Swap | Destroys 1 random card in hand, adds 3 enhanced face cards |
| 2 | Ace Leak | Destroys 1 random card in hand, adds 2 enhanced Aces |
| 3 | Number Flood | Destroys 1 random card in hand, adds 4 enhanced number cards |
| 4 | Star Burn | Adds a Star sticker to 1 card |
| 5 | Coin Burn | Adds a Coin sticker to 1 card |
| 6 | Page Burn | Adds a Manual sticker to 1 card |
| 7 | Code Burn | Adds a Code sticker to 1 card |
| 8 | Overexposed | Adds Neon, Hologram or Chrome to 1 card |
| 9 | Broken Bank | Creates a Rare joker and sets Tokens to 0 |
| 10 | Palette Crash | Turns the whole hand into one random suit |
| 11 | Rank Crash | Turns the whole hand into one random rank, -1 hand size |
| 12 | Phase Out | Gives Phantom to a random joker, -1 hand size |
| 13 | Memory Leak | Destroys 5 random cards in hand, gives 20 Tokens |
| 14 | Overwrite | Copies a random joker and destroys the others |
| 15 | Chrome Virus | Gives Chrome to a random joker and destroys the others |
| 16 | Duplicate Bug | Creates 2 copies of 1 card |
| 17 | Kill Screen | Creates a random Legendary joker (needs room). Very rare |
| 18 | Debug Mode | Raises every poker hand by one level. Very rare |

---

## 9. Shop

- Offers 2 cards, 2 packs and 1 Upgrade. The Upgrade changes each stage. The first reroll costs 5, then +1 each time, resetting every shop.
- Card mix: 70% jokers, 15% Cheat Codes, 15% Manuals. Consumables cost 3.
- Joker editions: Neon 2%, Hologram 1.4%, Chrome 0.3%, Phantom 0.3%.
- Packs: Normal (4 Tokens), Jumbo (6, two more options), Mega (8, two more options and choose 2).

| Pack | Normal contents |
|---|---|
| Card pack | Choose 1 of 3 playing cards, possibly modified |
| Code pack | Choose 1 of 3 Cheat Codes, usable at once on a dealt hand |
| Manual pack | Choose 1 of 3 Manuals |
| Joker pack | Choose 1 of 2 jokers |
| Glitch pack | Choose 1 of 2 Glitches |

### Upgrades (16 pairs, 10 Tokens each; tier 2 needs tier 1)

| Tier 1 | Tier 2 |
|---|---|
| Wider Shelf: +1 shop card | Full Rack: +1 more |
| Member Discount: 25% off | Owner's Discount: 50% off |
| Blacklight: editions 2× as common | Laser Show: 4× as common |
| Cheap Reroll: rerolls cost 2 less | Free Spin: rerolls cost 2 less again |
| Bigger Pocket: +1 consumable slot | Backpack: Manuals in your slots give ×1.5 Mult to their poker hand |
| Reading Lamp: Manual packs include your most-played hand | Speed Reader: that Manual gives 2 levels |
| Extra Life: +1 hand per round | One More Try: +1 hand per round |
| Quick Hands: +1 discard per round | Quicker Hands: +1 discard per round |
| Code Dealer: Cheat Codes 2× as common | Code Baron: 4× as common |
| Book Dealer: Manuals 2× as common | Book Baron: 4× as common |
| Savings Jar: interest maximum 10 | Bank Vault: interest maximum 20 |
| Empty Slot: does nothing | New Cabinet: +1 joker slot |
| Card Counter: playing cards appear in the shop | Card Shark: they can be modified |
| Time Rewind: -1 stage, -1 hand per round | Deep Rewind: -1 stage, -1 discard per round |
| Rule Breaker: reroll the boss once per stage for 10 | House Rules: unlimited boss rerolls for 10 each |
| Wide Grip: +1 hand size | Wider Grip: +1 hand size |

### Tickets (12)
Rewards for skipping a round:

1. Free Uncommon joker in the next shop.
2. Free Rare joker in the next shop.
3. The next shop's jokers have an edition.
4. Free Mega Code pack.
5. Free Mega Manual pack.
6. Free Glitch pack.
7. Free Mega Card pack.
8. 15 Tokens after beating the next boss.
9. +3 hand size next round.
10. Reroll the boss.
11. 3 levels for a random poker hand.
12. A copy of the next Ticket.

---

## 10. Boss Cabinets (24)

Show the boss from the start of the stage. Final bosses appear at Stage 8 and every 8 stages after that.

| Boss | Rule | From stage |
|---|---|---|
| Frozen Fist | -1 hand size | 1 |
| Blackout | Clubs are disabled | 1 |
| Heartbreaker | Hearts are disabled | 1 |
| Grave Digger | Spades are disabled | 1 |
| Jewel Thief | Diamonds are disabled | 1 |
| Coin Eater | Lose 1 Token per card played | 1 |
| Claw Machine | Discards 2 random held cards after each hand | 1 |
| Five Lanes | You must play 5 cards | 2 |
| Big Wall | Target is ×4 base | 2 |
| Fog Machine | 1 in 6 cards are drawn face down | 2 |
| Dry Tank | Start with 0 discards | 2 |
| Half Power | Base Points and Mult are halved | 2 |
| No Repeats | Each hand type can be played only once this round | 3 |
| One Track Mind | Only one hand type can be played this round | 3 |
| Mask Off | Face cards are disabled | 3 |
| Downgrade | Lowers the level of each hand you play (minimum 1) | 4 |
| Cut Cable | Links and Chains don't work | 4 |
| Sudden Death | Only 1 hand | 5 |
| **Final: The Landlord** | Target is ×6 base | 8 |
| **Final: Static Queen** | One random joker is disabled each hand | 8 |
| **Final: The Shuffler** | Jokers are flipped and shuffled each round, and can't be moved | 8 |
| **Final: Dead Pixel** | All cards are disabled until you sell a joker | 8 |
| **Final: Iron Claw** | One card in hand is always selected | 8 |
| **Final: The Last Machine** | Uses two non-final boss rules at once | 8 |

A disabled card gives no Points or modifiers, but still counts towards the poker hand. If the player owns no joker, Dead Pixel has no effect.

---

## 11. Decks and difficulty

### Decks (15)

| Deck | Rule |
|---|---|
| Red Joystick | +1 discard |
| Blue Button | +1 hand |
| Yellow Token | +10 starting Tokens |
| Green Ledger | 2 Tokens per unused hand and 1 per unused discard, no interest |
| Black Cabinet | +1 joker slot, -1 hand |
| Cheater | Starts with Bigger Pocket and 2 copies of Replay |
| Librarian | Starts with Reading Lamp and Book Dealer |
| Glitched | Glitches can appear in the shop, starts with a Broken Bank |
| Faceless | No face cards |
| Two Player | 26 Spades and 26 Hearts |
| Neon Sign | Starts with Blacklight, +2 hand size, -1 joker slot |
| Double Ticket | Beating a boss gives a "copy of the next Ticket" |
| Balanced | Points and Mult are averaged before multiplying. Targets ×2 |
| Scrambled | Random ranks and suits |
| Wired | Link bonuses are doubled. Unlinked jokers have no effect |

Start with Red Joystick. Each deck unlocks after winning with, or reaching Stage 5 with, the previous one.

### DIP Levels (8, cumulative)

| Level | Added rule |
|---|---|
| 1 | Standard game |
| 2 | Warm-up rounds pay no reward |
| 3 | Targets grow faster (×1.15 per stage after the first) |
| 4 | Shop jokers may be Bolted: can't be sold or destroyed |
| 5 | -1 discard |
| 6 | Targets grow faster again (×1.1 per stage after the first) |
| 7 | Shop jokers may be Expiring: disabled after 5 rounds |
| 8 | Shop jokers may be Rented: cost 1, then 3 Tokens per round |

Winning on a level unlocks the next one for that deck.

---

## 12. Interface, look and sound

### Layout (16:9)
```
+-----------+------------------------------------------+
| Boss and  |  JOKERS (row, cables between Links)      |
| target    |                          CONSUMABLES     |
|           +------------------------------------------+
| Points    |                                          |
|   × Mult  |            PLAYED CARDS                  |
|           |                                          |
| Hands     +------------------------------------------+
| Discards  |                                          |
| Tokens    |       HAND (fanned, large)      DRAW     |
| Stage     |     [Play]  [Sort]  [Discard]    PILE    |
+-----------+------------------------------------------+
```

- Few, large elements. Text must be readable at 1080p, never smaller than 16 px.
- Hovering any card shows a tooltip with the full effect and current value. Tooltips never leave the screen.
- Show the poker hand name, level, Points and Mult as soon as cards are selected.
- Drag to reorder cards and jokers. Rows overlap as they fill up.
- Keys: 1–9 select, Enter plays, D discards, S sorts, F toggles fullscreen, Esc opens the menu.
- Screens: title, deck and DIP choice, round choice, play, shop, packs, collection, run info, win and game over.
- The collection shows all jokers, with locked ones and their unlock conditions.

### Style
- A dark arcade at night, lit by screens and neon: deep navy and purple, warm amber accents, family colours reserved for jokers and Links.
- Subtle CRT scanlines and screen curve, with an on/off setting. Include reduced motion.
- Playing cards are clean and high contrast. The four suits have different colours (setting).

### Feel
- Score one step at a time: the card jumps, the number pops, and the pitch rises with each trigger. Speed ×1, ×2, ×4.
- When a hand beats the target alone, the score display catches fire.
- Sound is synthesised with Web Audio: original synth music with variants for play, shop and boss, plus coin, card and cable sounds. Separate volume sliders.

---

## 13. Testing

1. **Unit tests** for every poker hand, including jokers that change the rules.
2. **At least one test per joker**, plus a test that fails if any of the 160 has none.
3. **Interaction tests:** copies, retriggers, Links with editions, chance rolls, and loops.
4. **Simulator:** bots play thousands of seeded runs. Report win rate, average stage reached, and each joker's pick rate and win rate.
5. **Balance goals:** a simple bot wins under 5% of DIP 1 runs, and a stronger bot 30–50%. Investigate any joker whose win rate is more than twice, or less than half, the average for its rarity.
6. **Browser tests** with Playwright: a full round, the shop, save and resume, and screenshots at 1920×1080 and 1366×768.

---

## 14. Build phases

### Phase 1: core game with 40 jokers
- Engine, all poker hands, Links and Chains, 8 stages, shop, card modifiers, Cheat Codes, Manuals, the 18 normal bosses plus The Landlord, save and resume, seeds, basic sound.
- Placeholder art drawn in code. Unlocks off.
- Jokers:

| Family | Numbers |
|---|---|
| SHO | 02, 06, 11, 13, 17 |
| PLA | 01, 02, 12, 13, 19 |
| BRI | 01, 05, 11, 12, 18 |
| FIG | 01, 02, 13, 15, 18 |
| RAC | 01, 02, 04, 12, 18 |
| PUZ | 01, 09, 11, 12, 19 |
| DUN | 01, 02, 03, 16, 18 |
| PIN | 01, 02, 11, 14, 19 |

**Done when** Ricardo can play a full run and likes how it feels.

### Phase 2: all 160 jokers
- The other 120 jokers, Glitches, unlocks, collection, all tests and the simulator report.

### Phase 3: replayability
- Upgrades, Tickets, 15 decks, 8 DIP Levels, all final bosses, Endless mode, run statistics.

### Phase 4: final art and polish
- Generate the sheets (section 15), cut and add them, final animations and music.
- One test sheet can be made during Phase 1 to settle the style early.

---

## 15. Art

Images are made with the **Codex CLI and its built-in `$imagegen` skill**, using Ricardo's ChatGPT login. **Do not use a paid API key.** Image turns use up his Codex allowance quickly, so:
- Always make sheets, never single images.
- Make one sheet, show it to him, and wait for his OK on the style before making more.
- Use the approved sheet as the reference image for all later ones.
- If a limit is reached, stop and tell him.

### Sheets

| Sheets | Contents | Format |
|---|---|---|
| 1–8 | Jokers 01–16 of one family per sheet | 1024×1536, 4×4 |
| 9 | Jokers 17–20 of SHO, PLA, BRI, FIG | 1024×1536, 4×4 |
| 10 | Jokers 17–20 of RAC, PUZ, DUN, PIN | 1024×1536, 4×4 |
| 11–12 | 24 bosses | 1536×1024, 4×3 |
| 13–15 | Cheat Codes, Glitches, packs | 1024×1536, 4×4 |
| 16 | Upgrade and Ticket icons | 1024×1024, 4×4 |
| 17+ | Backgrounds: title, play, shop | One 1536×1024 image each |

Card faces, frames, suits, Manuals, text and edition effects are drawn in code, so they stay sharp and readable.

### Prompt for joker sheets
> A sprite sheet of 16 different character portraits in an even grid of 4 columns and 4 rows. Each cell is a vertical card illustration that fills the cell edge to edge, with one character centred, seen from the waist up, with a clear silhouette. Every cell is exactly the same size.
>
> Style: painted 1980s arcade cabinet side art, bold airbrushed shapes, strong rim light, deep navy and purple shadows, slightly spooky and funny. Main accent colour: [FAMILY COLOUR].
>
> All characters are completely original and don't resemble any existing game, film or cartoon character. No text, letters, numbers, logos, card borders or labels.
>
> The characters, left to right and top to bottom: [16 SHORT VISUAL DESCRIPTIONS]

Write one visual line per joker from its name and effect, giving each a different pose, body shape and prop. For example, *Stair Runner: a lanky courier in huge boots sprinting up floating neon steps*. For sheets 9 and 10, use each row's family colour, and add gold light to number 20.

### After each sheet
1. Look at it and check that there are 16 characters, an even grid, no text, and nothing resembling a known character.
2. Cut by the detected cell edges rather than assuming a perfect grid, and trim a few pixels.
3. Save as WebP at 320×480. Keep all images in the final HTML under about 12 MB.
4. View the cut cards in the game at real size before calling the sheet done.

---

## 16. Approved clarifications (22 Dec 2026)

Ricardo approved these with the go-ahead for Phase 1. Where they differ from the text above, this section wins.

1. **Wrecking Crew, Paint Gunner:** "after the first hand" means once per round, right after the first hand.
2. **The Mimic:** copies scoring, Tokens, retriggers and triggered actions. It does not copy hand, discard or slot bonuses, rule changes, odds changes or free rerolls. It never copies editions or Links.
3. **Long Jump:** every step of a Straight may skip one rank (2-4-6-8-10 counts).
4. **Four-Piece Set:** a Straight Flush needs the same 4 cards. Flush House and Flush Five still need all 5.
5. **Two-Tone and Wild:** one suit test everywhere. With Two-Tone, Heartbreaker also disables Diamonds. Any suit boss disables Wild cards.
6. **Lead suit:** counts natural suits. Wild cards join the winner. Scrap counts for nothing.
7. **Training Montage:** the streak carries across rounds.
8. **Chance rolls:** only rolls that help the player count as successes or failures (Jackpot Counter, Drain Guard, Wizard Mode). Jackpot Counter keeps later rolls for the next hand.
9. **Downgrade:** the level loss is permanent.
10. **Phase 1** has no skip button and no Upgrade slot in the shop.
11. A **debug panel** grants jokers for testing. It is left out of the released file.
12. **Upgrade and Ticket icons** are drawn in code.
13. **Joker art** is saved at 256×384.
14. **Dead Pixel** has no effect if nothing can be sold.
15. **The Last Machine** has a list of banned rule pairs.
16. **Master Key** covers only rules that change how a hand is played or scored.
17. **Time Rewind:** Stage 0 target is 100, Stage −1 is 50.
18. **Pip:** Pip gains ×0.1 per scoring card in a Straight.
19. **Professor Quill:** highest hand type, then highest card Points.
20. **Missing Piece** also counts as containing Three of a Kind. **Turned Piece** applies to matching ranks, not Straights.
21. **Mothership:** all tied largest suits count.
22. **Names:** "Shared Blueprint" is renamed "Shared Plans". Other Balatro-like names are decided before the final art.

**Gaps filled with starting values** (all tunable): card-pack modifier rates, shop pack mix, consumable sell value 1, New Challenger uses shop rarity odds, bosses do not repeat until all eligible ones have appeared, Manual and Code pack picks are used immediately. The values are in `src/data/config.js`.
23. **Shop (added after Ricardo's first playtest):** every shop and every reroll offers at least one joker.
24. **Art in every version (from Ricardo, after the Phase 1 playtest):** each version ships with final art for everything in it. This replaces "placeholder art" in Phase 1 and moves art generation out of Phase 4. One sheet first, his OK on the style, then the rest.
25. **All visuals are generated art (Ricardo, 22 Dec 2026).** Only words and numbers are text. Cards, suits, Manuals, frames, panels, buttons, sliders, checkboxes, cables, the Token, fire and the screen frame are generated images (`tools/art`); code only places them. This replaces anything in section 15 that says to draw them in code. The CRT scanline effect is now a generated screen frame.
