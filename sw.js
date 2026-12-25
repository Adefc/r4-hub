const CACHE = 'r4-sales-v23';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;

  // news.json: selalu ambil dari jaringan (tanpa cache browser); salinan cache hanya untuk offline.
  if (sameOrigin && url.pathname.endsWith('/news.json')) {
    const key = new Request(url.origin + url.pathname);
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(r => {
        if (r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
        }
        return r;
      }).catch(() => caches.match(key))
    );
    return;
  }

  e.respondWith(
    // no-cache: revalidate with the server so a new app.js / data file shows at once (Pages caches 10 min)
    fetch(e.request, sameOrigin ? { cache: 'no-cache' } : undefined).then(r => {
      if (sameOrigin && r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
