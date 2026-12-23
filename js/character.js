// El personaje, construido sobre un esqueleto sencillo (cabeza, hombros,
// cadera, rodillas, codos y manos) para que cada actividad tenga su postura.
//
// pose = {
//   head:  [x, y]   centro de la cabeza
//   chest: [x, y]   punto medio entre los hombros
//   hip:   [x, y]
//   turn:  -1..1    giro de la cabeza (1 = de perfil hacia la derecha)
//   tilt:  px       cuánto baja la cara al mirar abajo (negativo: arriba)
//   eyes:  'open' | 'closed' | 'happy'    //   legs:  [[rodilla, tobillo, mira], …]  la primera es la pierna del fondo
//   arms:  [[codo, mano] | null, [codo, mano] | null]   izquierda y derecha
//   grip:  [0, 1]   manos que se repintan por delante del objeto que sujetan
//   outfit: 'miku' | 'bare'    hair: 'miku'    scarf, clip: boolean
// }
// anim = { breath, lag, blink, sway }  (lag va un cuadro por detrás)

const OUTFITS = {
  cozy: { top: 'cardigan', inner: 'shirt', sleeve: 'cardigan', cuff: 'cardigan', leg: 'pants', sock: 'cream', shoe: 'slipper' },
  miku: { top: 'grey', inner: 'grey', sleeve: 'dark', cuff: 'miku', leg: 'skin', sock: 'dark', shoe: 'dark' },
  bare: { top: 'skin', inner: 'skin', sleeve: 'skin', cuff: 'skin', leg: 'skin', sock: 'skin', shoe: 'skin' },
};

const wear = (pose) => OUTFITS[pose.outfit || 'cozy'];
const EYE = '#3a1f2b';

/** Desplaza el tren superior al respirar. */
const lift = ([x, y], dy) => [x, y + dy];

export function drawHair(s, pose, anim, layer) {
  const mat = pose.hair || 'hair';
  const [hx, hy] = lift(pose.head, anim.breath);
  const turn = pose.turn || 0;
  const sway = anim.sway;
  const back = hx - turn * 2;

  if (layer === 'back') {
    // melena larga y redondeada que cae hasta rodear los hombros
    s.part(mat, (p) => {
      p.oval(back, hy - 2, 12, 11);
      p.poly([[back - 12, hy - 2], [back + 12, hy - 2], [back + 12, hy + 9], [back + 8 + sway, hy + 14],
        [back - 8 + sway, hy + 14], [back - 12, hy + 9]]);
    }, { tone: 1 });
    return;
  }

  const fx = hx + Math.round(turn * 3);
  // coronilla y flequillo ladeado, con raya que deja ver la frente
  s.part(mat, (p) => {
    p.oval(hx, hy - 6, 11.5, 6.5);
    p.poly([[hx - 12, hy - 6], [hx + 12, hy - 6], [fx + 11, hy + 1], [fx + 8, hy - 3], [fx + 5, hy - 5],
      [fx + 2, hy - 3], [fx - 2, hy - 1], [fx - 6, hy], [fx - 9, hy - 1], [fx - 11, hy + 2]]);
  });
  // mechones laterales, con su propio retraso
  if (turn < 0.5) s.limb(mat, hx + 10.5, hy - 3, hx + 10 + sway, hy + 10, 2, 1.3);
  s.limb(mat, hx - 10.5, hy - 3, hx - 10 + sway, hy + 11, 2.2, 1.4);
  // reflejos fríos en mechas inclinadas, para que se lea como cabello
  [[-8, -7], [-7, -8], [-6, -9], [-5, -10], [-4, -10], [-3, -11], [-4, -6], [-3, -7], [-2, -8], [-1, -8], [6, -9], [7, -8], [8, -7]]
    .forEach(([x, y]) => s.fill(`${mat}.3`, hx + x, hy + y));
  [[5, -8], [4, -7], [3, -6], [2, -6], [1, -5], [0, -5], [-1, -4], [7, -5], [8, -4]]
    .forEach(([x, y]) => s.fill(`${mat}.1`, fx + x, hy + y));
}

