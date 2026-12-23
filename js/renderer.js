// Compone cada cuadro, de atrás hacia delante:
//   drawBackground → sombras de contacto → aura → objetos del fondo → drawCharacterBase
//   → superficies → brazos → objetos en la mano → gallo y perrito → dedos → partículas

import { W, H, painter } from './pixel.js';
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
    const scene = activity.special || (activity.nightSky && weather.phase === 'noche')
      ? { phase: 'noche', sky: 'despejado' } : weather;
    const anim = animate(t);
    const dog = activity.dog;
    const petted = t < petUntil;

    drawBackground(main, activity.setting, scene, t);
    blanket(main, dog.x, dog.y + 2);
    const bird = activity.rooster || ROOSTER_SPOT;
    drawContactShadows(main, [...activity.shadows, [dog.x, dog.y, 18], [bird.x, bird.y, bird.hammock ? 20 : 10]]);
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
    drawActivityProps(activity, 'back', sprite, t, anim, pose);
    if (pose) drawCharacterBase(sprite, pose, anim);
    else activity.custom(sprite, t, anim);
    drawActivityProps(activity, 'surface', sprite, t, anim, pose);
    if (pose) drawArms(sprite, pose, anim);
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
    pose?.grip?.forEach((i) => drawHand(sprite, pose, i));
    sprite.flush(main.ctx, lighting);

    activity.fx?.(main, t, anim, pose);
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
    render();
  }, FRAME_MS);

  return {
    setWeather(next) {
      weather = next;
      render();
    },
    setActivity(id) {
      activity = ALL_ACTIVITIES.find((a) => a.id === id) || ALL_ACTIVITIES[0];
      t = reduced.matches ? activity.still ?? 8 : 0;
      petUntil = -1;
      greetUntil = -1;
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
    /** Para revisar un cuadro concreto. */
    renderAt(frame) {
      t = frame;
      render();
    },
  };
}
