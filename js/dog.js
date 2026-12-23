// El perrito autista, con anatomía de cuadrúpedo. Mira hacia la izquierda.
// Se mueve a su ritmo: respira despacio, mece la cola sin prisa y, siempre
// lleva sus protectores diminutos, sobre las orejas y nunca sobre la cara.
//
// pose: 'lie' (echado) | 'sit' (sentado) | 'curl' (acurrucado)

const NOSE = '#2a141f';

function tail(s, x, y, t, happy) {
  const wag = [0, 1, 2, 2, 1, 0][Math.floor(t / (happy ? 2 : 6)) % 6];
  s.part('fur', (p) => {
    p.limb(x, y, x + 5, y - 3 - wag, 2.4, 2);
    p.limb(x + 5, y - 3 - wag, x + 6, y - 8 - wag, 2, 1.4);
  });
  s.oval('furCream', x + 6, y - 8 - wag, 1.6, 1.8);
}

function paw(s, x0, y0, x1, y1, far) {
  s.limb(far ? 'furDark' : 'fur', x0, y0, x1, y1, 2.2, 1.9);
  s.oval(far ? 'furDark' : 'furCream', x1 - 1, y1, 2.6, 1.7);
  s.fill('furCream.1', x1 - 2, y1 + 1);
}

/** Protectores auditivos diminutos: una diadema fina y dos almohadillas sobre las orejas. */
function muffs(s, hx, hy) {
  s.part('dark', (p) => {
    p.limb(hx - 7, hy - 4, hx - 4, hy - 8, 0.6);
    p.limb(hx - 4, hy - 8, hx + 4, hy - 8, 0.6);
    p.limb(hx + 4, hy - 8, hx + 7, hy - 4, 0.6);
  });
  [-8, 8].forEach((dx) => {
    s.oval('red', hx + dx, hy - 2, 1.8, 2.6);
    s.fill('red.3', hx + dx, hy - 3, 1, 2);
  });
}

function head(s, hx, hy, t, o) {
  const up = o.look === 'up' ? -2 : 0;
  const ear = Math.floor(t / 24) % 3 === 0 && t % 24 < 4 ? 1 : 0;              // la oreja se acomoda
  s.oval('fur', hx, hy, 8.5, 7.5);
  // orejas caídas, a los lados de la cara
  s.limb('furDark', hx - 7, hy - 4, hx - 9 - ear, hy + 4, 1.8, 2.5);
  s.limb('furDark', hx + 7, hy - 4, hx + 9, hy + 4 + ear, 1.8, 2.5);
  s.poly('furCream', [[hx - 2, hy - 7], [hx + 1, hy - 7], [hx + 1, hy + 2], [hx - 3, hy + 2]], { line: false });
  // hocico diferenciado
  s.part('furCream', (p) => {
    p.oval(hx - 3, hy + 3 + up / 2, 5, 3.4);
    p.oval(hx, hy + 4 + up / 2, 4.5, 2.6);
  });
  const dx = o.look === 'left' ? -1 : 0;
  [-4, 2].forEach((ex) => {
    const x = hx + ex + dx;
    const y = hy - 1 + up;
    if (o.happy || o.blink) {
      s.fill(NOSE, x - 1, y + 1);
      s.fill(NOSE, x, y + 2, 2, 1);
      s.fill(NOSE, x + 2, y + 1);
    } else {
      s.fill(NOSE, x, y, 2, 3);
      s.fill('#fff4dc', x, y);
      s.fill('furCream.2', x, y - 2, 2, 1);                                    // ceja
    }
  });
  s.fill(NOSE, hx - 7 + dx, hy + 1 + up, 3, 2);
  s.fill('#7d5a62', hx - 6 + dx, hy + 1 + up);
  s.fill('furCream.0', hx - 5, hy + 4 + up / 2, 1, 1);
  s.fill('furCream.0', hx - 4, hy + 5 + up / 2, 2, 1);
  s.fill('furCream.0', hx - 6, hy + 5 + up / 2, 1, 1);
  if (o.happy) s.fill('#e58a80', hx - 4, hy + 6, 2, 1);
  if (o.muffs) muffs(s, hx, hy);
}

function bandana(s, x, y) {
  s.part('blue', (p) => {
    p.limb(x - 6, y, x + 5, y, 1.6);
    p.poly([[x - 4, y], [x + 4, y], [x - 1, y + 6]]);
  });
  s.fill('gold.3', x - 1, y + 2);
}

