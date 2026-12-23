// Punto de entrada: conecta la interfaz con el diorama, el tablero y los datos.

import { CONFIG, SPECIAL_LABELS } from './config.js';
import { sprite, STICKERS } from './sprites.js';
import { createDiorama } from './renderer.js';
import { ALL_ACTIVITIES } from './scenes.js';
import { createBoard, dayKey, formatTime, formatDay } from './board.js';
import { createStorage, COLORS, PIN_STYLES, REPLY_MAX, AUTHOR_MAX, boardKey } from './storage.js';
import { play, isMuted, toggleMute } from './audio.js';
import { TIMES, SKY_STATES, phaseFor, resolveWeather, fetchRealWeather } from './weather.js';

const $ = (id) => document.getElementById(id);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const prefs = {
  get(key, fallback) {
    try { return localStorage.getItem(`pense-en-ti:${key}`) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`pense-en-ti:${key}`, value); } catch { /* sin almacenamiento */ }
  },
};

/** Vibración corta; el navegador la bloquea si aún no hubo ningún toque. */
const buzz = (pattern) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern); };

/* ---------- avisos y diálogos ---------- */
let toastTimer;
function toast(message) {
  const node = $('toast');
  // dentro del diálogo abierto para que no quede tapado
  (document.querySelector('dialog[open]') || document.body).append(node);
  node.textContent = message;
  node.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('is-visible'), 2800);
}

document.querySelectorAll('dialog').forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return dlg.close();
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect(); // toque en el fondo
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
  dlg.addEventListener('close', () => document.body.append($('toast')));
});

/* ---------- tema día / noche ---------- */
const THEMES = { auto: ['auto', 'automático'], day: ['sun', 'día'], night: ['moon', 'noche'] };
let themeChoice = prefs.get('theme', 'auto');
if (!THEMES[themeChoice]) themeChoice = 'auto';

function applyTheme() {
  const phase = phaseFor(new Date());
  const night = themeChoice === 'night' || (themeChoice === 'auto' && phase === 'noche');
  document.documentElement.dataset.theme = night ? 'night' : 'day';
  document.querySelector('meta[name="theme-color"]').content = night ? '#2a231f' : '#efe3c8';
  $('btn-theme').innerHTML = sprite(THEMES[themeChoice][0]);
  $('btn-theme').setAttribute('aria-label', `Tema: ${THEMES[themeChoice][1]}. Tocar para cambiar`);
}

$('btn-theme').addEventListener('click', () => {
  const order = Object.keys(THEMES);
  themeChoice = order[(order.indexOf(themeChoice) + 1) % order.length];
  prefs.set('theme', themeChoice);
  applyTheme();
  toast(`Tema: ${THEMES[themeChoice][1]}`);
  play('blip');
});

/* ---------- sonido ---------- */
function paintSound() {
  $('btn-sound').innerHTML = sprite(isMuted() ? 'soundOff' : 'soundOn');
  $('btn-sound').setAttribute('aria-label', isMuted() ? 'Activar sonido' : 'Silenciar');
}
$('btn-sound').addEventListener('click', () => {
  toggleMute();
  paintSound();
  play('heart');
});

/* ---------- reloj y clima ---------- */
const diorama = createDiorama($('scene'));
const saved = (key, list) => {
  const value = prefs.get(key, 'auto');
  return list.some((m) => m.id === value) ? value : 'auto';
};
let timeChoice = saved('time', TIMES);
let skyChoice = saved('sky', SKY_STATES);
let realWeather = null;
let lastWeatherKey = '';

