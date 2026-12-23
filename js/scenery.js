// Fondos del diorama: cielo según momento y clima, habitación, exterior y baño.
// weather = { phase: 'amanecer'|'dia'|'atardecer'|'noche', sky: 'despejado'|'nublado'|'lluvia' }

import { W, H, noise } from './pixel.js';

const SKIES = {
  amanecer:  ['#9c9cc0', '#c6a6bd', '#e9b0b0', '#f6c4ac', '#fbdcb0', '#fdebc4'],
  dia:       ['#7fb4cc', '#93c1d2', '#abced6', '#c3dbd8', '#dbe6d6', '#eeebd2'],
  atardecer: ['#72638c', '#9d6c8a', '#c8767a', '#e48f68', '#f1b062', '#f6cf7c'],
  noche:     ['#191d38', '#202544', '#282e50', '#31395c', '#3c4668', '#485372'],
};
const OVERCAST = {
  amanecer:  ['#878593', '#9a929b', '#ada0a2', '#bdaea8', '#c9bbae', '#d2c6b6'],
  dia:       ['#7d909a', '#8d9da4', '#9dabae', '#adb8b7', '#bcc4bf', '#c9cec5'],
  atardecer: ['#5e596b', '#716576', '#86717a', '#9a7e7c', '#ab8d80', '#bb9d86'],
  noche:     ['#181c2c', '#1e2335', '#252b3e', '#2d3447', '#363e51', '#40485b'],
};
const CLOUDS = { amanecer: '#f9dcd6', dia: '#f6f1e2', atardecer: '#eda693', noche: '#4a5474' };

const clip = (g, x, y, w, h, draw) => {
  g.ctx.save();
  g.ctx.beginPath();
  g.ctx.rect(x, y, w, h);
  g.ctx.clip();
  draw();
  g.ctx.restore();
};

function twinkle(g, x, y, bright) {
  g.rect(x, y, 1, 1, bright ? '#fff6d6' : '#9198b3');
  if (bright) {
    g.rect(x - 1, y, 1, 1, '#b9b8ae');
    g.rect(x + 1, y, 1, 1, '#b9b8ae');
    g.rect(x, y - 1, 1, 1, '#b9b8ae');
    g.rect(x, y + 1, 1, 1, '#b9b8ae');
  }
}

function constellation(g, x, y, points) {
  points.forEach(([px, py], i) => {
    if (i) {
      const [ax, ay] = points[i - 1];
      for (let k = 0.2; k < 0.9; k += 0.2) g.rect(x + ax + (px - ax) * k, y + ay + (py - ay) * k, 1, 1, 'rgba(190,200,230,.35)');
    }
    g.rect(x + px, y + py, 2, 2, '#e8e6d0');
  });
}

export function shootingStar(g, x, y, progress) {
  const sx = x - progress * 5;
  const sy = y + progress * 2;
  for (let i = 1; i < 16; i++) g.rect(sx + i * 2, sy - i * 0.8, 2, 1, `rgba(251,234,168,${1 - i / 16})`);
  g.rect(sx - 1, sy, 3, 1, '#fffaf0');
  g.rect(sx, sy - 1, 1, 3, '#fffaf0');
}

/** Cielo dentro del rectángulo dado. */
export function sky(g, x, y, w, h, { phase, sky: state }, t) {
  const grey = state !== 'despejado';
  const bands = (grey ? OVERCAST : SKIES)[phase];
  const bh = Math.ceil(h / bands.length);

  clip(g, x, y, w, h, () => {
    bands.forEach((color, i) => {
      g.rect(x, y + i * bh, w, bh, color);
      if (i > 0) {
        for (let px = x; px < x + w; px += 2) g.rect(px, y + i * bh - 1, 1, 1, color);      // tramado
        for (let px = x + 1; px < x + w; px += 4) g.rect(px, y + i * bh - 2, 1, 1, color);
      }
    });

    if (phase === 'noche' && !grey) {
      for (let i = 0; i < w * h * 0.006; i++) {
        twinkle(g, x + 2 + Math.floor(noise(i) * (w - 4)), y + 2 + Math.floor(noise(i + 50) * h * 0.7),
          (Math.floor(t / 4) + i * 7) % 13 < 2);
      }
      constellation(g, x + 8, y + 7, [[0, 9], [8, 4], [15, 8], [24, 2], [29, 12]]);
      if (w > 100) constellation(g, x + Math.floor(w * 0.55), y + 24, [[0, 0], [7, 7], [17, 5], [20, 13]]);
      const mx = x + w - 20;
      g.oval(mx, y + 17, 9, 9, '#f4ead0');
      g.oval(mx - 3, y + 15, 2, 2, '#dcd0b2');
      g.oval(mx + 1, y + 21, 1, 1, '#dcd0b2');
      g.oval(mx + 5, y + 13, 8, 8, bands[1]);                            // menguante
      const p = t % 110;                                                  // estrella fugaz ocasional
      if (p < 14) shootingStar(g, x + w * 0.75, y + 8, p);
    } else if (!grey) {
      if (phase === 'dia') {
        g.oval(x + w - 22, y + 17, 10, 10, '#f7de8e');
        g.oval(x + w - 22, y + 17, 7, 7, '#fdeeb0');
      } else {
        const cx = x + Math.floor(w * (phase === 'atardecer' ? 0.74 : 0.26));
        const cy = y + Math.floor(h * (phase === 'atardecer' ? 0.6 : 0.56));
        g.oval(cx, cy, 14, 14, phase === 'atardecer' ? '#f9cd76' : '#fbd0a8');
        g.oval(cx, cy, 10, 10, phase === 'atardecer' ? '#fde39c' : '#fde6c0');
      }
    }

    const tint = state === 'lluvia' ? (phase === 'noche' ? '#3f475a' : '#66727d')
      : state === 'nublado' ? (phase === 'noche' ? '#434b63' : '#d5d6cd') : CLOUDS[phase];
    const clouds = grey
      ? [[0, 8, 1.3], [38, 20, 1], [76, 6, 1.5], [116, 24, 1.1], [160, 12, 1.4]]
      : [[0, 14, 1], [90, 30, 0.7], [150, 8, 0.85]];
    clouds.forEach(([offset, cy, s], i) => {
      const cx = x - 24 + ((offset + Math.floor(t / (6 + (i % 3) * 2))) % (w + 48));
      g.oval(cx, y + cy, Math.round(13 * s), Math.round(4 * s), tint);
      g.oval(cx - 4, y + cy - 3, Math.round(7 * s), Math.round(5 * s), tint);
      g.oval(cx + 6, y + cy - 2, Math.round(6 * s), Math.round(3 * s), tint);
    });
  });
}

