const root = new URL('./', self.location.href);
// 前の名前のままにしている（変えると古いキャッシュが残る）。
const prefix = `kotsukotsu:${root.pathname}:`;
const cacheName = `${prefix}12`;
const index = new URL('index.html', root);
const assets = new Set([
  'index.html', 'css/style.css', 'js/app.js', 'js/habits.js', 'js/views.js',
  'js/drum-roll.js', 'js/daily-quote.js', 'js/quotes.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'vendor/zen-maru-gothic/ZenMaruGothic-Medium.woff2', 'vendor/zen-maru-gothic/ZenMaruGothic-Bold.woff2',
].map(path => new URL(path, root).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName);
    await Promise.all(old.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isAppPage = request.mode === 'navigate' && url.origin === root.origin &&
    (url.pathname === root.pathname || url.pathname === index.pathname);
  if (!isAppPage && !assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(isAppPage ? index.href : request) ?? fetch(request);
  })());
});
