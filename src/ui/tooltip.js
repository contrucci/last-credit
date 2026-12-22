import { h } from './dom.js';

let box = null;
let stage = null;
let scaleOf = () => 1;

export function initTooltip(root, getScale) {
  stage = root;
  scaleOf = getScale;
  box = h('div', { id: 'tooltip', role: 'tooltip' });
  box.hidden = true;
  stage.append(box);
}

export const hideTip = () => { if (box) box.hidden = true; };

// Keeps the tooltip inside the stage whatever it is attached to.
export function tip(el, content) {
  el.addEventListener('pointerenter', (event) => {
    if (event.buttons) return;
    box.replaceChildren(...content().filter(Boolean));
    box.hidden = false;
    const s = scaleOf();
    const root = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const W = root.width / s;
    const H = root.height / s;
    let x = (r.left - root.left) / s + r.width / s / 2 - box.offsetWidth / 2;
    let y = (r.top - root.top) / s - box.offsetHeight - 10;
    if (y < 8) y = (r.bottom - root.top) / s + 10;
    x = Math.max(8, Math.min(W - box.offsetWidth - 8, x));
    y = Math.max(8, Math.min(H - box.offsetHeight - 8, y));
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
  });
  el.addEventListener('pointerleave', hideTip);
  el.addEventListener('pointerdown', hideTip);
  return el;
}
