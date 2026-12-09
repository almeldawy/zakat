/* Hors ligne : fichiers servis depuis le réseau si possible, sinon depuis le cache. */
const CACHE = 'zakat-v2';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'assets/style.css', 'assets/calcul.js', 'assets/app.js', 'assets/icon-192.png', 'assets/icon-512.png', 'fonts/fonts.css',
  'fonts/inter-latin-wght-normal.woff2', 'fonts/literata-latin-wght-normal.woff2', 'fonts/literata-latin-ext-wght-normal.woff2', 'fonts/literata-latin-wght-italic.woff2', 'fonts/amiri-arabic-400-normal.woff2', 'fonts/amiri-arabic-700-normal.woff2', 'fonts/amiri-latin-400-normal.woff2', 'fonts/amiri-latin-700-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Ne supprime que les anciens caches de CE site : almeldawy.github.io est partagé avec les livres.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('zakat-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), garde = await c.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!garde) return reseau.catch(() => c.match('index.html'));
    reseau.catch(() => {});
    return Promise.race([reseau.catch(() => garde), new Promise((ok) => setTimeout(() => ok(garde), 2500))]);
  })());
});
