// Bundles everything into one HTML file that opens offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JOKERS } from '../src/data/jokers.js';

const root = new URL('../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));

// Final card art, inlined so the game stays one offline file. Jokers without art use the drawn stand-in.
const art = {};
for (const { id } of JOKERS) {
  const file = path(`assets/cards/jokers/${id}.webp`);
  if (existsSync(file)) art[id] = `data:image/webp;base64,${readFileSync(file).toString('base64')}`;
}
console.log(`art: ${Object.keys(art).length} of ${JOKERS.length} jokers`);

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
