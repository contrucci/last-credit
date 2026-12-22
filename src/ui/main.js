import { h, button, format } from './dom.js';
import { initTooltip, hideTip } from './tooltip.js';
import { cardEl, jokerEl, itemEl, packEl, money, coin } from './views.js';
import * as audio from './audio.js';
import { createRun, act, preview, targetFor, rewardFor, canUse } from '../engine/run.js';
import { serialize, deserialize } from '../engine/save.js';
import { makeGame } from '../engine/game.js';
import { HANDS, HAND_KEYS } from '../data/hands.js';
import { BOSS } from '../data/bosses.js';
import { consumableDef } from '../data/consumables.js';
import { debugPanel } from './debug.js';
import { artImg, icon, setArtVars } from './art.js';
import * as motion from './motion.js';

/* global DEBUG */
const SAVE_KEY = 'last-credit-save';
const SETTINGS_KEY = 'last-credit-settings';
const WIDTH = 1366;
const HEIGHT = 768;

const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };

const settings = { sfx: 0.6, music: 0.35, speed: 1, crt: true, reducedMotion: false, fourColour: true };
try { Object.assign(settings, JSON.parse(stored(SETTINGS_KEY) || '{}')); } catch { /* keep defaults */ }

let state = null;
let selected = [];
let menu = null; // 'menu' | 'info' | 'export' | 'import'
let focus = null; // { kind: 'joker' | 'item', uid }
let busy = false;
let scale = 1;
let saveFailed = false;

const stage = h('div', { id: 'stage' });
const screen = h('div', { id: 'screen' });
const toastBox = h('div', { id: 'toast', role: 'status' });

function save() {
  if (state) saveFailed = !store(SAVE_KEY, serialize(state));
}
function saveSettings() {
  store(SETTINGS_KEY, JSON.stringify(settings));
  audio.setVolume('sfx', settings.sfx);
  audio.setVolume('music', settings.music);
  document.body.classList.toggle('crt', settings.crt);
  document.body.classList.toggle('calm', settings.reducedMotion);
  document.body.classList.toggle('four-colour', settings.fourColour);
}

let toastTimer = null;
function toast(text) {
  toastBox.textContent = text;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('show'), 2200);
}

// Every change to the run goes through here.
function send(action) {
  const result = act(state, action);
  if (!result.ok) {
    audio.sfx('deny');
    toast(result.error);
    return null;
  }
  save();
  return result;
}
function doAction(action, sound) {
  if (busy) return;
  const result = send(action);
  if (!result) return;
  if (result.events.some((e) => e.t === 'coin')) audio.sfx('coin');
  else if (sound) audio.sfx(sound);
  render();
}

function newRun(seed) {
  state = createRun(seed || Math.random().toString(36).slice(2, 10).toUpperCase());
  selected = [];
  menu = null;
  focus = null;
  save();
  render();
}

// ---------------- Scoring animation ----------------
const wait = (ms) => new Promise((done) => setTimeout(done, ms / settings.speed));

function pop(el, text, kind) {
  if (!el) return;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
  if (!text) return;
  const root = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const label = h('div', { class: `float ${kind}`, style: `left:${(r.left - root.left + r.width / 2) / scale}px;top:${(r.top - root.top) / scale}px` }, text);
  stage.append(label);
  setTimeout(() => label.remove(), 900 / settings.speed);
}

function describe(e) {
  const parts = [];
  if (e.points) parts.push([`+${format(e.points)}`, 'points']);
  if (e.mult) parts.push([`+${format(e.mult)} Mult`, 'mult']);
  if (e.xmult) parts.push([`x${format(e.xmult)} Mult`, 'xmult']);
  if (e.tokens) parts.push([`+${e.tokens} T`, 'gold']);
  return parts;
}

