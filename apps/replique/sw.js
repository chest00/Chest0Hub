// La bonne réplique — cache hors connexion. Changer VERSION à chaque mise en ligne.
const VERSION = 'replique-v1';
const ASSETS = ['./', './index.html', './app.js', './engine.mjs', './replique.css', './repliques.json',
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
  for (const k of await caches.keys()) if (k.startsWith('replique-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Ouverture de l'appli : la page en cache tout de suite (aucune attente du réseau,
  // indispensable sur iPhone), puis mise à jour discrète en arrière-plan.
  if (req.mode === 'navigate' && url.pathname.startsWith(SCOPE)) {
    e.respondWith((async () => {
      const hit = (await caches.match('./', { ignoreSearch: true })) || (await caches.match('./index.html', { ignoreSearch: true }));
      const update = fetch(req).then(async (net) => {
        if (net.ok && !net.redirected) await (await caches.open(VERSION)).put('./', net.clone());
        return net;
      });
      if (hit) { e.waitUntil(update.catch(() => {})); return hit; }
      try { return await update; } catch { return Response.error(); }
    })());
    return;
  }
  // Recettes : cache d'abord, mise à jour en arrière-plan.
  if (url.pathname.endsWith('/repliques.json')) {
    e.respondWith((async () => {
      const hit = await caches.match('./repliques.json', { ignoreSearch: true });
      const update = fetch(req).then(async (r) => { if (r.ok) await (await caches.open(VERSION)).put('./repliques.json', r.clone()); return r; });
      if (hit) { e.waitUntil(update.catch(() => {})); return hit; }
      return update;
    })());
    return;
  }
  // Le reste : cache d'abord.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
