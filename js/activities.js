// Actividades base del diorama (las escenas con guion están en scenes.js):
//   pose(t, anim)           la postura del cuerpo (ver character.js)
//   back / surface / held   objetos detrás del cuerpo, entre cuerpo y brazos,
//                           y delante de los brazos
//   fx                      partículas, sin contorno
//   aura                    resplandor translúcido detrás de las figuras
//   dog, rooster, shadows            dónde descansa el perrito y sombras de contacto [x, y, radio]
// El suelo está en y ≈ 134.

import { noise } from './pixel.js';
import { SPECIAL_LABELS } from './config.js';
import { drawHair, drawHead } from './character.js';
import { shootingStar } from './scenery.js';

const CREAM = '#f4e8cc';
const INK = '#3a1f2b';

/* ---------- partículas ---------- */
export const HEART = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
export const NOTE = ['...xxxx', '...x..x', '...x..x', '...x..x', 'xxxx.xx', 'xxxx.xx'];
export const ZED = ['xxxxx', '...x.', '..x..', '.x...', 'xxxxx'];
export const SPARK = ['..x..', '..x..', 'xx.xx', '..x..', '..x..'];

export function rising(g, t, { x, y, rows, colors, count = 3, height = 42, spread = 5 }) {
  for (let i = 0; i < count; i++) {
    const p = (t + (i * height) / count) % height;
    g.map(x + Math.round(Math.sin((t + i * 9) / 5) * spread) + i * 2, y - Math.floor(p), rows, { x: colors[i % colors.length] });
  }
}

function steam(g, x, y, t, count = 2) {
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 11; k++) {
      if ((k + t + i) % 4 === 0) continue;
      const py = y - k - ((Math.floor(t / 2) + i * 5) % 6);
      g.rect(x + i * 4 + Math.round(Math.sin((py + t / 2) / 3)), py, 1, 1, 'rgba(250,242,222,.8)');
    }
  }
}

/* ---------- muebles y objetos ---------- */
export function cushion(s, x, y, mat = 'terra', rx = 22) {
  s.oval(mat, x, y - 3, rx, 5);
  s.fill(`${mat}.3`, x - rx + 6, y - 6, rx, 1);
}

export function table(s, x = 80, top = 119, half = 36) {
  s.box('wood', x - half + 5, top + 4, 5, 134 - top, 1, { tone: 1 });
  s.box('wood', x + half - 9, top + 4, 5, 134 - top, 1, { tone: 1 });
  s.box('wood', x - half, top, half * 2, 7, 2);
  s.fill('wood.3', x - half + 2, top + 1, half * 2 - 4, 1);
  for (let i = x - half + 9; i < x + half - 8; i += 19) s.fill('wood.1', i, top + 4, 8, 1);
}

/** Carta apoyada en la mesa, vista casi de canto. */
function flatCard(s, x, y, mat) {
  s.box('cream', x, y, 11, 5, 1);
  s.box(mat, x + 1, y + 1, 9, 3, 1, { line: false });
}

function card(s, x, y, mat) {
  s.box('cream', x, y, 8, 11, 1);
  s.box(mat, x + 1, y + 1, 6, 9, 1, { line: false });
  s.fill(CREAM, x + 3, y + 3, 2, 5);
}

/** Sentado sobre un cojín con las piernas cruzadas. lean inclina hacia delante. */
export function seated(x, lean = 0, extra = {}) {
  return {
    head: [x, 98 + lean], chest: [x, 111 + lean], hip: [x, 126],
    legs: [[[x - 13, 129], [x + 1, 130], 0], [[x + 13, 129], [x - 3, 131], 0]],
    ...extra,
  };
}

export function standing(x, extra = {}) {
  return {
    head: [x, 93], chest: [x, 107], hip: [x, 119],
    legs: [[[x - 4, 125], [x - 5, 131], -1], [[x + 4, 125], [x + 5, 131], 1]],
    arms: [[[x - 12, 115], [x - 11, 122]], [[x + 12, 115], [x + 11, 122]]],
    ...extra,
  };
}

