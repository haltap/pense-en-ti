// Persistencia de las notas. Los dos adaptadores ofrecen lo mismo:
//   mode                          'local' | 'firestore'
//   subscribe(onNotes, onError)   onNotes(notes, { fromCache }) en cada cambio
//   newId()                       → string (se reserva antes de escribir)
//   add(note)                     → Promise   (note.id viene de newId)
//   react(id, kind)               → Promise   kind: 'hearts' | 'meToo'
//   reply(id, reply)              → Promise   reply: { id, author, text, at }
//   remove(id)                    → Promise
//
// Note = { id, createdAt (ms), timestampText, message, color, sticker,
//          pinStyle, rotation, activity, reactions: { hearts, meToo },
//          replies: [{ id, author, text, at (ms) }] }

import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
import { createFirestoreAdapter, loadFirebase } from './storage-firestore.js';
import { SPECIAL_LABELS } from './config.js';

const LOCAL_KEY = 'pense-en-ti:notes:v2';

export const COLORS = ['mantequilla', 'rosa', 'salvia', 'cielo', 'lavanda'];
export const PIN_STYLES = ['washi', 'pin', 'corners', 'clip'];
export const REPLY_MAX = 90;
export const AUTHOR_MAX = 20;
export const REPLIES_PER_NOTE = 30;

const count = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

function cleanReply(raw) {
  const body = text(raw?.text, REPLY_MAX).trim();
  const at = Number(raw?.at);
  if (!body || !/^[\w-]{1,40}$/.test(raw.id) || Number.isNaN(new Date(at).getTime())) return null;
  return { id: raw.id, author: text(raw.author, AUTHOR_MAX).trim(), text: body, at };
}

/** Valida datos que vienen de fuera (servidor o almacenamiento). */
export function cleanNote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const createdAt = Number(raw.createdAt);
  if (!/^[\w-]{1,80}$/.test(raw.id) || !Number.isFinite(createdAt) || Number.isNaN(new Date(createdAt).getTime())) return null;
  return {
    id: raw.id,
    createdAt,
    timestampText: text(raw.timestampText, 60),
    message: text(raw.message, 140),
    color: COLORS.includes(raw.color) ? raw.color : COLORS[0],
    sticker: text(raw.sticker, 20) || 'heart',
    pinStyle: PIN_STYLES.includes(raw.pinStyle) ? raw.pinStyle : PIN_STYLES[0],
    rotation: Math.max(-3, Math.min(3, Number(raw.rotation) || 0)),
    activity: text(raw.activity, 60),
    // se deduce de la actividad: no hace falta guardar otro campo ni cambiar las reglas
    isSpecialMoment: SPECIAL_LABELS.includes(raw.activity),
    reactions: { hearts: count(raw.reactions?.hearts), meToo: count(raw.reactions?.meToo) },
    replies: (Array.isArray(raw.replies) ? raw.replies : []).map(cleanReply).filter(Boolean)
      .slice(0, REPLIES_PER_NOTE).sort((a, b) => a.at - b.at),
  };
}

export function createLocalAdapter() {
  let memory = []; // respaldo si el navegador bloquea localStorage
  let listener = () => {};

  const read = () => {
    try {
      const data = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      return Array.isArray(data) ? data.map(cleanNote).filter(Boolean) : [];
    } catch {
      return memory;
    }
  };
  const emit = () => listener(read().sort((a, b) => b.createdAt - a.createdAt), { fromCache: false });
  const write = async (notes) => {
    memory = notes;
    localStorage.setItem(LOCAL_KEY, JSON.stringify(notes)); // si falla, se rechaza la promesa
    emit();
  };

  return {
    mode: 'local',
    subscribe(onNotes) {
      listener = onNotes;
      window.addEventListener('storage', (e) => { if (e.key === LOCAL_KEY) emit(); });
      emit();
    },
    newId: () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    add(note) {
      return write([...read(), note]);
    },
    react(id, kind) {
      return write(read().map((n) => (n.id === id ? { ...n, reactions: { ...n.reactions, [kind]: n.reactions[kind] + 1 } } : n)));
    },
    reply(id, reply) {
      return write(read().map((n) => (n.id === id ? { ...n, replies: [...n.replies, reply] } : n)));
    },
    remove(id) {
      return write(read().filter((n) => n.id !== id));
    },
  };
}

/** Clave opcional de la dirección (?key=xxxx): separa tu tablero del de cualquiera. */
export function boardKey(search) {
  const key = new URLSearchParams(search).get('key') || '';
  return /^[A-Za-z0-9_-]{4,64}$/.test(key) ? key : '';
}

export async function createStorage() {
  // sin credenciales: modo local. Con credenciales nunca se cae a local en
  // silencio, porque las notas quedarían repartidas entre dos sitios.
  if (!isFirebaseConfigured()) return createLocalAdapter();
  const sdk = await loadFirebase(firebaseConfig);
  return createFirestoreAdapter(sdk, boardKey(location.search), cleanNote);
}
