// Note types -> cards. Editing a note keeps the scheduling of cards that still exist.
import { S, bulk } from './store.js';
import { uid, renderField, esc } from './ui.js';
import { freshCard } from './srs.js';

const CLOZE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
export const clozeNumbers = text => [...new Set([...String(text).matchAll(CLOZE)].map(m => +m[1]))].sort((a, b) => a - b);

export function ordinals(note) {
  if (note.type === 'reversed') return [0, 1];
  if (note.type === 'cloze') return clozeNumbers(note.front);
  if (note.type === 'occlusion') return note.masks.map(m => m.n);
  return [0];
}

export function buildCards(note) {
  const existing = Object.values(S.cards).filter(c => c.noteId === note.id);
  const ords = ordinals(note);
  const put = ords.map(ord => {
    const old = existing.find(c => c.ord === ord);
    return old ? { ...old, deckId: note.deckId } : { id: `${note.id}-${ord}`, noteId: note.id, deckId: note.deckId, ord, created: note.created, ...freshCard() };
  });
  const del = existing.filter(c => !ords.includes(c.ord)).map(c => c.id);
  return { put, del };
}

export async function saveNote(data) {
  const note = { id: uid(), created: Date.now(), tags: [], back: '', extra: '', ...data };
  if (!ordinals(note).length) throw new Error(note.type === 'cloze' ? 'Add at least one cloze like {{c1::answer}}' : 'Draw at least one mask on the image');
  const { put, del } = buildCards(note);
  await bulk({ notes: [note], cards: put }, { cards: del });
  return note;
}
export const deleteNote = id => bulk({}, { notes: [id], cards: Object.values(S.cards).filter(c => c.noteId === id).map(c => c.id) });

function clozeHTML(text, ord, reveal) {
  return String(text).replace(CLOZE, (_, n, ans, hint) => +n !== ord ? ans : reveal ? `<span class="cloze">${ans}</span>` : `<span class="cloze">[${hint || '…'}]</span>`);
}
function occlusionHTML(note, ord, reveal) {
  const masks = note.masks.map(m => {
    const target = m.n === ord;
    if (target && reveal) return `<b class="mask open" style="left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%"></b>`;
    return `<b class="mask ${target ? 'target' : ''}" style="left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%">${target ? '?' : ''}</b>`;
  }).join('');
  return `<div class="occl"><img data-media="${esc(note.media)}" alt="occlusion image">${masks}</div>`;
}

export function faces(card) {
  const n = S.notes[card.noteId];
  if (!n) return { q: 'Missing note', a: '' };
  const extra = n.extra ? `<hr>${renderField(n.extra)}` : '';
  if (n.type === 'cloze') return { q: renderField(clozeHTML(n.front, card.ord, false)), a: renderField(clozeHTML(n.front, card.ord, true)) + (n.back ? `<hr>${renderField(n.back)}` : '') + extra };
  if (n.type === 'occlusion') {
    const head = n.front ? `<p>${renderField(n.front)}</p>` : '';
    return { q: head + occlusionHTML(n, card.ord, false), a: head + occlusionHTML(n, card.ord, true) + (n.back ? `<hr>${renderField(n.back)}` : '') + extra };
  }
  const [f, b] = card.ord === 1 ? [n.back, n.front] : [n.front, n.back];
  return { q: renderField(f), a: `${renderField(f)}<hr id="answer">${renderField(b)}${extra}` };
}
