// Service worker: el juego funciona sin conexión (salvo la comunidad).
const CACHE = 'formicario-v1';
const ASSETS = [
  './', './index.html', './css/style.css', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './js/main.js', './js/config.js', './js/data.js', './js/state.js', './js/sim.js', './js/util.js', './js/ants.js',
  './js/render.js', './js/ui.js', './js/world-natural.js', './js/world-modular.js', './js/community.js', './js/monetization.js',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // comunidad, fuentes y anuncios: red
  e.respondWith(
    fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request))
  );
});