/** Gotas pixeladas con salpicadura. */
export function rainDrops(g, x, y, w, h, t, count = 50) {
  for (let i = 0; i < count; i++) {
    const speed = 6 + Math.floor(noise(i + 9) * 3);
    const py = (Math.floor(noise(i + 3) * h) + t * speed) % h;
    const px = (Math.floor(noise(i) * w) - Math.floor(py / 4) + w * 2) % w;
    const len = Math.min(5, h - py);
    g.rect(x + px + 1, y + py, 1, Math.ceil(len / 2), '#dcebee');
    g.rect(x + px, y + py + 2, 1, Math.max(len - 2, 0), '#a9c5d0');
    if (py > h - 8) {
      g.rect(x + px - 1, y + h - 2, 1, 1, '#dcebee');
      g.rect(x + px + 2, y + h - 2, 1, 1, '#dcebee');
    }
  }
}

/** Habitación con ventana grande. */
export function room(g, weather, t) {
  const night = weather.phase === 'noche';
  g.rect(0, 0, W, H, '#cdb590');
  for (let y = 6; y < 108; y += 11) {
    for (let x = (y % 22 === 6 ? 4 : 11); x < W; x += 14) {
      g.rect(x, y, 2, 2, '#bea47c');
      g.rect(x, y + 2, 1, 1, '#d9c4a0');
    }
  }

  // ventana
  g.box(35, 6, 122, 88, '#5e3d29', 2);
  g.rect(38, 9, 116, 82, '#a8754d');
  sky(g, 40, 11, 112, 78, weather, t);
  const far = night ? '#232d46' : weather.phase === 'atardecer' ? '#80546c' : weather.phase === 'amanecer' ? '#a98894' : '#8ea98e';
  const near = night ? '#1c2438' : weather.phase === 'atardecer' ? '#66425a' : weather.phase === 'amanecer' ? '#8c7480' : '#77946f';
  clip(g, 40, 11, 112, 78, () => {
    g.oval(62, 94, 44, 20, far);
    g.oval(136, 98, 50, 24, far);
    g.oval(104, 100, 48, 18, near);
    [58, 63, 134].forEach((tx, i) => {                                   // pinos
      for (let k = 0; k < 8; k++) g.rect(tx - (k >> 1), 72 + k + (i % 2) * 3, (k >> 1) * 2 + 1, 1, near);
    });
  });
  if (night) [[50, 80], [57, 84], [120, 82], [142, 85]].forEach(([x, y]) => g.rect(x, y, 2, 2, '#f2c66b'));
  if (weather.sky === 'lluvia') rainDrops(g, 40, 11, 112, 78, t, 48);
  g.rect(95, 9, 3, 82, '#a8754d');
  g.rect(40, 49, 112, 3, '#a8754d');
  g.line(44, 30, 56, 15, 'rgba(255,248,225,.35)', 2);                     // reflejo del vidrio
  g.rect(32, 92, 128, 5, '#8a5a3b');
  g.rect(32, 92, 128, 1, '#b98a5e');
  g.rect(32, 97, 128, 2, '#54351f');

  // cortinas
  [[24, 1], [152, -1]].forEach(([x, dir]) => {
    g.rect(x, 5, 16, 80, '#b96b5b');
    for (let i = 3; i < 16; i += 5) g.rect(x + i, 7, 2, 78, '#9f5348');
    g.rect(x + 1, 7, 1, 76, '#cf8672');
    g.rect(x + (dir > 0 ? 0 : 5), 83, 11, 9, '#b96b5b');
    g.rect(x + (dir > 0 ? 0 : 5), 80, 11, 4, '#e5c98b');
  });
  g.rect(20, 3, 152, 3, '#54351f');

  // estante con libros y foto
  g.rect(1, 44, 22, 3, '#6d4830');
  [['#8ba07a', 3, 15], ['#c96f55', 7, 12], ['#e5c98b', 11, 16], ['#6f98a8', 15, 11]].forEach(([c, x, h]) => {
    g.rect(x, 44 - h, 4, h, c);
    g.rect(x, 46 - h, 4, 1, '#f4e8cc');
  });
  g.rect(6, 56, 14, 16, '#54351f');
  g.rect(8, 58, 10, 12, '#f4e8cc');
  g.map(10, 61, ['.x.x.', 'xxxxx', '.xxx.', '..x..'], { x: '#b9544a' });

  // suelo
  g.rect(0, 108, W, 36, '#a97e56');
  g.rect(0, 108, W, 2, '#6d4830');
  for (let y = 117; y < H; y += 9) g.rect(0, y, W, 1, '#906646');
  for (let i = 0; i < 18; i++) g.rect(Math.floor(noise(i + 20) * W), 110 + (i % 4) * 9, 1, 7, '#906646');
  g.oval(82, 133, 52, 9, '#7f9470');
  g.oval(82, 133, 46, 7, '#9cae86');
  for (let x = 42; x < 124; x += 8) g.rect(x, 132, 4, 2, '#b4c29c');

  // lámpara de pie
  g.rect(179, 62, 2, 52, '#4a362b');
  g.rect(172, 112, 16, 3, '#4a362b');
  g.box(169, 47, 22, 16, night ? '#f7d488' : '#d9a86a', 4);
  g.rect(169, 61, 22, 2, '#8a5a3b');
}

