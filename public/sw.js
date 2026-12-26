// WWFP PWA Service Worker
// - Navigations (app shell): network-first, cache fallback
// - Static assets (images, video, fonts, css, js): cache-first, network fallback
// - API requests (api.wwfp.global / /api/): NEVER cached
const VERSION = 'v2-2026-12-26';
const NAV_CACHE = 'wwfp-nav-' + VERSION;
const ASSET_CACHE = 'wwfp-asset-' + VERSION;

const OLD_CACHES = ['wwfp-nav', 'wwfp-asset', 'wwfp-nav-v0', 'wwfp-asset-v0'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(k => (k.startsWith('wwfp-nav-') || k.startsWith('wwfp-asset-')) && !k.includes(VERSION))
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isApi(request) {
  const url = new URL(request.url);
  if (url.origin === 'https://api.wwfp.global') return true;
  return url.pathname.startsWith('/api/');
}

function isStaticAsset(request) {
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (isApi(request)) return false;
  if (url.pathname === '/' || url.pathname.endsWith('.html') || url.pathname.startsWith('/de/') ||
      url.pathname.startsWith('/en/') || url.pathname.startsWith('/fr/') || url.pathname.startsWith('/es/') ||
      url.pathname.startsWith('/it/') || url.pathname.startsWith('/pl/') || url.pathname.startsWith('/ro/') ||
      url.pathname.startsWith('/nl/') || url.pathname.startsWith('/pt/') || url.pathname.startsWith('/ar/')) {
    return false;
  }
  const ext = url.pathname.split('.').pop().toLowerCase();
  return ['js', 'css', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'ico', 'mp4', 'webm', 'woff', 'woff2', 'ttf', 'json', 'webmanifest'].includes(ext);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // API: never cache — always straight to the network
  if (isApi(request)) return;

  // Das SW-Skript selbst immer via Netz (sonst könnte es eigene Updates blockieren)
  if (new URL(request.url).pathname === '/sw.js') return;

  // Navigations: network-first, cache fallback (offline → app shell / last known page)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(NAV_CACHE).then(cache => cache.put(request, copy)).catch(() => {});
          return response;
        })
        .catch(() =>
          caches.match(request).then(cached => cached || caches.match('/index.html'))
        )
    );
    return;
  }

  // Static assets: cache-first, network fallback
  if (isStaticAsset(request)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(ASSET_CACHE).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
  }
});
