// Compone cada cuadro, de atrás hacia delante:
//   drawBackground → sombras de contacto → aura → objetos del fondo → drawCharacterBase
//   → superficies → brazos → objetos en la mano → gallo y perrito → dedos → partículas

import { W, H, painter, noise } from './pixel.js';
import { createSprite, lightingFor } from './raster.js';
import { room, roomLight, outdoor, bathroom } from './scenery.js';
import { drawCharacterBase, drawArms, drawHand } from './character.js';
import { HEART, SPARK, drawActivityProps } from './activities.js';
import { ALL_ACTIVITIES } from './scenes.js';
import { drawDog, blanket } from './dog.js';
import { drawRooster, drawHammock } from './rooster.js';

const FRAME_MS = 125; // 8 cuadros por segundo
const PET_FRAMES = 22;
const GREET_FRAMES = 14;
const ROOSTER_SPOT = { x: 26, y: 138 };
const SQUASH = [0.93, 1.04, 0.98, 1.01];  // al tocar la escena: aplasta, estira y asienta
const FLOOR = 137;
const RESIDUE_FRAMES = 48;                // lo que tardan en apagarse las últimas gotas

/** Lienzo auxiliar donde se deja una capa de figuras antes de componerla. */
function offscreen() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function drawBackground(g, setting, weather, t) {
  if (setting === 'outdoor') outdoor(g, weather, t);
  else if (setting === 'bathroom') bathroom(g, weather, t);
  else {
    room(g, weather, t);
    roomLight(g, weather);
  }
}

/** Oclusión suave bajo lo que toca el suelo, para que nada flote. */
function drawContactShadows(g, shadows) {
  shadows.forEach(([x, y, r]) => {
    g.oval(x, y, r, 3, 'rgba(52,26,42,.18)');
    g.oval(x, y, Math.round(r * 0.72), 2, 'rgba(52,26,42,.24)');
  });
}

/** Gotas que quedan al escampar: resbalan despacio y se van apagando. */
function drawResidue(g, setting, left, t) {
  const [x, y, w, h] = setting === 'room' ? [40, 11, 112, 78] : [0, 0, W, 130];
  g.ctx.save();
  g.ctx.globalAlpha = left / RESIDUE_FRAMES;
  for (let i = 0; i < 26; i++) {
    const px = x + Math.floor(noise(i + 31) * (w - 2));
    const py = y + (Math.floor(noise(i + 77) * h) + Math.floor((t + i) / (2 + (i % 3)))) % (h - 4);
    g.rect(px, py, 1, 2, '#a9c5d0');
    g.rect(px, py + 2, 1, 1, '#eef8f8');
  }
  g.ctx.restore();
}

/** Parpadeo cada 3–6 s, respiración de 2,5 s y movimiento secundario con retraso. */
function createAnimator() {
  let nextBlink = 30;
  let dogBlink = 45;
  const gap = () => 24 + Math.floor(Math.random() * 25);
  return (t) => {
    if (t > nextBlink) nextBlink = t + gap();
    if (t > dogBlink + 2) dogBlink = t + gap() + 12;
    if (nextBlink > t + 60) nextBlink = t + gap();
    if (dogBlink > t + 80) dogBlink = t + gap();
    const breathing = (frame) => (frame % 20 >= 10 ? 1 : 0);
    return {
      breath: breathing(t),
      lag: breathing(t + 19),
      blink: t === nextBlink,
      dogBlink: t >= dogBlink && t <= dogBlink + 2,
      dogBreath: t % 32 >= 16 ? 1 : 0,
      roosterBlink: t % 47 === 0 || t % 113 === 60,
      sway: [0, 0, 1, 1, 1, 0, 0, -1, -1, -1][Math.floor((t + 8) / 3) % 10],
    };
  };
}

