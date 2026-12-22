// Movement between redraws. render() rebuilds the screen, so we note where everything was,
// then animate the new elements from there. Nothing here blocks input, and it all uses
// the generated art: ghosts are copies of the cards, sparks and coins are the icons.

let stage = null;
let screen = null;
let layer = null;
let scaleOf = () => 1;
let speedOf = () => 1;
let calm = () => false;
let scene = '';
let tokens = null;
let origin = null; // where the next new joker, item or coin comes from

export function initMotion(root, content, getScale, getSpeed, isCalm) {
  stage = root;
  screen = content;
  scaleOf = getScale;
  speedOf = getSpeed;
  calm = isCalm;
  layer = document.createElement('div');
  layer.id = 'fx';
  stage.append(layer);
}

const ms = (n) => n / speedOf();
const BACK = 'cubic-bezier(.2,1.4,.4,1)';
const OUT = 'cubic-bezier(.2,.8,.3,1)';

// A rectangle in stage pixels.
export function box(el) {
  const root = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const s = scaleOf();
  return { x: (r.left - root.left) / s, y: (r.top - root.top) / s, w: r.width / s, h: r.height / s };
}
export const from = (el) => { if (el) origin = box(el); };

const keyOf = (el) => {
  if (el.dataset.card !== undefined) return el.dataset.card.startsWith('opt') ? null : `c${el.dataset.card}`;
  return el.dataset.uid ? `u${el.dataset.uid}` : null;
};

export function snapshot() {
  const seen = new Map();
  for (const el of screen.querySelectorAll('[data-card], [data-uid]')) {
    const key = keyOf(el);
    if (key) seen.set(key, { rect: box(el), el, zone: el.closest('#hand') ? 'hand' : el.closest('#played') ? 'played' : 'other' });
  }
  return seen;
}

// A copy of an element that can fly anywhere above the screen.
function ghost(el, rect) {
  const copy = el.cloneNode(true);
  copy.classList.add('ghost');
  copy.classList.remove('selected', 'dragging', 'pop');
  copy.removeAttribute('data-card');
  copy.removeAttribute('data-uid');
  copy.style.cssText += `;position:absolute;left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;margin:0;transform:none`;
  layer.append(copy);
  return copy;
}
const fly = (el, frames, options) => {
  const a = el.animate(frames, { fill: 'both', ...options });
  a.onfinish = () => el.remove();
  return a;
};

function deal(el, order, pile) {
  const to = box(el);
  const delay = ms(70 * order);
  const travel = ms(300);
  const back = document.createElement('div');
  back.className = 'card back ghost';
  back.style.cssText = `position:absolute;left:${to.x}px;top:${to.y}px;width:${to.w}px;height:${to.h}px`;
  layer.append(back);
  const dx = pile.x - to.x;
  const dy = pile.y - to.y;
  fly(back, [
    { transform: `translate(${dx}px, ${dy}px) rotate(14deg)`, opacity: 1 },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) rotate(-8deg)`, opacity: 1, offset: 0.55 },
    { transform: 'translate(0, 0) scale(1, 1)', opacity: 1, offset: 0.92 },
    { transform: 'scale(0.04, 1.06)', opacity: 1 },
  ], { duration: travel, delay, easing: 'ease-in-out' });
  // The face flips into view as the back turns edge-on.
  el.animate([
    { transform: 'scale(0.04, 1.06)', opacity: 1 },
    { transform: 'scale(1.06, 0.97)', opacity: 1, offset: 0.7 },
    { transform: 'scale(1, 1)', opacity: 1 },
  ], { duration: ms(170), delay: delay + travel, easing: 'ease-out', fill: 'backwards' });
  el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + travel });
}

function glide(el, was, order) {
  const now = box(el);
  const dx = was.x - now.x;
  const dy = was.y - now.y;
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
  const far = Math.hypot(dx, dy) > 120;
  el.animate([
    { transform: `translate(${dx}px, ${dy}px)${far ? ' rotate(-10deg)' : ''}` },
    { transform: 'translate(0, 0)' },
  ], { duration: ms(far ? 320 : 180), delay: far ? ms(60 * order) : 0, easing: far ? BACK : OUT, fill: 'backwards' });
}

// A new joker or item: from the shop shelf if we know it, else dropped in.
function arrive(el) {
  const to = box(el);
  if (origin) {
    el.animate([
      { transform: `translate(${origin.x - to.x}px, ${origin.y - to.y}px) scale(1.1)` },
      { transform: `translate(${(origin.x - to.x) / 2}px, ${(origin.y - to.y) / 2 - 60}px) scale(1.25) rotate(8deg)`, offset: 0.5 },
      { transform: 'translate(0, 0) scale(1)' },
    ], { duration: ms(420), easing: 'ease-in-out' });
  } else {
    el.animate([{ transform: 'translateY(-80px) scale(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms(350), easing: BACK });
  }
  setTimeout(() => sparks(to.x + to.w / 2, to.y + to.h / 2, 8), ms(380));
}

export function sparks(x, y, count = 10, kind = 'spark') {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.className = `fx-${kind}`;
    p.style.cssText = `left:${x}px;top:${y}px`;
    layer.append(p);
    const angle = (Math.PI * 2 * i) / count + Math.random();
    const reach = 40 + Math.random() * 90;
    fly(p, [
      { transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * reach}px), calc(-50% + ${Math.sin(angle) * reach}px)) scale(1) rotate(200deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * reach * 1.2}px), calc(-50% + ${Math.sin(angle) * reach * 1.2 + 40}px)) scale(.2) rotate(300deg)`, opacity: 0 },
    ], { duration: ms(600 + Math.random() * 250), easing: OUT });
  }
}

