/* MBM Reading Intelligence — service worker (offline use).
 *
 * Own files: network first, so new articles and fixes appear as soon as they are published;
 * every successful response refreshes the offline copy. Without a connection (or after a
 * few seconds of waiting) the saved copy is used.
 * Google Fonts: cache first (they never change), so the typography also works offline.
 * Progress and notes are not touched here: they live in localStorage.
 *
 * Bump VERSION when files are added to or removed from SHELL.
 */
const VERSION = 'v1';
const CACHE = 'mbm-reading-' + VERSION;
const FONTS = 'mbm-fonts-v1';
const SHELL = [
  './',
  'css/styles.css',
  'js/store.js',
  'js/app.js',
  'data/collections.json',
  'data/library.json',
  'data/media.json',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mbm-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const network = fetch(request).then((res) => {
    if (res.ok) cache.put(request, res.clone());
    return res;
  });
  network.catch(() => {}); // a late failure after the saved copy was served is not an error
  const cached = () => cache.match(request, { ignoreSearch: true })
    .then((hit) => hit || (request.mode === 'navigate' ? cache.match('./') : undefined));
  try {
    const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS));
    const res = await Promise.race([network, timeout.then(cached)]);
    if (res) return res;
    return await network; // slow network and nothing saved yet: keep waiting
  } catch {
    const hit = await cached();
    if (hit) return hit;
    throw new Error('Offline and not saved: ' + request.url);
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') event.respondWith(cacheFirst(request));
});
