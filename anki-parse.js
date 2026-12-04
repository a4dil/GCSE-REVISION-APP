// Pure parsers for Anki exports. `db` is anything with sql.js's exec(sql) -> [{columns, values}].
const rows = (db, sql) => { const r = db.exec(sql)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };

// Minimal protobuf reader (varint and length-delimited fields only matter here).
export function protobuf(buf) {
  const out = []; let i = 0;
  const varint = () => { let v = 0, m = 1, b; do { b = buf[i++]; v += (b & 127) * m; m *= 128; } while (b & 128 && i < buf.length); return v; };
  while (i < buf.length) {
    const tag = varint(), field = Math.floor(tag / 8), wire = tag & 7;
    if (wire === 0) out.push([field, varint()]);
    else if (wire === 2) { const n = varint(); out.push([field, buf.subarray(i, i + n)]); i += n; }
    else if (wire === 5) i += 4; else if (wire === 1) i += 8; else break;
  }
  return out;
}
const text = b => b ? new TextDecoder().decode(b) : '';
const pb = (buf, n) => protobuf(buf || new Uint8Array()).find(f => f[0] === n)?.[1];

function readSchema(db) {
  const modern = rows(db, "select name from sqlite_master where type='table' and name='notetypes'").length > 0;
  const models = {}, decks = {};
  if (modern) {
    // NOT INDEXED avoids Anki's custom "unicase" collation, which sql.js does not have.
    for (const d of rows(db, 'select id, name from decks not indexed')) decks[d.id] = String(d.name).split('\x1f').join('::');
    for (const m of rows(db, 'select id, config from notetypes not indexed')) models[m.id] = { type: pb(m.config, 1) || 0, flds: [], tmpls: [] };
    for (const f of rows(db, 'select ntid, ord, name from fields')) models[f.ntid]?.flds.push({ ord: f.ord, name: f.name });
    for (const t of rows(db, 'select ntid, ord, config from templates')) models[t.ntid]?.tmpls.push({ ord: t.ord, qfmt: text(pb(t.config, 1)), afmt: text(pb(t.config, 2)) });
  } else {
    const col = rows(db, 'select models, decks from col')[0];
    Object.assign(models, JSON.parse(col.models));
    for (const [id, d] of Object.entries(JSON.parse(col.decks))) decks[id] = d.name;
  }
  for (const m of Object.values(models)) m.flds.sort((a, b) => a.ord - b.ord);
  return { models, decks };
}