async function animate(events) {
  const $ = (sel) => screen.querySelector(sel);
  const points = $('#points');
  const mult = $('#mult');
  const played = $('#played');
  const show = (p, m) => { points.textContent = format(p); mult.textContent = format(m); };
  let pitch = 0;
  for (const e of events) {
    if (e.t === 'played') {
      const held = e.cards.map((c) => screen.querySelector(`#hand [data-card="${c.id}"]`));
      const starts = held.map((el) => el && motion.box(el));
      played.replaceChildren(...e.cards.map((c) => cardEl(c)));
      held.forEach((el) => el?.remove());
      if (!settings.reducedMotion) {
        [...played.children].forEach((el, i) => {
          if (!starts[i]) return;
          const to = motion.box(el);
          const dx = starts[i].x - to.x;
          const dy = starts[i].y - to.y;
          el.animate([
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: `translate(${dx / 3}px, ${dy / 3 - 50}px) rotate(${(i - 2) * 6}deg) scale(1.15)`, offset: 0.6 },
            { transform: 'none' },
          ], { duration: 300 / settings.speed, delay: (55 * i) / settings.speed, fill: 'backwards', easing: 'ease-out' });
        });
      }
      audio.sfx('card');
      await wait(320 + 55 * e.cards.length);
    } else if (e.t === 'hand') {
      $('#hand-name').textContent = `${HANDS[e.type].name}  Lv ${e.level}`;
      show(e.points, e.mult);
      for (const card of played.children) card.classList.toggle('scoring', e.scoring.includes(Number(card.dataset.card)));
      if (e.blocked) toast(`No score: ${e.blocked}`);
      await wait(380);
    } else if (['card', 'held', 'joker', 'link', 'chain'].includes(e.t)) {
      const el = e.t === 'joker' || e.t === 'link' ? $(`#jokers [data-uid="${e.uid}"]`)
        : e.t === 'chain' ? $('#jokers') : $(`[data-card="${e.card}"]`);
      if (e.t === 'link') {
        $(`.cable[data-right="${e.uid}"]`)?.classList.add('pulse');
        pop($(`#jokers [data-uid="${e.left}"]`), null);
        audio.sfx('cable');
      }
      if ((e.t === 'card' || e.t === 'held') && e.uid) pop($(`#jokers [data-uid="${e.uid}"]`), null);
      const parts = describe(e);
      if (e.disabled) pop(el, 'Disabled', 'bad');
      else parts.forEach(([text, kind]) => pop(el, e.t === 'chain' ? `Chain ${text}` : text, kind));
      if (parts.length) audio.sfx('tick', pitch++);
      if (parts.length && el && e.t !== 'chain') { const r = motion.box(el); motion.sparks(r.x + r.w / 2, r.y + r.h / 2, e.xmult ? 14 : 4); }
      if (e.xmult) motion.shake(e.t === 'chain' ? 12 : 6);
      if (e.total) show(...e.total);
      await wait(e.again ? 260 : 320);
    } else if (e.t === 'score') {
      const box = $('#score');
      motion.countUp(box, e.total - e.score, e.total, format);
      $('#last-score').textContent = `+${format(e.score)}`;
      if (e.score >= state.round?.target) { box.closest('.scorebox').classList.add('onfire'); audio.sfx('win'); motion.shake(14); const at = motion.box(box); motion.sparks(at.x + at.w / 2, at.y + at.h / 2, 24); }
      pop(box, null);
      await wait(650);
    } else if (e.t === 'destroy') {
      const el = $(`[data-card="${e.card}"]`);
      el?.classList.add('destroyed');
      await wait(250);
    } else if (e.t === 'levelUp') {
      pop($(`#jokers [data-uid="${e.uid}"]`), `${HANDS[e.type].name} level up`, 'gold');
      await wait(350);
    } else if (e.t === 'note') {
      pop($(`[data-card="${e.card}"]`), e.text, 'gold');
      await wait(300);
    } else if (e.t === 'jokerGone') {
      $(`#jokers [data-uid="${e.uid}"]`)?.classList.add('destroyed');
      await wait(400);
    }
  }
  await wait(450);
}

async function playSelected() {
  if (busy || state.phase !== 'play') return;
  const before = state.round;
  const result = send({ type: 'play', cards: selected });
  if (!result) return;
  selected = [];
  busy = true;
  hideTip();
  screen.querySelectorAll('.actions button').forEach((b) => { b.disabled = true; });
  screen.querySelector('#hands-left').textContent = before.hands;
  try {
    await animate(result.events);
  } finally {
    busy = false;
    if (state.phase === 'lost') audio.sfx('lose');
    render();
  }
}

function discardSelected() {
  if (busy || state.phase !== 'play') return;
  const cards = selected;
  if (!send({ type: 'discard', cards })) return;
  selected = [];
  audio.sfx('card');
  render();
}

function toggle(id) {
  if (busy) return;
  if (selected.includes(id)) selected = selected.filter((x) => x !== id);
  else if (selected.length < 5) selected = [...selected, id];
  else return;
  audio.sfx('card');
  render();
}