function applyWeather() {
  const w = resolveWeather(timeChoice, skyChoice, new Date(), realWeather);
  const key = `${w.phase}-${w.sky}`;
  if (key !== lastWeatherKey) {
    lastWeatherKey = key;
    diorama.setWeather(w);
  }
  const icon = w.sky === 'lluvia' ? 'rain' : w.sky === 'nublado' ? 'cloud'
    : w.phase === 'noche' ? 'moon' : w.phase === 'dia' ? 'sun' : 'sunset';
  $('btn-weather').innerHTML = sprite(icon);
  $('btn-weather').setAttribute('aria-label', `Cambiar el cielo. Ahora: ${w.phase}, ${w.sky}`);
}

function paintWeatherChoices() {
  [['time-choices', timeChoice], ['sky-choices', skyChoice]].forEach(([id, value]) => {
    $(id).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === value)));
  });
  $('weather-source').textContent = realWeather
    ? 'En automático se usa tu hora y el clima de tu zona (Open-Meteo).'
    : 'En automático se usa tu hora; el clima es inventado y cambia cada pocas horas.';
  $('btn-real-weather').textContent = realWeather ? 'Volver al clima inventado' : 'Usar el clima real de mi ubicación';
}

function addChoices(containerId, list, choose) {
  list.forEach((mode) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.dataset.mode = mode.id;
    b.innerHTML = `${sprite(mode.icon)}<span>${mode.label}</span>`;
    b.addEventListener('click', () => {
      choose(mode.id);
      applyWeather();
      paintWeatherChoices();
      play('blip');
    });
    $(containerId).append(b);
  });
}
addChoices('time-choices', TIMES, (id) => { timeChoice = id; prefs.set('time', id); });
addChoices('sky-choices', SKY_STATES, (id) => { skyChoice = id; prefs.set('sky', id); });

async function loadRealWeather(announce) {
  try {
    realWeather = await fetchRealWeather();
    prefs.set('real-weather', '1');
    if (announce) toast(`Donde estás: ${realWeather.sky}`);
  } catch {
    realWeather = null;
    if (announce) toast('No pude consultar el clima. Sigo con el inventado.');
  }
  applyWeather();
  paintWeatherChoices();
}

$('btn-weather').addEventListener('click', () => {
  paintWeatherChoices();
  $('dlg-weather').showModal();
});
$('btn-real-weather').addEventListener('click', () => {
  if (realWeather) {
    realWeather = null;
    prefs.set('real-weather', '0');
    applyWeather();
    paintWeatherChoices();
  } else {
    skyChoice = 'auto';
    prefs.set('sky', 'auto');
    toast('Consultando…');
    loadRealWeather(true);
  }
});

let lastMinute = '';
function tick() {
  const now = new Date();
  const time = formatTime(now);
  if (time === lastMinute) return;
  lastMinute = time;
  $('clock').textContent = time;
  $('clock').dateTime = now.toISOString();
  applyTheme();
  applyWeather();
  paintCounters(); // «Hoy» cambia al pasar la medianoche
}

/* ---------- actividades ---------- */
let current = { id: '', label: '', special: false };
let activityTimer;

function show(id) {
  const label = diorama.setActivity(id);
  const special = Boolean(ALL_ACTIVITIES.find((a) => a.id === id)?.special);
  current = { id, label, special };
  $('activity-name').textContent = label;
  $('rare-badge').hidden = !special;
  placeDog();
  $('dog-says').textContent = '';
  if (special) play('secret');
  schedule();
}

function nextActivity() {
  show(pick(ALL_ACTIVITIES.filter((a) => a.id !== current.id)).id);
}

function schedule() {
  clearTimeout(activityTimer);
  activityTimer = setTimeout(() => {
    if (document.hidden || document.querySelector('dialog[open]')) schedule();
    else nextActivity();
  }, CONFIG.activityEveryMs);
}

$('rare-icon').innerHTML = sprite('star');
$('btn-next').innerHTML = sprite('next');
$('btn-next').addEventListener('click', () => {
  play('blip');
  nextActivity();
});

