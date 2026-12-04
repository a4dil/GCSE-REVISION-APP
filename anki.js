// Loads the importer libraries on demand and writes parsed notes into folders.
import { S, bulk, ensurePath } from './store.js';
import { readCollection, readMediaIndex, isZstd, parseDelimited } from './anki-parse.js';
import { ordinals } from './notes.js';
import { freshCard } from './srs.js';
import { uid } from './ui.js';
import { LIBS } from './libs.js';

const loaded = {};
function script(url) {
  return loaded[url] ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url; s.onload = res;
    s.onerror = () => { delete loaded[url]; s.remove(); rej(new Error('Importer library not downloaded yet. Connect to the internet once, open Add/Anki, then try again.')); };
    document.head.appendChild(s);
  });
}
let sql;
async function sqlite() {
  await script(LIBS.sqljs);
  return sql ||= await window.initSqlJs({ locateFile: () => LIBS.sqlwasm });
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };

export async function importFile(file, targetDeck, progress = () => {}) {
  if (/\.(txt|csv|tsv)$/i.test(file.name)) return save(parseDelimited(await file.text()), targetDeck, new Map(), progress);
  if (!/\.(apkg|colpkg|zip)$/i.test(file.name)) throw new Error('Choose an .apkg, .txt, .csv or .tsv file.');
  progress('Loading importer…');
  await script(LIBS.jszip);
  const SQL = await sqlite();
  const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
  const unzstd = async bytes => { if (!isZstd(bytes)) return bytes; await script(LIBS.fzstd); return window.fzstd.decompress(bytes); };
  // collection.anki21b must win: newer packages also carry a placeholder collection.anki2.
  const entry = zip.file('collection.anki21b') || zip.file('collection.anki21') || zip.file('collection.anki2');
  if (!entry) throw new Error('No Anki collection found in this file.');
  progress('Reading collection…');
  const db = new SQL.Database(await unzstd(await entry.async('uint8array')));
  let parsed;
  try { parsed = readCollection(db); } finally { db.close(); }
  const media = new Map();
  if (zip.file('media')) {
    const index = readMediaIndex(await unzstd(await zip.file('media').async('uint8array')));
    for (const [num, name] of index) media.set(name.normalize(), async () => {
      const f = zip.file(num), ext = name.split('.').pop().toLowerCase();
      if (!f || !MIME[ext]) return null;
      return { type: MIME[ext], data: new Uint8Array(await unzstd(await f.async('uint8array'))).slice().buffer };
    });
  }
  return save(parsed, targetDeck, media, progress);
}

async function save({ notes, skipped }, targetDeck, media, progress) {
  const target = S.decks[targetDeck];
  const known = new Set(Object.values(S.notes).filter(n => n.guid && S.decks[n.deckId]?.subject === target.subject).map(n => n.guid));
  const decks = [], outNotes = [], cards = [], files = [], ids = new Map(), now = Date.now();
  let duplicates = 0, missing = 0;
  const useImage = async name => {
    let key = name; try { key = decodeURIComponent(name); } catch { /* keep */ }
    key = key.replace(/&amp;/g, '&').normalize();
    if (ids.has(key)) return ids.get(key);
    const data = await media.get(key)?.();
    if (!data) { missing++; return null; }
    const id = `anki-${uid()}`; ids.set(key, id); files.push({ id, ...data }); return id;
  };
  const rewrite = async html => {
    let out = String(html);
    for (const m of [...out.matchAll(/<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi)]) {
      const src = m[1] ?? m[2] ?? m[3];
      if (/^(data|https?):/i.test(src)) continue;
      const id = await useImage(src);
      out = out.replace(m[0], id ? `<img data-media="${id}">` : '[missing image]');
    }
    return out;
  };
  for (const [i, n] of notes.entries()) {
    if (i % 250 === 0) { progress(`Preparing ${i} of ${notes.length}…`); await new Promise(r => setTimeout(r)); }
    if (n.guid) { if (known.has(n.guid)) { duplicates++; continue; } known.add(n.guid); }
    const path = n.deck && n.deck !== 'Default' ? n.deck : '';
    const deckId = path ? ensurePath(targetDeck, path, decks) : targetDeck;
    const note = { id: uid() + i.toString(36), created: now + i, guid: n.guid, deckId, type: n.type, tags: n.tags, front: await rewrite(n.front), back: await rewrite(n.back), extra: '' };
    if (n.type === 'occlusion') { note.media = await useImage(n.imageName); note.masks = n.masks; if (!note.media) { skipped++; continue; } }
    const ords = ordinals(note);
    if (!ords.length) { skipped++; continue; }
    outNotes.push(note);
    for (const ord of ords) cards.push({ id: `${note.id}-${ord}`, noteId: note.id, deckId, ord, created: note.created, ...freshCard() });
  }
  progress('Saving…');
  await bulk({ decks, notes: outNotes, cards, media: files });
  return { notes: outNotes.length, cards: cards.length, folders: decks.length, images: files.length, duplicates, skipped, missing };
}