function coins(to, amount, start) {
  const count = Math.min(14, Math.max(3, amount));
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i');
    c.className = 'fx-coin';
    const x = start.x + start.w / 2 + (Math.random() - 0.5) * 60;
    const y = start.y + start.h / 2 + (Math.random() - 0.5) * 30;
    c.style.cssText = `left:${x}px;top:${y}px`;
    layer.append(c);
    const dx = to.x + to.w / 2 - x;
    const dy = to.y + to.h / 2 - y;
    fly(c, [
      { transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.3}px), calc(-50% + ${dy * 0.3 - 90}px)) scale(1.3) rotateY(540deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.8) rotateY(1080deg)`, opacity: 1 },
    ], { duration: ms(620), delay: ms(45 * i), easing: 'ease-in' });
  }
}

export function countUp(el, start, end, format, duration = 500) {
  const began = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - began) / ms(duration));
    el.textContent = format(k === 1 ? end : Math.round(start + (end - start) * k));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function shake(strength = 8) {
  if (calm()) return;
  const frames = Array.from({ length: 8 }, (_, i) => ({
    transform: i === 7 ? 'none' : `translate(${(Math.random() - 0.5) * strength * 2}px, ${(Math.random() - 0.5) * strength}px)`,
  }));
  screen.animate(frames, { duration: ms(320) });
}

// Pieces of a new screen arrive one after another.
const ENTRANCES = [
  ['.title > *', [{ transform: 'translateY(-60px) scale(1.15)', opacity: 0 }, { transform: 'none', opacity: 1 }], 120],
  ['.round-card', [{ translate: '0 140px', rotate: '-6deg', opacity: 0 }, { translate: '0 0', rotate: '0deg' }], 90],
  ['.shop-row', [{ translate: '-70px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], 80],
  ['.shop .offer', [{ transform: 'translateY(-90px) rotate(8deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 90],
  ['.pack-screen .offer', [{ transform: 'translateY(120px) rotateY(180deg) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 110],
  ['.cashout > *', [{ transform: 'translateX(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 140],
];

function enter() {
  for (const [selector, frames, stagger] of ENTRANCES) {
    screen.querySelectorAll(selector).forEach((el, i) => {
      el.animate(frames, { duration: ms(380), delay: ms(stagger * i), easing: BACK, fill: 'backwards' });
    });
  }
  if (screen.querySelector('.pack-screen')) sparks(814, 330, 18);
}

// Call after every redraw with what snapshot() saw before it.
export function play(before, state) {
  const nextScene = !state ? 'title' : [state.phase, state.stage, state.roundIndex, state.shop?.rerollCost, state.shop?.freeRerollUsed].join();
  const changed = nextScene !== scene;
  scene = nextScene;
  const had = tokens;
  tokens = state ? state.tokens : null;
  if (calm()) { origin = null; return; }

  if (changed) enter();
  if (!state) { origin = null; return; }

  const pileEl = screen.querySelector('.pile .card');
  const after = snapshot();
  let dealt = 0;
  let moved = 0;
  for (const [key, now] of after) {
    const was = before.get(key);
    if (was) glide(now.el, was.rect, now.zone === was.zone ? 0 : moved++);
    else if (key[0] === 'c' && now.zone === 'hand' && pileEl) deal(now.el, dealt++, box(pileEl));
    else if (key[0] === 'u' && had !== null) arrive(now.el);
  }
  if (dealt && pileEl) pileEl.animate([{ scale: 1 }, { scale: 0.9 }, { scale: 1 }], { duration: ms(140), iterations: Math.min(dealt, 8) });

  // Cards that left: discards drop away, played cards sweep off.
  let gone = 0;
  for (const [key, was] of before) {
    if (after.has(key)) continue;
    if (key[0] === 'c' && was.zone !== 'other') {
      const played = was.zone === 'played';
      fly(ghost(was.el, was.rect), [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${played ? 500 : 180}px, ${played ? -40 : 260}px) rotate(${played ? 35 : 60}deg) scale(.7)`, opacity: 0 },
      ], { duration: ms(380), delay: ms(45 * gone++), easing: 'ease-in' });
    } else if (key[0] === 'u') {
      fly(ghost(was.el, was.rect), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40px) rotate(20deg) scale(.1)', opacity: 0 }], { duration: ms(350), easing: 'ease-in' });
      sparks(was.rect.x + was.rect.w / 2, was.rect.y + was.rect.h / 2, 10);
    }
  }

  const counter = screen.querySelector('#tokens');
  if (counter && had !== null && tokens !== had) {
    if (tokens > had) {
      coins(box(counter), tokens - had, origin || { x: 780, y: 420, w: 0, h: 0 });
      countUp(counter, had, tokens, String, 900);
    }
    counter.animate([{ scale: 1 }, { scale: 1.45 }, { scale: 1 }], { duration: ms(300), delay: tokens > had ? ms(600) : 0 });
  }
  origin = null;
}
