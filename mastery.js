// Mastery is derived from the attempt history, so it can be lost again if later answers fail.
import { S, settings } from './store.js';
import { dayNumber } from './srs.js';
import { allTopics } from './bank.js';

export function criteria(key, attempts = Object.values(S.attempts)) {
  const roll = settings().rollover;
  const list = attempts.filter(a => a.topic === key).sort((a, b) => a.t - b.t);
  const clean = list.filter(a => a.full && !a.hinted);
  const distinct = l => new Set(l.map(a => a.qid)).size;
  const recall = clean.filter(a => a.type === 'recall' || a.type === 'define');
  const last = list.slice(-8), got = last.reduce((n, a) => n + a.score, 0), max = last.reduce((n, a) => n + a.max, 0);
  const apply = distinct(clean.filter(a => a.apply));
  const firstPass = {}, later = new Set();
  for (const a of clean) {
    const d = dayNumber(a.t, roll);
    if (firstPass[a.concept] === undefined) firstPass[a.concept] = d; else if (d > firstPass[a.concept]) later.add(d);
  }
  const exams = list.filter(a => a.type === 'exam'), lastTwo = exams.slice(-2);
  const examOk = lastTwo.filter(a => a.full && !a.hinted).length;
  const acc = max ? got / max : 0;
  const c = [
    { name: 'Independent recall', ok: recall.length >= 3 && distinct(recall) >= 2, have: `${Math.min(recall.length, 3)}/3 unaided`, need: '3 full-mark recall or definition answers without hints, across at least 2 questions' },
    { name: 'Accuracy', ok: last.length >= 5 && acc >= 0.85, have: `${Math.round(acc * 100)}% of ${last.length}`, need: '85%+ of marks over your last 8 answers (minimum 5)' },
    { name: 'Application', ok: apply >= 2, have: `${Math.min(apply, 2)}/2 scenarios`, need: '2 different unfamiliar-context questions at full marks, unaided' },
    { name: 'Retention', ok: later.size >= 2, have: `${Math.min(later.size, 2)}/2 later days`, need: 'Pass the same idea again on 2 later days' },
    { name: 'Exam readiness', ok: lastTwo.length === 2 && examOk === 2, have: `${examOk}/2 recent`, need: 'Your last 2 exam-style answers at full marks, unaided' }
  ];
  const weak = Object.values(S.weak).filter(w => w.topic === key).length;
  return { list: c, met: c.filter(x => x.ok).length, weak, mastered: c.every(x => x.ok) && !weak };
}

export function subjectProgress(sid) {
  const attempts = Object.values(S.attempts), topics = allTopics(sid);
  let mastered = 0, met = 0;
  for (const t of topics) { const c = criteria(t.key, attempts); if (c.mastered) mastered++; met += c.met; }
  return { topics: topics.length, mastered, pct: topics.length ? 100 * met / (topics.length * 5) : 0 };
}
