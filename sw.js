// Streetweight service worker: the game works offline once it has been played.
// Network first: every load gets the newest version from the server, and what it fetched is stored so the same
// files load from the cache when there is no connection. Online play and other sites are never touched.
const CACHE = 'streetweight-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('streetweight-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return; // never touch cross-origin (PeerJS, lobby, CDNs)
  if (/lobby|peer|socket|\/api\//i.test(u.pathname)) return; // online play stays on the network
  if (u.search.includes('nosw')) return;
  if (r.headers.has('range')) return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches
            .open(CACHE)
            .then(c => c.put(r, copy))
            .catch(() => {});
        }
        return res;
      })
      .catch(async err => {
        const c = await caches.open(CACHE);
        const hit = await c.match(r, { ignoreSearch: true });
        if (hit) return hit;
        if (r.mode === 'navigate') {
          const idx = await c.match('index.html', { ignoreSearch: true });
          if (idx) return idx;
        }
        throw err;
      })
  );
});
