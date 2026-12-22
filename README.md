# LAST CREDIT (working title)

A poker roguelike in a haunted 80s arcade. Design: [DESIGN.md](DESIGN.md). Current state: **Phase 1**.

**Play:** open `dist/last-credit.html` in desktop Chrome. It works offline.

Keys: 1–9 and 0 select cards, Enter plays, D discards, S sorts, F fullscreen, Esc menu.

## Develop

```
npm install
npm test          # engine and joker tests
npm run build     # dist/last-credit.html, plus dist/dev.html with a debug panel (` key)
npm run bot       # smoke bot over many seeds
npm run browser   # plays the built file in the installed Chrome
```
