// Cuts a generated sheet by its detected cell edges and saves 256x384 WebP cards.
// Usage: node tools/cut.js assets/raw/sheet.png assets/cards/jokers SHO 1   (16 cards, 4x4, starting number)
// Uses the installed Chrome as the image library.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const [sheet, outDir, prefix, first = '1'] = process.argv.slice(2);
if (!prefix) throw new Error('usage: node tools/cut.js <sheet.png> <outDir> <prefix> [firstNumber]');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const data = `data:image/png;base64,${readFileSync(sheet).toString('base64')}`;
const result = await page.evaluate(async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  const W = img.width;
  const H = img.height;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, W, H).data;
  // How sharply the picture changes between line p-1 and line p (vertical or horizontal).
  const edge = (p, vertical) => {
    let total = 0;
    const length = vertical ? H : W;
    for (let q = 0; q < length; q++) {
      const a = 4 * (vertical ? q * W + p - 1 : (p - 1) * W + q);
      const b = 4 * (vertical ? q * W + p : p * W + q);
      total += Math.abs(px[a] - px[b]) + Math.abs(px[a + 1] - px[b + 1]) + Math.abs(px[a + 2] - px[b + 2]);
    }
    return total / length;
  };
  const cuts = (size, vertical) => [0, ...[1, 2, 3].map((k) => {
    const expected = Math.round((size * k) / 4);
    const reach = Math.round(size / 40);
    let best = expected;
    let score = 0;
    for (let p = expected - reach; p <= expected + reach; p++) {
      const v = edge(p, vertical);
      if (v > score) [best, score] = [p, v];
    }
    return best;
  }), size];
  const xs = cuts(W, true);
  const ys = cuts(H, false);
  const cards = [];
  const trim = 6;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      let x = xs[col] + trim;
      let y = ys[row] + trim;
      let w = xs[col + 1] - xs[col] - 2 * trim;
      let h = ys[row + 1] - ys[row] - 2 * trim;
      // Centre crop to 2:3.
      if (w / h > 2 / 3) { const nw = (h * 2) / 3; x += (w - nw) / 2; w = nw; } else { const nh = w * 1.5; y += (h - nh) / 2; h = nh; }
      const out = Object.assign(document.createElement('canvas'), { width: 256, height: 384 });
      const o = out.getContext('2d');
      o.imageSmoothingQuality = 'high';
      o.drawImage(canvas, x, y, w, h, 0, 0, 256, 384);
      cards.push(out.toDataURL('image/webp', 0.86).split(',')[1]);
    }
  }
  return { W, H, xs, ys, cards };
}, data);
await browser.close();

mkdirSync(outDir, { recursive: true });
let bytes = 0;
result.cards.forEach((base64, i) => {
  const file = `${outDir}/${prefix}-${String(Number(first) + i).padStart(2, '0')}.webp`;
  const buffer = Buffer.from(base64, 'base64');
  bytes += buffer.length;
  writeFileSync(file, buffer);
});
console.log(`${result.W}x${result.H}, columns at ${result.xs.join(' ')}, rows at ${result.ys.join(' ')}, ${result.cards.length} cards, ${(bytes / 1024).toFixed(0)} KB`);
