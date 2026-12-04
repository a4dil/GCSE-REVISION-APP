// App shell: boot, navigation, event delegation. Features live in js/ and register themselves as views.
// To add a feature: create js/views/yourview.js exporting {render, actions}, import it below, add a tab.
import { openStore } from './js/store.js';
import { $, $$, toast } from './js/ui.js';
import { startTimer, trackSubject } from './js/timer.js';
import { hydrate } from './js/media.js';
import decks from './js/views/decks.js';
import study from './js/views/study.js';
import quiz from './js/views/quiz.js';
import stats from './js/views/stats.js';
import add from './js/views/add.js';
import tutor from './js/views/tutor.js';

const VIEWS = { decks, study, quiz, stats, add, tutor };
const TABS = [['decks', '🗂️', 'Decks'], ['quiz', '🎯', 'Mastery Quiz'], ['stats', '📊', 'Stats'], ['add', '➕', 'Add/Anki'], ['tutor', '🤖', 'Tutor & Settings']];

export const app = {
  route: 'decks', params: {},
  go(route, params = {}) { this.route = route; this.params = params; this.render(); $('#view').scrollTop = 0; },
  render() {
    const v = VIEWS[this.route], el = $('#view');
    trackSubject(v.timed?.(this.params) || null);
    el.innerHTML = v.render(this.params, this);
    $('#title').textContent = v.title?.(this.params) || 'GCSE Revision';
    $$('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === (this.route === 'study' ? 'decks' : this.route) ? 'page' : 'false'));
    v.mount?.(el, this.params, this);
    hydrate(el);
  }
};

function delegate(type, attr) {
  document.addEventListener(type, async e => {
    const t = e.target.closest?.(`[${attr}]`);
    if (!t) return;
    const [view, name] = t.getAttribute(attr).split('.');
    const fn = VIEWS[view]?.actions?.[name];
    if (!fn) return;
    if (type === 'submit') e.preventDefault();
    try { await fn(t, app, e); } catch (err) { console.error(err); toast(err.message || String(err), 5000); }
  });
}

function network() {
  const on = navigator.onLine;
  const b = $('#net'); b.textContent = on ? 'Online' : 'Offline'; b.className = on ? 'on' : 'off';
  if (app.route === 'tutor') app.render();
  document.dispatchEvent(new CustomEvent('netchange'));
}

async function boot() {
  $('#tabs').innerHTML = TABS.map(([id, i, l]) => `<button data-tab="${id}"><span aria-hidden="true">${i}</span>${l}</button>`).join('');
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) app.go(b.dataset.tab); });
  await openStore();
  delegate('click', 'data-act'); delegate('change', 'data-change'); delegate('input', 'data-input'); delegate('submit', 'data-submit');
  startTimer();
  addEventListener('online', network); addEventListener('offline', network);
  network();
  app.render();
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(e => console.warn('SW failed', e));
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('App updated. Close and reopen to use the new version.', 6000); });
  }
}
boot().catch(e => { document.getElementById('view').textContent = 'Could not start: ' + e.message + '. Private Browsing blocks storage on some devices.'; console.error(e); });