/* ---------- actividades ---------- */
export const ACTIVITIES = [
  {
    id: 'telescopio', label: 'Mirando las estrellas', setting: 'outdoor', nightSky: true,
    rooster: { x: 32, y: 137 },
    dog: { x: 164, y: 136, pose: 'sit', look: 'up' }, shadows: [[66, 134, 14], [108, 134, 17]],
    // espalda inclinada, rodillas flexionadas y el ojo junto al ocular
    pose: () => ({
      head: [72, 95], chest: [66, 108], hip: [59, 120], turn: 1, eyes: 'open', profile: true,
      legs: [[[60, 126], [56, 131], 1], [[68, 125], [69, 131], 1]],
      arms: [[[74, 118], [89, 108]], [[86, 112], [100, 96]]],
      grip: [0, 1],
    }),
    back(s) {
      s.limb('wood', 108, 94, 96, 133, 1.6, 1.2, { tone: 1 });
      s.limb('wood', 108, 94, 122, 133, 1.6, 1.2);
    },
    held(s) {
      s.limb('gold', 85, 99, 120, 82, 3.2, 4.4);                               // tubo
      s.limb('dark', 83, 100, 87, 98, 1.8);                                    // ocular
      s.limb('metal', 118, 83, 126, 79, 5.4);
      s.fill('#a9d4dc', 128, 76, 2, 4);
      s.fill('gold.3', 94, 93, 20, 1);
      s.limb('wood', 108, 93, 109, 134, 1.6, 1.2);
      s.oval('metal', 108, 92, 2.4, 2.4);
    },
    fx(g, t) {
      for (let i = 0; i < 8; i++) {
        if ((Math.floor(t / 3) + i * 3) % 8 < 3) g.map(100 + Math.floor(noise(i) * 84), 4 + Math.floor(noise(i + 7) * 46), SPARK, { x: '#fbeaa8' });
      }
    },
  },
  {
    id: 'cartas', label: 'Jugando a las cartas', setting: 'room',
    dog: { x: 160, y: 136 }, shadows: [[80, 134, 40]],
    pose: (t) => seated(80, 1, {
      tilt: 1,
      arms: [[[60, 118], [62, 113]], t % 40 < 9 ? [[97, 118], [101, 113]] : [[99, 119], [94, 116]]],
      grip: [0, 1],
    }),
    back(s) { cushion(s, 80, 134); },
    surface(s) {
      table(s);
      flatCard(s, 49, 117, 'red');
      s.box('blue', 104, 116, 10, 4, 1);
      s.box('red', 105, 113, 10, 4, 1);
    },
    held(s, t) {
      const played = t % 40 < 9;
      [['red', 0, 2], ['dark', 5, 0], ['blue', 10, 1]].forEach(([mat, dx, dy]) => card(s, 54 + dx, 101 + dy, mat));
      if (played) card(s, 98, 109, 'mustard');
    },
  },
  {
    id: 'uno', label: 'UNO con amigos', setting: 'room', noisy: true,
    rooster: { x: 12, y: 141 },
    dog: { x: 170, y: 139 }, shadows: [[80, 134, 58]],
    pose: (t) => seated(80, 1, {
      eyes: t % 46 > 36 ? 'happy' : 'open',
      arms: [[[60, 118], [62, 113]], t % 36 < 10 ? [[96, 111], [101, 104]] : [[99, 119], [94, 116]]],
      grip: [0, 1],
    }),
    back(s, t) {
      const friend = (x, mat, hop, look) => {
        s.part(mat, (p) => {                                                   // silueta con hombros
          p.oval(x, 103 + hop, 9, 9);
          p.poly([[x - 5, 110 + hop], [x + 5, 110 + hop], [x + 12, 116 + hop], [x + 13, 133], [x - 13, 133], [x - 12, 116 + hop]]);
        });
        const h = (t + x) % 40 < 2 ? 1 : 3;
        s.fill(CREAM, x - 4 + look, 102 + hop, 2, h);
        s.fill(CREAM, x + 3 + look, 102 + hop, 2, h);
      };
      friend(36, 'lavender', t % 24 < 12 ? 0 : 1, 1);
      friend(124, 'blue', t % 30 < 15 ? 1 : 0, -1);
      cushion(s, 80, 134);
    },
    surface(s) {
      table(s, 80, 119, 56);
      flatCard(s, 62, 118, 'green');
      flatCard(s, 96, 117, 'mustard');
    },
    held(s, t) {
      ['red', 'mustard', 'blue', 'green'].forEach((mat, i) => card(s, 51 + i * 5, 101 + (i % 3 ? 0 : 2), mat));
      if (t % 36 < 10) card(s, 99, 95, 'mustard');
      card(s, 34, 108, 'red');
      card(s, 118, 108, 'green');
    },
    fx(g, t) {
      const p = t % 36;
      if (p > 14 && p < 30) g.map(102, 70, ['x.x.xxx.xxx', 'x.x.x.x.x.x', 'x.x.x.x.x.x', 'xxx.x.x.xxx'], { x: '#fbeaa8' });
    },
  },
  {
    id: 'caballo', label: 'Paseo a caballo', setting: 'outdoor',
    dog: { x: 172, y: 139, pose: 'sit' }, shadows: [[80, 134, 40]],
    pose: (t) => {
      const up = Math.floor(t / 2) % 2 ? -1 : 0;
      return {
        head: [80, 68 + up], chest: [77, 82 + up], hip: [74, 96 + up], turn: 0.7, eyes: 'happy',
        legs: [null, [[88, 103 + up], [83, 116 + up], 1]],                      // pierna sobre el costado
        arms: [[[78, 93 + up], [92, 91 + up]], [[91, 89 + up], [99, 90 + up]]],
        grip: [0, 1],
      };
    },
    back(s, t) {
      const step = Math.floor(t / 2) % 4;
      const up = step % 2 ? -1 : 0;
      const leg = (x, phase, far) => {
        const swing = [-4, 0, 4, 0][(step + phase) % 4];
        const raise = swing === 0 ? 0 : 2;
        const knee = [x + swing / 2, 120 + up];
        s.part('horse', (p) => {
          p.limb(x, 110 + up, knee[0], knee[1], 3.4, 2.2);
          p.limb(knee[0], knee[1], x + swing, 131 - raise, 2.2, 1.8);
        }, far ? { tone: 1 } : undefined);
        s.box('mane', x + swing - 2, 130 - raise, 6, 4, 1);
      };
      leg(62, 2, true);
      leg(101, 3, true);
      s.part('mane', (p) => {                                                  // cola con peso
        p.limb(52, 100 + up, 43, 108 + up, 3, 4);
        p.limb(43, 108 + up, 40 + (step % 2) * 2, 122, 4, 1.5);
      });
      s.part('horse', (p) => {                                                 // cuerpo y cuello
        p.oval(66, 106 + up, 15, 12);
        p.oval(92, 107 + up, 14, 12);
        p.oval(79, 108 + up, 20, 11);
        p.limb(97, 103 + up, 111, 84 + up, 9, 6);
      });
      s.part('horse', (p) => {                                                 // cabeza
        p.oval(115, 83 + up, 8, 7);
        p.limb(115, 84 + up, 128, 92 + up, 6, 4);
      });
      s.oval('cream', 128, 93 + up, 4, 3.5);
      s.fill(INK, 130, 92 + up, 2, 1);
      s.fill(INK, 118, 81 + up, 2, 3);
      s.fill(CREAM, 118, 81 + up);
      s.poly('horse', [[108, 79 + up], [111, 68 + up], [115, 78 + up]]);
      s.part('mane', (p) => {
        p.limb(112, 76 + up, 101, 86 + up, 2.6, 3.4);
        p.limb(101, 86 + up, 94, 100 + up, 3.4, 2);
        p.limb(114, 76 + up, 119, 80 + up, 2, 1);
      });
      leg(68, 0, false);
      leg(95, 1, false);
      s.part('blue', (p) => p.poly([[60, 96 + up], [88, 95 + up], [90, 108 + up], [62, 109 + up]]));
      s.fill('mustard.2', 63, 106 + up, 25, 1);
      s.limb('wood', 66, 96 + up, 86, 96 + up, 2.4);                           // montura
    },
    held(s, t) {
      const up = Math.floor(t / 2) % 2 ? -1 : 0;
      s.limb('wood', 97, 90 + up, 125, 90 + up, 0.6);                          // riendas
      s.box('metal', 80, 119 + up, 9, 3, 1);                                   // estribo
    },
    fx(g, t) {
      for (let i = 0; i < 4; i++) {
        const p = (t * 2 + i * 8) % 28;
        g.oval(46 - p, 133 - Math.floor(p / 5), 2, 1, 'rgba(232,218,185,.6)');
      }
    },
  },
  {
    id: 'miku', label: 'Cosplay de Hatsune Miku', setting: 'room',
    dog: { x: 162, y: 136 }, shadows: [[80, 134, 24]],
    pose: (t) => {
      const wave = t % 16 < 8 ? 0 : 2;
      return standing(80, {
        outfit: 'miku', hair: 'miku', scarf: false, clip: false, eyes: t % 36 < 14 ? 'happy' : 'open',
        arms: [[[66, 115], [72, 121]], [[96, 111], [99 + wave, 102]]],
        grip: [1],
      });
    },
    back(s, t, anim) {
      // coletas: cada tramo sigue al anterior con retraso
      [-1, 1].forEach((d) => {
        let [x, y] = [80 + d * 12, 88 + anim.breath];
        const points = [[x, y]];
        [[7, 3], [5, 10], [1, 12], [-1, 11]].forEach(([dx, dy], i) => {
          x += d * dx + Math.round(Math.sin((t - i * 2) / 4) * (i * 0.7));
          y += dy;
          points.push([x, Math.min(y, 130)]);
        });
        const radius = [3.5, 5, 4.2, 2.8, 1];
        s.part('miku', (p) => points.slice(1).forEach((pt, i) => p.limb(...points[i], ...pt, radius[i], radius[i + 1])));
        s.limb('miku', ...points[1], ...points[3], 0.6, 0.6, { line: false, tone: 3 });
        s.box('dark', 80 + d * 12 - 3, 84 + anim.breath, 6, 7, 2);
        s.fill('pink.2', 80 + d * 12 - 1, 86 + anim.breath, 2, 3);
      });
    },
    held(s, t) {
      const x = 99 + (t % 16 < 8 ? 0 : 2);
      s.limb('cream', x - 2, 112, x + 4, 88, 2.4);                             // puerro
      s.limb('green', x + 4, 89, x + 2, 74, 2, 0.8);
      s.limb('green', x + 4, 89, x + 11, 77, 1.8, 0.8);
      s.limb('leaf', x + 4, 89, x + 7, 72, 1.6, 0.6);
    },
    fx(g, t) {
      rising(g, t, { x: 34, y: 106, rows: NOTE, colors: ['#2f9b98', CREAM], height: 52 });
      rising(g, t + 11, { x: 134, y: 66, rows: NOTE, colors: ['#e0708a', '#2f9b98'], count: 2 });
    },
  },
  {
    id: 'videojuegos', label: 'Jugando videojuegos', setting: 'room', noisy: true,
    dog: { x: 171, y: 140 }, shadows: [[68, 134, 26], [129, 135, 24]],
    glow: (t) => [[120, 230, 215], [190, 235, 140], [255, 205, 120], [205, 170, 245]][Math.floor(t / 9) % 4],
    pose: (t) => {
      const press = t % 8 < 4 ? 0 : 1;
      return seated(66, 1, {
        head: [68, 99], turn: 0.6, mouth: t % 48 > 40 ? 'o' : 'smile',
        arms: [[[58, 120], [74, 117 + press]], [[79, 122], [86, 117 + press]]],
        grip: [0, 1],
      });
    },
    back(s) { cushion(s, 66, 134, 'lavender'); },
    surface(s, t) {
      s.box('metal', 108, 99, 42, 32, 4);                                      // tele
      s.box('dark', 112, 103, 28, 22, 3);
      s.limb('dark', 122, 98, 114, 86, 0.6);
      s.limb('dark', 134, 98, 142, 86, 0.6);
      s.box('wood', 112, 130, 6, 5, 1);
      s.box('wood', 140, 130, 6, 5, 1);
      s.fill(['#4f8f86', '#7aa85e', '#c9964a', '#8d6fa8'][Math.floor(t / 9) % 4], 114, 105, 24, 18);
      s.fill('#f4e8cc', 114 + (t % 20), 118, 4, 4);
      s.fill('#f3df93', 132 - (t % 16), 109, 6, 3);
      s.fill('red.2', 143, 106, 3, 3);
      s.fill('dark.1', 143, 113, 3, 3);
      s.limb('dark', 86, 120, 110, 129, 0.6);
    },
    held(s, t) {
      const y = 117 + (t % 8 < 4 ? 0 : 1);
      s.part('dark', (p) => {
        p.box(73, y - 4, 14, 7, 2);
        p.oval(74, y, 3, 3);
        p.oval(86, y, 3, 3);
      });
      s.fill(CREAM, 76, y - 3, 1, 3);
      s.fill(CREAM, 75, y - 2, 3, 1);
      s.fill('pink.3', 82, y - 3, 2, 1);
      s.fill('green.3', 84, y - 1, 2, 1);
    },
  },
  {
    id: 'ducha', label: 'En la ducha', setting: 'bathroom', noisy: true,
    rooster: { x: 16, y: 141 },
    dog: { x: 166, y: 139, look: 'left' }, shadows: [[82, 136, 40]],
    // de pie bajo el chorro, con las manos en el pelo
    pose: (t) => {
      const scrub = [0, 1, 2, 1][Math.floor(t / 2) % 4];
      return standing(82, {
        head: [82, 92], chest: [82, 106], outfit: 'bare', scarf: false, clip: false, eyes: 'happy',
        arms: [[[65, 101], [73 + scrub, 84]], [[99, 101], [91 - scrub, 84]]],
        grip: [0, 1],
      });
    },
    back(s) {
      s.limb('metal', 126, 108, 126, 56, 1.6);
      s.limb('metal', 126, 56, 104, 52, 1.6);
      s.part('metal', (p) => p.poly([[92, 56], [106, 49], [107, 55], [95, 61]]));
    },
    held(s, t) {
      for (let i = 0; i < 5; i++) s.oval('cream', 73 + i * 4.5, 79 + (i % 2) * 2 + ((t >> 2) % 2), 3, 2.6, { line: false, tone: 3 });
      // cortina que cubre de los hombros para abajo
      s.part('blue', (p) => p.poly([[44, 111], [120, 111], [122, 136], [42, 136]]));
      for (let x = 50; x < 118; x += 12) {
        s.fill('blue.1', x, 114, 2, 20);
        s.fill('blue.3', x + 5, 114, 2, 20);
      }
      s.limb('metal', 40, 110, 124, 110, 1.4);
      for (let i = 0; i < 9; i++) s.oval('cream', 64 + i * 4.5, 108 + (i % 3), 3.4, 3, { tone: 3 });
      s.oval('mustard', 30, 132, 7, 5);                                        // patito
      s.oval('mustard', 34, 125, 4.5, 4.5);
      s.fill('red.3', 38, 126, 3, 2);
      s.fill(INK, 35, 123, 2, 2);
    },
    fx(g, t) {
      for (let i = 0; i < 22; i++) {
        const y = 60 + ((t * 5 + i * 11) % 28);
        const x = 99 - (i % 7) * 4 - Math.round((y - 60) / 7);
        g.rect(x, y, 1, 3, '#6f98a8');
        g.rect(x, y, 1, 1, '#eef8f8');
      }
      // gotas que rebotan en la cabeza y los hombros
      [[76, 79], [88, 79], [67, 103], [98, 103], [83, 77]].forEach(([x, y], i) => {
        const p = (t + i * 2) % 6;
        if (p > 3) return;
        g.rect(x - 2 - p, y - 3 + p, 1, 1, '#eef8f8');
        g.rect(x + 2 + p, y - 3 + p, 1, 1, '#eef8f8');
      });
      steam(g, 34, 100, t, 3);
      steam(g, 108, 94, t + 3, 3);
    },
  },
  {
    id: 'dibujar', label: 'Dibujando', setting: 'room',
    dog: { x: 160, y: 136 }, shadows: [[80, 134, 40]],
    pose: (t) => {
      const [px, py] = strokePoint(t);
      return seated(80, 3, {
        tilt: 2,
        arms: [[[60, 118], [68, 117]], [[100, 116], [px + 6, py - 4]]],
        grip: [0, 1],
      });
    },
    back(s) { cushion(s, 80, 134, 'green'); },
    surface(s, t) {
      table(s);
      s.box('cream', 63, 115, 36, 6, 1, { tone: 3 });                          // hoja sobre la mesa
      const n = (Math.floor(t / 2) % 18) + 1;
      for (let i = 0; i < n; i++) s.fill('red.2', 74 + i, 117 + Math.round(Math.sin(i / 2)), 1, 1);
      s.box('blue', 105, 108, 9, 12, 2);                                       // vaso de lápices
      s.limb('red', 108, 108, 105, 100, 0.8);
      s.limb('green', 111, 108, 114, 99, 0.8);
    },
    held(s, t) {
      const [px, py] = strokePoint(t);
      s.limb('mustard', px, py, px + 10, py - 10, 1.2);
      s.fill(INK, px, py);
    },
  },
  {
    id: 'musica', label: 'Escuchando música', setting: 'room',
    dog: { x: 160, y: 136, pose: 'curl' }, shadows: [[80, 134, 22]],
    pose: (t) => {
      const sway = [0, 1, 1, 0, -1, -1][Math.floor(t / 4) % 6];
      return standing(80, {
        head: [80 + sway * 2, 93], chest: [80 + sway, 107], eyes: 'closed', clip: false,
        arms: [[[63, 112], [66 + sway * 2, 98]], [[97, 112], [94 + sway * 2, 98]]],
        grip: [0, 1],
      });
    },
    held(s, t, anim, pose) {
      const [x, y] = [pose.head[0], pose.head[1] + anim.breath];
      s.part('dark', (p) => {
        p.limb(x - 12, y, x - 9, y - 11, 1.2);
        p.limb(x - 9, y - 11, x, y - 14, 1.2);
        p.limb(x, y - 14, x + 9, y - 11, 1.2);
        p.limb(x + 9, y - 11, x + 12, y, 1.2);
      });
      [-12, 12].forEach((dx) => {
        s.oval('terra', x + dx, y + 3, 3.4, 5.4);
        s.fill('terra.3', x + dx - 1, y, 1, 5);
      });
    },
    fx(g, t) {
      rising(g, t, { x: 40, y: 106, rows: NOTE, colors: [INK, '#a4453a'], height: 48 });
      rising(g, t + 13, { x: 114, y: 100, rows: NOTE, colors: [INK, '#4f7068'], height: 48 });
    },
  },
  {
    id: 'cafe', label: 'Tomando algo caliente', setting: 'room',
    dog: { x: 158, y: 136 }, shadows: [[80, 134, 28]],
    pose: (t) => {
      const sip = t % 48 > 34;
      const y = sip ? 109 : 119;
      return seated(80, 0, {
        eyes: sip ? 'closed' : 'open',
        arms: [[[64, sip ? 117 : 121], [73, y]], [[96, sip ? 117 : 121], [87, y]]],
        grip: [0, 1],
      });
    },
    back(s) { cushion(s, 80, 134, 'terra', 24); },
    held(s, t) {
      const y = t % 48 > 34 ? 104 : 114;
      s.box('red', 74, y, 12, 11, 3);
      s.fill('wood.1', 76, y + 1, 8, 2);
      s.fill(CREAM, 78, y + 5, 2, 2);
      s.fill(CREAM, 81, y + 5, 2, 2);
      s.fill(CREAM, 79, y + 7, 3, 1);
    },
    fx(g, t) { if (t % 48 <= 34) steam(g, 77, 111, t); },
  },
  {
    id: 'leer', label: 'Leyendo un manga', setting: 'room',
    dog: { x: 160, y: 136, pose: 'curl' }, shadows: [[78, 134, 42]],
    // recostada en el puff, con las rodillas dobladas
    pose: (t) => ({
      head: [72, 94], chest: [72, 108], hip: [70, 123], turn: 0.3, tilt: 2,
      eyes: t % 60 > 52 ? 'happy' : 'open',
      legs: [[[84, 115], [96, 128], 1], [[88, 120], [101, 129], 1]],
      arms: [[[58, 117], [72, 114]], [[87, 119], [95, 112]]],
      grip: [0, 1],
    }),
    back(s) {
      s.part('red', (p) => {
        p.oval(62, 122, 22, 13);
        p.oval(78, 127, 30, 8);
      });
      s.fill('red.3', 48, 114, 16, 1);
    },
    held(s, t) {
      s.part('blue', (p) => p.poly([[71, 103], [84, 107], [97, 102], [97, 116], [84, 120], [71, 116]]));
      s.poly('cream', [[73, 105], [83, 108], [83, 117], [73, 114]]);
      s.poly('cream', [[85, 108], [95, 104], [95, 114], [85, 117]]);
      s.fill('grey.2', 75, 108, 6, 2);
      s.fill('grey.2', 75, 112, 4, 2);
      s.fill('grey.2', 87, 108, 6, 3);
      if (t % 32 < 5) s.limb('cream', 84, 108, 90 - (t % 32) * 3, 101, 1.4, 0.8);
    },
  },
  {
    id: 'cocinar', label: 'Horneando algo rico', setting: 'room', noisy: true,
    rooster: { x: 14, y: 141 },
    dog: { x: 173, y: 140 }, shadows: [[86, 137, 66]],
    pose: (t) => {
      const [dx, dy] = [[-3, 0], [0, 1], [3, 0], [0, -1]][Math.floor(t / 3) % 4];
      return standing(68, {
        eyes: 'happy', clip: false,
        arms: [[[55, 115], [75, 113]], [[88, 110], [91 + dx, 101 + dy]]],
        grip: [0, 1],
      });
    },
    surface(s) {
      s.box('wood', 22, 118, 128, 19, 2);
      s.box('cream', 20, 115, 132, 6, 2);
      for (let x = 34; x < 146; x += 30) s.fill('wood.1', x, 124, 1, 11);
      s.box('metal', 118, 91, 32, 25, 3);                                      // horno
      s.box('dark', 121, 96, 21, 15, 2);
      s.oval('gold', 131, 107, 7, 3);
      s.fill('#f2a95c', 123, 97, 17, 1);
      s.fill(CREAM, 145, 96, 3, 3);
      s.fill('red.2', 145, 104, 3, 3);
      s.oval('gold', 36, 113, 7, 3);                                           // galletas
      s.fill('wood.1', 33, 112, 2, 2);
      s.fill('wood.1', 39, 113, 2, 1);
    },
    held(s, t, anim, pose) {
      const [x, y] = [pose.head[0], pose.head[1] + anim.breath];
      s.part('cream', (p) => {                                                 // gorro de chef
        p.box(x - 8, y - 16, 16, 7, 1);
        p.oval(x - 6, y - 18, 6, 5);
        p.oval(x + 1, y - 21, 7, 6);
        p.oval(x + 7, y - 18, 5, 5);
      }, { tone: 3 });
      const hand = pose.arms[1][1];
      s.limb('metal', hand[0], hand[1], hand[0] - 2, 110, 1);                  // batidor
      s.part('terra', (p) => p.poly([[74, 106], [102, 106], [97, 116], [79, 116]]));
      s.fill('cream.3', 74, 106, 29, 2);
    },
    fx(g, t) {
      steam(g, 126, 89, t, 3);
      rising(g, t, { x: 30, y: 98, rows: HEART, colors: ['#b9544a'], count: 1, height: 30, spread: 3 });
    },
  },
  {
    id: 'mimos', label: 'Mimando al perrito', setting: 'room',
    dog: { x: 116, y: 136, pose: 'sit', look: 'left' }, shadows: [[76, 134, 24]],
    // arrodillada a la altura del perrito, con el brazo hasta su cabeza
    pose: (t) => {
      const pet = [0, 1, 3, 1][Math.floor(t / 4) % 4];
      return {
        head: [78, 99], chest: [75, 112], hip: [69, 124], turn: 0.5, eyes: 'happy', profile: true,
        legs: [[[79, 131], [65, 131], -1], [[84, 132], [70, 132], -1]],
        arms: [[[68, 121], [77, 126]], [[93, 115], [106 + pet, 105 + (pet > 1 ? 1 : 0)]]],
        grip: [1],
      };
    },
    fx(g, t) { rising(g, t, { x: 118, y: 92, rows: HEART, colors: ['#b9544a', '#e39a92'], height: 42, spread: 4 }); },
  },
  {
    id: 'siesta', label: 'Durmiendo la siesta', setting: 'room',
    rooster: { x: 116, y: 119 },
    dog: { x: 166, y: 138, pose: 'curl' }, shadows: [[82, 136, 66]],
    custom(s, t, anim) {
      const slow = Math.floor(t / 12) % 2;
      s.box('wood', 16, 92, 11, 45, 3);                                        // cama
      s.box('wood', 132, 111, 9, 26, 3);
      s.box('wood', 22, 127, 114, 7, 2);
      s.box('cream', 25, 119, 110, 10, 3);
      s.part('cream', (p) => p.oval(46, 115, 19, 8), { tone: 3 });             // almohada
      const pose = { head: [50, 105 + slow], turn: 0.4, eyes: 'closed' };
      const still = { ...anim, breath: 0, sway: 0, blink: false };
      drawHair(s, pose, still, 'back');
      drawHead(s, pose, still);
      s.part('lavender', (p) => {                                              // manta con el bulto del cuerpo
        p.poly([[58, 120 - slow], [70, 112 - slow], [92, 114 - slow], [134, 120], [134, 130], [58, 130]]);
        p.oval(80, 119 - slow, 16, 7);
        p.oval(112, 123, 14, 5);
      });
      s.limb('cream', 60, 119 - slow, 66, 128, 2.4);                           // embozo
      s.limb('cardigan', 68, 117 - slow, 82, 123 - slow, 2.6);                 // brazo fuera de la manta
      s.oval('skin', 85, 123 - slow, 2.4, 2);
      for (let i = 0; i < 7; i++) s.fill('mustard.3', 76 + i * 8, 123 + (i % 2) * 4, 2, 2);
    },
    fx(g, t) {
      for (let i = 0; i < 3; i++) {
        const p = (Math.floor(t / 2) + i * 13) % 40;
        g.map(66 + p + i, 90 - p, ZED, { x: i % 2 ? CREAM : '#5d5376' });
      }
    },
  },
  {
    id: 'planta', label: 'Regando una plantita', setting: 'room',
    dog: { x: 164, y: 138 }, shadows: [[60, 134, 20], [116, 135, 20]],
    pose: (t) => ({
      head: [63, 95], chest: [60, 108], hip: [57, 120], turn: 0.7, profile: true,
      eyes: t % 36 < 14 ? 'happy' : 'open', tilt: 1,
      legs: [[[53, 126], [52, 131], 1], [[63, 126], [64, 131], 1]],
      arms: [[[56, 119], [74, 116]], [[79, 112], [82, 106]]],
      grip: [0, 1],
    }),
    back(s) {
      s.limb('leaf', 118, 114, 118, 84, 1.2);
      [[110, 101], [127, 95], [110, 89], [126, 83]].forEach(([x, y], i) => {
        s.oval(i % 2 ? 'leaf' : 'green', x, y, 7, 3.4);
        s.fill('leaf.0', x - 4, y, 8, 1);
      });
      s.oval('pink', 118, 80, 5, 4.5);
      s.oval('mustard', 118, 80, 1.6, 1.6);
      s.part('terra', (p) => p.poly([[104, 114], [132, 114], [128, 135], [108, 135]]));
      s.box('terra', 101, 111, 34, 6, 2);
    },
    held(s) {
      s.part('blue', (p) => p.poly([[73, 105], [90, 107], [89, 119], [74, 118]]));
      s.limb('blue', 89, 115, 105, 101, 2.2, 1.6);
      s.oval('metal', 106, 100, 3, 3);
      s.limb('blue', 75, 107, 82, 101, 1.2);
    },
    fx(g, t) {
      for (let i = 0; i < 10; i++) {
        const p = (t + i * 3) % 12;
        const x = 108 + (i % 3) * 2 + Math.floor(p / 3);
        g.rect(x, 101 + p, 1, 2, '#eef8f8');
        g.rect(x - 1, 102 + p, 1, 1, '#6f98a8');
      }
      if (t % 18 < 4) g.map(134, 82, SPARK, { x: '#fbeaa8' });
    },
  },
  {
    id: 'fotos', label: 'Tomando fotos', setting: 'outdoor',
    dog: { x: 146, y: 137, pose: 'sit', look: 'front' }, shadows: [[78, 134, 20]],
    pose: () => standing(78, {
      turn: 0.5, eyes: 'closed',
      arms: [[[66, 116], [78, 104]], [[99, 113], [101, 102]]],
      grip: [0, 1],
    }),
    held(s) {
      s.box('dark', 77, 91, 25, 16, 3);                                        // cámara frente a la cara
      s.fill('cream.2', 78, 93, 23, 3);
      s.box('dark', 80, 88, 7, 4, 1);
      s.oval('metal', 92, 100, 5.5, 5.5);
      s.oval('dark', 92, 100, 3.4, 3.4);
      s.fill('#a9d4dc', 90, 98, 2, 2);
      s.fill('red.2', 79, 97, 3, 2);
    },
    fx(g, t) {
      const p = t % 36;
      if (p < 3) {
        g.map(99, 84, SPARK, { x: '#fffaf0' });
        g.ctx.save();
        g.ctx.globalAlpha = 0.3 - p * 0.09;                                     // destello suave
        g.rect(0, 0, 192, 144, '#fffaf0');
        g.ctx.restore();
      }
      if (p > 4) {                                                              // foto instantánea
        const y = 70 + Math.min(p - 4, 16);
        g.rect(112, y, 22, 26, CREAM);
        g.rect(114, y + 2, 18, 17, '#9fc3cc');
        g.rect(114, y + 12, 18, 7, '#8ba07a');
        g.map(120, y + 9, ['x...x', 'xxxxx', 'xkxkx', '.xxx.'], { x: '#d99a54', k: INK });
      }
    },
  },
];

