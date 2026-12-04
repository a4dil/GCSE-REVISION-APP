// Offline support. Bump VERSION whenever you change any file, so phones pick up the update.
const VERSION = 'v1';
const SHELL = 'gcse-shell-' + VERSION;
const LIB_CACHE = 'gcse-libs-v1';
const FILES = ['./','./app.js','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png','./index.html','./js/ai.js','./js/anki-parse.js','./js/anki.js','./js/backup.js','./js/bank.js','./js/libs.js','./js/marking.js','./js/mastery.js','./js/media.js','./js/notes.js','./js/questions.js','./js/scheduler.js','./js/srs.js','./js/store.js','./js/subjects.js','./js/timer.js','./js/ui.js','./js/views/add.js','./js/views/decks.js','./js/views/quiz.js','./js/views/stats.js','./js/views/study.js','./js/views/tutor.js','./manifest.json','./styles.css','./vendor/jszip.min.js'];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.js',
  'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.wasm',
  'https://cdn.jsdelivr.net/npm/fzstd@0.1.1/umd/index.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    // Importer libraries are optional: a failed download must not block the app installing.
    const libs = await caches.open(LIB_CACHE);
    await Promise.allSettled(LIBS.map(async u => { if (!(await libs.match(u))) await libs.add(new Request(u, { mode: 'cors' })); }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('gcse-shell-') && key !== SHELL) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (LIBS.includes(req.url)) {
    event.respondWith(caches.open(LIB_CACHE).then(async c => (await c.match(req.url)) || fetch(req).then(r => { if (r.ok) c.put(req.url, r.clone()); return r; })));
    return;
  }
  if (url.origin !== location.origin) return; // AI requests always go straight to the network.
  event.respondWith(caches.open(SHELL).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (e) { if (req.mode === 'navigate') return c.match('./index.html'); throw e; }
  }));
});
