// Cuts the generated sheets by their detected cell edges and saves WebP images.
// Usage: node tools/cut.js            (every sheet in tools/art/manifest.js that exists in assets/raw)
// Uses the installed Chrome as the image library.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHEETS } from './art/manifest.js';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const shooters = {
  name: 'sheet-01-shooters', cols: 4, rows: 4, size: [256, 384],
  outputs: Array.from({ length: 16 }, (_, i) => `jokers/SHO-${String(i + 1).padStart(2, '0')}`),
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

async function cut({ cols, rows, size, quality = 0.84 }, source) {
  return page.evaluate(async ({ src, cols, rows, size, quality }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const W = img.width;
    const H = img.height;
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, W, H).data;
    // The gutter between cells is the most uniform line near each expected boundary.
    const roughness = (p, vertical) => {
      const length = vertical ? H : W;
      const at = (q) => 4 * (vertical ? q * W + p : p * W + q);
      const mean = [0, 0, 0];
      for (let q = 0; q < length; q++) for (let c = 0; c < 3; c++) mean[c] += px[at(q) + c] / length;
      let total = 0;
      for (let q = 0; q < length; q++) for (let c = 0; c < 3; c++) total += Math.abs(px[at(q) + c] - mean[c]);
      return total / length;
    };
    const cuts = (length, count, vertical) => {
      const out = [0];
      for (let k = 1; k < count; k++) {
        const expected = Math.round((length * k) / count);
        const reach = Math.round(length / count / 8);
        const lines = [];
        for (let p = expected - reach; p <= expected + reach; p++) lines.push([p, roughness(p, vertical)]);
        const best = lines.reduce((x, y) => (y[1] < x[1] ? y : x));
        let [from, to] = [lines.indexOf(best), lines.indexOf(best)];
        while (lines[from - 1] && lines[from - 1][1] <= best[1] * 1.3 + 2) from--;
        while (lines[to + 1] && lines[to + 1][1] <= best[1] * 1.3 + 2) to++;
        out.push(Math.round((lines[from][0] + lines[to][0]) / 2));
      }
      return [...out, length];
    };
    const xs = cuts(W, cols, true);
    const ys = cuts(H, rows, false);
    const trim = cols * rows > 1 ? 6 : 0;
    const [ow, oh] = size;
    const images = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let x = xs[col] + trim;
        let y = ys[row] + trim;
        let w = xs[col + 1] - xs[col] - 2 * trim;
        let h = ys[row + 1] - ys[row] - 2 * trim;
        // Centre crop to the target shape.
        if (w / h > ow / oh) { const nw = (h * ow) / oh; x += (w - nw) / 2; w = nw; } else { const nh = (w * oh) / ow; y += (h - nh) / 2; h = nh; }
        const out = Object.assign(document.createElement('canvas'), { width: ow, height: oh });
        const o = out.getContext('2d');
        o.imageSmoothingQuality = 'high';
        o.drawImage(canvas, x, y, w, h, 0, 0, ow, oh);
        images.push(out.toDataURL('image/webp', quality).split(',')[1]);
      }
    }
    return { W, H, xs, ys, images };
  }, { src: source, cols, rows, size, quality });
}

for (const sheet of [shooters, ...SHEETS]) {
  const file = at(`assets/raw/${sheet.name}.png`);
  if (!existsSync(file)) { console.log(`${sheet.name}: not generated yet`); continue; }
  const result = await cut(sheet, `data:image/png;base64,${readFileSync(file).toString('base64')}`);
  sheet.outputs.forEach((name, i) => {
    const out = at(`assets/cards/${name}.webp`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(result.images[i], 'base64'));
  });
  console.log(`${sheet.name}: ${result.W}x${result.H}, columns ${result.xs.join(' ')}, rows ${result.ys.join(' ')}, ${sheet.outputs.length} images`);
}
await browser.close();
