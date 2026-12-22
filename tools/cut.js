// Cuts the generated sheets by their detected cell edges and saves WebP images.
// Usage: node tools/cut.js            (every sheet in tools/art/manifest.js that exists in assets/raw)
// Uses the installed Chrome as the image library.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHEETS } from './art/manifest.js';
import { UI_SHEETS } from './art/ui-manifest.js';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const shooters = {
  name: 'sheet-01-shooters', cols: 4, rows: 4, size: [256, 384],
  outputs: Array.from({ length: 16 }, (_, i) => `jokers/SHO-${String(i + 1).padStart(2, '0')}`),
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

async function cut({ cols, rows, size, quality = 0.84, trim: outline = false, max = 256, dim, floor = 0 }, source) {
  return page.evaluate(async ({ src, cols, rows, size, quality, outline, max, dim, floor }) => {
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
    // Some transparent sheets come with a faint haze; anything below `floor` is cleared.
    if (floor) {
      const data = canvas.getContext('2d').getImageData(0, 0, W, H);
      for (let p = 3; p < data.data.length; p += 4) if (data.data[p] < floor) data.data[p] = px[p] = 0;
      canvas.getContext('2d').putImageData(data, 0, 0);
    }
    // Transparent sheets split evenly; the outline crop does the rest.
    const even = (length, count) => Array.from({ length: count + 1 }, (_, k) => Math.round((length * k) / count));
    const xs = outline ? even(W, cols) : cuts(W, cols, true);
    const ys = outline ? even(H, rows) : cuts(H, rows, false);
    const trim = cols * rows > 1 ? 6 : 0;
    const [ow, oh] = size;
    const images = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (outline) {
          // Crop to what is drawn. A row or column needs several pixels, so stray hairlines are ignored.
          const cw = xs[col + 1] - xs[col];
          const ch = ys[row + 1] - ys[row];
          const inX = new Array(cw).fill(0);
          const inY = new Array(ch).fill(0);
          for (let j = 0; j < ch; j++) {
            for (let i = 0; i < cw; i++) {
              if (px[4 * ((ys[row] + j) * W + xs[col] + i) + 3] > 40) { inX[i]++; inY[j]++; }
            }
          }
          // Longest run of busy lines, allowing small gaps.
          const run = (counts, need) => {
            let best = [0, counts.length];
            let size = 0;
            let from = -1;
            let last = -1;
            counts.forEach((n, i) => {
              if (n < need) return;
              if (from < 0 || i - last > need * 2) from = i;
              last = i;
              if (i - from + 1 > size) { size = i - from + 1; best = [from, i + 1]; }
            });
            return best;
          };
          const [bx0, bx1] = run(inX, 6);
          const [by0, by1] = run(inY, 6);
          const [x0, x1, y0, y1] = [xs[col] + bx0, xs[col] + bx1, ys[row] + by0, ys[row] + by1];
          const k = Math.min(1, max / Math.max(x1 - x0, y1 - y0));
          const out = Object.assign(document.createElement('canvas'), { width: Math.round((x1 - x0) * k), height: Math.round((y1 - y0) * k) });
          const o = out.getContext('2d');
          o.imageSmoothingQuality = 'high';
          o.drawImage(canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, out.width, out.height);
          images.push(out.toDataURL('image/webp', 0.9).split(',')[1]);
          continue;
        }
        let x = xs[col] + trim;
        let y = ys[row] + trim;
        let w = xs[col + 1] - xs[col] - 2 * trim;
        let h = ys[row + 1] - ys[row] - 2 * trim;
        // Centre crop to the target shape.
        if (w / h > ow / oh) { const nw = (h * ow) / oh; x += (w - nw) / 2; w = nw; } else { const nh = (w * oh) / ow; y += (h - nh) / 2; h = nh; }
        const out = Object.assign(document.createElement('canvas'), { width: ow, height: oh });
        const o = out.getContext('2d');
        o.imageSmoothingQuality = 'high';
        o.filter = `brightness(${dim})`;
        o.drawImage(canvas, x, y, w, h, 0, 0, ow, oh);
        images.push(out.toDataURL('image/webp', quality).split(',')[1]);
      }
    }
    return { W, H, xs, ys, images };
  }, { src: source, cols, rows, size, quality, outline, max, dim: dim || 1, floor });
}

const dimmed = { 'bg-title': 0.7, 'bg-play': 0.6, 'bg-shop': 0.6 };
const all = [shooters, ...SHEETS, ...UI_SHEETS].map((s) => (dimmed[s.name] ? { ...s, dim: dimmed[s.name] } : s));
all.push({ name: 'bg-play', cols: 1, rows: 1, size: [768, 512], quality: 0.6, dim: 0.22, outputs: ['backgrounds/veil'] });
for (const sheet of all) {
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