/* ---------- el perrito ---------- */
function placeDog() {
  const area = diorama.dogArea();
  const spot = $('btn-dog');
  for (const [key, value] of Object.entries(area)) spot.style[key] = `${value}%`;
  for (const [key, value] of Object.entries(diorama.roosterArea())) $('btn-rooster').style[key] = `${value}%`;
}

const DOG_SAYS = [
  'Le gustó tu caricia suave',
  'Mueve la colita a su propio ritmo',
  'Está a gusto en su mantita',
  'Te mira un ratito. Eso es mucho cariño',
  'Con calma, así le encanta',
];
function dogContext() {
  const [phase, sky] = lastWeatherKey.split('-');
  if (current.id === 'ducha') return 'Está mirando las burbujas, muy concentrado';
  if (sky === 'lluvia') return 'Mira las gotas de lluvia con sus orejeras puestas';
  if (current.id === 'telescopio' || current.special || phase === 'noche') return 'Está en su rincón tranquilo mirando las estrellas';
  if (current.id === 'videojuegos' || current.id === 'uno' || current.id === 'cocinar') return 'Con sus orejeras el ruido no le molesta';
  return null;
}

let dogTimer;
let pets = 0;

/** Muestra una frase sobre la escena durante unos segundos. */
function say(message) {
  $('dog-says').textContent = message;
  clearTimeout(dogTimer);
  dogTimer = setTimeout(() => { $('dog-says').textContent = ''; }, 3200);
}
$('btn-dog').addEventListener('click', () => {
  diorama.petDog();
  play('pet');
  // alterna entre lo que está pasando y un mensaje cualquiera
  const message = (pets++ % 2 === 0 && dogContext()) || pick(DOG_SAYS);
  say(message);
});

const ROOSTER_SAYS = [
  'El gallo te saluda sin perder el estilo',
  'Sacude la cola, apenas',
  'Te mira de reojo. Eso es aprobación',
  'Hoy su copete quedó perfecto',
];
$('btn-rooster').addEventListener('click', () => {
  diorama.greetRooster();
  play('blip');
  say(pick(ROOSTER_SAYS));
});

/* ---------- tablero ---------- */
let notes = [];
let filter = 'all';
let onlySpecial = false;
let removingId = null;

let storage = null;

const render = createBoard($('notes'), {
  onReact(id, kind) {
    play(kind === 'hearts' ? 'heart' : 'stamp');
    buzz(12);
    attempt(() => storage.react(id, kind), 'No se pudo guardar la reacción');
  },
  onRemove(id) {
    removingId = id;
    $('dlg-remove').showModal();
  },
  getAuthor: () => prefs.get('author', ''),
  onReply(id, body, author, restore) {
    if (!storage) {
      toast('El tablero todavía no está listo');
      return false;
    }
    const reply = { id: storage.newId(), author: author.slice(0, AUTHOR_MAX), text: body.slice(0, REPLY_MAX), at: Date.now() };
    prefs.set('author', reply.author);
    mine.add(reply.id);
    play('paper');
    Promise.resolve().then(() => storage.reply(id, reply)).catch(() => {
      restore();
      toast('No se pudo enviar la respuesta');
    });
    return true;
  },
});

/** Ejecuta un cambio sin bloquear la interfaz; avisa si falla. */
function attempt(action, errorMessage) {
  if (!storage) return toast('El tablero todavía no está listo');
  Promise.resolve().then(action).catch(() => toast(errorMessage));
}

function paintCounters() {
  const today = dayKey(Date.now());
  $('count-today').textContent = notes.filter((n) => dayKey(n.createdAt) === today).length;
  $('count-total').textContent = notes.length;
  // racha: días distintos en los que quedó al menos una nota
  const days = new Set(notes.map((n) => dayKey(n.createdAt))).size;
  $('streak').hidden = !days;
  $('streak').textContent = `Llevas ${days} ${days === 1 ? 'día' : 'días'} pensando en ti`;
}

