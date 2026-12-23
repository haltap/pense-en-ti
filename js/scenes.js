// Escenas con guion: la rutina de aura y los momentos tranquilos.
// Exporta ALL_ACTIVITIES, que es la rotación completa del diorama.

import { ACTIVITIES, SPARK, seated, standing, cushion, table, halo, ring, motes, rising, rgba, NOTE, ZED } from './activities.js';
import { drawText, bubble } from './pixeltext.js';
import { SPECIAL_LABELS } from './config.js';

const AZUL = '96,196,255';
const INK = '#3a1f2b';
const LITTLE_HEART = ['x.x', 'xxx', '.x.'];

/* ---------- rutina de aura ---------- */
// fin de cada fase, en cuadros (8 por segundo)
const ENTRA = 16;
const PELO = 28;
const MIRA = 36;
const BRAZOS = 50;
const ANIME = 64;
const GIRO = 78;
const CHISPAS = 92;
const MEWING = 108;
const SIX7 = 128;
const VOLTERETA = 148;
const CIERRE = 168;
// dentro de la voltereta: se agacha, gira y aterriza
const SALTO = 4;
const ATERRIZA = 14;

const stance = (x, extra) => standing(x, {
  legs: [[[x - 6, 125], [x - 7, 131], -1], [[x + 6, 125], [x + 7, 131], 1]],
  ...extra,
});

function routinePose(t) {
  const f = t % CIERRE;
  if (f < ENTRA) {                                                             // pasos cortos
    const x = 48 + Math.round((f / ENTRA) * 28);
    const step = Math.floor(f / 3) % 2;
    const bob = step ? -1 : 0;
    return standing(x, {
      head: [x, 93 + bob], chest: [x, 107 + bob], turn: 0.6, profile: true,
      legs: step ? [[[x - 2, 125], [x - 7, 130], 1], [[x + 6, 124], [x + 6, 131], 1]]
        : [[[x, 124], [x, 131], 1], [[x + 4, 125], [x + 8, 130], 1]],
      arms: [[[x - 10, 116], [x - 9 + step * 4, 122]], [[x + 10, 116], [x + 11 - step * 4, 122]]],
    });
  }
  if (f < PELO) {                                                              // se acomoda el pelo
    const slide = Math.floor((f - ENTRA) / 3) % 2;
    return stance(76, {
      turn: 0.3, eyes: 'closed',
      arms: [[[65, 116], [66, 122]], [[95, 108], [88 - slide, 102 + slide * 3]]],
      grip: [1],
    });
  }
  if (f < MIRA) return stance(76, { turn: 0.8, arms: [[[65, 116], [66, 122]], [[87, 116], [86, 122]]] });
  if (f < BRAZOS) {                                                            // brazos cruzados
    return stance(76, { turn: 0.5, arms: [[[64, 118], [86, 113]], [[88, 119], [66, 114]]], grip: [0, 1] });
  }
  if (f < ANIME) {                                                             // mano junto al ojo
    return stance(76, {
      head: [77, 93], turn: 0.3,
      arms: [[[66, 116], [72, 121]], [[93, 110], [89, 98]]],
      grip: [1],
    });
  }
  if (f < GIRO) {                                                              // mira sobre el hombro
    return stance(76, { turn: -0.8, chest: [78, 107], arms: [[[68, 116], [69, 122]], [[88, 116], [90, 122]]] });
  }
  if (f < CHISPAS) return stance(76, { turn: 0.8, arms: [[[66, 116], [68, 120]], [[91, 112], [100, 108]]], grip: [1] });
  if (f < MEWING) {                                                            // mewing: serio, dedo en la mandíbula
    return stance(76, { turn: 0.8, arms: [[[65, 116], [66, 122]], [[91, 115], [87, 105]]], grip: [1] });
  }
  if (f < SIX7) {                                                              // «67»: las manos suben y bajan
    const up = Math.floor(f / 3) % 2;
    return stance(76, { arms: [[[63, 117], [60, up ? 109 : 116]], [[89, 117], [92, up ? 116 : 109]]], grip: [0, 1] });
  }
  if (f < VOLTERETA) {
    const k = f - SIX7;
    if (k >= SALTO && k < ATERRIZA) return TUCK;
    return {                                                                   // impulso y aterrizaje
      head: [74, 101], chest: [73, 112], hip: [71, 123], turn: 0.7, eyes: 'open', profile: true,
      legs: [[[82, 125], [75, 131], 1], [[86, 126], [80, 131], 1]],
      arms: [[[64, 119], [58, 123]], [[76, 121], [84, 123]]],
    };
  }
  return standing(76, { eyes: f < VOLTERETA + 10 ? 'closed' : 'open' });
}

