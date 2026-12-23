// Sprites de la interfaz (stickers, iconos, chinchetas) dibujados como mapas de texto.
// Cada letra es un color de PALETTE; el punto es transparente.

export const PALETTE = {
  k: '#3b2f27', // tinta
  r: '#b9544a', // rojo ladrillo
  p: '#e39a92', // rosa
  y: '#e8b84a', // mostaza
  c: '#f7eed8', // crema
  g: '#7f9a68', // salvia
  b: '#6f98a8', // azul lavado
  l: '#9c86b0', // lavanda
  w: '#a8754d', // madera
  s: '#9a948a', // metal
};

const SPRITES = {
  heart: [
    '..........', '.kk....kk.', 'krrk..krrk', 'krcrkkrrrk', 'krrrrrrrrk',
    '.krrrrrrk.', '..krrrrk..', '...krrk...', '....kk....', '..........',
  ],
  star: [
    '....kk....', '....kk....', '...kyyk...', 'kkkkycykkk', '.kyyyyyyk.',
    '..kyyyyk..', '..kyyyyk..', '.kyykkyyk.', '.kkk..kkk.', '..........',
  ],
  flower: [
    '...kkk....', '..kpppk...', '.kkpppkk..', 'kpppyppp k', 'kppyyyppk.',
    '.kkpypkk..', '..kpppk...', '...kgk....', '.ggkgkgg..', '....g.....',
  ],
  dog: [
    '..kkkkkk..', '.kyyccyyk.', 'kwkyccykwk', 'kwkyccykwk', 'kwkkccwwwk',
    'kkkcccckkk', '..kcckkck.', '..kccccck.', '..kbbbbbk.', '...kkkkk..',
  ],
  cup: [
    '...s..s...', '..s..s....', '...s..s...', '.kkkkkkk..', '.kbbbbbkkk',
    '.kbcbbbk.k', '.kbbbbbkkk', '.kbbbbbk..', '..kkkkk...', 'kkkkkkkkk.',
  ],
  moon: [
    '....kkk...', '..kkyyk...', '.kyyyk....', '.kyyk.....', 'kyyyk.....',
    'kyyyk.....', '.kyyyk..k.', '.kyyyykkk.', '..kkyyyk..', '....kkk...',
  ],
  note: [
    '....kkkkk.', '....klllk.', '....kkkkk.', '....k...k.', '....k...k.',
    '....k...k.', '.kkkk.kkk.', 'klllkklllk', 'klllkklllk', '.kkk..kkk.',
  ],
  leaf: [
    '......kkk.', '....kkggk.', '...kgggkk.', '..kgggkgk.', '.kgggkggk.',
    '.kggkgggk.', '.kgkgggk..', '..kggkk...', '.kkkk.....', 'kk........',
  ],

  // iconos
  soundOn: [
    '............', '.....k......', '....kk...k..', '.kkkkk..k.k.', '.kyyyk.k..k.',
    '.kyyyk.k..k.', '.kyyyk.k..k.', '.kkkkk..k.k.', '....kk...k..', '.....k......',
  ],
  soundOff: [
    '............', '.....k......', '....kk......', '.kkkkk.r..r.', '.kyyyk..rr..',
    '.kyyyk..rr..', '.kyyyk.r..r.', '.kkkkk......', '....kk......', '.....k......',
  ],
  sun: [
    '.....y......', '.y...y...y..', '..y.....y...', '....kkk.....', '...kyyyk....',
    'yy.kyyyk.yy.', '...kyyyk....', '....kkk.....', '..y.....y...', '.y...y...y..',
  ],
  cloud: [
    '............', '.....kkk....', '....kccck...', '..kkkccckk..', '.kccccccccck',
    'kcccccccccck', '.kkkkkkkkkk.', '............',
  ],
  rain: [
    '....kkk.....', '..kkcccckk..', '.kccccccccck', 'kcccccccccck', '.kkkkkkkkkk.',
    '............', '..b...b...b.', '.b...b...b..', '............', '...b...b....',
  ],
  sunset: [
    '............', '.....kk.....', '...kkyykk...', '..kyyyyyyk..', '.kyyyyyyyyk.',
    'kkkkkkkkkkkk', '.r.rr..rr.r.', '............', '..rr.rr.rr..',
  ],
  auto: [
    '....kkkk....', '..kk....kk.k', '.k........kk', 'k........kkk', 'k...........',
    '...........k', 'kkk........k', 'kk........k.', 'k.kk....kk..', '....kkkk....',
  ],
  export: [
    '....kk....', '....kk....', '....kk....', '.kkkkkkkk.', '..kkkkkk..',
    '...kkkk...', 'k...kk...k', 'kyyyyyyyyk', 'kyyyyyyyyk', 'kkkkkkkkkk',
  ],
  next: [
    '............', '.kk...kk....', '.kyk..kyk...', '.kyyk.kyyk..', '.kyyykkyyyk.',
    '.kyyk.kyyk..', '.kyk..kyk...', '.kk...kk....', '............',
  ],
  pin: [
    '....kkkk....', '...krprrk...', '...krrrrk...', '....krrk....', '....krrk....',
    '..kkrrrrkk..', '..krrrrrrk..', '..kkkkkkkk..', '.....ss.....', '.....ss.....',
    '.....s......',
  ],
  clip: [
    '..ssss..', '.s....s.', 's......s', 's..ss..s', 's.s..s.s', 's.s..s.s', 's.s..s.s', 's.s..s.s',
    's.s..s.s', 's.s..s.s', 's.s..s.s', '..s..s.s', '..s....s', '..s...s.', '...sss..',
  ],
};

/** Devuelve un <svg> nítido del sprite. `label` lo hace visible a lectores de pantalla. */
export function sprite(name, label = '') {
  const rows = SPRITES[name] || SPRITES.heart;
  const width = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = PALETTE[row[x]];
      // la tinta se puede aclarar desde CSS para que no desaparezca de noche
      const fill = row[x] === 'k' ? `var(--px-ink, ${color})` : color;
      if (color) rects += `<rect x="${x}" y="${y}" width="1" height="1" style="fill:${fill}"/>`;
    }
  });
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="px" viewBox="0 0 ${width} ${rows.length}" ${a11y}>${rects}</svg>`;
}

export const STICKERS = [
  { id: 'heart', name: 'corazón' },
  { id: 'star', name: 'estrella' },
  { id: 'dog', name: 'perrito' },
  { id: 'flower', name: 'flor' },
  { id: 'cup', name: 'taza' },
  { id: 'moon', name: 'luna' },
  { id: 'note', name: 'nota musical' },
  { id: 'leaf', name: 'hoja' },
];
