// Drives the built file in the installed Chrome, offline from file://, with real clicks and keys.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { preview } from '../src/engine/run.js';
import { deserialize } from '../src/engine/save.js';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const url = pathToFileURL(at('dist/last-credit.html')).href;
const shots = at('test-output');
mkdirSync(shots, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
await context.setOffline(true);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const state = async () => deserialize(await page.evaluate(() => localStorage.getItem('last-credit-save')));
const shot = (name) => page.screenshot({ path: `${shots}/${name}.png` });
const press = (name) => page.getByRole('button', { name }).first().click();
const idle = () => page.waitForFunction(() => !document.querySelector('.float') && document.querySelector('#screen'), null, { timeout: 30000 });

function combos(list) {
  const out = [];
  const walk = (start, chosen) => {
    for (let i = start; i < list.length; i++) {
      out.push([...chosen, list[i]]);
      if (chosen.length < 4) walk(i + 1, [...chosen, list[i]]);
    }
  };
  walk(0, []);
  return out;
}
function bestPlay(s) {
  let best = null;
  const min = s.round.boss === 'fiveLanes' ? Math.min(5, s.round.hand.length) : 1;
  for (const cards of combos(s.round.hand)) {
    if (cards.length < min) continue;
    const p = preview(s, cards) || { points: 0, mult: 1, type: 'high' };
    const value = p.blocked ? 0 : (p.points + cards.reduce((t, id) => t + Math.min(s.cards[id].rank, 10), 0)) * p.mult;
    if (!best || value > best.value) best = { cards, value, type: p.type };
  }
  return best;
}

// One turn in the play screen: discard weak hands, otherwise play the best one.
async function turn(s) {
  const best = bestPlay(s);
  const weak = ['high', 'pair'].includes(best.type) && s.round.discards > 0;
  const cards = weak ? s.round.hand.filter((id) => !best.cards.includes(id)).slice(0, 5) : best.cards;
  for (const id of cards) await page.click(`#hand [data-card="${id}"]`);
  const before = JSON.stringify([s.round.handsPlayed, s.round.discardsUsed]);
  await page.keyboard.press(weak ? 'd' : 'Enter');
  await page.waitForFunction(([b]) => {
    const save = JSON.parse(localStorage.getItem('last-credit-save')).state;
    return save.phase !== 'play' || JSON.stringify([save.round.handsPlayed, save.round.discardsUsed]) !== b;
  }, [before]);
  await page.waitForFunction(() => {
    const save = JSON.parse(localStorage.getItem('last-credit-save')).state;
    if (save.phase === 'play') return document.querySelectorAll('#hand .card').length === save.round.hand.length && !document.querySelector('#played .card');
    return !document.querySelector('#hand');
  }, null, { timeout: 30000 });
}

// ---- a full round ----
await page.goto(url);
await shot('01-title');
await page.fill('#seed', 'ROUND1');
await press('New run');
await shot('02-round-choice');
await page.keyboard.press('Enter');
assert.equal(await page.locator('#hand .card').count(), 8);

let s = await state();
for (const i of [1, 2]) await page.keyboard.press(String(i));
assert.equal(await page.locator('#hand .card.selected').count(), 2);
assert.match(await page.textContent('#hand-name'), /Lv 1/);
await page.hover(`#hand [data-card="${s.round.hand[0]}"]`);
assert.ok(await page.locator('#tooltip').isVisible());
await shot('03-selected-and-tooltip');
for (const i of [1, 2]) await page.keyboard.press(String(i));

// Drag the first card to the end of the hand.
const first = await page.locator(`#hand [data-card="${s.round.hand[0]}"]`).boundingBox();
const last = await page.locator(`#hand [data-card="${s.round.hand[7]}"]`).boundingBox();
await page.mouse.move(first.x + 20, first.y + 60);
await page.mouse.down();
await page.mouse.move(last.x + last.width, first.y + 60, { steps: 8 });
await page.mouse.up();
assert.equal((await state()).round.hand[7], s.round.hand[0], 'drag reorders the hand');
await page.keyboard.press('s');

// Resume after a reload.
const beforeReload = await state();
await page.reload();
await press('Continue');
assert.deepEqual((await state()).round.hand, beforeReload.round.hand);

let turns = 0;
while ((s = await state()).phase === 'play' && turns++ < 12) {
  if (turns === 2) {
    // Capture the scoring animation part way through.
    const best = bestPlay(s);
    for (const id of best.cards) await page.click(`#hand [data-card="${id}"]`);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(900);
    await shot('04-scoring');
    await page.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem('last-credit-save')).state;
      return save.phase !== 'play' ? !document.querySelector('#hand') : !document.querySelector('#played .card');
    }, null, { timeout: 30000 });
  } else await turn(s);
}
assert.equal(s.phase, 'won', 'the first round was won');
await shot('05-cashout');
await page.keyboard.press('Enter');
assert.equal((await state()).phase, 'shop');
await shot('06-shop');