// cuerpo recogido: se gira entero en cuartos de vuelta, sin estirar nada
const TUCK = {
  head: [76, 101], chest: [75, 111], hip: [73, 120], turn: 0.7, eyes: 'closed', profile: true,
  legs: [[[84, 113], [80, 123], 1], [[87, 117], [83, 126], 1]],
  arms: [[[66, 119], [81, 117]], [[89, 117], [86, 120]]],
};

/** Giro y desplazamiento del salto en el cuadro t; null cuando tiene los pies en el suelo. */
function spinAt(t) {
  const k = (t % CIERRE) - SIX7 - SALTO;
  if (k < 0 || k >= ATERRIZA - SALTO) return null;
  const [angle, dx, dy] = [[0, 0, -8], [0, 0, -14], [-90, -2, -24], [-90, -3, -28], [-180, -5, -32],
    [-180, -6, -32], [-270, -4, -28], [-270, -3, -22], [0, -1, -14], [0, 0, -6]][k];
  return { angle, dx, dy, center: [76, 112] };
}

const auraPower = (f) => (f < MIRA ? 0 : f < VOLTERETA + 6 ? Math.min(1, (f - MIRA) / 8) : Math.max(0, 1 - (f - VOLTERETA - 6) / 12));

const ROUTINE = {
  id: 'aura-rutina', label: 'Batalla de aura: la rutina', setting: 'outdoor', still: 44,
  dog: { x: 172, y: 140 }, rooster: { x: 24, y: 138 },
  // la sombra se encoge mientras está en el aire
  shadows: (t) => [[76, 134, spinAt(t) ? 11 : 20], [140, 134, 14]],
  flip: spinAt,
  bird: (t) => {
    const f = t % CIERRE;
    const nod = (from) => (f >= from && f < from + 4 ? [1, 2, 2, 1][f - from] : 0);
    return {
      nod: nod(SIX7 + 8) || nod(VOLTERETA - 4) || nod(VOLTERETA + 8),
      glance: f >= SIX7 + SALTO && f < SIX7 + ATERRIZA,                          // sigue el salto con la cabeza
    };
  },
  pose: routinePose,
  aura(g, t) {
    const f = t % CIERRE;
    const power = auraPower(f);
    if (!power) return;
    halo(g, 76, 108, 26, 32, AZUL, power);
    if (f >= BRAZOS - 14) ring(g, t, 76, 133, 24, 5, AZUL, { half: 'back', alpha: power });
    halo(g, 140, 110, 17, 28, '190,130,230', power * 0.9);
  },
  back(s) {                                                                    // rival en silueta
    s.part('lavender', (p) => {
      p.oval(140, 98, 8, 8);
      p.poly([[134, 105], [146, 105], [151, 112], [149, 133], [142, 133], [140, 122], [138, 133], [131, 133], [129, 112]]);
    }, { tone: 1, flat: true });
    s.fill('#f4d8ff', 135, 98, 2, 1);
  },
  held(s, t) {
    const f = t % CIERRE;
    if (f >= CHISPAS && f < MEWING) s.limb('skin', 87, 104, 83, 102, 0.8);       // índice en la mandíbula
  },
  fx(g, t) {
    const f = t % CIERRE;
    const power = auraPower(f);
    const round = Math.floor(t / CIERRE) % 2;
    if (f >= MIRA && f < VOLTERETA + 12) ring(g, t, 76, 133, 24, 5, AZUL, { half: 'front', alpha: power });
    if (f >= ANIME - 10 && f < ANIME) g.map(77 + 1, 93, ['.x.', 'xxx', '.x.'], { x: '#f2fbff' }); // destello en el ojo
    if (f >= ANIME && f < CHISPAS) motes(g, t, 76, 126, 44, 46, AZUL, 10);
    if (f >= GIRO && f < CHISPAS) {
      const p = (f - GIRO) % 7;
      g.rect(100 + p * 4, 108, 3, 1, rgba(AZUL, 0.95));
      g.rect(126 - p * 3, 110, 3, 1, 'rgba(214,160,255,.95)');
      if (p > 3) g.map(112, 107, SPARK, { x: '#fff2c4' });
      drawText(g, round ? '+1000 AURA' : '+500 AURA', 76, 66 - Math.floor((f - GIRO) / 2), '#ffe39a',
        { alpha: f < CHISPAS - 5 ? 1 : (CHISPAS - f) / 5 });
    }
    if (f >= CHISPAS && f < MEWING) {                                          // líneas de enfoque mínimas
      [[88, 98], [89, 101], [88, 104]].forEach(([x, y], i) => { if ((f + i) % 4 < 3) g.rect(x, y, 3, 1, '#fff2c4'); });
      drawText(g, '+AURA', 76, 66, '#ffe39a');
    }
    if (f >= MEWING && f < SIX7) {
      drawText(g, '67', 176, 8, '#fff2c4');                                    // marcador en la esquina
      if (f >= MEWING + 8) drawText(g, '-AURA', 76, 66, '#ffb8b0');
    }
    const landed = f - SIX7 - ATERRIZA;
    if (landed >= 0 && landed < 12) {
      if (landed < 4) {
        g.map(56 - landed, 127, SPARK, { x: '#fff2c4' });
        g.map(92 + landed, 127, SPARK, { x: '#fff2c4' });
      }
      drawText(g, '+AURA', 76, 66 - Math.floor(landed / 3), '#ffe39a', { alpha: landed < 8 ? 1 : (12 - landed) / 4 });
    }
  },
};

