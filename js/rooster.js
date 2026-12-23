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

/**
 * Dibuja al gallo apoyado en (x, y), centrado. Devuelve su zona tocable.
 * o: { flip, breath, blink, glance, shake }
 */
export function drawRooster(s, x, y, o = {}) {
  const left = Math.round(x - ROOSTER_SIZE.w / 2);
  const top = y - ROOSTER_SIZE.h + 1;
  const flip = Boolean(o.flip);
  const down = o.breath ? 1 : 0;

  paint(s, LEGS, left, y - 3, flip);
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
