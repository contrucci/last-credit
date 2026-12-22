// Bundles everything into one HTML file that opens offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));

async function make(file, debug) {
  const js = await build({
    entryPoints: [path('src/ui/main.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'chrome120',
    charset: 'utf8',
    define: { DEBUG: String(debug) },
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
