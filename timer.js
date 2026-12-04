// Counts study time only while a study screen is active, visible and recently touched.
import { S, settings, setKv, kv } from './store.js';
import { dayNumber } from './srs.js';
import { fmtDur, $ } from './ui.js';

let subject = null, lastInput = Date.now(), lastTick = Date.now(), unsaved = 0;
export const today = () => dayNumber(Date.now(), settings().rollover);
export const dayStats = (d = today()) => kv('time.' + d, { ms: 0, by: {} });
const isIdle = () => Date.now() - lastInput > settings().idleSecs * 1000;

function flush() {
  if (!unsaved || !subject) { unsaved = 0; return; }
  const cur = dayStats(), next = { ms: cur.ms + unsaved, by: { ...cur.by, [subject]: (cur.by[subject] || 0) + unsaved } };
  unsaved = 0;
  setKv('time.' + today(), next);
}
function paint() {
  const el = $('#timer');
  if (!el) return;
  el.hidden = !subject;
  if (!subject) return;
  const idle = isIdle() || document.hidden;
  el.classList.toggle('paused', idle);
  el.textContent = `${idle ? '❚❚' : '●'} ${fmtDur(dayStats().ms + unsaved)}`;
}
function tick() {
  const now = Date.now(), delta = now - lastTick;
  lastTick = now;
  if (subject && !document.hidden && !isIdle() && delta < 5000) { unsaved += delta; if (unsaved >= 5000) flush(); }
  paint();
}
export function startTimer() {
  for (const ev of ['pointerdown', 'keydown', 'input', 'touchmove', 'scroll']) addEventListener(ev, () => { lastInput = Date.now(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { tick(); flush(); lastTick = Date.now(); });
  addEventListener('pagehide', flush);
  setInterval(tick, 1000);
}
export function trackSubject(s) {
  if (s !== subject) { flush(); subject = s; lastInput = lastTick = Date.now(); }
  paint();
}

export function activeDays() {
  const roll = settings().rollover, days = new Set();
  for (const r of Object.values(S.reviews)) days.add(dayNumber(r.t, roll));
  for (const a of Object.values(S.attempts)) days.add(dayNumber(a.t, roll));
  return days;
}
export function streak() {
  const days = activeDays(); let d = today(), n = 0;
  if (!days.has(d)) d--;
  while (days.has(d)) { n++; d--; }
  return n;
}
