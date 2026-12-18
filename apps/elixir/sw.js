// Mon élixir du jour — cache hors connexion. Changer VERSION à chaque mise en ligne.
const VERSION = 'elixir-v4';
const ASSETS = ['./', './index.html', './app.js', './engine.mjs', './elixir.css', './elixirs.json',
  './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  '../socle/chest0-apps.js', '../socle/chest0-apps.css'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(VERSION);
  // Un fichier à la fois, sans le cache HTTP : une erreur ponctuelle n'annule pas tout.
  for (const a of ASSETS) {
    try {
      const res = await fetch(new Request(a, { cache: 'reload' }));
      if (res.ok) await cache.put(a, res.redirected ? new Response(await res.blob(), { headers: res.headers }) : res);
    } catch { /* réessayé à la prochaine visite */ }
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('elixir-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Ouverture de l'appli : la page en cache, quelle que soit l'adresse exacte.
  if (req.mode === 'navigate' && url.pathname.startsWith(SCOPE)) {
    e.respondWith((async () => {
      try {
        const net = await fetch(req);
        if (net.ok && !net.redirected) (await caches.open(VERSION)).put('./', net.clone());
        return net;
      } catch {
        return (await caches.match('./', { ignoreSearch: true })) || (await caches.match('./index.html', { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }
  // Recettes : réseau d'abord (mises à jour), cache sinon.
  if (url.pathname.endsWith('/elixirs.json')) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then((x) => x.put('./elixirs.json', c)); } return r; })
      .catch(() => caches.match('./elixirs.json', { ignoreSearch: true })));
    return;
  }
  // Le reste : cache d'abord.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