function lying(s, x, y, t, o) {
  const breath = o.breath;
  paw(s, x - 2, y - 5, x - 11, y - 4, true);                                   // delantera del fondo
  paw(s, x + 9, y - 6, x + 3, y - 4, true);                                    // trasera del fondo
  tail(s, x + 14, y - 6, t, o.happy);
  s.part('fur', (p) => {                                                       // lomo y pecho
    p.oval(x + 3, y - 8 - breath / 2, 11, 6 + breath / 2);
    p.oval(x - 4, y - 8, 6.5, 7);
  });
  s.oval('furCream', x - 6, y - 6, 4.5, 4.5);
  s.oval('fur', x + 10, y - 6, 6, 5.5);                                        // muslo
  paw(s, x + 11, y - 2, x + 3, y - 1, false);
  paw(s, x - 5, y - 2, x - 15, y - 1, false);
  const up = o.look === 'up' ? -2 : 0;
  head(s, x - 8, y - 18 + up, t, o);
  bandana(s, x - 7, y - 11 + up / 2);
  return { x: x - 19, y: y - 29, w: 42, h: 31 };
}

function sitting(s, x, y, t, o) {
  const breath = o.breath;
  paw(s, x + 1, y - 9, x - 1, y - 2, true);
  tail(s, x + 9, y - 5, t, o.happy);
  s.part('fur', (p) => {                                                       // grupa y espalda inclinada
    p.oval(x + 4, y - 7, 7.5, 6.5);
    p.limb(x + 3, y - 8, x - 3, y - 15, 6, 5.5 + breath / 2);
  });
  s.oval('furCream', x - 4, y - 11, 4, 6);
  s.limb('fur', x - 6, y - 11, x - 7, y - 2, 2.4, 2);                          // pata delantera
  s.oval('furCream', x - 8, y - 1, 2.8, 1.7);
  s.oval('fur', x + 5, y - 5, 5, 4.5);                                         // muslo
  paw(s, x + 6, y - 2, x, y - 1, false);
  head(s, x - 4, y - 24, t, o);
  bandana(s, x - 3, y - 17);
  return { x: x - 15, y: y - 35, w: 32, h: 37 };
}

function curled(s, x, y, t, o) {
  const breath = o.breath;
  s.part('fur', (p) => {
    p.oval(x + 2, y - 7 - breath / 2, 14, 7 + breath / 2);
    p.oval(x + 8, y - 6, 8, 6);
  });
  s.oval('furDark', x + 9, y - 6 - breath / 2, 5, 3.5, { line: false });
  paw(s, x + 8, y - 2, x + 1, y - 1, false);
  const hx = x - 9;
  const hy = y - 8;
  s.oval('fur', hx, hy, 8, 6.5);
  s.part('furCream', (p) => p.oval(hx - 3, hy + 3, 5, 2.8));
  s.fill(NOSE, hx - 7, hy + 1, 3, 2);
  s.fill(NOSE, hx - 4, hy - 1, 3, 1);
  s.fill(NOSE, hx + 2, hy - 1, 3, 1);
  if (o.happy) s.fill('#e58a80', hx - 4, hy + 5, 2, 1);
  s.limb('furDark', hx - 5, hy - 5, hx - 9, hy + 2, 2, 2.6);
  s.limb('furDark', hx + 5, hy - 5, hx + 8, hy + 2, 2, 2.6);
  s.part('fur', (p) => {                                                       // cola que lo abraza
    p.limb(x + 15, y - 5, x + 8, y - 1, 2.6, 2.2);
    p.limb(x + 8, y - 1, x - 2, y - 1, 2.2, 1.6);
  });
  s.oval('furCream', x - 2, y - 1, 2, 1.5);
  s.limb('blue', hx + 4, hy + 4, hx + 8, hy + 1, 1.2);
  if (o.muffs) muffs(s, hx, hy);
  return { x: x - 19, y: y - 20, w: 38, h: 22 };
}

/**
 * Dibuja al perrito sobre el suelo en (x, y) y devuelve su zona tocable.
 * o: { pose, look: 'left' | 'front' | 'up', muffs, happy, breath, blink }
 */
export function drawDog(s, x, y, t, o = {}) {
  if (o.pose === 'curl') return curled(s, x, y, t, o);
  if (o.pose === 'sit') return sitting(s, x, y, t, o);
  return lying(s, x, y, t, o);
}

/** Su mantita: el rincón seguro. Va en la capa del fondo. */
export function blanket(g, x, y) {
  g.oval(x, y - 2, 25, 7, '#5f4468');
  g.oval(x, y - 3, 23, 5, '#8c6e93');
  g.oval(x - 3, y - 4, 17, 3, '#a98bab');
  for (let dx = -18; dx <= 18; dx += 9) g.rect(x + dx, y - 7, 2, 10, 'rgba(244,232,204,.28)');
}
