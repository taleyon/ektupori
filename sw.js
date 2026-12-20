const CACHE_NAME = 'ektupori-bcs-shell-v22';
const APP_SHELL = [
  './index.html',
  './manifest.webmanifest',
  './student-suite.js',
  './student-suite.css',
  './student-rooms.js',
  './student-rooms.css',
  './mcq-easy.js',
  './mcq-easy.css',
  './mcq-library.js',
  './mcq-library.css',
  './preferences.js',
  './preferences.css',
  './ui-icons.js',
  './ui-icons.css',
  './experience.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

const STATIC_ASSET_RE = /\.(?:css|js|mjs|webmanifest|png|jpe?g|webp|svg|ico|woff2?|ttf|otf)$/i;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith('ektupori-bcs-shell-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

async function cacheSuccessfulResponse(cache, request, response) {
  if (!response || !response.ok || response.type === 'opaque') return response;
  if (/no-store/i.test(response.headers.get('cache-control') || '')) return response;
  try {
    await cache.put(request, response.clone());
  } catch (error) {
    // A full cache must not prevent a successful network response from loading.
    console.warn('Ektu Pori cache write skipped:', error);
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  // External sites such as YouTube, Google, translator and newspaper publishers
  // keep their own caching and authentication rules.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cacheSuccessfulResponse(cache, new Request('./index.html'), response);
        }
        return response;
      } catch (error) {
        const cached = await caches.match('./index.html');
        return cached || new Response(
          '<!doctype html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font-family:system-ui;padding:2rem"><h2>তুমি এখন Offline</h2><p>আগে Ektu Pori একবার Internet-সহ খুলে নাও। তারপর Offline-এ ব্যবহার করতে পারবে।</p></body></html>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 503 }
        );
      }
    })());
    return;
  }

  const isStaticAsset =
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'image' ||
    request.destination === 'font' ||
    STATIC_ASSET_RE.test(url.pathname);

  if (!isStaticAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: true });

    if (cached) {
      // Serve immediately, then refresh the cached copy for the next visit.
      const refresh = fetch(request)
        .then(response => cacheSuccessfulResponse(cache, request, response))
        .catch(() => null);
      event.waitUntil(refresh);
      return cached;
    }

    try {
      const response = await fetch(request);
      return await cacheSuccessfulResponse(cache, request, response);
    } catch (error) {
      return (await cache.match(request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
