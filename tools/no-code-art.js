// Fails if anything on screen is drawn by code: gradients, shadows, coloured boxes, plain borders or SVG.
// Only text colours and generated images are allowed. Usage: node tools/no-code-art.js
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const bad = new Set();
const scan = async (screen) => {
  const found = await page.evaluate(() => {
    const out = [];
    const clear = (c) => c === 'transparent' || /rgba\(.*, 0\)$/.test(c);
    for (const el of document.querySelectorAll('body, body *')) {
      if (el.closest('[hidden]')) continue;
      for (const pseudo of [null, '::before', '::after']) {
        const s = getComputedStyle(el, pseudo);
        if (pseudo && (s.content === 'none' || s.content === 'normal')) continue;
        const name = `${el.tagName.toLowerCase()}.${el.className}${pseudo || ''}`;
        if (/gradient/.test(s.backgroundImage + s.borderImageSource)) out.push(`${name}: gradient`);
        if (s.boxShadow !== 'none') out.push(`${name}: box shadow`);
        // The page behind the painting may have a base colour.
        if (!clear(s.backgroundColor) && el !== document.body) out.push(`${name}: background colour ${s.backgroundColor}`);
        const bordered = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none' && !clear(s[`border${side}Color`]));
        if (bordered && s.borderImageSource === 'none') out.push(`${name}: plain border`);
      }
      if (el.tagName === 'svg') out.push('inline svg');
    }
    return out;
  });
  found.forEach((f) => bad.add(`${screen}: ${f}`));
};
const press = (name) => page.getByRole('button', { name }).first().click();
const resume = async (code) => {
  await page.evaluate((code) => {
    const save = JSON.parse(localStorage.getItem('last-credit-save'));
    new Function('s', code)(save.state);
    localStorage.setItem('last-credit-save', JSON.stringify(save));
  }, code);
  await page.reload();
  await press('Continue');
};

await page.goto(pathToFileURL(fileURLToPath(new URL('../dist/last-credit.html', import.meta.url))).href);
await scan('title');
await press('Settings'); await scan('settings'); await page.keyboard.press('Escape');
await press('New run'); await scan('round choice');
await page.keyboard.press('Enter'); await page.keyboard.press('1'); await scan('play');
await press('Run info'); await scan('run info'); await press('Close (Esc)');
await resume(`s.jokers = ['SHO-02', 'SHO-06'].map((id, i) => ({ uid: 900 + i, id, data: {} })); s.consumables = [{ uid: 950, kind: 'manual', id: 'pair' }]; s.round.target = 1;`);
await page.locator('.joker').first().hover(); await scan('tooltip');
await page.locator('.joker').first().click(); await scan('sell button');
await page.keyboard.press('1'); await page.keyboard.press('Enter');
await page.locator('.scorebox.onfire').waitFor(); await scan('scoring');
await page.getByRole('button', { name: /Collect/ }).waitFor(); await scan('cash out');
await page.keyboard.press('Enter'); await scan('shop');
await resume(`s.tokens = 50; s.shop = { cards: [null, null], packs: [{ type: 'card', size: 'mega', price: 8 }, null], rerollCost: 5, freeRerollUsed: false };`);
await scan('sold out shop');
await page.getByRole('button', { name: /^Open/ }).click(); await scan('pack');
await browser.close();
if (bad.size) { console.log([...bad].join('\n')); process.exit(1); }
console.log('nothing on screen is drawn by code');
