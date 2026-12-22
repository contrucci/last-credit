// All sound is synthesised with Web Audio.
let ctx = null;
let sfxGain = null;
let musicGain = null;
let timer = null;
let step = 0;
let nextTime = 0;
let variant = 'play';
const volume = { sfx: 0.6, music: 0.35 };

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  sfxGain = ctx.createGain();
  musicGain = ctx.createGain();
  sfxGain.connect(ctx.destination);
  musicGain.connect(ctx.destination);
  setVolume('sfx', volume.sfx);
  setVolume('music', volume.music);
  nextTime = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 60);
}

export function setVolume(kind, value) {
  volume[kind] = value;
  if (!ctx) return;
  (kind === 'sfx' ? sfxGain : musicGain).gain.value = value * (kind === 'sfx' ? 0.5 : 0.25);
}
export const setMusic = (name) => { variant = name; };

function tone(freq, at, length, type, out, level = 1, slide = 0) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

const note = (semi) => 110 * 2 ** (semi / 12);
const SONGS = {
  play: { tempo: 0.19, bass: [0, 0, 12, 0, -4, -4, 8, -4, -7, -7, 5, -7, -2, -2, 10, -2], lead: [24, null, 27, null, 31, null, 27, null, 20, null, 24, null, 22, null, 26, 29] },
  shop: { tempo: 0.23, bass: [3, null, 10, null, 8, null, 15, null, 5, null, 12, null, 10, null, 17, null], lead: [27, 31, 34, null, 32, null, 27, null, 29, 32, 36, null, 34, null, 29, null] },
  boss: { tempo: 0.15, bass: [0, 0, 1, 0, 0, 0, 6, 5, 0, 0, 1, 0, -2, -2, -1, -1], lead: [24, null, null, 25, null, null, 30, null, 24, null, null, 25, null, 23, null, null] },
};

function schedule() {
  const song = SONGS[variant] || SONGS.play;
  while (nextTime < ctx.currentTime + 0.25) {
    const i = step % 16;
    if (song.bass[i] != null) tone(note(song.bass[i]), nextTime, song.tempo * 0.9, 'triangle', musicGain, 0.9);
    if (song.lead[i] != null && step % 64 >= 16) tone(note(song.lead[i]), nextTime, song.tempo * 1.4, 'square', musicGain, 0.18);
    if (i % 4 === 2) tone(4200, nextTime, 0.03, 'square', musicGain, 0.07);
    step++;
    nextTime = Math.max(nextTime + song.tempo, ctx.currentTime);
  }
}

export function sfx(name, pitch = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'card') tone(330, t, 0.07, 'square', sfxGain, 0.35, 1.6);
  else if (name === 'tick') tone(note(24 + Math.min(pitch, 36)), t, 0.11, 'square', sfxGain, 0.45);
  else if (name === 'coin') { tone(988, t, 0.08, 'square', sfxGain, 0.4); tone(1319, t + 0.07, 0.2, 'square', sfxGain, 0.4); }
  else if (name === 'cable') { tone(180, t, 0.25, 'sawtooth', sfxGain, 0.4, 3); tone(720, t + 0.05, 0.2, 'sine', sfxGain, 0.3); }
  else if (name === 'win') [0, 4, 7, 12].forEach((n, i) => tone(note(24 + n), t + i * 0.1, 0.22, 'square', sfxGain, 0.4));
  else if (name === 'lose') [12, 8, 5, 0].forEach((n, i) => tone(note(12 + n), t + i * 0.16, 0.3, 'sawtooth', sfxGain, 0.35));
  else if (name === 'deny') tone(110, t, 0.16, 'sawtooth', sfxGain, 0.4);
}
