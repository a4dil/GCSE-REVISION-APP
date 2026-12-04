import { getMedia, put } from './store.js';
import { uid } from './ui.js';
const urls = new Map();
export function clearMediaCache() { urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); }
export async function hydrate(root) {
  for (const img of root.querySelectorAll('img[data-media]')) {
    const id = img.dataset.media;
    if (!urls.has(id)) {
      const m = await getMedia(id);
      if (!m) { img.alt = `[missing image: ${id}]`; continue; }
      urls.set(id, URL.createObjectURL(new Blob([m.data], { type: m.type })));
    }
    img.src = urls.get(id);
  }
}
// Bytes are stored as ArrayBuffer (more reliable than Blob in iOS IndexedDB). Large photos are downscaled.
export async function storeImage(file) {
  let blob = file;
  if (file.size > 600000 && /jpe?g|png|webp|heic/i.test(file.type)) {
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas'); cv.width = bmp.width * k; cv.height = bmp.height * k;
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
    } catch { blob = file; }
  }
  const id = `img-${uid()}`;
  await put('media', { id, type: blob.type || 'image/png', data: await blob.arrayBuffer() });
  return id;
}
