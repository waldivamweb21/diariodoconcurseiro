const CACHE = 'diariodoconcurseiro-mobile-v1-6';
const CDN = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css';
const SHELL = [
  './', './index.html', './manifest.json',
  './css/style.css', './js/db.js', './js/app.js',
  CDN,
  './icon-192.png', './icon-512.png', './icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Arquivos do próprio app: tenta a internet primeiro e usa o guardado só se estiver offline.
// Assim uma atualização no GitHub chega ao celular sem ficar presa em versão antiga.
// Bootstrap (CDN): usa o guardado primeiro, pois não muda.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const mesmoSite = new URL(e.request.url).origin === self.location.origin;

  if (mesmoSite) {
    e.respondWith(
      fetch(e.request).then((res) => {
        if (res && res.ok) {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copia));
        }
        return res;
      }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
      }
      return res;
    }))
  );
});