/* ---------- batallas de aura ---------- */
const AZUL = '96,196,255';
const ROSA = '255,128,170';
const ORO = '255,214,120';
export const rgba = (c, a) => `rgba(${c},${a})`;

/** Halo translúcido por capas; va detrás de la figura para no taparla. */
export function halo(g, x, y, rx, ry, color, strength = 1) {
  [[1, 0.1], [0.78, 0.12], [0.55, 0.14]].forEach(([k, a]) => {
    g.oval(x, y, Math.round(rx * k), Math.round(ry * k), rgba(color, +(a * strength).toFixed(3)));
  });
}

/** Aro punteado que gira. half: 'back' | 'front' | undefined. */
export function ring(g, t, x, y, rx, ry, color, { count = 22, alpha = 0.9, half, size = 2 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + t / 7;
    const front = Math.sin(a) > 0;
    if ((half === 'front' && !front) || (half === 'back' && front)) continue;
    const px = Math.round(x + Math.cos(a) * rx);
    const py = Math.round(y + Math.sin(a) * ry);
    g.rect(px, py, size, i % 3 ? 1 : size, rgba(color, i % 2 ? alpha : alpha * 0.55));
  }
}

export function motes(g, t, x, y, spread, height, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const p = (t + i * 9) % height;
    g.rect(x + Math.round((noise(i + 3) - 0.5) * spread), y - p, 1, 2, rgba(color, +(0.9 * (1 - p / height)).toFixed(2)));
  }
}