// ---------------- Dragging ----------------
function draggable(el, index, container, onMove, onClick) {
  el.addEventListener('pointerdown', (start) => {
    if (start.button !== 0 || busy) return;
    start.preventDefault();
    const siblings = [...container.children].filter((c) => c.matches('.card, .joker'));
    const centres = siblings.map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; });
    const base = el.style.transform;
    let moved = false;
    const move = (e) => {
      const dx = e.clientX - start.clientX;
      if (!moved && Math.hypot(dx, e.clientY - start.clientY) < 8) return;
      moved = true;
      el.classList.add('dragging');
      el.style.transform = `translate(${dx / scale}px, ${(e.clientY - start.clientY) / scale}px)`;
    };
    const up = (e) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.classList.remove('dragging');
      el.style.transform = base;
      if (!moved) { onClick(); return; }
      const x = centres[index] + e.clientX - start.clientX;
      const to = centres.filter((c, i) => i !== index && c < x).length;
      if (to !== index) onMove(index, to);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}

// Left offsets for a row that overlaps as it fills.
function spread(count, width, item, gap) {
  const step = count > 1 ? Math.min(item + gap, (width - item) / (count - 1)) : 0;
  const start = (width - (step * (count - 1) + item)) / 2;
  return Array.from({ length: count }, (_, i) => start + step * i);
}

// ---------------- Shared parts ----------------
function jokerRow() {
  const g = makeGame(state);
  const links = g.links();
  const row = h('div', { id: 'jokers' });
  const xs = spread(state.jokers.length, 860, 108, 26);
  state.jokers.forEach((joker, i) => {
    const el = jokerEl(state, joker);
    el.style.left = `${xs[i]}px`;
    draggable(el, i, row,
      (from, to) => doAction({ type: 'moveJoker', from, to }, 'card'),
      () => { focus = focus?.uid === joker.uid ? null : { kind: 'joker', uid: joker.uid }; render(); });
    row.append(el);
    if (links.includes(i)) {
      const fam = g.family(joker);
      row.append(h('div', {
        class: `cable${g.hasChain() ? ' chain' : ''}`, 'data-right': joker.uid,
        style: `--cable:var(--cables-${joker.id.split('-')[0]});left:${xs[i - 1] + 96}px;width:${Math.max(24, xs[i] - xs[i - 1] - 84)}px`,
      }));
    }
    if (focus?.uid === joker.uid) {
      row.append(button([`Sell ${g.sellValue(joker)} `, coin()], () => { focus = null; doAction({ type: 'sellJoker', uid: joker.uid }); },
        { class: 'sell', style: `left:${xs[i] + 4}px` }));
    }
  });
  if (!state.jokers.length) row.append(h('div', { class: 'empty' }, 'No jokers yet'));
  const used = state.jokers.filter((j) => j.edition !== 'phantom').length;
  row.append(h('div', { class: 'slots' }, `Jokers ${used}/${5}`));
  return row;
}

function consumableRow() {
  const row = h('div', { id: 'consumables' });
  for (const item of state.consumables) {
    const wrap = h('div', { class: 'item-wrap' });
    const el = itemEl(item);
    el.addEventListener('click', () => { if (!busy) { focus = focus?.uid === item.uid ? null : { kind: 'item', uid: item.uid }; render(); } });
    wrap.append(el);
    if (focus?.uid === item.uid) {
      const reason = canUse(state, item, selected);
      wrap.append(h('div', { class: 'item-buttons' },
        button('Use', () => {
          if (doUse(item)) { focus = null; selected = []; render(); }
        }, { class: reason ? 'primary unusable' : 'primary', title: reason || null }),
        button(['Sell 1 ', coin()], () => { focus = null; doAction({ type: 'sellConsumable', uid: item.uid }); })));
    }
    row.append(wrap);
  }
  const used = state.consumables.filter((c) => c.edition !== 'phantom').length;
  row.append(h('div', { class: 'slots' }, `Items ${used}/2`));
  return row;
}

function doUse(item) {
  const result = send({ type: 'use', uid: item.uid, cards: selected });
  if (result) audio.sfx('cable');
  return !!result;
}

