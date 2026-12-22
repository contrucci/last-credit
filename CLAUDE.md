# LAST CREDIT

A poker roguelike in a haunted 80s arcade. **[DESIGN.md](DESIGN.md) is the approved direction: read it before working.** Owner: Ricardo. Target: desktop Chrome on PC, mouse and keyboard, landscape.

## Working rules (DESIGN.md section 1)

1. **Work in phases (section 14).** Finish one, let Ricardo play it, and wait for his OK before starting the next.
2. **Ask before changing the design.** Small implementation choices are yours. Rules, joker effects and layout are his.
3. **All numbers are starting values.** Tune them with the simulator (section 13), and list every change you make.
4. **When he reports several issues, answer them one by one** and test each fix in a real browser before saying it is done.
5. **Everything must be original.** Poker mechanics are common ground, but never copy Balatro's joker names, card text, art, music or code. Never draw a character, ship or logo recognisable from a real game.
6. **This is a separate game.** Do not touch the Scaleborn or Ashen Rite projects.

## Technical rules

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
- The engine must run in Node without a browser.
- Jokers are **data plus small hook functions**, one entry each. Never put joker logic in the scoring loop.
- All randomness goes through one seeded generator, with separate streams for deck, shop, chance rolls and bosses. The same seed and actions must give the same run.
- Save to `localStorage` after every action, wrapped in try/catch, with a version number. Export and import of the save as text.
- Show scores above 1 trillion in scientific notation.

## Art (section 15)

Codex CLI with its built-in `$imagegen` skill, on Ricardo's ChatGPT login. **Never use a paid API key.** Sheets only; one sheet, then wait for his OK. If a usage limit is hit, stop and tell him.

Every version handed to Ricardo ships with final art for everything in it, not placeholders (his instruction, 22 Dec 2026). The first sheet still needs his OK on the style before more are made.

Nothing is drawn in code: no CSS gradients, shadows, coloured boxes, plain borders or SVG. Every surface, frame and control is a generated image and only words and numbers are text. `node tools/no-code-art.js` checks it (DESIGN.md section 16, item 25).
