const V = 'formav-v1';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/engine.js', 'js/program.js', 'js/store.js', 'js/figure.js', 'manifest.webmanifest',
  'assets/img/hero.jpg', 'assets/img/upper.jpg', 'assets/img/lower.jpg', 'assets/img/pull.jpg', 'assets/img/cardio.jpg', 'assets/icons/icon-192.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('formav-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const fonts = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  if (url.origin === location.origin && !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(caches.match(e.request).then((hit) => {
    const net = fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); } return r; });
    return hit ? (net.catch(() => hit), hit) : net.catch(() => caches.match('index.html'));
  }));
});
