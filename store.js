// All persistence lives here. Large data -> IndexedDB; frameworks and settings -> localStorage.
import { SUBJECTS, DEFAULT_FRAMEWORKS } from './subjects.js';
import { uid } from './ui.js';

const DB_NAME = 'gcse-revision', DB_VERSION = 1;
export const STORES = ['decks', 'notes', 'cards', 'reviews', 'attempts', 'weak', 'questions', 'media', 'kv'];
let db;
export const S = { decks: {}, notes: {}, cards: {}, reviews: {}, attempts: {}, weak: {}, questions: {}, kv: {} };

export const DEFAULT_SETTINGS = {
  learnSteps: '1 10', relearnSteps: '10', gradIvl: 1, easyIvl: 4, startEase: 250, easyBonus: 130, hardMult: 120,
  ivlMod: 100, maxIvl: 36500, newPerDay: 20, revPerDay: 200, rollover: 4, idleSecs: 60,
  provider: 'gemini', geminiModel: 'gemini-3.6-flash', openaiModel: 'gpt-5.4-mini'
};

const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const txDone = t => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); });

export async function openStore() {
  db = await new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  await loadAll();
  await seed();
}
export async function loadAll() {
  for (const name of Object.keys(S)) {
    const rows = await req(db.transaction(name).objectStore(name).getAll());
    S[name] = Object.fromEntries(rows.map(r => [r.id, r]));
  }
}
export function put(store, ...rows) { return bulk({ [store]: rows }); }
export function bulk(puts = {}, dels = {}) {
  const names = [...new Set([...Object.keys(puts), ...Object.keys(dels)])];
  if (!names.length) return Promise.resolve();
  const t = db.transaction(names, 'readwrite');
  for (const n of names) {
    for (const row of puts[n] || []) { t.objectStore(n).put(row); if (S[n]) S[n][row.id] = row; }
    for (const id of dels[n] || []) { t.objectStore(n).delete(id); if (S[n]) delete S[n][id]; }
  }
  return txDone(t).catch(e => { alert('Could not save to storage: ' + (e?.message || e)); throw e; });
}
export const getMedia = id => req(db.transaction('media').objectStore('media').get(id));
export const allMedia = () => req(db.transaction('media').objectStore('media').getAll());
export async function replaceAll(data) {
  const t = db.transaction(STORES, 'readwrite');
  for (const n of STORES) { t.objectStore(n).clear(); for (const row of data[n] || []) t.objectStore(n).put(row); }
  await txDone(t);
  await loadAll();
}

export const kv = (id, fallback) => S.kv[id]?.v ?? fallback;
export const setKv = (id, v) => put('kv', { id, v });

const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const settings = () => ({ ...DEFAULT_SETTINGS, ...readLS('gcse.settings', {}) });
export const saveSettings = patch => localStorage.setItem('gcse.settings', JSON.stringify({ ...readLS('gcse.settings', {}), ...patch }));
// API keys are kept apart so they are never written into backups.
export const apiKey = p => localStorage.getItem('gcse.key.' + p) || '';
export const setApiKey = (p, v) => v ? localStorage.setItem('gcse.key.' + p, v) : localStorage.removeItem('gcse.key.' + p);

export function frameworks() {
  let f = readLS('gcse.frameworks', null);
  if (!f) { f = DEFAULT_FRAMEWORKS(); saveFrameworks(f); }
  return f;
}
export const saveFrameworks = f => localStorage.setItem('gcse.frameworks', JSON.stringify(f));
export const subjectFrameworks = (sid, enabledOnly = false) => (frameworks()[sid] || []).filter(f => !enabledOnly || f.enabled);

export function newDeck(subject, parentId, name) {
  return { id: uid(), subject, parentId, name, newPerDay: null, revPerDay: null, created: Date.now() };
}

async function seed() {
  const decks = [];
  for (const sub of SUBJECTS) {
    if (S.decks[sub.id]) continue;
    decks.push({ id: sub.id, subject: sub.id, parentId: null, name: sub.name, newPerDay: null, revPerDay: null, created: 0 });
    sub.folders.forEach(([paper, topics], i) => {
      const p = { ...newDeck(sub.id, sub.id, paper), id: `${sub.id}.${i}`, created: i };
      decks.push(p);
      topics.forEach((t, j) => decks.push({ ...newDeck(sub.id, p.id, t), id: `${p.id}.${j}`, created: j }));
    });
  }
  if (decks.length) await put('decks', ...decks);
}

// ---- deck tree helpers ----
export const children = id => Object.values(S.decks).filter(d => d.parentId === id).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
export function subtree(id) { const out = [id]; for (const c of children(id)) out.push(...subtree(c.id)); return out; }
export function deckPath(id) { const p = []; for (let d = S.decks[id]; d; d = S.decks[d.parentId]) p.unshift(d.name); return p.join('::'); }
export function deckOptions(sid) {
  const out = [];
  const walk = (id, depth) => { const d = S.decks[id]; if (!d) return; out.push([id, '  '.repeat(depth) + d.name]); children(id).forEach(c => walk(c.id, depth + 1)); };
  (sid ? [sid] : SUBJECTS.map(s => s.id)).forEach(s => walk(s, 0));
  return out;
}
// Finds or creates "A::B::C" below parentId. `pending` collects new decks.
export function ensurePath(parentId, path, pending) {
  let parent = S.decks[parentId] || pending.find(d => d.id === parentId);
  for (const raw of path.split('::')) {
    const name = raw.trim();
    if (!name) continue;
    const match = d => d.parentId === parent.id && d.name.toLowerCase() === name.toLowerCase();
    let next = Object.values(S.decks).find(match) || pending.find(match);
    if (!next) { next = newDeck(parent.subject, parent.id, name); pending.push(next); }
    parent = next;
  }
  return parent.id;
}
