import { iso, mondayOf } from './engine.js';

const KEY = 'formav:v1';

export const blank = (today = iso(new Date())) => ({
  v: 1,
  profile: { name: 'Madalin', start: mondayOf(today), goal: 'recomp' },
  logs: [],
  live: null,
  body: [],
  meas: [],
  photoWeeks: [],
  seenIntro: false,
});

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = JSON.parse(raw);
    const b = blank();
    return { ...b, ...s, profile: { ...b.profile, ...(s.profile ?? {}) } };
  } catch { return blank(); }
}

export const save = (st) => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* quota: keep the in-memory state */ } };

const DB = 'formav-photos';
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('p', mode); const out = fn(t.objectStore('p')); t.oncomplete = () => res(out.result ?? out); t.onerror = () => rej(t.error); }); };

export const putPhoto = (p) => tx('readwrite', (s) => s.put(p));
export const delPhoto = (id) => tx('readwrite', (s) => s.delete(id));
export const allPhotos = async () => { try { const r = await tx('readonly', (s) => s.getAll()); return Array.isArray(r) ? r : []; } catch { return []; } };

/** Shrinks a photo to 1080 px on the long side, JPEG, so years of photos fit on a phone. */
export function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1080 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
