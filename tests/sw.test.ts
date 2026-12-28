import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, it, expect } from 'vitest'
const ORIGIN = 'https://example.test/app/'
const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const page = (build: string) => '<script type="module" src="/app/assets/' + build + '.js"></script>'
type Target = string | { url: string }
const href = (target: Target) => new URL(typeof target === 'string' ? target : target.url, ORIGIN).href

/** Runs sw.js against an in-memory cache and a site whose files the test controls. */
function createWorker(cacheNames: string[] = []) {
  const site = new Map<string, string>()
  const deploy = (build: string) => {
    site.clear()
    for (const path of ['', 'index.html']) site.set(href(path), page(build))
    for (const path of ['manifest.webmanifest', 'icon.svg', 'assets/' + build + '.js'])
      site.set(href(path), path)
  }
  const network = { online: true }
  const reloaded: string[] = []
  const fetchFile = async (target: Target) => {
    if (!network.online) throw new TypeError('Failed to fetch')
    const body = site.get(href(target))
    return new Response(body ?? 'missing', { status: body === undefined ? 404 : 200 })
  }
  const stores = new Map(cacheNames.map(name => [name, new Map<string, Response>()]))
  const open = async (name: string) => {
    const store = stores.get(name) ?? new Map<string, Response>()
    stores.set(name, store)
    return {
      match: async (target: Target) => store.get(href(target))?.clone(),
      put: async (target: Target, response: Response) => void store.set(href(target), response),
      delete: async (target: Target) => store.delete(href(target)),
      keys: async () => [...store.keys()].map(url => ({ url })),
      addAll: async (targets: Target[]) => {
        for (const target of targets) {
          const response = await fetchFile(target)
          if (!response.ok) throw new TypeError('Request failed')
          store.set(href(target), response)
        }
      },
    }
  }
  const handlers = new Map<string, (event: object) => void>()
  runInNewContext(source, {
    URL,
    AbortSignal,
    fetch: fetchFile,
    caches: {
      open,
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
      match: async (target: Target) =>
        [...stores.values()]
          .map(store => store.get(href(target)))
          .find(Boolean)
          ?.clone(),
    },
    self: {
      location: new URL('sw.js', ORIGIN),
      skipWaiting: async () => undefined,
      clients: {
        claim: async () => undefined,
        matchAll: async () => [{ url: ORIGIN, navigate: async (url: string) => reloaded.push(url) }],
      },
      addEventListener: (type: string, handler: (event: object) => void) => handlers.set(type, handler),
    },
  })
  const dispatch = async (type: string, request?: object) => {
    const pending: Promise<unknown>[] = []
    let response: Promise<Response> | undefined
    handlers.get(type)?.({
      request,
      waitUntil: (work: Promise<unknown>) => pending.push(work),
      respondWith: (work: Promise<Response>) => (response = work),
    })
    const result = await response
    await Promise.all(pending)
    return result
  }
  const load = async (path: string, mode = 'no-cors') =>
    (await dispatch('fetch', { url: href(path), method: 'GET', mode }))?.text()
  return { deploy, network, reloaded, stores, dispatch, load, open: () => load('', 'navigate') }
}

describe('service worker', () => {
  it('serves a new deployment to a returning visitor and removes the old files', async () => {
    const worker = createWorker()
    worker.deploy('one')
    await worker.dispatch('install')
    expect(await worker.open()).toBe(page('one'))
    worker.deploy('two')
    expect(await worker.open()).toBe(page('two'))
    expect(await worker.load('assets/two.js')).toBe('assets/two.js')
    const files = [...worker.stores.values()].flatMap(store => [...store.keys()])
    expect(files.filter(url => url.includes('/assets/'))).toEqual([href('assets/two.js')])
  })
  it('opens offline right after the first visit', async () => {
    const worker = createWorker()
    worker.deploy('one')
    await worker.dispatch('install')
    worker.network.online = false
    expect(await worker.open()).toBe(page('one'))
    expect(await worker.load('assets/one.js')).toBe('assets/one.js')
    expect(await worker.load('icon.svg')).toBe('icon.svg')
    await expect(worker.load('unknown.json')).rejects.toThrow('Failed to fetch')
  })
  it('replaces the outdated cache once and leaves other caches alone', async () => {
    const worker = createWorker(['wealth-os-shell-v1', 'other-app'])
    worker.deploy('one')
    await worker.dispatch('install')
    await worker.dispatch('activate')
    expect([...worker.stores.keys()]).toEqual(['other-app', 'wealth-os-shell-v2'])
    expect(worker.reloaded).toEqual([ORIGIN])
    await worker.dispatch('activate')
    expect(worker.reloaded).toHaveLength(1)
  })
})