function sidebar() {
  const r = state.round;
  const boss = state.phase === 'play' && r.boss ? BOSS[r.boss] : null;
  const names = ['Warm-up', 'Main', 'Boss Cabinet'];
  const p = r && state.phase === 'play' ? preview(state, selected) : null;
  const hidden = selected.length && r && state.phase === 'play' && !p;
  const nextBoss = BOSS[state.boss];
  return h('aside', { id: 'side' },
    h('div', { class: `panel round${boss ? ' boss' : ''}` },
      h('div', { class: 'round-name' }, boss ? boss.name : state.phase === 'shop' || state.phase === 'pack' ? 'Shop' : names[state.roundIndex]),
      h('div', { class: 'boss-line' },
        h('div', { class: 'boss-art', html: artImg(`bosses/${(boss || nextBoss).id}`) }),
        h('div', { class: 'small' }, boss ? boss.text : `Next boss: ${nextBoss.name}. ${nextBoss.text}`)),
      r && state.phase === 'play' ? h('div', { class: 'target' }, 'Target ', h('b', {}, format(r.target))) : null),
    h('div', { class: 'panel scorebox' },
      h('div', { class: 'fire' }),
      h('div', { class: 'small' }, 'Round score'),
      h('div', { id: 'score' }, format(r ? r.score : 0)),
      h('div', { id: 'last-score', class: 'small' }, '')),
    h('div', { class: 'panel' },
      h('div', { id: 'hand-name' }, p ? `${HANDS[p.type].name}  Lv ${p.level}` : hidden ? '???' : ' '),
      h('div', { class: 'formula' },
        h('span', { id: 'points' }, p ? format(p.points) : '0'),
        h('span', {}, '×'),
        h('span', { id: 'mult' }, p ? format(p.mult) : '0')),
      p?.blocked ? h('div', { class: 'warn' }, `Will not score: ${p.blocked}`) : null),
    h('div', { class: 'stats' },
      h('div', { html: icon('hand') }, 'Hands', h('b', { id: 'hands-left' }, r && state.phase === 'play' ? r.hands : '-')),
      h('div', { html: icon('discard') }, 'Discards', h('b', {}, r && state.phase === 'play' ? r.discards : '-')),
      h('div', { html: icon('token') }, 'Tokens', h('b', { class: 'tokens', id: 'tokens' }, state.tokens)),
      h('div', { html: icon('stage') }, 'Stage', h('b', {}, `${state.stage}/8`))),
    h('div', { class: 'side-buttons' },
      button('Run info', () => { if (!busy) { menu = 'info'; render(); } }),
      button('Menu', () => { if (!busy) { menu = 'menu'; render(); } })),
    saveFailed ? h('div', { class: 'warn' }, 'Saving is blocked in this browser. Use Export.') : null);
}

// ---------------- Screens ----------------
function playArea() {
  const r = state.round;
  const hand = h('div', { id: 'hand' });
  const xs = spread(r.hand.length, 940, 116, 10);
  r.hand.forEach((id, i) => {
    const el = cardEl(state.cards[id], { faceDown: r.faceDown.includes(id), selected: selected.includes(id) });
    el.style.left = `${xs[i]}px`;
    draggable(el, i, hand, (from, to) => doAction({ type: 'moveCard', from, to }, 'card'), () => toggle(id));
    hand.append(el);
  });
  const fiveLanes = r.boss === 'fiveLanes' && selected.length < Math.min(5, r.hand.length);
  return [
    h('div', { class: 'table' }),
    h('div', { id: 'played' }),
    hand,
    h('div', { class: 'actions' },
      button('Play (Enter)', playSelected, { class: 'primary', disabled: !selected.length || fiveLanes }),
      h('div', { class: 'sorts' },
        h('span', {}, 'Sort (S)'),
        button('Rank', () => doAction({ type: 'sort', by: 'rank' }, 'card'), { class: state.sort === 'rank' ? 'on' : '' }),
        button('Suit', () => doAction({ type: 'sort', by: 'suit' }, 'card'), { class: state.sort === 'suit' ? 'on' : '' })),
      button('Discard (D)', discardSelected, { class: 'danger', disabled: !selected.length || r.discards <= 0 })),
    h('div', { class: 'pile' }, h('div', { class: 'card back' }), h('div', {}, `${r.draw.length}/${Object.keys(state.cards).length}`)),
  ];
}