export function drawFace(s, pose, anim) {
  const [hx, hy] = lift(pose.head, anim.breath);
  const turn = pose.turn || 0;
  const tilt = pose.tilt || 0;
  const fx = hx + Math.round(turn * 3);
  const ey = hy + 3 + tilt;

  // orejas a la altura de los ojos (de perfil solo se ve una)
  if (turn > 0.5) s.oval('skin', hx - 4, ey + 1, 1.8, 2.4);
  else {
    s.oval('skin', hx - 10, ey + 1, 1.6, 2.2);
    s.oval('skin', hx + 10, ey + 1, 1.6, 2.2);
  }
  // rostro redondeado con mandíbula suave
  s.part('skin', (p) => {
    p.oval(fx, hy + 1, 9, 7.5);
    p.oval(fx + turn, hy + 4, 7.5, 5.5);
    if (turn > 0.5) p.oval(fx + 9, ey + 2, 1.2, 1);           // nariz de perfil
  });

  const closed = anim.blink || pose.eyes === 'happy' || pose.eyes === 'closed';
  const eyes = turn > 0.5 ? [fx + 1, fx + 6] : [fx - 5, fx + 3];
  eyes.forEach((x) => {
    if (closed) s.fill(EYE, x, ey + 1, 3, 1);
    else {
      s.fill(EYE, x, ey - 1, 2, 4);
      s.fill('#fff4dc', x, ey - 1);
      s.fill('#8c4f3c', x + 1, ey + 2);
    }
  });
  const blush = pose.blush ? 3 : 2;                              // rubor: un poco más si hay timidez
  s.fill('#e58a80', fx - 8, ey + 4, blush, 1);
  if (turn <= 0.5) s.fill('#e58a80', fx + 8 - blush, ey + 4, blush, 1);
  if (pose.blush) s.fill('#eda597', fx - 7, ey + 5, 2, 1);
  const mx = turn > 0.5 ? fx + 5 : fx - 1;
  s.fill('#8a3440', mx, ey + 5, 2, 1);
}

export function drawHead(s, pose, anim) {
  drawFace(s, pose, anim);
  drawHair(s, pose, anim, 'front');
  if (pose.clip !== false) {
    const [hx, hy] = lift(pose.head, anim.breath);
    s.fill('gold.3', hx + 8, hy - 5, 1, 3);
    s.fill('gold.3', hx + 7, hy - 4, 3, 1);
    s.fill('#fff4dc', hx + 8, hy - 4);
  }
}

function drawLeg(s, pose, from, [knee, ankle, dir = 0], far) {
  const w = wear(pose);
  const tone = far ? { tone: 1 } : undefined;
  s.part(w.leg, (p) => {
    p.limb(from[0], from[1], knee[0], knee[1], 3, 2.6);
    p.limb(knee[0], knee[1], ankle[0], ankle[1], 2.6, 2);
  }, tone);
  // rodilla y calceta
  s.fill(`${w.leg}.1`, knee[0] - 1, knee[1] + 1, 3, 1);
  if (pose.outfit === 'miku') s.limb('dark', knee[0], knee[1] + 1, ankle[0], ankle[1], 2.5, 2.1, tone);
  s.limb(w.sock, ankle[0], ankle[1] - 1, ankle[0], ankle[1], 1.8, 1.8, tone);
  s.oval(w.shoe, ankle[0] + dir * 2, ankle[1] + 2, 3.6, 2, tone);
}

