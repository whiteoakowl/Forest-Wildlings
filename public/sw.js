// Shows a friendly page when there is no connection. It deliberately stores nothing else:
// phones are shared, and children's records, photos and messages must not stay behind on them.
const CACHE = 'offline-1', PAGE = '/offline.html'
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(PAGE, { cache: 'reload' })))); self.skipWaiting() })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(async () => (await caches.match(PAGE)) ?? Response.error())) })
