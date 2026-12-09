// Service worker for ចាបហួយ ភ្នំពេញ (PWA).
//
// Strategies:
//   static files (JS, CSS, icons, images, fonts) -> cache-first (fast, works offline)
//   /api/*                                        -> network-first (always fresh prices,
//                                                    stock and orders; never old data
//                                                    while online)
//   page navigations                              -> network, and offline.html when offline
//
// VERSION and BUILD_ASSETS are filled in by the "pwa-precache" plugin in
// vite.config.ts at every `npm run build`. A new build gives a new VERSION,
// so the browser installs the new worker and the old caches are deleted in
// "activate".

const VERSION = 'dev';
const BUILD_ASSETS = [];

const STATIC_CACHE = `static-${VERSION}`;
const API_CACHE = `api-${VERSION}`;
const OFFLINE_URL = '/offline.html';

const PRECACHE = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png',
  ...BUILD_ASSETS,
];

// 1. Install: download the app's files into a new cache.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)));
  // No skipWaiting() here: the new version waits until the user taps
  // "Refresh" in the update banner (see src/lib/pwa.ts), so a page never
  // switches files in the middle of an order.
});

// 2. Activate: delete caches from older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== API_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// The page sends this when the user taps "Refresh".
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// 3. Fetch: decide where each request is answered from.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return; // orders, logins, uploads: always straight to the network

  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(networkOrOfflinePage(request));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    // Only the public menu (bootstrap without a login) is kept for offline use.
    // Staff data, order tracking and file links are never stored on the device.
    if (url.pathname === '/api/bootstrap') event.respondWith(networkFirstPublicMenu(request));
    return;
  }

  if (isStaticFile(url)) event.respondWith(cacheFirst(request));
  // Anything else (e.g. telegram.org, product photos from object storage) is
  // left to the browser as usual.
});

function isStaticFile(url) {
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') return true;
  if (url.origin !== self.location.origin) return false;
  return (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/src/assets/') ||
    url.pathname === '/manifest.webmanifest'
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // Opaque (status 0) responses are cross-origin font CSS/files: fine to keep.
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstPublicMenu(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const body = await response.clone().json().catch(() => null);
      if (body && body.session === null) {
        const cache = await caches.open(API_CACHE);
        await cache.put(request, response.clone());
      }
    }
    return response;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw err; // the app shows its own "check your internet" message
  }
}

async function networkOrOfflinePage(request) {
  try {
    return await fetch(request);
  } catch {
    const offline = await caches.match(OFFLINE_URL);
    return offline || new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } });
  }
}
