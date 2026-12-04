import { STORES, S, allMedia, replaceAll, frameworks, saveFrameworks, settings, saveSettings, loadAll } from './store.js';
import { clearMediaCache } from './media.js';

const toB64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

export async function buildBackup() {
  await loadAll();
  const data = {};
  for (const s of STORES) data[s] = s === 'media' ? (await allMedia()).map(m => ({ ...m, data: toB64(m.data) })) : Object.values(S[s]);
  const json = JSON.stringify({ app: 'gcse-revision', version: 1, exported: new Date().toISOString(), data, frameworks: frameworks(), settings: settings() });
  return new File([json], `gcse-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
}
// iOS: the share sheet offers "Save to Files". Elsewhere: a normal download.
export async function saveFile(file) {
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    await navigator.share({ files: [file] });
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function readBackup(text) {
  let b; try { b = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  if (b?.app !== 'gcse-revision' || !b.data?.decks || !b.data?.cards) throw new Error('That is not a GCSE Revision backup.');
  return b;
}
export async function restore(b) {
  const data = { ...b.data, media: (b.data.media || []).map(m => ({ ...m, data: fromB64(m.data) })) };
  await replaceAll(data);
  if (b.frameworks) saveFrameworks(b.frameworks);
  if (b.settings) saveSettings(b.settings);
  clearMediaCache();
}
