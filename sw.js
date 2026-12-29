const CACHE_NAME = 'ektupori-bcs-shell-v38';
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
  './theme.css',
  './workspace.js',
  './reader.js',
  './i18n.js',
  './world.js',
  './topics.js',
  './topics.css',
  './exams.css',
  './syllabus.js',
  './exams.js',
  './writers.js',
  './memory.js',
  './mock.js',
  './translate.js',
  './newsroom.js',
  './math.js',
  './cards.js',
  './tricks.js',
  './chapters.js',
  './today.js',
  './jobs.js',
  './world/tricks.json',
  './exams/chapters.json',
  './written.js',
  './report.js',
  './reminder.js',
  './guides.js',
  './sync.js',
  './memory/exams.json',
  './memory/word.json',
  './memory/prep.json',
  './memory/idiom.json',
  './memory/gv.json',
  './memory/one.json',
  './memory/spell.json',
  './memory/bopp.json',
  './memory/bsyn.json',
  './memory/bone.json',
  './memory/bidiom.json',
  './memory/bprov.json',
  './memory/bspell.json',
  './memory/bpron.json',
  './memory/quote.json',
  './memory/char.json',
  './memory/term.json',
  './memory/inv.json',
  './memory/abbr.json',
  './memory/sci.json',
  './memory/ict.json',
  './memory/hist.json',
  './memory/wld.json',
  './exams/index.json',
  './world/writers.json',
  './world/writers-en.json',
  './world/translation.json',
  './world/bcs-syllabus.json',
  './world/topics.json',
  './world/guides.json',
  './world/ground.json',
  './world/bd-map.json',
  './bangla.js',
  './bangla.css',
  './world/bangla.json',
  './world/bangla-maps.json',
  './world.css',
  './world/countries.json',
  './world/facts.json',
  './world/straits.json',
  './vendor/fonts/anek-bangla-bengali-wght-normal.woff2',
  './vendor/fonts/anek-bangla-latin-wght-normal.woff2',
  './vendor/pdfjs/pdf.min.mjs',
  './vendor/pdfjs/pdf.worker.min.mjs',
  './class8/index.html',
  './class8/manifest.webmanifest',
  './class8/style.css',
  './class8/math.js',
  './class8/science.js',
  './class8/english.js',
  './class8/bangla.js',
  './class8/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

const STATIC_ASSET_RE = /\.(?:css|js|mjs|webmanifest|png|jpe?g|webp|svg|ico|woff2?|ttf|otf|pfb|json)$/i;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(url => new Request(url, { cache: 'reload' })));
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
  // Study Room and Nobel requests always go to the server, and private files are never kept.
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    // The class 8 pages are a separate page with their own offline copy.
    const page = url.pathname.includes('/class8/') ? './class8/index.html' : './index.html';
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cacheSuccessfulResponse(cache, new Request(page), response);
        }
        return response;
      } catch (error) {
        const cached = await caches.match(page);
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

    // App code must match index.html, which is always fetched fresh. Use the network for
    // scripts and styles, and fall back to the cache when offline or slow. Bundled
    // libraries never change under the same cache name, so they are served from the cache.
    if ((request.destination === 'script' || request.destination === 'style') && !url.pathname.includes('/vendor/')) {
      const fresh = fetch(request, { cache: 'no-cache' }).then(response => cacheSuccessfulResponse(cache, request, response));
      event.waitUntil(fresh.catch(() => null));
      if (!cached) return fresh.catch(() => Response.error());
      const slow = new Promise(resolve => setTimeout(() => resolve(cached), 4000));
      return Promise.race([fresh.catch(() => cached), slow]);
    }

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
