// Letra pixelada de 3×5 para los textos dentro de la escena.
// Cada glifo son cinco filas; cada dígito (0–7) enciende tres columnas.

const GLYPHS = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755',
  I: '72227', J: '11152', L: '44447', N: '65555', O: '25552', P: '65644', R: '65655',
  S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', Y: '55222',
  0: '75557', 1: '26227', 5: '74616', 6: '74757', 7: '71122',
  '+': '02720', '-': '00700', '.': '00002', '"': '55000', '·': '00200', ' ': '00000',
};

// la M necesita cinco columnas para no confundirse con la H
const WIDE = { M: ['10001', '11011', '10101', '10001', '10001'] };

const rowsOf = (char) => WIDE[char]
  || [...(GLYPHS[char] || GLYPHS[' '])].map((n) => Number(n).toString(2).padStart(3, '0'));

export const textWidth = (str) => [...str].reduce((w, c) => w + rowsOf(c)[0].length + 1, -1);

/** Escribe `str` centrado en cx, sobre una plaquita oscura para que se lea en cualquier fondo. */
export function drawText(g, str, cx, y, color, { alpha = 1, plate = 'rgba(36,26,42,.82)' } = {}) {
  const x0 = Math.round(cx - textWidth(str) / 2);
  g.ctx.save();
  g.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  if (plate) g.rect(x0 - 2, y - 2, textWidth(str) + 4, 9, plate);
  let left = x0;
  [...str].forEach((char) => {
    const rows = rowsOf(char);
    rows.forEach((row, j) => {
      [...row].forEach((bit, k) => { if (bit === '1') g.rect(left + k, y + j, 1, 1, color); });
    });
    left += rows[0].length + 1;
  });
  g.ctx.restore();
}

/** Globo minimalista con un texto y una colita hacia quien habla. */
export function bubble(g, str, cx, y, tailX = cx) {
  const w = textWidth(str) + 8;
  const x = Math.round(cx - w / 2);
  g.rect(x + 1, y, w - 2, 11, '#3a2a36');
  g.rect(x, y + 1, w, 9, '#3a2a36');
  g.rect(x + 1, y + 1, w - 2, 9, '#fbf0d4');
  g.rect(tailX - 1, y + 10, 4, 2, '#3a2a36');
  g.rect(tailX, y + 10, 2, 2, '#fbf0d4');
  g.rect(tailX, y + 12, 2, 1, '#3a2a36');
  if (str) drawText(g, str, cx, y + 3, '#3a2a36', { plate: null });
}
