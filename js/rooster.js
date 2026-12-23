// El gallo punk: copete oscuro, collar de tachuelas y patas naranjas.
// Se dibuja con mapas de píxeles para que no se estire ni se deforme.
// Los mapas miran a la izquierda; `flip` lo gira hacia la derecha.

const PALETTE = {
  O: '#211f2b', // contorno tinta
  c: '#3b3d4a', // copete
  h: '#525668', // brillo del copete
  G: '#666870', // plumas
  L: '#7c7f89', // luz
  d: '#474854', // sombra
  k: '#1b1823', // ojo
  w: '#d9dae6', // tachuelas y brillos
  s: '#8b8c9f',
  o: '#d0742c', // pico y patas
  y: '#eca04a',
};

const HEAD = [
  '..OOOOO.........',
  '..OcccchOOO.....',
  '..OchcccchcOO...',
  '...OccccchcccO..',
  '...OcOLGGGcccO..',
  '....OLGGGGGccO..',
  '....OGGkkGGGOO..',
  '.OOOOGGkkwGGO...',
  'OyyyyyGGwGGGO...',
  'OooooOGGGwGGO...',
  '.OOOOdGGGGGO....',
  '....OdGGGGGO....',
];

const COLLAR = [
  '...wOOOOOOOOw...',
  '..wsOOwOOwOOsw..',
  '.....w....w.....',
];

const BODY = [
  '....OLLGGGGGOOOO........',
  '...OLGGGGGGGGGGGOOOOOOO.',
  '..OLGGGGGGGGGGGGGGGGGGGO',
  '..OGGGGGGGGGOGGGGGGGGGGO',
  '..OGGGGGGGGGOGGGGGGGGGGO',
  '..OGGGGGGGGGOGGGGGGGGGO.',
  '..OGGGGGGGGGGOGGGGGGGGO.',
  '..OdddGGGGGGGGOOGGGGGO..',
  '...OddddGGGGGGGGOOOOO...',
  '....OdddddddddddddddO...',
  '.....OOddddddddddOOO....',
  '.......OOOOOOOOOO.......',
];

const LEGS = [
  '........OoO...OoO.......',
  '........OoO...OoO.......',
  '......OyyooOOOyyooO.....',
  '......OooOooOOooOooO....',
];

export const ROOSTER_SIZE = { w: 24, h: 30 };

function paint(s, rows, x, y, flip, width = 24, offset = 0) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = PALETTE[row[i]];
      if (color) s.fill(color, x + (flip ? width - 1 - (i + offset) : i + offset), y + j);
    }
  });
}

/** Hamaca entre dos postes. `part`: 'back' (antes del gallo) o 'front' (lo envuelve). */
export function drawHammock(s, x, y, sway, part) {
  const cx = x + sway;
  if (part === 'back') {
    [-21, 21].forEach((dx) => s.limb('wood', x + dx, y - 24, x + dx * 1.12, y, 1.4));
    s.limb('cream', x - 21, y - 23, cx - 13, y - 9, 0.4);
    s.limb('cream', x + 21, y - 23, cx + 13, y - 9, 0.4);
    return;
  }
  s.part('terra', (p) => p.poly([[cx - 15, y - 10], [cx - 8, y - 7], [cx + 8, y - 7], [cx + 15, y - 10],
    [cx + 10, y - 2], [cx - 10, y - 2]]));
  for (let i = -8; i <= 8; i += 8) s.fill('mustard.3', cx + i - 1, y - 6, 2, 4);
}

/**
 * Dibuja al gallo apoyado en (x, y), centrado. Devuelve su zona tocable.
 * o: { flip, breath, blink, glance, shake, nod, sitting }
 */
export function drawRooster(s, x, y, o = {}) {
  const left = Math.round(x - ROOSTER_SIZE.w / 2);
  const top = y - ROOSTER_SIZE.h + 1;
  const flip = Boolean(o.flip);
  const down = (o.breath ? 1 : 0) + (o.nod || 0);

  if (!o.sitting) paint(s, LEGS, left, y - 3, flip);
  // la cola se sacude un píxel sin mover el resto del cuerpo
  const body = BODY.map((row) => row.slice(0, 17) + '.'.repeat(row.length - 17));
  const tail = BODY.map((row) => '.'.repeat(17) + row.slice(17));
  paint(s, body, left, top + 14, flip);
  paint(s, tail, left, top + 14 - (o.shake ? 1 : 0), flip);

  // al echar un vistazo atrás, la cabeza se gira sin estirar el cuello
  const headFlip = o.glance ? !flip : flip;
  const rows = o.blink
    ? HEAD.map((row, j) => (j === 6 ? row.replace('kk', 'GG') : j === 7 ? row.replace('kkw', 'OOG') : row))
    : HEAD;
  const headAt = o.glance ? 0 : 1;
  const headX = flip ? left + (ROOSTER_SIZE.w - 16 - headAt) : left + headAt;
  paint(s, COLLAR, headX, top + 12 + down, flip, 16);
  paint(s, rows, headX, top + 1 + down, headFlip, 16);

  return { x: left, y: top, w: ROOSTER_SIZE.w, h: ROOSTER_SIZE.h };
}