function paintFilter() {
  const select = $('day-filter');
  const days = [...new Set(notes.map((n) => dayKey(n.createdAt)))].sort().reverse();
  if (filter !== 'all' && !days.includes(filter)) filter = 'all';
  const today = dayKey(Date.now());
  const options = [['all', 'Todos'], ...days.map((d) => [d, d === today ? 'Hoy' : formatDay(new Date(`${d}T12:00`))])];
  const signature = JSON.stringify(options);
  if (select.dataset.signature !== signature) {
    select.dataset.signature = signature;
    select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
  }
  select.value = filter;
}

function paintBoard(entering) {
  paintFilter();
  paintCounters();
  const visible = notes
    .filter((n) => filter === 'all' || dayKey(n.createdAt) === filter)
    .filter((n) => !onlySpecial || n.isSpecialMoment)
    .sort((a, b) => b.createdAt - a.createdAt);
  render(visible, entering);
  $('empty').hidden = visible.length > 0;
  $('empty-text').textContent = onlySpecial && notes.length
    ? 'Todavía no hay momentos raros con este filtro.'
    : 'El corcho está esperando su primera nota.';
}

/* ---------- datos en vivo ---------- */
const mine = new Set(); // ids creados en este teléfono
let known = null;       // ids de notas y respuestas ya vistos; null hasta la primera carga completa

function onNotes(next, { fromCache }) {
  const entering = new Set();
  let arrived = 0;
  let answered = 0;
  if (known) {
    for (const n of next) {
      if (known.has(n.id)) {
        answered += n.replies.filter((r) => !known.has(r.id) && !mine.has(r.id)).length;
        continue;
      }
      entering.add(n.id);
      if (!mine.has(n.id)) arrived++;
    }
  }
  notes = next;
  // la primera respuesta del servidor marca el punto de partida: lo anterior no «llega»
  if (known || !fromCache) known = new Set(next.flatMap((n) => [n.id, ...n.replies.map((r) => r.id)]));
  else next.forEach((n) => { if (mine.has(n.id)) entering.add(n.id); });
  paintBoard(entering);
  if (arrived) {
    play('arrive');
    buzz([20, 60, 20]);
    toast(arrived === 1 ? 'Alguien pensó en ti' : `Llegaron ${arrived} notas`);
  } else if (answered) {
    play('arrive');
    buzz(20);
    toast(answered === 1 ? 'Te dejaron una respuesta' : `Llegaron ${answered} respuestas`);
  }
}

async function connect() {
  const status = $('sync-state');
  status.textContent = 'Abriendo el tablero…';
  const failed = (error) => {
    status.textContent = error?.code === 'permission-denied'
      ? 'Sin permiso: revisa la clave ?key= del enlace y las reglas de Firestore'
      : 'Sin conexión con el tablero compartido. Recarga para reintentar';
  };
  try {
    storage = await createStorage();
    status.textContent = storage.mode === 'local'
      ? 'Modo local: las notas solo se ven en este teléfono'
      : boardKey(location.search) ? 'Tablero compartido en vivo' : 'Tablero compartido en vivo (sin clave)';
    storage.subscribe(onNotes, failed);
  } catch (error) {
    failed(error);
  }
}

$('day-filter').addEventListener('change', (e) => {
  filter = e.target.value;
  paintBoard();
});

$('btn-special').addEventListener('click', () => {
  onlySpecial = !onlySpecial;
  $('btn-special').setAttribute('aria-pressed', String(onlySpecial));
  play('blip');
  paintBoard();
});
$('special-icon').innerHTML = sprite('star');

$('btn-confirm-remove').addEventListener('click', () => {
  $('dlg-remove').close();
  attempt(() => storage.remove(removingId), 'No se pudo despegar');
});

/* ---------- nueva nota ---------- */
let draft = null;

