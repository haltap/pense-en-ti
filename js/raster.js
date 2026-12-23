// Motor de las figuras. Cada pieza (un brazo, el flequillo, una taza) se
// rasteriza por separado y recibe:
//   · sombra y luz según la dirección de la fuente de luz,
//   · contorno teñido del color de su material (sel-out, nunca negro),
// y al final toda la capa se ilumina según el momento del día.

import { W, H } from './pixel.js';

// material: [contorno, sombra, base, luz]. Sombras hacia tonos fríos, luces hacia crema.
export const MATERIALS = {
  skin:     ['#7a4044', '#d8937f', '#f2c29c', '#fcdcb8'],
  hair:     ['#15121f', '#232231', '#343746', '#545c74'],
  miku:     ['#123f55', '#1f7683', '#35aaa6', '#83dcc6'],
  cardigan: ['#23343a', '#3f5e52', '#648260', '#93a875'],
  shirt:    ['#7a5a5c', '#c9ab97', '#efdfbf', '#fbf1d6'],
  scarf:    ['#4f1f36', '#8c3340', '#bf5a45', '#e28a5c'],
  pants:    ['#232640', '#3b4565', '#586584', '#7c8aa0'],
  slipper:  ['#4a2730', '#83473f', '#ae694a', '#d29366'],
  grey:     ['#2c2e44', '#5c6078', '#8d919c', '#bcbdb6'],
  wood:     ['#3b202a', '#69402f', '#915f3b', '#bd8750'],
  cream:    ['#6f5158', '#c6ae97', '#eeddb9', '#fbf0d4'],
  red:      ['#47182e', '#82303c', '#b34c46', '#d97a5c'],
  blue:     ['#1f2b47', '#3c5a76', '#5e8797', '#92b5ae'],
  green:    ['#1f3534', '#41634a', '#6c8d52', '#a1b86a'],
  mustard:  ['#5c3228', '#b0713a', '#dca44a', '#f4cf6e'],
  lavender: ['#332649', '#614f7c', '#8b74a0', '#b79dbb'],
  pink:     ['#6a2f4a', '#b96a75', '#dd948c', '#f4bda8'],
  terra:    ['#4a2030', '#8c4438', '#bb664a', '#dd9467'],
  metal:    ['#2c2b42', '#5b5d74', '#8c8f97', '#c2c3b9'],
  dark:     ['#1d1626', '#322b3d', '#4a4352', '#6c6470'],
  fur:      ['#4d2a2c', '#a8623c', '#d6924e', '#efbc74'],
  furDark:  ['#3c1f28', '#6e3b32', '#96583a', '#bb7c4a'],
  furCream: ['#7a4f48', '#d3b291', '#f3e2bd', '#fdf3d8'],
  horse:    ['#3d1d28', '#77402f', '#a3633d', '#c98a52'],
  mane:     ['#1f1020', '#3b2028', '#57322c', '#7c4c38'],
  leaf:     ['#173431', '#3d6344', '#6a9150', '#a5bd6c'],
  gold:     ['#54302a', '#a5692f', '#d49a42', '#f2cb6a'],
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const RAMPS = Object.fromEntries(Object.entries(MATERIALS).map(([name, list]) => [name, list.map(rgb)]));

export function createSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(W, H);
  const out = image.data;
  const mask = new Uint8Array(W * H);
  let light = [-1, -1];
  let box = [W, H, 0, 0];

  const mark = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    mask[y * W + x] = 1;
    if (x < box[0]) box[0] = x;
    if (y < box[1]) box[1] = y;
    if (x > box[2]) box[2] = x;
    if (y > box[3]) box[3] = y;
  };
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;

  const put = (x, y, [r, g, b]) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = 255;
  };

  // formas que se pueden combinar dentro de una misma pieza
  const pen = {
    oval(cx, cy, rx, ry) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          if (((x - cx) / (rx + 0.35)) ** 2 + ((y - cy) / (ry + 0.35)) ** 2 <= 1) mark(x, y);
        }
      }
    },
    /** Segmento de grosor redondeado: brazos, piernas, mechones, cola. */
    limb(x0, y0, x1, y1, r0, r1 = r0) {
      const pad = Math.max(r0, r1) + 1;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = dx * dx + dy * dy || 1;
      for (let y = Math.floor(Math.min(y0, y1) - pad); y <= Math.max(y0, y1) + pad; y++) {
        for (let x = Math.floor(Math.min(x0, x1) - pad); x <= Math.max(x0, x1) + pad; x++) {
          const k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len));
          if (Math.hypot(x - x0 - dx * k, y - y0 - dy * k) <= r0 + (r1 - r0) * k + 0.15) mark(x, y);
        }
      }
    },
    poly(points) {
      const ys = points.map((p) => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
        const hits = [];
        points.forEach(([ax, ay], i) => {
          const [bx, by] = points[(i + 1) % points.length];
          const sy = y + 0.01;
          if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) hits.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
        });
        hits.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hits.length; i += 2) {
          for (let x = Math.round(hits[i]); x <= Math.round(hits[i + 1]); x++) mark(x, y);
        }
      }
    },
    box(x, y, w, h, r = 1) {
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const cx = Math.max(r - i, i - (w - 1 - r), 0);
          const cy = Math.max(r - j, j - (h - 1 - r), 0);
          if (cx + cy <= r) mark(Math.round(x) + i, Math.round(y) + j);
        }
      }
    },
  };

  /** Dibuja una pieza. line: contorno propio; flat: sin luces ni sombras. */
  function part(material, draw, { line = true, flat = false, tone = 2 } = {}) {
    const ramp = RAMPS[material];
    const [lx, ly] = light;
    box = [W, H, 0, 0];
    draw(pen);
    const [x0, y0, x1, y1] = box;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!inside(x, y)) continue;
        let t = tone;
        if (!flat) {
          if (!inside(x - lx, y - ly) || !inside(x - lx * 2, y - ly * 2)) t = tone - 1; // lado opuesto a la luz
          else if (!inside(x + lx, y + ly)) t = tone + 1;                              // borde iluminado
        }
        put(x, y, ramp[Math.max(1, Math.min(3, t))]);
      }
    }
    if (line) {
      for (let y = y0 - 1; y <= y1 + 1; y++) {
        for (let x = x0 - 1; x <= x1 + 1; x++) {
          if (!inside(x, y) && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1))) put(x, y, ramp[0]);
        }
      }
    }
    for (let y = y0; y <= y1; y++) mask.fill(0, y * W + x0, y * W + x1 + 1);
  }

  return {
    part,
    oval: (m, cx, cy, rx, ry, o) => part(m, (p) => p.oval(cx, cy, rx, ry), o),
    limb: (m, x0, y0, x1, y1, r0, r1, o) => part(m, (p) => p.limb(x0, y0, x1, y1, r0, r1), o),
    poly: (m, points, o) => part(m, (p) => p.poly(points), o),
    box: (m, x, y, w, h, r, o) => part(m, (p) => p.box(x, y, w, h, r), o),
    /** Detalle de color exacto, sin sombreado ni contorno (ojos, pliegues, brillos). */
    fill(color, x, y, w = 1, h = 1) {
      const c = color.startsWith('#') ? rgb(color) : RAMPS[color.split('.')[0]][Number(color.split('.')[1])];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(x) + i, Math.round(y) + j, c);
    },
    begin(direction) {
      light = direction;
      out.fill(0);
    },
    /** Aplica la iluminación del ambiente y pinta la capa sobre `target`. */
    flush(target, { tint = [1, 1, 1], rim = null }) {
      const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && out[(y * W + x) * 4 + 3] === 255;
      const edge = [];
      if (rim) { // luz de borde: luna, lámpara, sol bajo o pantalla
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (solid(x, y) && solid(x + rim.dx, y) && !solid(x + rim.dx * 2, y)) edge.push((y * W + x) * 4);
          }
        }
        for (const i of edge) {
          for (let k = 0; k < 3; k++) out[i + k] += (rim.color[k] - out[i + k]) * rim.mix;
        }
      }
      for (let i = 0; i < out.length; i += 4) {
        if (!out[i + 3]) continue;
        out[i] *= tint[0];
        out[i + 1] *= tint[1];
        out[i + 2] *= tint[2];
      }
      ctx.putImageData(image, 0, 0);
      target.drawImage(canvas, 0, 0);
    },
  };
}

/** Fuente de luz para cada momento del día. `glow` es una pantalla encendida cerca. */
export function lightingFor(phase, indoor, glow) {
  let light;
  if (phase === 'noche') {
    light = {
      direction: [1, -1],
      tint: indoor ? [0.9, 0.87, 0.98] : [0.8, 0.84, 1],
      rim: indoor
        ? { dx: 1, color: [255, 204, 122], mix: 0.55 }   // lámpara
        : { dx: 1, color: [178, 204, 255], mix: 0.5 },   // luna
    };
  } else if (phase === 'atardecer') {
    light = { direction: [1, 0], tint: [1.02, 0.93, 0.88], rim: { dx: 1, color: [255, 190, 100], mix: 0.55 } };
  } else if (phase === 'amanecer') {
    light = { direction: [-1, -1], tint: [1, 0.95, 0.97], rim: { dx: -1, color: [255, 196, 190], mix: 0.4 } };
  } else {
    light = { direction: [-1, -1], tint: [1, 1, 1], rim: null };
  }
  if (glow) light.rim = { dx: 1, color: glow, mix: 0.6 };
  return light;
}
