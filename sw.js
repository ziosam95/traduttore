// L'app si apre anche senza internet (tradurre no: serve la rete). Prova prima la rete, poi la copia salvata.
const CACHE = 'traduttore-v6';
const SHELL = ['./', 'index.html', 'prove.html', 'style.css', 'avvio.js', 'motore.js', 'app.js', 'prove.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Solo le copie di questa app: sullo stesso indirizzo possono esserci anche le altre.
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('traduttore-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;   // le traduzioni non passano di qui
  e.respondWith(
    fetch(request, { cache: 'no-cache' }).then(   // chiede sempre a GitHub se c'è una versione nuova
      (res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))); }
      return res;
    }).catch(() => caches.open(CACHE).then((c) => c.match(request, { ignoreSearch: true }).then((r) => r || c.match('index.html'))))
  );
});