const AURA_SCENES = [
  {
    id: 'aura-guardia', label: 'Batalla de aura: en guardia', setting: 'outdoor',
    dog: { x: 160, y: 137, pose: 'sit', look: 'left' }, rooster: { x: 30, y: 137 }, shadows: [[78, 134, 22]],
    pose: () => ({
      head: [78, 96], chest: [77, 109], hip: [76, 121], turn: 0.5, eyes: 'open', profile: true,
      legs: [[[68, 126], [66, 131], -1], [[87, 125], [90, 131], 1]],            // pies separados, rodillas flexionadas
      arms: [[[70, 118], [83, 112]], [[90, 116], [94, 105]]],
      grip: [0, 1],
    }),
    aura(g, t) {
      halo(g, 78, 108, 30, 34, AZUL, 1 + 0.25 * Math.sin(t / 3));
      ring(g, t, 78, 133, 27, 5, AZUL, { half: 'back' });
    },
    fx(g, t) {
      ring(g, t, 78, 133, 27, 5, AZUL, { half: 'front' });
      motes(g, t, 78, 128, 50, 44, AZUL);
    },
  },
  {
    id: 'aura-choque', label: 'Batalla de aura: choque de pulsos', setting: 'outdoor', noisy: true,
    dog: { x: 171, y: 140, pose: 'lie' }, rooster: { x: 22, y: 138 }, shadows: [[60, 134, 22], [132, 134, 16]],
    pose: (t) => {
      const push = t % 24 < 8 ? 2 : 0;
      return {
        head: [58 + push, 95], chest: [56 + push, 108], hip: [53, 120], turn: 1, eyes: 'open', profile: true,
        legs: [[[46, 125], [43, 131], -1], [[64, 125], [66, 131], 1]],
        arms: [[[62, 117], [76 + push, 111]], [[68 + push, 111], [80 + push, 104]]],
        grip: [1],
      };
    },
    aura(g, t) {
      halo(g, 56, 108, 24, 30, AZUL);
      halo(g, 132, 104, 22, 32, ROSA, 1 + 0.25 * Math.sin(t / 3));
    },
    back(s, t) {                                                                // tótem rival, discreto
      s.part('grey', (p) => {
        p.box(122, 86, 20, 48, 5);
        p.box(118, 98, 28, 5, 2);
      }, { tone: 1 });
      s.box('grey', 119, 82, 26, 7, 2, { tone: 1 });
      const glow = t % 24 < 8 ? '#ffd0e0' : '#e0708a';
      s.fill(glow, 126, 93, 3, 2);
      s.fill(glow, 135, 93, 3, 2);
      s.fill('grey.0', 128, 110, 8, 1);
      s.fill('grey.0', 126, 118, 12, 1);
    },
    fx(g, t) {
      const p = t % 24;
      const meet = 103 + (p < 12 ? Math.floor(p / 4) - 1 : 0);
      for (let i = 0; i < 3; i++) {
        const k = (p + i * 4) % 12;
        g.rect(84 + k * 2 - i, 104 - i, 3, 2, rgba(AZUL, 0.85));
        g.rect(120 - k * 2 + i, 104 + i, 3, 2, rgba(ROSA, 0.85));
      }
      const r = 2 + (p % 8);
      ring(g, t, meet, 104, r, r, ORO, { count: 14, alpha: 1 - (p % 8) / 10, size: 1 });
      if (p % 8 < 3) g.map(meet - 2, 102, SPARK, { x: '#fff2c4' });
    },
  },
  {
    id: 'aura-canal', label: 'Batalla de aura: canalizando', setting: 'outdoor',
    dog: { x: 160, y: 137, pose: 'curl' }, rooster: { x: 40, y: 137 }, shadows: [[82, 134, 26]],
    pose: () => seated(82, 0, {
      eyes: 'closed',
      arms: [[[66, 119], [76, 113]], [[98, 119], [88, 113]]],
      grip: [0, 1],
    }),
    back(s) { cushion(s, 82, 134, 'lavender', 24); },
    aura(g, t) {
      halo(g, 82, 112, 28, 26, AZUL, 0.9 + 0.2 * Math.sin(t / 5));
      ring(g, t, 82, 114, 21, 8, AZUL, { half: 'back', count: 18 });
    },
    fx(g, t) {
      g.oval(82, 112, 3, 3, rgba(AZUL, 0.75));
      g.rect(81, 111, 2, 2, '#f2fbff');
      ring(g, t, 82, 114, 21, 8, AZUL, { half: 'front', count: 18 });
      ring(g, -t, 82, 112, 8, 4, ORO, { count: 8, size: 1 });
    },
  },
  {
    id: 'aura-victoria', label: 'Batalla de aura: victoria serena', setting: 'outdoor',
    dog: { x: 156, y: 137, pose: 'sit', look: 'left' }, rooster: { x: 34, y: 137 }, shadows: [[80, 134, 20]],
    pose: () => standing(80, { eyes: 'closed' }),
    aura(g, t) {
      const fade = Math.max(0.15, 1 - (t % 96) / 96);                          // resplandor que se apaga
      halo(g, 80, 108, 28, 34, ORO, fade * 1.3);
    },
    fx(g, t) {
      const fade = Math.max(0.15, 1 - (t % 96) / 96);
      motes(g, Math.floor(t / 2), 80, 120, 56, 40, ORO, Math.ceil(9 * fade));
      if (t % 30 < 4) g.map(106, 78, SPARK, { x: '#fbeaa8' });
    },
  },
];
ACTIVITIES.push(...AURA_SCENES);