export function renderTemplate(tpl, fields) {
  let out = String(tpl).replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '');
  for (let i = 0; i < 5; i++) out = out.replace(/\{\{([#^])\s*([^}]+?)\s*\}\}([\s\S]*?)\{\{\/\s*\2\s*\}\}/g, (_, k, name, body) => (!!String(fields[name] || '').trim()) === (k === '#') ? body : '');
  return out.replace(/\{\{([^}]+)\}\}/g, (_, expr) => {
    const parts = expr.split(':'), name = parts.pop().trim();
    if (parts.includes('type')) return '';
    return fields[name] ?? '';
  }).trim();
}

const CLOZE = /\{\{c\d+::/;
export function occlusionFrom(src) {
  const masks = [];
  for (const m of src.matchAll(/\{\{c(\d+)::image-occlusion:(rect|ellipse):([^}]*)\}\}/g)) {
    const p = Object.fromEntries(m[3].split(':').map(x => x.split('=')));
    const w = p.width ?? 2 * p.rx, h = p.height ?? 2 * p.ry;
    if ([p.left, p.top, w, h].every(v => Number.isFinite(+v))) masks.push({ n: +m[1], x: p.left * 100, y: p.top * 100, w: w * 100, h: h * 100 });
  }
  return masks;
}

export function readCollection(db) {
  const { models, decks } = readSchema(db);
  const cards = {};
  for (const c of rows(db, 'select nid, did, odid, ord from cards order by ord')) (cards[c.nid] ||= []).push({ ord: c.ord, did: c.odid || c.did });
  const notes = []; let skipped = 0;
  for (const n of rows(db, 'select id, guid, mid, tags, flds from notes')) {
    const model = models[n.mid], mine = cards[n.id];
    if (!model || !mine) { skipped++; continue; }
    const values = String(n.flds).split('\x1f');
    const fields = Object.fromEntries(model.flds.map((f, i) => [f.name, values[i] || '']));
    const tags = String(n.tags).split(/\s+/).filter(Boolean);
    const deck = c => decks[c.did] || 'Default';
    fields.Tags = tags.join(' ');
    if (model.type === 1 || CLOZE.test(n.flds)) {
      const at = values.findIndex(v => CLOZE.test(v));
      if (at < 0) { skipped++; continue; }
      const rest = values.filter((v, i) => i !== at && v.trim());
      const masks = occlusionFrom(values[at]);
      if (masks.length) {
        const img = values.join(' ').match(/<img[^>]+src=["']?([^"'>]+)/i)?.[1];
        if (!img) { skipped++; continue; }
        notes.push({ guid: n.guid, tags, deck: deck(mine[0]), type: 'occlusion', imageName: img, masks, front: '', back: rest.filter(v => !/<img/i.test(v)).join('<br>') });
      } else notes.push({ guid: n.guid, tags, deck: deck(mine[0]), type: 'cloze', front: values[at], back: rest.join('<br>') });
      continue;
    }
    for (const c of mine) {
      const t = model.tmpls.find(t => t.ord === c.ord);
      const front = t ? renderTemplate(t.qfmt, fields) : values[0];
      let back = t ? renderTemplate(t.afmt, { ...fields, FrontSide: '' }) : values.slice(1).join('<br>');
      back = back.replace(/^\s*<hr[^>]*>/i, '');
      if (front) notes.push({ guid: `${n.guid}:${c.ord}`, tags, deck: deck(c), type: 'basic', front, back });
    }
  }
  return { notes, skipped };
}

// "media" is JSON {"0": "a.jpg"} in old packages and a (zstd) protobuf list in new ones.
export function readMediaIndex(bytes) {
  if (bytes[0] === 0x7b) return Object.entries(JSON.parse(text(bytes)));
  return protobuf(bytes).filter(f => f[0] === 1).map((f, i) => [String(i), text(pb(f[1], 1))]);
}
export const isZstd = b => b.length > 3 && b[0] === 0x28 && b[1] === 0xb5 && b[2] === 0x2f && b[3] === 0xfd;

// Tab/semicolon/comma Anki text exports, including "#key:value" headers and quoted multi-line fields.
export function parseDelimited(input) {
  let src = String(input).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const head = {};
  while (src.startsWith('#')) {
    const end = src.indexOf('\n'), line = src.slice(1, end < 0 ? undefined : end), at = line.indexOf(':');
    if (at < 0) break;
    head[line.slice(0, at).toLowerCase().trim()] = line.slice(at + 1);
    src = end < 0 ? '' : src.slice(end + 1);
  }
  const named = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', space: ' ' };
  const first = src.slice(0, src.indexOf('\n') + 1 || undefined);
  const sep = head.separator ? named[head.separator.toLowerCase().trim()] || head.separator : first.includes('\t') ? '\t' : first.split(';').length > first.split(',').length ? ';' : ',';
  const records = []; let rec = [], f = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '"') { if (src[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === sep) { rec.push(f); f = ''; }
    else if (c === '\n') { rec.push(f); records.push(rec); rec = []; f = ''; }
    else f += c;
  }
  if (f !== '' || rec.length) { rec.push(f); records.push(rec); }
  const col = k => head[k] ? parseInt(head[k], 10) - 1 : -1;
  const deckC = col('deck column'), tagC = col('tags column'), guidC = col('guid column'), typeC = col('notetype column');
  const meta = new Set([deckC, tagC, guidC, typeC].filter(x => x >= 0));
  const notes = []; let skipped = 0;
  for (const r of records) {
    const fields = r.filter((_, i) => !meta.has(i));
    if (!fields.some(x => x.trim())) continue;
    const front = fields[0].trim(), cloze = CLOZE.test(front);
    if (!front || (!cloze && !fields[1]?.trim())) { skipped++; continue; }
    const extraTags = (head.tags || '').split(/\s+/);
    const tags = [...(tagC >= 0 ? (r[tagC] || '').split(/\s+/) : !head['tags column'] && fields.length > 2 && !cloze ? fields[2].split(/\s+/) : []), ...extraTags].filter(Boolean);
    const back = cloze ? fields.slice(1).filter(x => x.trim()).join('\n') : fields[1];
    notes.push({ guid: guidC >= 0 ? r[guidC] : null, deck: deckC >= 0 ? r[deckC] : head.deck || '', tags, type: cloze ? 'cloze' : 'basic', front, back });
  }
  return { notes, skipped };
}