function radio(name, value, label, inner, style) {
  const wrap = document.createElement('label');
  wrap.className = 'pick';
  wrap.innerHTML = `<input type="radio" name="${name}" value="${value}" aria-label="${label}"><span${style ? ` style="--sw: var(--note-${value})"` : ''}>${inner}</span>`;
  return wrap;
}
COLORS.forEach((c) => $('color-picker').append(radio('color', c, c, '', true)));
STICKERS.forEach((s) => $('sticker-picker').append(radio('sticker', s.id, s.name, sprite(s.id))));

const form = $('note-form');
const message = $('note-message');

function paintDraft() {
  $('note-count').textContent = `${message.value.length}/140`;
  $('paper-input').style.background = `var(--note-${form.elements.color.value})`;
}
form.addEventListener('input', paintDraft);
form.addEventListener('change', paintDraft);

$('think-heart').innerHTML = sprite('heart');
$('btn-think').addEventListener('click', () => {
  const now = Date.now(); // el momento exacto es el del toque, no el de guardar
  draft = { createdAt: now, activity: current.label };
  play('key');
  buzz(18);
  $('btn-think').classList.add('is-pressed');
  setTimeout(() => {
    $('btn-think').classList.remove('is-pressed');
    form.reset();
    form.elements.color.value = COLORS[notes.length % COLORS.length];
    form.elements.sticker.value = 'heart';
    paintDraft();
    $('note-time').textContent = `${formatDay(now)} · ${formatTime(new Date(now))}`;
    if (!$('dlg-note').open) $('dlg-note').showModal();
  }, 130);
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!draft) return;
  if (!storage) return toast('El tablero todavía no está listo. Tu texto sigue aquí.');

  const { createdAt, activity } = draft;
  const note = {
    createdAt,
    timestampText: `${formatDay(createdAt)} · ${formatTime(new Date(createdAt))}`,
    message: message.value.trim(),
    color: form.elements.color.value,
    sticker: form.elements.sticker.value,
    pinStyle: pick(PIN_STYLES),
    rotation: Math.round((Math.random() * 6 - 3) * 10) / 10,
    activity,
    reactions: { hearts: 0, meToo: 0 },
  };
  const backup = { draft, message: message.value, color: note.color, sticker: note.sticker };
  draft = null;
  filter = 'all';
  if (onlySpecial && !SPECIAL_LABELS.includes(activity)) $('btn-special').click(); // que se vea la nota nueva
  $('dlg-note').close();

  note.id = storage.newId();
  mine.add(note.id);
  Promise.resolve(storage.add(note)).catch(() => restore(backup));
  play('paper');
  // en modo local la nota ya está pintada en el siguiente ciclo
  requestAnimationFrame(() => requestAnimationFrame(() =>
    document.querySelector('.note.is-entering')?.scrollIntoView({ behavior: 'smooth', block: 'center' })));
});

/** Si no se pudo guardar, devuelve el texto al formulario. */
function restore(backup) {
  draft = backup.draft;
  message.value = backup.message;
  form.elements.color.value = backup.color;
  form.elements.sticker.value = backup.sticker;
  paintDraft();
  if (!$('dlg-note').open) $('dlg-note').showModal();
  toast('No se pudo guardar. Tu texto sigue aquí.');
}

/* ---------- exportar ---------- */
$('btn-export').innerHTML = sprite('export');
$('btn-export').addEventListener('click', () => {
  if (!notes.length) return toast('Todavía no hay notas');
  const url = URL.createObjectURL(new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `pense-en-ti-${dayKey(Date.now())}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Notas exportadas: ${notes.length}`);
});

/* ---------- arranque ---------- */
paintSound();
applyTheme();
show(pick(ALL_ACTIVITIES).id);
tick();
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
paintBoard();
connect();
new ResizeObserver(placeDog).observe($('scene'));

if (prefs.get('real-weather', '0') === '1') loadRealWeather(false);
setInterval(() => { if (realWeather && !document.hidden) loadRealWeather(false); }, 30 * 60 * 1000);
