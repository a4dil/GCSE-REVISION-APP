// Offline rule-based marker. Pure functions. It checks mark-scheme wording; it cannot judge meaning like an examiner.
export const norm = s => String(s ?? '').toLowerCase()
  .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/−/g, '-').replace(/²/g, '^2').replace(/³/g, '^3')
  .replace(/\bp\.d\.?/g, 'pd').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(\d)\s*(?:×|\*|x)\s*10\s*\^\s*(-?\d+)/g, '$1e$2').replace(/[ \t]+/g, ' ').trim();

export const sentences = s => norm(s).split(/(?<=[.!?])\s+|[\n;]+/).filter(x => x.trim());
export const wordCount = s => (String(s).match(/[\p{L}\p{N}']+/gu) || []).length;
export const isIDK = s => /^\s*(idk|i\s*don'?t\s*know|dunno|no idea|\?+)\s*[.!]*\s*$/i.test(String(s).replace(/’/g, "'"));

const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function termRegex(term) {
  if (term.length > 2 && term.startsWith('/') && term.endsWith('/')) return new RegExp(term.slice(1, -1), 'giu');
  const prefix = term.endsWith('*'), t = norm(prefix ? term.slice(0, -1) : term);
  const body = reEsc(t).split(' ').map(w => w.split('-').join('[\\s-]?')).join('[\\s-]+');
  const lead = /^[\p{L}\p{N}]/u.test(t) ? '(?<![\\p{L}\\p{N}])' : '';
  const tail = !prefix && /[\p{L}\p{N}]$/u.test(t) ? '(?![\\p{L}\\p{N}])' : '';
  return new RegExp(lead + body + tail, 'giu');
}
function hasTerm(sentence, term, negation) {
  for (const m of sentence.matchAll(termRegex(term))) {
    const before = sentence.slice(0, m.index);
    if (negation && !/\b(not|no|never)\b|n't/.test(term) && /(\b(not|no|never|cannot)|n't)\s+([\p{L}]+\s+)?$/u.test(before)) continue;
    return true;
  }
  return false;
}
export function numbersIn(text) {
  return (norm(text).replace(/(?<=[a-z])\^-?\d+/g, '').match(/(?<![a-z\d.])-?\d+(\.\d+)?(e-?\d+)?/g) || []).map(Number);
}
const close = (a, b) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-6);
function finalLine(answer) { const l = norm(answer).split('\n').filter(x => x.trim()); return l[l.length - 1] || ''; }

// Splits a spec into groups of alternatives, keeping "|" and "&" inside /regex/ terms intact.
export function parseSpec(spec) {
  const groups = [[]];
  const re = /\s*(\/(?:\\.|[^\\])*?\/(?=\s*(?:\||\s&\s|$))|(?:(?!\s&\s)[^|])+)(\||\s&\s|$)/y;
  let m;
  while (re.lastIndex < spec.length && (m = re.exec(spec))) {
    if (m[1].trim()) groups[groups.length - 1].push(m[1].trim());
    if (m[2].includes('&')) groups.push([]);
  }
  return groups.filter(g => g.length);
}

// spec: " || " separates whole alternatives; within one, groups are joined by " & " and synonyms by "|". "=5" final answer, "#5" number on the last line.
export function pointMet(spec, answer, opts = {}) {
  return spec.split(' || ').some(alternative => meets(alternative, answer, opts));
}
function meets(spec, answer, { negation = true }) {
  const groups = parseSpec(spec);
  if (!groups.length) return false;
  const numeric = groups.filter(g => /^[=#]-?[\d.]/.test(g[0]));
  const words = groups.filter(g => !numeric.includes(g));
  const last = finalLine(answer);
  for (const g of numeric) {
    const ok = g.some(alt => {
      const target = Number(alt.slice(1));
      if (alt[0] === '#') return numbersIn(last).some(n => close(n, target));
      const nums = numbersIn(last.slice(last.lastIndexOf('=') + 1));
      return nums.length > 0 && close(nums[nums.length - 1], target);
    });
    if (!ok) return false;
  }
  if (!words.length) return true;
  const units = numeric.length ? [last] : sentences(answer);
  return units.some(s => words.every(g => g.some(t => hasTerm(s, t, negation))));
}

const REJECT = {
  biology: [['energy (is |gets )?(made|produced|created)|(make|produce|create)s? energy', 'Energy is released or transferred, never made.'], ['enzymes? (are |is |get |gets )?(killed|die)', 'Enzymes are denatured, not killed.']],
  chemistry: [['(covalent|ionic) bonds? (are |is )?(broken|break)\\w* (when|during) (boil|melt)\\w* (a )?simple', 'Melting simple molecules overcomes intermolecular forces, not covalent bonds.']],
  physics: [['energy (is |gets )?(used up|lost completely|destroyed)', 'Energy is conserved: say where it is transferred.']]
};

export function mark(q, answer, { subject, french = subject === 'french' } = {}) {
  const points = q.points.map(([label, spec]) => ({ label, met: pointMet(spec, answer, { negation: !french }) }));
  let score = Math.min(q.marks, points.filter(p => p.met).length);
  if (q.points.length < q.marks) score = Math.floor(q.marks * points.filter(p => p.met).length / q.points.length);
  const notes = [];
  for (const [re, why] of REJECT[subject] || []) if (new RegExp(re, 'i').test(norm(answer))) { score = Math.max(0, Math.min(score, q.marks) - 1); notes.push(`Penalised: ${why}`); }
  const prose = q.type === 'exam' && q.marks >= 4 && !q.points.some(p => /^[=#]/.test(p[1])) && !french;
  if (prose) {
    const words = wordCount(answer);
    if (words < q.marks * 5) { const cap = Math.min(q.marks - 1, Math.floor(words / 5)); if (score > cap) { score = cap; notes.push(`Capped: a ${q.marks}-mark answer needs developed explanation (at least about ${q.marks * 5} words).`); } }
    const linking = (norm(answer).match(/\b(the|a|an|is|are|so|because|which|this|therefore|to|of|and|as|it|they)\b/g) || []).length;
    if (words && linking / words < 0.12) { const cap = Math.floor(q.marks / 2); if (score > cap) { score = cap; notes.push('Capped: this reads as a list of keywords, not a linked explanation.'); } }
  }
  return { points, score, max: q.marks, full: score >= q.marks && points.filter(p => p.met).length >= Math.min(q.marks, q.points.length), notes };
}

// Frameworks: detect cues where we have them; anything required must also be ticked by the student.
export function frameworkCheck(frameworks, answer, ticks, detect) {
  return frameworks.map(f => ({
    id: f.id, name: f.name, required: f.required,
    items: f.items.map(i => {
      let found = null;
      if (detect && i.cue) { try { found = new RegExp(i.cue, 'i').test(String(answer).replace(/’(?=\p{L})/gu, "'")); } catch { found = null; } }
      const ticked = !!ticks[`${f.id}:${i.id}`];
      return { ...i, found, ticked, ok: ticked && found !== false };
    })
  }));
}

// Writing questions: a structure and content check. Deliberately never reports an exam grade.
export function markEssay(q, answer, checks) {
  const points = q.points.map(([label, spec]) => ({ label, met: pointMet(spec, answer) }));
  const steps = checks.filter(f => f.required).flatMap(f => f.items);
  const words = wordCount(answer), minWords = q.minWords || 120;
  const total = points.length + steps.length + 1;
  const score = points.filter(p => p.met).length + steps.filter(s => s.ok).length + (words >= minWords ? 1 : 0);
  const notes = words < minWords ? [`Too short to be developed: ${words} words, aim for at least ${minWords}.`] : [];
  return { points, score, max: total, full: score === total, notes, structural: true };
}

const STOP = new Set('a an the of to in on at is are was were be been and or it its this that these those for with as by from which who what when where how why can will would has have had do does did their they them he she his her you your than then into also such very more most some any each other'.split(' '));
export function keyTerms(text) { return [...new Set((norm(text).match(/[\p{L}\p{N}][\p{L}\p{N}'^.-]*/gu) || []).map(w => w.replace(/[.'-]+$/, '')).filter(w => w && !STOP.has(w)))]; }
