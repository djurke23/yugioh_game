// Yu-Gi-Oh! Duel Arena Offline Card Artwork & Asset Cache Service Worker
const CACHE_NAME = 'ygo-card-art-cache-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  const isCardImg =
    url.includes('images.ygoprodeck.com/images/cards') ||
    url.includes('/assets/') ||
    url.includes('/portraits/') ||
    url.includes('/fonts/');

  if (event.request.method !== 'GET' || !isCardImg) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const res = await fetch(event.request);
        if (res && (res.status === 200 || res.type === 'opaque')) {
          void cache.put(event.request, res.clone());
        }
        return res;
      } catch {
        return cached || Response.error();
      }
    }),
  );
});