function selectScreen() {
  const names = ['Warm-up', 'Main', 'Boss Cabinet'];
  return h('div', { class: 'center' },
    h('h2', {}, `Stage ${state.stage}`),
    h('div', { class: 'rounds' }, names.map((name, i) => {
      const boss = i === 2 ? BOSS[state.boss] : null;
      const current = i === state.roundIndex;
      const reward = rewardFor({ ...state, roundIndex: i });
      return h('div', { class: `round-card${current ? ' current' : ''}${boss ? ' boss' : ''}` },
        h('h3', {}, boss ? boss.name : name),
        boss ? h('div', { class: 'boss-art big', html: artImg(`bosses/${boss.id}`) }) : null,
        h('div', { class: 'small' }, boss ? boss.text : 'No special rule'),
        h('div', { class: 'target' }, 'Target ', h('b', {}, format(targetFor(state, i)))),
        h('div', { class: 'small' }, `Reward ${reward} `, coin()),
        current ? button('Play (Enter)', startRound, { class: 'primary' })
          : h('div', { class: 'small' }, i < state.roundIndex ? 'Cleared' : 'Coming up'));
    })));
}
const startRound = () => { selected = []; focus = null; doAction({ type: 'startRound' }, 'card'); };

function cashoutScreen() {
  return h('div', { class: 'center' },
    h('div', { class: 'panel cashout' },
      h('h2', {}, 'Round cleared'),
      h('div', { class: 'small' }, `${format(state.round.score)} of ${format(state.round.target)}`),
      state.cashout.lines.map((l) => h('div', { class: 'line' }, h('span', {}, l.label), money(l.tokens))),
      h('div', { class: 'line total' }, h('span', {}, 'Total'), money(state.cashout.total)),
      button('Collect (Enter)', collect, { class: 'primary' })));
}
const collect = () => { selected = []; doAction({ type: 'cashout' }); };

function shopScreen() {
  const s = state.shop;
  const freeReroll = !s.freeRerollUsed && state.jokers.some((j) => j.id === 'DUN-03');
  const offer = (o, i) => {
    if (!o) return h('div', { class: 'offer sold' }, 'Sold');
    const el = o.kind === 'joker' ? jokerEl(state, { id: o.id, edition: o.edition }, { price: o.price }) : itemEl(o);
    return h('div', { class: 'offer' }, el, button([o.kind === 'joker' ? `Buy joker ${o.price} ` : `Buy ${o.price} `, coin()], () => { motion.from(el); doAction({ type: 'buy', index: i }); }, { class: 'primary', disabled: state.tokens < o.price }));
  };
  return h('div', { class: 'shop' },
    h('div', { class: 'shop-row' }, h('h3', {}, 'Jokers and items'), h('div', { class: 'offers' }, s.cards.map(offer))),
    h('div', { class: 'shop-row' }, h('h3', {}, 'Packs'), h('div', { class: 'offers' }, s.packs.map((p, i) => (p
      ? h('div', { class: 'offer' }, packEl(p), button([`Open ${p.price} `, coin()], () => doAction({ type: 'buyPack', index: i }), { class: 'primary', disabled: state.tokens < p.price }))
      : h('div', { class: 'offer sold' }, 'Sold'))))),
    h('div', { class: 'shop-buttons' },
      button(freeReroll ? 'Reroll free' : [`Reroll ${s.rerollCost} `, coin()], () => doAction({ type: 'reroll' }, 'card'), { disabled: !freeReroll && state.tokens < s.rerollCost }),
      button('Next round (Enter)', nextRound, { class: 'primary' })));
}
const nextRound = () => { focus = null; doAction({ type: 'nextRound' }, 'card'); };

function packScreen() {
  const pack = state.pack;
  const names = { card: 'Card', code: 'Code', manual: 'Manual', joker: 'Joker' };
  const option = (o, i) => {
    if (!o) return h('div', { class: 'offer sold' }, 'Taken');
    let el;
    if (o.kind === 'card') el = cardEl({ id: `opt${i}`, ...o.card });
    else if (o.kind === 'joker') el = jokerEl(state, { id: o.id, edition: o.edition });
    else el = itemEl(o);
    return h('div', { class: 'offer' }, el,
      o.kind === 'cheat' ? h('div', { class: 'option-text' }, consumableDef(o).text) : null,
      button(o.kind === 'card' ? 'Add to deck' : o.kind === 'joker' ? 'Take' : 'Use', () => {
        if (busy) return;
        motion.from(el);
        if (send({ type: 'pickPack', index: i, cards: selected })) { selected = []; audio.sfx('cable'); render(); }
      }, { class: 'primary' }));
  };
  return h('div', { class: 'center pack-screen' },
    h('h2', {}, `${names[pack.type]} pack: choose ${pack.picks}`),
    h('div', { class: 'offers' }, pack.options.map(option)),
    pack.hand.length ? h('div', { class: 'pack-hand' }, h('div', { class: 'small' }, 'Select target cards from this hand, then press Use'),
      h('div', { class: 'row' }, pack.hand.map((id) => {
        const el = cardEl(state.cards[id], { selected: selected.includes(id) });
        el.addEventListener('click', () => toggle(id));
        return el;
      }))) : null,
    button('Skip', () => { selected = []; doAction({ type: 'skipPack' }, 'card'); }, { class: 'skip' }));
}

