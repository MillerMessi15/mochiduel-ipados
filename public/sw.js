/* The production build replaces these markers with a content fingerprint and file list. */
const cachePrefix = 'mochiduel:' + self.registration.scope + ':'
const cacheName = cachePrefix + '__MOCHI_VERSION__'
const files = /* __MOCHI_FILES__ */ []
const shell = new URL('index.html', self.registration.scope).href
const precache = new Set(files.map((path) => new URL(path, self.registration.scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => {
    return cache.addAll([...precache].map((url) => new Request(url, { cache: 'reload' })))
  }))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheKeys = await caches.keys()
    await Promise.all(cacheKeys
      .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(shell)) ?? fetch(request)
    })())
  } else if (precache.has(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(request)) ?? fetch(request)
    })())
  }
})