export function createDiorama(canvas) {
  canvas.width = W;
  canvas.height = H;
  const main = painter(canvas.getContext('2d'));
  main.ctx.imageSmoothingEnabled = false;
  const sprite = createSprite();
  const acrobat = createSprite();   // el personaje aparte, solo mientras salta
  const figures = offscreen();
  const jumper = offscreen();
  let squash = 0;
  let flashUntil = -1;
  let residue = 0;
  const animate = createAnimator();

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let weather = { phase: 'dia', sky: 'despejado' };
  let activity = ALL_ACTIVITIES[0];
  let t = 0;
  let petUntil = -1;
  let dogBox = { x: 0, y: 0, w: 0, h: 0 };
  let roosterBox = { x: 0, y: 0, w: 0, h: 0 };
  let greetUntil = -1;

  function render() {
    main.ctx.clearRect(0, 0, W, H);
    // el telescopio de noche y la estrella fugaz muestran el cielo nocturno despejado
    const scene = activity.forceNight || (activity.nightSky && weather.phase === 'noche')
      ? { phase: 'noche', sky: 'despejado' } : weather;
    const anim = animate(t);
    const dog = activity.dog;
    const petted = t < petUntil;

    drawBackground(main, activity.setting, scene, t);
    if (residue) drawResidue(main, activity.setting, residue, t);
    blanket(main, dog.x, dog.y + 2);
    const bird = activity.rooster || ROOSTER_SPOT;
    const shadows = typeof activity.shadows === 'function' ? activity.shadows(t) : activity.shadows;
    drawContactShadows(main, [...shadows, [dog.x, dog.y, 18], [bird.x, bird.y, bird.hammock ? 20 : 10]]);
    activity.aura?.(main, t);

    const lighting = lightingFor(scene.phase, activity.setting !== 'outdoor', activity.glow?.(t));
    sprite.begin(lighting.direction);
    const paintDog = () => {
      dogBox = drawDog(sprite, dog.x, dog.y, t, {
        pose: dog.pose || 'lie',
        look: dog.look || (scene.sky === 'lluvia' ? 'up' : 'left'),
        muffs: true,
        happy: petted,
        breath: anim.dogBreath,
        blink: anim.dogBlink,
      });
    };

    const pose = activity.pose?.(t, anim);
    const spin = activity.flip?.(t);
    const actor = spin ? acrobat : sprite;
    if (spin) acrobat.begin(lighting.direction);
    drawActivityProps(activity, 'back', sprite, t, anim, pose);
    if (pose) drawCharacterBase(actor, pose, anim);
    else activity.custom(sprite, t, anim);
    drawActivityProps(activity, 'surface', sprite, t, anim, pose);
    if (pose) drawArms(actor, pose, anim);
    drawActivityProps(activity, 'held', sprite, t, anim, pose);
    const sway = bird.hammock ? [0, 0, 1, 1, 0, 0, -1, -1][Math.floor(t / 5) % 8] : 0;
    if (bird.hammock) drawHammock(sprite, bird.x, bird.y, sway, 'back');
    roosterBox = drawRooster(sprite, bird.x + sway, bird.hammock ? bird.y - 1 : bird.y, {
      flip: bird.x < 96,                       // mira hacia el personaje
      breath: anim.lag,
      blink: bird.asleep ? t >= greetUntil : anim.roosterBlink,
      glance: !bird.asleep && t % 90 >= 72 && t % 90 < 82,
      shake: (!bird.asleep && t % 56 >= 40 && t % 56 < 46 && t % 2 === 0) || (t < greetUntil && t % 4 < 2),
      sitting: bird.hammock,
      ...activity.bird?.(t),
    });
    if (bird.hammock) drawHammock(sprite, bird.x, bird.y, sway, 'front');
    paintDog();
    pose?.grip?.forEach((i) => drawHand(actor, pose, i));
    compose(sprite, figures, lighting);
    if (spin) drawJump(spin, lighting);

    activity.fx?.(main, t, anim, pose);
    if (t < flashUntil) {
      main.map(178, 6, SPARK, { x: '#fff2c4' });
      main.map(171, 12, SPARK, { x: '#fbeaa8' });
    }
    if (t < greetUntil) {
      main.map(roosterBox.x - 2, roosterBox.y + 2, SPARK, { x: '#fbeaa8' });
      if (t % 4 < 2) main.map(roosterBox.x + roosterBox.w - 2, roosterBox.y - 3, SPARK, { x: '#fff2c4' });
    }
    if (petted) {
      const age = PET_FRAMES - (petUntil - t);
      main.map(dogBox.x + dogBox.w / 2 - 3, dogBox.y - 4 - Math.min(age, 9), HEART, { x: '#c0493f' });
      if (age % 6 < 4) {
        main.map(dogBox.x - 3, dogBox.y + 4, SPARK, { x: '#fbeaa8' });
        main.map(dogBox.x + dogBox.w - 2, dogBox.y, SPARK, { x: '#fbeaa8' });
      }
    }
  }

  /** Pinta las figuras, aplastadas o estiradas desde el suelo justo después de un toque. */
  function compose(source, layer, lighting) {
    layer.ctx.clearRect(0, 0, W, H);
    source.flush(layer.ctx, lighting);
    const k = squash ? SQUASH[SQUASH.length - squash] : 1;
    main.ctx.drawImage(layer.canvas, 0, FLOOR - Math.round(FLOOR * k), W, Math.round(H * k));
  }

  /** La voltereta: dos siluetas tenues marcan el arco y delante va el cuerpo, girado en cuartos. */
  function drawJump(spin, lighting) {
    jumper.ctx.clearRect(0, 0, W, H);
    acrobat.flush(jumper.ctx, lighting);
    const paint = ({ angle, dx, dy, center: [cx, cy] }, alpha) => {
      main.ctx.save();
      main.ctx.globalAlpha = alpha;
      main.ctx.translate(cx + dx, cy + dy);
      main.ctx.rotate((angle * Math.PI) / 180);
      main.ctx.drawImage(jumper.canvas, -cx, -cy);
      main.ctx.restore();
    };
    [[4, 0.1], [2, 0.2]].forEach(([back, alpha]) => {
      const ghost = activity.flip(t - back);
      if (ghost) paint(ghost, alpha);
    });
    paint(spin, 1);
  }

  /** Ajusta el tamaño a múltiplos enteros de píxel físico para que no haya filas desiguales. */
  function fit() {
    const avail = canvas.parentElement.clientWidth;
    if (!avail) return;
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(1, Math.floor((avail * dpr) / W));
    const snapped = (scale * W) / dpr;
    // si ajustar dejaría un marco grueso, se prefiere llenar el ancho
    canvas.style.width = avail - snapped > 10 ? '100%' : `${snapped}px`;
  }

  new ResizeObserver(fit).observe(canvas.parentElement);
  setInterval(() => {
    if (document.hidden || reduced.matches) return;
    t++;
    if (squash) squash--;
    if (residue) residue--;
    render();
  }, FRAME_MS);

  return {
    setWeather(next) {
      if (weather.sky === 'lluvia' && next.sky !== 'lluvia' && !reduced.matches) residue = RESIDUE_FRAMES;
      else if (next.sky === 'lluvia') residue = 0;
      weather = next;
      render();
    },
    setActivity(id) {
      activity = ALL_ACTIVITIES.find((a) => a.id === id) || ALL_ACTIVITIES[0];
      t = reduced.matches ? activity.still ?? 8 : 0;
      petUntil = -1;
      greetUntil = -1;
      flashUntil = -1;
      squash = 0;
      const { label } = activity;
      canvas.setAttribute('aria-label', `Personaje en pixel art con su perrito y su gallo: ${label.toLowerCase()}`);
      render();
      return label;
    },
    /** Zona del perrito en porcentajes del lienzo, para colocar su botón. */
    dogArea() {
      return { left: (dogBox.x / W) * 100, top: (dogBox.y / H) * 100, width: (dogBox.w / W) * 100, height: (dogBox.h / H) * 100 };
    },
    petDog() {
      petUntil = t + PET_FRAMES;
      render();
      if (reduced.matches) setTimeout(() => { petUntil = -1; render(); }, 2500);
    },
    roosterArea() {
      return { left: (roosterBox.x / W) * 100, top: (roosterBox.y / H) * 100, width: (roosterBox.w / W) * 100, height: (roosterBox.h / H) * 100 };
    },
    greetRooster() {
      greetUntil = t + GREET_FRAMES;
      render();
      if (reduced.matches) setTimeout(() => { greetUntil = -1; render(); }, 1800);
    },
    /** Toque sobre la escena: rebote en el suelo y destello en la esquina. */
    tap() {
      squash = reduced.matches ? 0 : SQUASH.length;
      flashUntil = t + 5;
      render();
      if (reduced.matches) setTimeout(() => { flashUntil = -1; render(); }, 600);
    },
    /** Para revisar un cuadro concreto. */
    renderAt(frame) {
      t = frame;
      render();
    },
  };
}