function endScreen(won) {
  return h('div', { class: 'center' },
    h('div', { class: 'panel cashout' },
      h('h2', {}, won ? 'You beat The Landlord' : 'Game over'),
      h('div', {}, won ? 'The arcade is yours until morning.'
        : `Stage ${state.stage}: ${format(state.round.score)} of ${format(state.round.target)}`),
      h('div', { class: 'small' }, `Seed ${state.seed}`),
      button('New run', () => newRun(), { class: 'primary' }),
      button('Title screen', () => { state = null; render(); })));
}

function titleScreen() {
  const saved = deserialize(stored(SAVE_KEY) || '');
  const resumable = saved && !['lost', 'victory'].includes(saved.phase);
  const seed = h('input', { id: 'seed', placeholder: 'Seed (optional)', maxlength: 24, 'aria-label': 'Seed' });
  return h('div', { class: 'title' },
    h('h1', {}, 'LAST CREDIT'),
    h('p', {}, 'The arcade closed hours ago. The cabinets did not.'),
    resumable ? button('Continue', () => { state = saved; selected = []; render(); }, { class: 'primary' }) : null,
    h('div', { class: 'seed-row' }, seed, button('New run', () => newRun(seed.value.trim()), { class: resumable ? '' : 'primary' })),
    h('div', { class: 'seed-row' },
      button('Import save', () => { menu = 'import'; render(); }),
      button('Settings', () => { menu = 'menu'; render(); }),
      button('Fullscreen (F)', fullscreen)));
}

// ---------------- Overlays ----------------
function slider(label, key) {
  return h('label', { class: 'line' }, h('span', {}, label), h('input', {
    type: 'range', min: 0, max: 1, step: 0.05, value: settings[key],
    oninput: (e) => { settings[key] = Number(e.target.value); saveSettings(); },
  }));
}
function check(label, key) {
  const box = h('input', { type: 'checkbox', onchange: (e) => { settings[key] = e.target.checked; saveSettings(); } });
  box.checked = settings[key];
  return h('label', { class: 'line' }, h('span', {}, label), box);
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => toast('Fullscreen is blocked'));
}

function overlay() {
  const close = () => { menu = null; render(); };
  let body;
  if (menu === 'info') {
    const counts = {};
    for (const c of Object.values(state.cards)) counts[c.suit] = (counts[c.suit] || 0) + 1;
    body = [
      h('h2', {}, 'Run info'),
      h('table', {}, h('tr', {}, ['Hand', 'Level', 'Points', 'Mult', 'Played'].map((t) => h('th', {}, t))),
        HAND_KEYS.filter((k) => !HANDS[k].hidden || state.handsPlayed[k]).map((k) => {
          const lv = state.levels[k];
          return h('tr', {}, [HANDS[k].name, lv, HANDS[k].points + HANDS[k].up[0] * (lv - 1), HANDS[k].mult + HANDS[k].up[1] * (lv - 1), state.handsPlayed[k] || 0].map((t) => h('td', {}, t)));
        })),
      h('div', {}, `Deck: ${Object.keys(state.cards).length} cards · Spades ${counts.S || 0} · Hearts ${counts.H || 0} · Clubs ${counts.C || 0} · Diamonds ${counts.D || 0}`),
      h('div', { class: 'small' }, `Seed ${state.seed}`),
    ];
  } else if (menu === 'export' || menu === 'import') {
    const text = h('textarea', { rows: 8, 'aria-label': 'Save text' });
    if (menu === 'export') text.value = serialize(state);
    body = [
      h('h2', {}, menu === 'export' ? 'Export save' : 'Import save'),
      h('div', { class: 'small' }, menu === 'export' ? 'Copy this text and keep it somewhere safe.' : 'Paste a save here.'),
      text,
      menu === 'export'
        ? button('Copy', () => { text.select(); navigator.clipboard?.writeText(text.value).then(() => toast('Copied'), () => toast('Press Ctrl+C')); })
        : button('Load', () => {
          const loaded = deserialize(text.value.trim());
          if (!loaded) { toast('That is not a Last Credit save'); return; }
          state = loaded; selected = []; menu = null; save(); render();
        }, { class: 'primary' }),
    ];
  } else {
    body = [
      h('h2', {}, 'Menu'),
      slider('Sound effects', 'sfx'),
      slider('Music', 'music'),
      h('div', { class: 'line' }, h('span', {}, 'Scoring speed'), h('span', {}, [1, 2, 4].map((v) => button(`x${v}`, () => { settings.speed = v; saveSettings(); render(); }, { class: settings.speed === v ? 'on' : '' })))),
      check('CRT screen frame', 'crt'),
      check('Reduced motion', 'reducedMotion'),
      check('Four-colour suits', 'fourColour'),
      h('div', { class: 'seed-row' },
        button('Fullscreen (F)', fullscreen),
        state ? button('Export save', () => { menu = 'export'; render(); }) : null,
        button('Import save', () => { menu = 'import'; render(); }),
        state ? button('Title screen', () => { state = null; menu = null; render(); }) : null),
    ];
  }
  return h('div', { class: 'overlay', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'panel dialog' }, body, button('Close (Esc)', close)));
}

