// Muro de post-its: pinta las notas sin reconstruir las que ya están en pantalla.
// El texto del usuario siempre entra con textContent, nunca como HTML.

import { sprite, STICKERS } from './sprites.js';
import { REPLY_MAX, AUTHOR_MAX, REPLIES_PER_NOTE } from './storage.js';

const VISIBLE_REPLIES = 2;

export const dayKey = (ts) => {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const formatTime = (date) =>
  date.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/a\.\s?m\./i, 'AM').replace(/p\.\s?m\./i, 'PM');

export const formatDay = (ts) =>
  new Date(ts).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

export function createBoard(list, { onReact, onRemove, onReply, getAuthor }) {
  const nodes = new Map();

  function reactButton(note, kind, icon, label) {
    const b = el('button', 'react');
    b.type = 'button';
    b.innerHTML = sprite(icon);
    if (kind === 'meToo') b.append(el('span', '', 'Yo también'));
    b.append(el('b'));
    b.dataset.label = label;
    b.addEventListener('click', () => onReact(note.id, kind));
    return b;
  }

  /** Lista de respuestas y línea para escribir una, dentro del propio post-it. */
  function replyArea(note) {
    const box = el('div', 'replies');
    const toggle = el('button', 'reply-link reply-more');
    const items = el('ul', 'reply-list');
    const open = el('button', 'reply-link reply-open', 'Responder');
    const form = el('form', 'reply-form');
    toggle.type = open.type = 'button';
    toggle.hidden = form.hidden = true;
    open.setAttribute('aria-expanded', 'false');

    const field = el('input', 'reply-text');
    field.maxLength = REPLY_MAX;
    field.placeholder = 'Tu respuesta…';
    field.setAttribute('aria-label', 'Escribe una respuesta corta');
    field.enterKeyHint = 'send';
    const author = el('input', 'reply-author');
    author.maxLength = AUTHOR_MAX;
    author.placeholder = 'Firma (opcional)';
    author.setAttribute('aria-label', 'Tu firma, opcional');
    const send = el('button', 'reply-send', 'Enviar');
    send.type = 'submit';
    const row = el('div', 'reply-row');
    row.append(author, send);
    form.append(field, row);
    box.append(toggle, items, open, form);

    const state = { box, items, toggle, open, expanded: false, replies: [] };
    const show = (visible) => {
      form.hidden = !visible;
      open.setAttribute('aria-expanded', String(visible));
      open.textContent = visible ? 'Cerrar' : 'Responder';
    };
    open.addEventListener('click', () => {
      show(form.hidden);
      if (!form.hidden) {
        author.value ||= getAuthor();
        field.focus();
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = field.value.trim();
      if (!value) return field.focus();
      // si no se pudo guardar, el texto vuelve a la línea
      const restore = () => { field.value = value; show(true); };
      if (onReply(note.id, value, author.value.trim(), restore)) {
        field.value = '';
        show(false);
      }
    });
    toggle.addEventListener('click', () => {
      state.expanded = !state.expanded;
      paintReplies(state);
    });
    return state;
  }

  function paintReplies(state) {
    const { replies, items, toggle, open, expanded } = state;
    const hidden = Math.max(0, replies.length - VISIBLE_REPLIES);
    items.replaceChildren(...replies.slice(expanded ? 0 : hidden).map((r) => {
      const item = el('li', 'reply');
      const meta = el('span', 'reply-meta', `${r.author ? `${r.author} · ` : ''}${formatTime(new Date(r.at))}`);
      meta.title = formatDay(r.at);
      item.append(meta, el('span', 'reply-body', r.text));
      return item;
    }));
    toggle.hidden = !hidden;
    toggle.textContent = expanded ? 'Ocultar anteriores' : `Ver ${hidden} anterior${hidden > 1 ? 'es' : ''}`;
    toggle.setAttribute('aria-expanded', String(expanded));
    open.hidden = replies.length >= REPLIES_PER_NOTE;
  }

  function create(note) {
    const li = el('li', 'note');
    li.dataset.color = note.color;
    li.dataset.fix = note.pinStyle;
    li.style.setProperty('--rot', `${note.rotation}deg`);

    const fix = el('span', 'fix');
    if (note.pinStyle === 'pin' || note.pinStyle === 'clip') fix.innerHTML = sprite(note.pinStyle);

    const headRow = el('div', 'note-head');
    const when = el('time', 'note-when', `${formatDay(note.createdAt)} · ${formatTime(new Date(note.createdAt))}`);
    when.dateTime = new Date(note.createdAt).toISOString();
    const stickerName = STICKERS.find((s) => s.id === note.sticker)?.name || 'corazón';
    const sticker = el('span', 'note-sticker');
    sticker.innerHTML = sprite(note.sticker, `Sticker: ${stickerName}`);
    headRow.append(when, sticker);

    const msg = el('p', 'note-msg', note.message);
    if (!note.message) {
      msg.classList.add('is-empty');
      msg.innerHTML = sprite('heart', 'Pensé en ti');
      sticker.hidden = note.sticker === 'heart';
    }

    const bar = el('div', 'note-bar');
    const heart = reactButton(note, 'hearts', 'heart', 'Dejar un corazón');
    const meToo = reactButton(note, 'meToo', 'star', 'Yo también pensé en ti');
    const remove = el('button', 'remove', 'x');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Despegar nota');
    remove.addEventListener('click', () => onRemove(note.id));
    bar.append(heart, meToo, remove);

    li.append(fix, headRow, msg);
    if (note.isSpecialMoment) {
      const badge = el('p', 'note-rare', 'Momento especial');
      badge.insertAdjacentHTML('beforeend', sprite('star'));
      li.append(badge);
    }
    if (note.activity) li.append(el('p', 'note-doing', `Mientras: ${note.activity.toLowerCase()}`));
    const answers = replyArea(note);
    li.append(answers.box, bar);

    return { li, heart, meToo, answers, seen: null, replyKey: '' };
  }

  function stick(entry, kind, total) {
    entry.li.querySelector(`.stuck-${kind.toLowerCase()}`)?.remove();
    if (!total) return;
    const mark = el('span', `stuck stuck-${kind.toLowerCase()}`);
    if (kind === 'hearts') {
      mark.innerHTML = sprite('heart').repeat(Math.min(total, 4));
    } else {
      mark.textContent = total > 1 ? `Yo también pensé en ti ×${total}` : 'Yo también pensé en ti';
    }
    mark.setAttribute('aria-hidden', 'true');
    if (entry.seen) mark.classList.add('is-new');
    entry.li.append(mark);
  }

  function pulse(li) {
    li.classList.remove('is-pulsing');
    void li.offsetWidth; // reinicia la animación
    li.classList.add('is-pulsing');
  }

  function update(entry, note) {
    for (const [kind, button] of [['hearts', entry.heart], ['meToo', entry.meToo]]) {
      const total = note.reactions[kind];
      button.querySelector('b').textContent = total || '';
      button.setAttribute('aria-label', `${button.dataset.label} (${total})`);
      if (entry.seen?.[kind] !== total) {
        stick(entry, kind, total);
        if (entry.seen) pulse(entry.li);
      }
    }
    entry.seen = { ...note.reactions };

    const replyKey = note.replies.map((r) => r.id).join();
    if (entry.replyKey !== replyKey) {
      entry.replyKey = replyKey;
      entry.answers.replies = note.replies;
      paintReplies(entry.answers);
    }
  }

  /** notes: las que deben verse, de la más reciente a la más antigua. */
  return function render(notes, entering = new Set()) {
    const wanted = new Set(notes.map((n) => n.id));
    for (const [id, entry] of nodes) {
      if (!wanted.has(id)) { entry.li.remove(); nodes.delete(id); }
    }
    notes.forEach((note, i) => {
      let entry = nodes.get(note.id);
      if (!entry) {
        entry = create(note);
        nodes.set(note.id, entry);
        if (entering.has(note.id)) {
          entry.li.classList.add('is-entering');
          entry.li.addEventListener('animationend', (e) => {
            if (e.target === entry.li) entry.li.classList.remove('is-entering');
          });
        }
      }
      update(entry, note);
      if (list.children[i] !== entry.li) list.insertBefore(entry.li, list.children[i] || null);
    });
  };
}
