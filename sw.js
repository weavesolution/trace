/* TRACE service worker. For every new version change VERSION here AND in index.html. */
const VERSION = '2.3';
const CACHE = 'trace-app-' + VERSION;
const FILES = ['./', 'manifest.json', 'images/icon-192.png', 'images/icon-512.png', 'images/icon-maskable.png'];
const LOGO = 'https://weavesolution.com/assets/logo.png';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))));
});
self.addEventListener('activate', e => {
  // only TRACE's own old caches: other apps on the same github.io address are left alone
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('trace-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'upgrade') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (r.url === LOGO) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(r.url); if (hit) return hit;
      const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r.url, res.clone()); return res;
    }));
    return;
  }
  if (u.origin !== location.origin || u.searchParams.has('fresh')) return;
  if (r.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(h => h || fetch(r)));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(r, {ignoreSearch: true})).then(h => h || fetch(r)));
});