// ---------------- Render ----------------
function render() {
  hideTip();
  const before = motion.snapshot();
  if (focus && state && ![...state.jokers, ...state.consumables].some((x) => x.uid === focus.uid)) focus = null;
  const parts = [];
  if (!state) parts.push(titleScreen());
  else {
    const phase = state.phase;
    const main = h('main', {}, h('div', { class: 'top' }, jokerRow(), consumableRow()));
    if (phase === 'play') main.append(...playArea());
    else if (phase === 'select') main.append(selectScreen());
    else if (phase === 'won') main.append(cashoutScreen());
    else if (phase === 'shop') main.append(shopScreen());
    else if (phase === 'pack') main.append(packScreen());
    else main.append(endScreen(phase === 'victory'));
    parts.push(sidebar(), main);
  }
  if (menu) parts.push(overlay());
  screen.replaceChildren(...parts);
  // After the background is set, so positions are final.
  queueMicrotask(() => motion.play(before, state));
  stage.dataset.bg = !state ? 'title' : ['shop', 'pack'].includes(state.phase) ? 'shop' : 'play';
  document.body.dataset.bg = stage.dataset.bg;
  const boss = state?.phase === 'play' && state.round.boss;
  audio.setMusic(boss ? 'boss' : state && ['shop', 'pack'].includes(state.phase) ? 'shop' : 'play');
}

function onKey(e) {
  if (e.target.matches('input, textarea')) {
    if (e.key === 'Escape') { menu = null; render(); }
    return;
  }
  if (e.key === 'f' || e.key === 'F') { fullscreen(); return; }
  if (busy) return; // no redraws while a hand is scoring
  if (e.key === 'Escape') { menu = menu ? null : 'menu'; focus = null; render(); return; }
  if (DEBUG && e.key === '`') { debugPanel(stage, state, () => { save(); render(); }); return; }
  if (menu || !state || e.repeat) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    if (state.phase === 'play' && selected.length) playSelected();
    else if (state.phase === 'select') startRound();
    else if (state.phase === 'won') collect();
    else if (state.phase === 'shop') nextRound();
    return;
  }
  if (state.phase !== 'play') return;
  if (/^[0-9]$/.test(e.key)) {
    const id = state.round.hand[e.key === '0' ? 9 : Number(e.key) - 1];
    if (id !== undefined) toggle(id);
  } else if (e.key === 'd' || e.key === 'D') discardSelected();
  else if (e.key === 's' || e.key === 'S') doAction({ type: 'sort', by: state.sort === 'rank' ? 'suit' : 'rank' }, 'card');
}

function fit() {
  scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function start() {
  stage.append(screen, toastBox, h('div', { class: 'crt-layer' }));
  document.body.append(stage);
  motion.initMotion(stage, screen, () => scale, () => settings.speed, () => settings.reducedMotion);
  initTooltip(stage, () => scale);
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', () => audio.unlock());
  window.addEventListener('keydown', () => audio.unlock());
  setArtVars();
  saveSettings();
  fit();
  render();
}

start();
