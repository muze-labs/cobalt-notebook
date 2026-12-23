// Scope this cache to a single, integrity-checked application build.
// The generated manifest contains only static distribution assets.
const prefix = 'cobalt-trial:' + self.registration.scope + ':';
const name = prefix + version;
const files = new Map(Object.entries(assets).map(([path, integrity]) =>
  [new URL(path, self.registration.scope).href, integrity]));
const optional = new Set(modules.map(path =>
  new URL(path, self.registration.scope).href));

function asset(url) {
  return new Request(url, {
    integrity: files.get(url), credentials: 'omit', redirect: 'error'
  });
}

self.addEventListener('install', event => {
  const required = [...files.keys()].filter(url => !optional.has(url));
  event.waitUntil(caches.open(name).then(cache => cache.addAll(required.map(asset))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

const loading = new Map();

async function serve(request) {
  const url = request.url;
  const cache = await caches.open(name);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  // cache.add verifies the build's digest before making a module available.
  // Concurrent tabs requesting the same block can share the installation.
  if (!loading.has(url)) {
    loading.set(url, cache.add(asset(url)).finally(() => loading.delete(url)));
  }
  await loading.get(url);
  return cache.match(request);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  // A fragment selects local state. Only the exact installed page is
  // eligible for offline navigation, never an auth callback or query.
  if (request.mode === 'navigate') {
    const page = new URL(request.url);
    page.hash = '';
    if (page.href === self.registration.scope ||
        (page.pathname.endsWith('/views.html') && files.has(page.href))) {
      event.respondWith(serve(asset(page.href)));
      return;
    }
  }
  if (request.method === 'GET' && files.has(request.url) &&
      (request.destination || request.url.endsWith('.wasm'))) {
    event.respondWith(serve(request));
  }
});