/* ---------- momentos tranquilos ---------- */
const MIGAJERO = {
  id: 'migajero', label: 'Migajero', setting: 'room',
  dog: { x: 124, y: 137, pose: 'sit', look: 'left' }, rooster: { x: 40, y: 138 }, shadows: [[80, 134, 20]],
  // encogido dentro del suéter, con las manos juntas
  pose: () => standing(80, {
    head: [80, 97], chest: [80, 109], tilt: 1,
    legs: [[[77, 126], [77, 131], -1], [[83, 126], [83, 131], 1]],
    arms: [[[69, 118], [77, 120]], [[91, 118], [83, 120]]],
    grip: [0, 1],
  }),
  fx(g, t) {
    const p = t % 64;
    const y = 58 + Math.min(p, 40);
    if (p < 52 || t % 4 < 2) g.map(96 + Math.round(Math.sin(t / 5) * 2), y, LITTLE_HEART, { x: '#e06a70' });
    drawText(g, '-100 AURA', 80, 28, '#ffd0c8');
    drawText(g, 'ESPERANDO MIGAJAS', 80, 38, '#fbf0d4');
  },
};

const TIMIDO = {
  id: 'timido', label: 'Me gustas, sin cambiar la cara', setting: 'room',
  dog: { x: 150, y: 137, pose: 'sit', look: 'left' }, rooster: { x: 32, y: 138 }, shadows: [[80, 134, 20]],
  pose: (t) => {
    const lift = Math.min(3, Math.floor((t % 80) / 4));                        // sube el mechón poco a poco
    return standing(80, {
      blush: true, tilt: 1,
      arms: [[[68, 116], [76, 111 - lift]], [[94, 118], [88, 118]]],
      grip: [0, 1],
    });
  },
  held(s, t) {
    const lift = Math.min(3, Math.floor((t % 80) / 4));
    s.limb('hair', 72, 109 - lift, 88, 108 - lift, 2.6, 2);                    // hasta la barbilla
    s.fill('hair.3', 75, 108 - lift, 6, 1);
    s.box('cream', 85, 114, 10, 8, 1);                                         // notita doblada
    s.fill('#c6ae97', 86, 116, 8, 1);
    s.limb('leaf', 92, 118, 95, 109, 0.6);
    s.oval('pink', 95, 108, 2.6, 2.4);
    s.fill('#f4cf6e', 95, 108);
  },
  fx(g, t) { if (t % 80 > 14) bubble(g, '"ME GUSTAS."', 106, 62, 92); },
};