function drawTorso(s, pose, anim) {
  const w = wear(pose);
  const [cx, cy] = lift(pose.chest, anim.breath);
  const [px, py] = pose.hip;
  s.limb('skin', cx, cy - 4, cx, cy, 2.4);                                    // cuello
  // hombros caídos y prenda holgada
  s.part(w.top, (p) => {
    p.poly([[cx - 3, cy - 2], [cx + 3, cy - 2], [cx + 7, cy], [cx + 9, cy + 4], [px + 8, py - 1],
      [px + 7, py + 2], [px - 7, py + 2], [px - 8, py - 1], [cx - 9, cy + 4], [cx - 7, cy]]);
  });
  if (pose.outfit === 'bare') return;
  s.poly(w.inner, [[cx - 3, cy - 2], [cx + 3, cy - 2], [px + 1, py - 2], [px - 1, py - 2]], { line: false });
  s.fill(`${w.top}.1`, cx - 6, cy + 6, 1, 4);                                  // pliegues
  s.fill(`${w.top}.1`, cx + 5, cy + 8, 2, 1);
  s.fill(`${w.top}.1`, px - 5, py - 3, 3, 1);
  s.fill(`${w.top}.1`, px - 6, py, 13, 1);                                     // puño del bajo
  s.fill('gold.2', (cx + px) / 2 + 2, (cy + py) / 2);                          // botones
  s.fill('gold.2', (cx + px) / 2 + 2, (cy + py) / 2 + 4);
  if (pose.outfit === 'miku') {
    s.poly('miku', [[cx - 2, cy - 1], [cx + 2, cy - 1], [cx + 1, cy + 9], [cx + anim.sway, cy + 12], [cx - 1, cy + 9]]);
  }
}

/** Un mechón largo que abraza el cuello como una bufanda y cae sobre el pecho. */
function drawHairWrap(s, pose, anim) {
  const mat = pose.hair || 'hair';
  const [cx, cy] = lift(pose.chest, anim.breath);
  const wave = anim.sway;
  s.part(mat, (p) => {
    p.limb(cx - 8, cy - 2, cx - 2, cy + 1, 2.6);
    p.limb(cx - 2, cy + 1, cx + 6, cy - 1, 2.2, 1.6);
    p.limb(cx - 5, cy + 1, cx - 5 + wave, cy + 10, 2.4, 1.2);
  });
  s.fill(`${mat}.3`, cx - 6, cy, 4, 1);
  s.fill(`${mat}.3`, cx - 6 + wave, cy + 5, 1, 3);
}

/** Capas detrás de los brazos: pelo trasero, piernas, torso y cabeza. */
export function drawCharacterBase(s, pose, anim) {
  drawHair(s, pose, anim, 'back');
  const [px, py] = pose.hip;
  (pose.legs || []).forEach((leg, i) => {
    if (leg) drawLeg(s, pose, [px + (i ? 3 : -3), py], leg, i === 0 && pose.profile);
  });
  drawTorso(s, pose, anim);
  if (pose.outfit === 'miku') {
    s.poly('dark', [[px - 8, py - 3], [px + 8, py - 3], [px + 11 + anim.sway, py + 4], [px - 11 + anim.sway, py + 4]]);
    s.fill('miku.2', px - 9 + anim.sway, py + 3, 19, 1);
  }
  if (pose.scarf !== false) drawHairWrap(s, pose, anim);
  drawHead(s, pose, anim);
}

const shoulder = (pose, anim, i) => [pose.chest[0] + (i ? 7 : -7), pose.chest[1] + 2 + anim.breath];

export function drawHand(s, pose, i) {
  const arm = pose.arms?.[i];
  if (!arm) return;
  const [x, y] = arm[1];
  s.oval('skin', x, y, 2.2, 2);
  s.fill('skin.1', x + (i ? -1 : 1), y + 1, 2, 1);                             // pulgar
}

/** Brazos con codo: hombro → codo → mano. */
export function drawArms(s, pose, anim) {
  const w = wear(pose);
  (pose.arms || []).forEach((arm, i) => {
    if (!arm) return;
    const [elbow, hand] = arm;
    const from = shoulder(pose, anim, i);
    s.part(w.sleeve, (p) => {
      p.limb(from[0], from[1], elbow[0], elbow[1], 2.8, 2.4);
      p.limb(elbow[0], elbow[1], hand[0], hand[1], 2.4, 2);
    });
    s.fill(`${w.sleeve}.1`, elbow[0] - 1, elbow[1], 2, 1);                       // pliegue del codo
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const len = Math.hypot(dx, dy) || 1;
    s.limb(w.cuff, hand[0] - (dx / len) * 3.5, hand[1] - (dy / len) * 3.5,
      hand[0] - (dx / len) * 2.5, hand[1] - (dy / len) * 2.5, 2.3);
    drawHand(s, pose, i);
  });
}
