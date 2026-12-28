const CACHE = 'wealth-os-shell-v2'
const INDEX = './index.html'
const STATIC_FILES = ['./manifest.webmanifest', './icon.svg']
const NETWORK_TIMEOUT_MS = 8000

const fetchFresh = request =>
  fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) })
const isBuildAsset = url => url.includes('/assets/')

/** Saves a page together with the build files it needs, then drops files from earlier builds. */
async function cacheShell(response) {
  const html = await response.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map(
    match => new URL(match[1], self.location.href).href,
  )
  const cache = await caches.open(CACHE)
  const missing = []
  for (const url of assets) if (!(await cache.match(url))) missing.push(url)
  await cache.addAll(missing)
  await cache.put(INDEX, response)
  for (const { url } of await cache.keys())
    if (isBuildAsset(url) && !assets.includes(url)) await cache.delete(url)
}

async function install() {
  const response = await fetchFresh(INDEX)
  if (!response.ok) throw new Error('Could not load the application shell: ' + response.status)
  await cacheShell(response)
  const cache = await caches.open(CACHE)
  await cache.addAll(STATIC_FILES)
  await self.skipWaiting()
}

async function activate() {
  const outdated = (await caches.keys()).filter(key => key.startsWith('wealth-os-shell-') && key !== CACHE)
  await Promise.all(outdated.map(key => caches.delete(key)))
  await self.clients.claim()
  // Pages opened from an outdated cache may be old or blank, so load them again once.
  if (outdated.length)
    for (const client of await self.clients.matchAll({ type: 'window' })) void client.navigate(client.url)
}

async function networkFirst(event, cacheKey, save) {
  try {
    const response = await fetchFresh(event.request)
    if (response.ok) event.waitUntil(save(response.clone()))
    return response
  } catch (error) {
    const cached = await caches.match(cacheKey)
    if (cached) return cached
    throw error
  }
}

async function cacheFirst(event) {
  const cached = await caches.match(event.request)
  if (cached) return cached
  const response = await fetch(event.request)
  if (response.ok) {
    const copy = response.clone()
    event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)))
  }
  return response
}

self.addEventListener('install', event => event.waitUntil(install()))
self.addEventListener('activate', event => event.waitUntil(activate()))
self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') event.respondWith(networkFirst(event, INDEX, cacheShell))
  // Build file names contain a content hash, so a cached copy never goes out of date.
  else if (isBuildAsset(request.url)) event.respondWith(cacheFirst(event))
  else
    event.respondWith(
      networkFirst(event, request, response =>
        caches.open(CACHE).then(cache => cache.put(request, response)),
      ),
    )
})