const ESPERANDO = {
  id: 'esperando', label: 'Esperando el mensaje', setting: 'room',
  dog: { x: 160, y: 137, pose: 'curl' }, rooster: { x: 32, y: 136, hammock: true, asleep: true }, shadows: [[86, 134, 26]],
  glow: () => [178, 222, 255],
  pose: () => seated(86, 1, {
    tilt: 2,
    arms: [[[72, 120], [81, 115]], [[100, 120], [91, 115]]],
    grip: [0, 1],
  }),
  back(s) { cushion(s, 86, 134, 'blue', 24); },
  held(s) {
    s.box('dark', 81, 108, 11, 14, 2);                                         // teléfono
    s.fill('#8fc4e8', 90, 110, 1, 10);
    s.fill('#bfe6ff', 82, 108, 9, 1);
    s.fill('#5c6078', 85, 110, 2, 2);
  },
  fx(g, t) {
    g.oval(86, 105, 9, 5, 'rgba(170,215,255,.16)');                            // la pantalla en la cara
    const p = t % 96;
    if (p > 30 && p < 80) {
      drawText(g, 'ESCRIBIENDO', 86, 56, '#cfe6ff');
      bubble(g, '    ', 86, 64, 85);
      const dots = Math.floor(p / 4) % 4;
      for (let i = 0; i < dots; i++) g.rect(80 + i * 5, 69, 2, 2, '#3a2a36');
    }
    for (let i = 0; i < 2; i++) {
      const z = (Math.floor(t / 3) + i * 12) % 24;
      g.map(42 + Math.floor(z / 3), 100 - z, ZED, { x: '#b9b0d8' });
    }
  },
};

const TE_FRIO = {
  id: 'te-frio', label: 'Té frío por distraerse', setting: 'room',
  dog: { x: 158, y: 136 }, rooster: { x: 24, y: 138 }, shadows: [[72, 134, 24], [112, 134, 18]],
  pose: () => seated(70, 1, {
    head: [70, 99], turn: -0.7,
    arms: [[[58, 120], [64, 122]], [[88, 116], [96, 114]]],
    grip: [1],
  }),
  back(s) { cushion(s, 70, 134, 'green', 22); },
  surface(s) { table(s, 112, 116, 20); },
  held(s) {
    s.box('grey', 100, 106, 11, 10, 3);                                        // taza ya fría: sin vapor
    s.limb('grey', 111, 109, 113, 112, 1);
    s.fill('#6b5348', 102, 107, 7, 2);
    s.fill('#8d919c', 103, 111, 5, 1);
  },
};

const AUDIFONOS = {
  id: 'audifonos', label: 'Compartiendo audífonos', setting: 'room',
  dog: { x: 108, y: 135, pose: 'sit', look: 'front' }, rooster: { x: 30, y: 134, hammock: true }, shadows: [[86, 135, 40]],
  pose: (t) => seated(74, 0, {
    head: [74 + [0, 1, 1, 0, -1, -1][Math.floor(t / 6) % 6], 98], eyes: 'closed',
    arms: [[[61, 120], [68, 124]], [[88, 119], [92, 125]]],
    grip: [1],
  }),
  back(s) {                                                                    // una mantita para los dos
    s.oval('lavender', 90, 133, 40, 5);
    for (let x = 58; x <= 124; x += 11) s.fill('lavender.3', x, 131, 2, 5);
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
    rising(g, Math.floor(t / 2), { x: 52, y: 100, rows: NOTE, colors: [INK, '#8b74a0'], count: 2, height: 40 });
    rising(g, Math.floor(t / 2) + 17, { x: 120, y: 94, rows: NOTE, colors: ['#4f7068', INK], count: 2, height: 40 });
  },
};

