// Sonidos sintetizados con Web Audio: papel y 8 bits, muy bajitos.

const KEY = 'pense-en-ti:muted';
let ctx = null;
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch { /* sin almacenamiento */ }

function audio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (muted || !AC) return null;
  ctx ??= new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Los móviles solo permiten audio después de un toque.
window.addEventListener('pointerdown', () => audio(), { once: true });

function tone(freq, start, length, type = 'square', volume = 0.04) {
  const c = ctx;
  const osc = c.createOscillator();
  const gain = c.createGain();
  const at = c.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(c.destination);
  osc.start(at);
  osc.stop(at + length);
}

function rustle(start, length, freq, volume) {
  const c = ctx;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const src = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(c.currentTime + start);
}

const SOUNDS = {
  key: () => { rustle(0, 0.05, 700, 0.35); tone(160, 0, 0.06, 'triangle', 0.09); },
  paper: () => { rustle(0, 0.16, 2600, 0.22); rustle(0.11, 0.09, 1200, 0.3); tone(523, 0.18, 0.08); tone(784, 0.25, 0.12); },
  heart: () => { tone(659, 0, 0.07); tone(988, 0.07, 0.12); },
  stamp: () => { rustle(0, 0.08, 500, 0.5); tone(120, 0, 0.1, 'triangle', 0.12); tone(880, 0.1, 0.1); },
  secret: () => [784, 988, 1175, 1568, 1175, 1976].forEach((f, i) => tone(f, i * 0.11, 0.24, 'triangle', 0.06)),
  arrive: () => { rustle(0, 0.12, 2200, 0.14); tone(587, 0.06, 0.14, 'triangle', 0.05); tone(880, 0.18, 0.22, 'triangle', 0.045); },
  pet: () => { tone(392, 0, 0.18, 'sine', 0.035); tone(523, 0.14, 0.3, 'sine', 0.03); },
  blip: () => tone(440, 0, 0.05, 'square', 0.025),
};

export function play(name) {
  const c = audio();
  // si el contexto sigue bloqueado, no se encolan sonidos para más tarde
  if (c && (c.state === 'running' || navigator.userActivation?.isActive)) SOUNDS[name]?.();
}

export const isMuted = () => muted;

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* sin almacenamiento */ }
  return muted;
}
