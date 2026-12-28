/* 離線快取：頁面與程式先走網路，圖片與字型先走快取。改版時把版本號加一。 */
const V = 'santa14-v5';
const CORE = ['./', 'index.html', 'css/style.css', 'js/credits.js', 'js/data.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V); await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    // 小圖一併存下，離線也看得到照片
    const t = await (await c.match('js/credits.js')).text();
    const keys = Object.keys(JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)));
    await Promise.allSettled(keys.map(k => c.add(`images/${k}-s.webp`)));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('santa14-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), own = u.origin === location.origin;
  if (!font && !own) return;
  const save = res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); e.waitUntil(caches.open(V).then(x => x.put(r, c))); } return res; };
  if (font || u.pathname.includes('/images/')) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(save).catch(async () =>
      (await caches.match(r.url.replace(/(?<!-s)\.webp$/, '-s.webp'))) || Response.error())));
  } else {
    // no-cache：每次都向伺服器確認，避免 GitHub Pages 的 10 分鐘快取讓人看到舊版
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(save).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())));
  }
});
