// Applies daily limits across the nested folder tree and builds study queues.
import { S, settings, children, subtree } from './store.js';
import { dayNumber, dayStart } from './srs.js';

export function snapshot(now = Date.now()) {
  const cfg = settings(), today = dayNumber(now, cfg.rollover), start = dayStart(today, cfg.rollover), end = dayStart(today + 1, cfg.rollover);
  const own = {}, done = {};
  const bucket = id => (own[id] ||= { new: [], learn: [], review: [], total: 0, mature: 0, seen: 0 });
  for (const c of Object.values(S.cards)) {
    const b = bucket(c.deckId);
    b.total++;
    if (c.state !== 'new') b.seen++;
    if (c.state === 'review' && c.ivl >= 21) b.mature++;
    if (c.suspended || c.buried === today) continue;
    if (c.state === 'new') b.new.push(c);
    else if (c.state === 'review') { if (c.due < end) b.review.push(c); }
    else if (c.due < end) b.learn.push(c);
  }
  for (const r of Object.values(S.reviews)) {
    if (r.t < start) continue;
    const d = (done[r.deckId] ||= { new: 0, rev: 0 });
    if (r.before === 'new') d.new++;
    if (r.before === 'review') d.rev++;
  }
  const memo = {};
  function walk(id) {
    if (memo[id]) return memo[id];
    const deck = S.decks[id], b = bucket(id);
    let nw = [...b.new].sort((a, z) => a.created - z.created || a.ord - z.ord), rv = [...b.review], ln = [...b.learn];
    let total = b.total, mature = b.mature, seen = b.seen, doneNew = done[id]?.new || 0, doneRev = done[id]?.rev || 0;
    for (const ch of children(id)) {
      const r = walk(ch.id);
      nw.push(...r.nw); rv.push(...r.rv); ln.push(...r.ln); total += r.total; mature += r.mature; seen += r.seen; doneNew += r.doneNew; doneRev += r.doneRev;
    }
    const newLimit = deck.newPerDay ?? cfg.newPerDay, revLimit = deck.revPerDay ?? cfg.revPerDay;
    // Subject roots without their own limit don't throttle their folders.
    if (deck.parentId || deck.newPerDay != null) nw = nw.slice(0, Math.max(0, newLimit - doneNew));
    if (deck.parentId || deck.revPerDay != null) rv = rv.sort((a, z) => a.due - z.due).slice(0, Math.max(0, revLimit - doneRev));
    return (memo[id] = { nw, rv, ln, total, mature, seen, doneNew, doneRev });
  }
  return { cfg, today, walk, counts: id => { const r = walk(id); return { new: r.nw.length, learn: r.ln.length, review: r.rv.length, total: r.total, mature: r.mature, seen: r.seen }; } };
}

// Next card to show: due learning, then a mix of review and new, then learning-ahead.
export function nextCard(deckId, lastId) {
  const now = Date.now(), r = snapshot(now).walk(deckId);
  const learn = [...r.ln].sort((a, b) => a.due - b.due);
  const dueLearn = learn.find(c => c.due <= now);
  if (dueLearn) return dueLearn;
  if (r.rv.length && (!r.nw.length || (r.doneRev + r.doneNew) % 4 !== 3)) return r.rv[0];
  if (r.nw.length) return r.nw[0];
  const ahead = learn.filter(c => c.due <= now + 20 * 60000);
  return ahead.find(c => c.id !== lastId) || ahead[0] || null;
}
export const deckSubtreeCards = id => { const ids = new Set(subtree(id)); return Object.values(S.cards).filter(c => ids.has(c.deckId)); };