/** Oscurece la habitación de noche y enciende la lámpara. */
export function roomLight(g, weather) {
  if (weather.phase !== 'noche') return;
  const c = g.ctx;
  c.save();
  c.fillStyle = 'rgba(30, 28, 58, .32)';
  c.fillRect(0, 0, W, 11);
  c.fillRect(0, 11, 40, 78);
  c.fillRect(152, 11, 40, 78);
  c.fillRect(0, 89, W, 55);
  c.globalCompositeOperation = 'screen';
  [[38, 'rgba(255,180,80,.10)'], [27, 'rgba(255,190,90,.12)'], [17, 'rgba(255,205,110,.17)']].forEach(([r, color]) =>
    g.oval(180, 58, r, r, color));
  c.restore();
}

/** Prado con colinas. */
export function outdoor(g, weather, t) {
  const { phase } = weather;
  sky(g, 0, 0, W, 112, weather, t);
  const [hill, grass, blade] = {
    amanecer: ['#a9929a', '#98a679', '#768a5e'],
    dia: ['#94b394', '#9fb471', '#7c9556'],
    atardecer: ['#865d6c', '#90784f', '#6e5b40'],
    noche: ['#28324c', '#3b5048', '#2d3f3a'],
  }[phase];
  g.oval(38, 118, 70, 32, hill);
  g.oval(164, 122, 64, 36, hill);
  g.rect(0, 114, W, 30, grass);
  g.oval(96, 118, 108, 6, grass);
  for (let i = 0; i < 80; i++) {
    const x = Math.floor(noise(i) * W);
    const y = 116 + Math.floor(noise(i + 80) * 27);
    g.rect(x, y, 1, 3, blade);
    g.rect(x + 2, y + 1, 1, 2, blade);
    if (i % 9 === 0) {
      g.rect(x, y - 1, 2, 2, phase === 'noche' ? '#908aac' : i % 2 ? '#f3df93' : '#ecc3ba');
    }
  }
  if (weather.sky === 'lluvia') rainDrops(g, 0, 0, W, H, t, 90);
}

/** Baño con azulejos y una ventanita. */
export function bathroom(g, weather, t) {
  g.rect(0, 0, W, H, '#b9cfc9');
  for (let x = 0; x < W; x += 16) g.rect(x, 0, 1, 110, '#d7e3db');
  for (let y = 0; y < 110; y += 16) g.rect(0, y, W, 1, '#d7e3db');
  g.box(134, 14, 44, 40, '#6d4830', 2);
  sky(g, 138, 18, 36, 32, weather, t);
  if (weather.sky === 'lluvia') rainDrops(g, 138, 18, 36, 32, t, 14);
  g.rect(155, 18, 2, 32, '#a8754d');
  g.rect(0, 110, W, 34, '#caab8c');
  for (let x = 0; x < W; x += 20) {
    for (let y = 110; y < H; y += 11) g.rect(x + (((y - 110) / 11) % 2) * 10, y, 10, 11, '#b39374');
  }
  g.rect(8, 48, 30, 3, '#54351f');
  g.rect(12, 51, 22, 34, '#ecc3ba');
  g.rect(12, 74, 22, 3, '#c9877c');
}
