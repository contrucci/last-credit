// Test tools. Only in the dev build (dist/dev.html): press ` to open.
import { h, button } from './dom.js';
import { JOKERS } from '../data/jokers.js';
import { BOSSES } from '../data/bosses.js';
import { CHEATS } from '../data/consumables.js';
import { makeGame } from '../engine/game.js';
import { markDisabled } from '../engine/scoring.js';

export function debugPanel(stage, state, changed) {
  const open = stage.querySelector('#debug');
  if (open) { open.remove(); return; }
  if (!state) return;
  const select = (items) => h('select', {}, items.map(([v, t]) => h('option', { value: v }, t)));
  const joker = select(JOKERS.map((j) => [j.id, `${j.id} ${j.name}`]));
  const cheat = select(Object.entries(CHEATS).map(([id, c]) => [id, c.name]));
  const boss = select(BOSSES.map((b) => [b.id, b.name]));
  const done = () => { if (state.round) markDisabled(makeGame(state)); changed(); };
  stage.append(h('div', { id: 'debug', class: 'panel' },
    h('b', {}, 'Debug'),
    joker, button('Grant joker', () => { makeGame(state).addJoker(joker.value); done(); }),
    cheat, button('Grant code', () => { makeGame(state).addConsumable({ kind: 'cheat', id: cheat.value }); done(); }),
    boss, button('Set stage boss', () => { state.boss = boss.value; done(); }),
    button('+50 Tokens', () => { state.tokens += 50; done(); }),
    button('Target 1', () => { if (state.round) state.round.target = 1; done(); }),
    button('Next stage', () => { state.stage = Math.min(8, state.stage + 1); if (state.stage === 8) state.boss = 'landlord'; done(); })));
}
