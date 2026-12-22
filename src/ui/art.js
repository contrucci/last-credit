// All artwork is generated (tools/art). Code only places it.
/* global ART */
export const artImg = (key, cls = '') => (ART[key] ? `<img class="${cls}" src="${ART[key]}" alt="" draggable="false">` : '');
export const suitIcon = (suit, cls = '') => `<i class="suit ${cls} suit-${suit}" aria-hidden="true"></i>`;
export const icon = (name, label) => `<i class="icon icon-${name}"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}></i>`;

// Each image becomes one CSS variable (--ui-panel, --faces-gold...), so redraws never repeat the data.
export function setArtVars() {
  for (const [key, data] of Object.entries(ART)) {
    if (/^(jokers|items|bosses|packs)\//.test(key)) continue;
    const bytes = Uint8Array.from(atob(data.slice(data.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    document.documentElement.style.setProperty(`--${key.replace('/', '-')}`, `url("${url}")`);
  }
}
