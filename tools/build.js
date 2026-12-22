// Bundles everything into one HTML file that opens offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JOKERS } from '../src/data/jokers.js';
import { BOSSES } from '../src/data/bosses.js';
import { CHEATS } from '../src/data/consumables.js';
import { UI_SHEETS } from './art/ui-manifest.js';

const root = new URL('../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));

// Final art, inlined so the game stays one offline file. Keys are paths under assets/cards.
const wanted = [
  ...JOKERS.map((j) => `jokers/${j.id}`),
  ...BOSSES.map((x) => `bosses/${x.id}`),
  ...Object.keys(CHEATS).map((id) => `items/${id}`),
  ...['card', 'code', 'manual', 'joker'].map((t) => `packs/${t}`),
  ...['title', 'play', 'shop', 'veil'].map((n) => `backgrounds/${n}`),
  ...UI_SHEETS.flatMap((s) => s.outputs).filter((key) => !key.includes('/unused')),
];
const art = {};
const missing = [];
for (const key of wanted) {
  const file = path(`assets/cards/${key}.webp`);
  if (existsSync(file)) art[key] = `data:image/webp;base64,${readFileSync(file).toString('base64')}`;
  else missing.push(key);
}
console.log(`art: ${wanted.length - missing.length} of ${wanted.length} images${missing.length ? `, missing ${missing.slice(0, 8).join(' ')}...` : ''}`);

async function make(file, debug) {
  const js = await build({
    entryPoints: [path('src/ui/main.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'chrome120',
    charset: 'utf8',
    define: { DEBUG: String(debug), ART: 'globalThis.LC_ART' },
    minifySyntax: true,
  });
  const css = readFileSync(path('src/ui/style.css'), 'utf8');
  const code = js.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Last Credit</title>
<style>
${css}</style>
</head>
<body>
<script>globalThis.LC_ART=${JSON.stringify(art)};</script>
<script>
${code}</script>
</body>
</html>
`;
  writeFileSync(path(file), html);
  console.log(`${file} ${(html.length / 1024).toFixed(0)} KB`);
}

mkdirSync(path('dist'), { recursive: true });
await make('dist/last-credit.html', false);
await make('dist/dev.html', true);