/** Punta del lápiz mientras avanza el trazo. */
function strokePoint(t) {
  const n = Math.floor(t / 2) % 18;
  return [74 + n, 117 + Math.round(Math.sin(n / 2))];
}

const shootingNight = (variant, label) => ({
  id: variant, label, variant, setting: 'outdoor', special: true, nightSky: true, forceNight: true,
  dog: { x: 126, y: 137, pose: 'sit', look: 'up' }, shadows: [[76, 134, 30]],
  pose: (t) => (variant === 'carta'
    ? seated(76, 2, {
      tilt: 2,
      arms: [[[58, 120], [66, 118]], [[95, 118], [83 + (Math.floor(t / 3) % 4), 115]]],
      grip: [0, 1],
    })
    : seated(76, 0, {
      turn: 0.5, tilt: -1, eyes: t % 40 < 30 ? 'open' : 'closed',
      arms: [[[62, 120], [74, 112]], [[92, 120], [80, 112]]],
    })),
  surface(s, t) {
    if (variant !== 'carta') return;
    s.box('wood', 56, 119, 42, 6, 2);                                          // tabla sobre las piernas
    s.box('cream', 62, 115, 28, 7, 1, { tone: 3 });
    s.fill('red.2', 72, 117, 3, 2);
    s.box('cream', 40, 122, 8, 13, 2);                                         // vela
    s.oval('mustard', 44, 117 + (t % 6 < 3 ? 0 : 1), 2, 3.4, { line: false, tone: 3 });
  },
  held(s, t, anim, pose) {
    if (variant !== 'carta') return;
    const [x, y] = pose.arms[1][1];
    s.limb('cream', x - 1, y + 2, x + 11, y - 14, 1, 2.4);                      // pluma
  },
  fx(g, t) {
    const p = t % 52;
    if (p < 26) shootingStar(g, 170, 6, p);
    for (let i = 0; i < 12; i++) {
      if ((Math.floor(t / 2) + i * 5) % 16 < 5) {
        g.map(24 + Math.floor(noise(i + 4) * 140), 50 + Math.floor(noise(i + 9) * 76), SPARK, { x: '#fbeaa8' });
      }
    }
  },
});

// la estrella fugaz es una actividad más; sus notas quedan marcadas como «Momento raro»
ACTIVITIES.push(
  shootingNight('deseo', SPECIAL_LABELS[0]),
  shootingNight('carta', SPECIAL_LABELS[1]),
);

/** Dibuja la capa de objetos pedida: 'back', 'surface' o 'held'. */
export function drawActivityProps(activity, layer, s, t, anim, pose) {
  activity[layer]?.(s, t, anim, pose);
}