/* ---------- la colección de ponis (figuras propias) ---------- */
const PONY = [
  '.....mm.......',
  '...hhBmm......',
  '..hBBBBmm.....',
  '.hBkBBBmm.....',
  '.hBBBBBmm.....',
  '..hhBBBm......',
  '....hBBBBBhMM.',
  '....hBBBBBhMMm',
  '....hBBBBBh.Mm',
  '....hBh.hBh.mm',
  '....hBh.hBh...',
  '....ooo.ooo...',
];
// [cuerpo, contorno, crin, sombra de la crin] en pastel apagado
const COATS = [
  ['#e8b4bd', '#8a5468', '#9c7fb8', '#6f5890'],
  ['#b9d3c4', '#557a6c', '#e8c87c', '#b9924e'],
  ['#c9bede', '#665a86', '#e09a9a', '#a96672'],
  ['#f0d9a8', '#8c6a48', '#8cb8c4', '#5d8894'],
  ['#b6cfe4', '#52708c', '#e6a8c4', '#a86e90'],
];

function pony(s, x, y, i, flip = false) {
  const [body, line, mane, shade] = COATS[i];
  const palette = { B: body, h: line, o: line, k: INK, m: mane, M: shade };
  PONY.forEach((row, j) => {
    [...row].forEach((c, k) => { if (palette[c]) s.fill(palette[c], x + (flip ? 13 - k : k), y + j); });
  });
}

const holding = (t) => Math.floor(t / 40) % COATS.length;                        // la figura que toca limpiar
const brushAt = (t) => [[93, 106], [91, 109], [89, 112], [91, 109]][Math.floor(t / 2) % 4];
const SHELF = [[102, 82], [120, 82], [138, 82], [108, 106], [132, 106]];

const PONIS = {
  id: 'ponis', label: SPECIAL_LABELS[2], setting: 'room', special: true,
  dog: { x: 175, y: 140, pose: 'curl' }, rooster: { x: 26, y: 138 }, shadows: [[66, 134, 24], [126, 134, 28]],
  pose: (t) => {
    const [x, y] = brushAt(t);
    return seated(64, 1, {
      head: [65, 99], turn: 0.6, tilt: 1,
      arms: [[[57, 121], [76, 117]], [[84, 119], [x + 4, y]]],
      grip: [0, 1],
    });
  },
  back(s) {                                                                    // estante de dos pisos
    s.box('wood', 101, 93, 3, 42, 1, { tone: 1 });
    s.box('wood', 151, 93, 3, 42, 1, { tone: 1 });
    cushion(s, 64, 134, 'lavender', 22);
  },
  surface(s, t) {
    s.box('wood', 99, 94, 56, 4, 1);
    s.box('wood', 99, 118, 56, 4, 1);
    SHELF.forEach(([x, y], i) => { if (i !== holding(t)) pony(s, x, y, i); });    // falta la que tiene en la mano
  },
  held(s, t) {
    pony(s, 74, 105, holding(t), true);
    const [x, y] = brushAt(t);
    s.limb('wood', x + 4, y, x - 1, y, 1);                                       // cepillo suave
    s.box('cream', x - 3, y - 2, 3, 5, 1, { tone: 3 });
  },
  fx(g, t) {
    const [x, y] = brushAt(t);
    for (let i = 0; i < 6; i++) {
      const p = (t + i * 3) % 14;
      const px = x - 2 + Math.round((i - 2.5) * p * 0.5);
      g.rect(px, y - 3 - p, 1, 1, i % 2 ? '#fff6d6' : '#e8dcc0');
    }
    if (t % 40 < 6) g.map(84, 100, SPARK, { x: '#fff6d6' });
  },
};

export const ALL_ACTIVITIES = [...ACTIVITIES, ROUTINE, MIGAJERO, TIMIDO, ESPERANDO, TE_FRIO, AUDIFONOS, PONIS];
