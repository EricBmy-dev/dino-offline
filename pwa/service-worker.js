/* Keeps the whole game on the device, so that it starts without a connection.
   The two placeholders are filled in by pwa/plugin.ts at build time. */
const CACHE_PREFIX = 'dino-offline-';
const CACHE = CACHE_PREFIX + '__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  // "reload" skips the browser's HTTP cache, which could mix files of two versions
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

// A new version waits until the player accepts it: never in the middle of a run
self.addEventListener('message', (event) => {
  if (event.data === 'activate-update') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const page = request.mode === 'navigate' ? './' : request;
      return (await cache.match(page)) ?? fetch(request);
    })
  );
});