// ---- the rest of a run at x4, buying as it goes ----
await press('Menu');
await press('x4');
await press(/Close/);
const visited = new Set();
let steps = 0;
let midShots = false;
while (!['lost', 'victory'].includes((s = await state()).phase) && steps++ < 250) {
  if (s.phase === 'select') await page.keyboard.press('Enter');
  else if (s.phase === 'play') {
    if (s.round.boss) visited.add(s.round.boss);
    await turn(s);
  } else if (s.phase === 'won') await page.keyboard.press('Enter');
  else if (s.phase === 'shop') {
    const buy = page.locator('.offers button:not([disabled])', { hasText: 'Buy' });
    while (await buy.count()) {
      const tokens = (await state()).tokens;
      await buy.first().click();
      await idle();
      if ((await state()).tokens === tokens) break;
    }
    const open = page.locator('.offers button:not([disabled])', { hasText: 'Open' });
    if (await open.count()) await open.first().click();
    else {
      const now = await state();
      if (now.jokers.length && !midShots) {
        midShots = true;
        await page.locator('#jokers .joker').first().hover();
        await shot('07-shop-with-jokers');
      }
      await press(/Next round/);
    }
  } else if (s.phase === 'pack') {
    visited.add(`pack:${s.pack.type}`);
    if (!visited.has('pack-shot')) { visited.add('pack-shot'); await shot('08-pack'); }
    const take = page.locator('.offers button');
    const before = JSON.stringify(s.pack);
    if (await take.count()) await take.first().click();
    if (JSON.stringify((await state()).pack) === before) await press('Skip');
  }
}
await shot('09-end');
console.log('run ended:', s.phase, 'stage', s.stage, 'seen:', [...visited].join(', '));

// ---- smaller window ----
await page.setViewportSize({ width: 1366, height: 768 });
await press('Title screen');
await page.fill('#seed', 'SMALL');
await press('New run');
await page.keyboard.press('Enter');
await page.keyboard.press('1');
await shot('10-play-1366');
await press('Run info');
await shot('11-run-info-1366');
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await shot('12-menu-1366');

// ---- Links, Chain, joker drag, sell and a Cheat Code (dev build's debug panel) ----
await page.setViewportSize({ width: 1920, height: 1080 });
await page.evaluate(() => localStorage.clear()); // back to x1 speed
await page.goto(pathToFileURL(at('dist/dev.html')).href);
await press('New run');
await page.keyboard.press('Enter');
await page.keyboard.press('Backquote');
const panel = page.locator('#debug');
for (const id of ['SHO-02', 'SHO-06', 'SHO-11', 'SHO-13', 'SHO-17']) {
  await panel.locator('select').nth(0).selectOption(id);
  await press('Grant joker');
}
await panel.locator('select').nth(1).selectOption('allHearts');
await press('Grant code');
await page.keyboard.press('Backquote');
assert.equal(await page.locator('#jokers .cable.chain').count(), 4);

// Turn three cards into Hearts.
s = await state();
const targets = s.round.hand.filter((id) => s.cards[id].suit !== 'H').slice(0, 3);
for (const id of targets) await page.click(`#hand [data-card="${id}"]`);
await page.click('#consumables .item');
await press('Use');
s = await state();
assert.ok(targets.every((id) => s.cards[id].suit === 'H'), 'All Hearts changed the cards');
await shot('13-chain');

for (const id of targets) await page.click(`#hand [data-card="${id}"]`);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
assert.ok(await page.locator('#played .card').count(), 'still scoring');
await page.keyboard.press('Escape');
assert.equal(await page.locator('.overlay').count(), 0, 'no menu while scoring');
await page.waitForTimeout(2600);
await shot('14-chain-scoring');
await page.waitForFunction(() => !document.querySelector('#played .card'), null, { timeout: 30000 });

// Drag the first joker to the end, then sell one.
if ((await state()).phase === 'play') {
  const order = (await state()).jokers.map((j) => j.id);
  const from = await page.locator('#jokers .joker').first().boundingBox();
  const to = await page.locator('#jokers .joker').last().boundingBox();
  await page.mouse.move(from.x + 30, from.y + 30);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width, from.y + 30, { steps: 8 });
  await page.mouse.up();
  assert.equal((await state()).jokers.at(-1).id, order[0], 'drag reorders jokers');
}
const tokens = (await state()).tokens;
await page.locator('#jokers .joker').first().click();
await press(/^Sell/);
assert.equal((await state()).jokers.length, 4);
assert.ok((await state()).tokens > tokens);

assert.deepEqual(errors, []);
console.log('browser test passed');
await browser.close();
