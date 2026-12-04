// Merges built-in questions, your own questions, and questions generated from a folder's flashcards.
import { S, subtree, deckPath } from './store.js';
import { TOPICS } from './questions.js';
import { keyTerms } from './marking.js';
import { plain } from './ui.js';
import { clozeNumbers } from './notes.js';

const TYPES = { r: 'recall', d: 'define', x: 'exam', e: 'essay' };
const builtIn = TOPICS.map(t => ({
  key: `${t.s}/${t.id}`, subject: t.s, name: t.name, deckId: t.deck, learn: t.learn, builtIn: true,
  questions: t.q.map(([code, concept, prompt, marks, points, hint], i) => {
    const essay = code[0] === 'e';
    return { id: `${t.s}/${t.id}#${i}`, type: essay ? 'exam' : TYPES[code[0]], essay, apply: code.endsWith('*'), concept: `${t.id}:${concept}`, prompt, marks, hint, points: points.map(p => p.split(' :: ')) };
  })
}));

export function allTopics(sid) {
  const out = builtIn.filter(t => t.subject === sid).map(t => ({ ...t, questions: [...t.questions] }));
  for (const q of Object.values(S.questions).filter(q => q.subject === sid)) {
    let t = out.find(x => x.name.toLowerCase() === q.topicName.toLowerCase());
    if (!t) out.push(t = { key: `${sid}/own:${q.topicName.toLowerCase()}`, subject: sid, name: q.topicName, deckId: q.deckId, learn: [], questions: [] });
    t.questions.push(q);
  }
  return out;
}

export function cardQuestions(deckId) {
  const ids = new Set(subtree(deckId)), out = [];
  for (const n of Object.values(S.notes).filter(n => ids.has(n.deckId))) {
    const base = { type: 'recall', apply: false, marks: 1, fromCard: true, hint: n.tags.length ? `Think about: ${n.tags.join(', ')}.` : 'Picture the folder this card sits in and the exact term your notes used.' };
    if (n.type === 'cloze') {
      for (const num of clozeNumbers(n.front)) {
        let ans = [];
        const prompt = plain(n.front.replace(/\{\{c(\d+)::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g, (_, k, a) => { if (+k !== num) return a; ans.push(plain(a)); return ' _____ '; }));
        if (ans.every(Boolean)) out.push({ ...base, id: `card:${n.id}:${num}`, concept: `card:${n.id}:${num}`, prompt: `Fill the gap: ${prompt}`, points: ans.map(a => [a, a.replace(/[|&]/g, ' ')]) , marks: ans.length });
      }
    } else if (n.type === 'basic' || n.type === 'reversed') {
      const pairs = [[n.front, n.back, 0]];
      if (n.type === 'reversed') pairs.push([n.back, n.front, 1]);
      for (const [f, b, o] of pairs) {
        const prompt = plain(f), terms = keyTerms(plain(b));
        if (!prompt || !terms.length || terms.length > 25) continue;
        out.push({ ...base, id: `card:${n.id}:${o}`, concept: `card:${n.id}`, prompt, marks: terms.length, points: terms.map(t => [t, t]), model: plain(b) });
      }
    }
  }
  return out;
}
export function folderTopic(deckId) {
  const d = S.decks[deckId];
  const own = Object.values(S.questions).filter(q => q.deckId && subtree(deckId).includes(q.deckId));
  return { key: `${d.subject}/deck:${deckId}`, subject: d.subject, name: deckPath(deckId), deckId, learn: [], folder: true, questions: [...cardQuestions(deckId), ...own] };
}
export function findTopic(sid, key) {
  const m = key.match(/\/deck:(.+)$/);
  if (m) return S.decks[m[1]] ? folderTopic(m[1]) : null;
  return allTopics(sid).find(t => t.key === key) || null;
}
