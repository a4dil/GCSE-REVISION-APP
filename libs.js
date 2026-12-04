// Third-party code used only by the .apkg importer. The service worker keeps copies for offline use.
export const LIBS = {
  jszip: './vendor/jszip.min.js',
  sqljs: 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.js',
  sqlwasm: 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.wasm',
  fzstd: 'https://cdn.jsdelivr.net/npm/fzstd@0.1.1/umd/index.js'
};
export const REMOTE = [LIBS.sqljs, LIBS.sqlwasm, LIBS.fzstd];
export const LIB_CACHE = 'gcse-libs-v1';
export async function libsReady() {
  if (!('caches' in window)) return false;
  const c = await caches.open(LIB_CACHE);
  return (await Promise.all(REMOTE.map(u => c.match(u)))).every(Boolean);
}
export async function downloadLibs() {
  const c = await caches.open(LIB_CACHE);
  for (const u of REMOTE) { const r = await fetch(u, { mode: 'cors' }); if (!r.ok) throw new Error(`Download failed (${r.status}) for ${u}`); await c.put(u, r); }
}
