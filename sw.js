// Автономная работа. При каждом изменении файлов приложения увеличить номер версии:
// новый кэш загрузится целиком, старый будет удалён.
// Удаляются только старые кэши этого приложения (имя начинается с PREFIX); чужие кэши на том же адресе не трогаем.
const PREFIX = 'health-v';
const V = PREFIX + '12.1';
const FILES = [
 "./",
 "index.html",
 "program.json",
 "manifest.json",
 "icon-180.png",
 "icon-512.png",
 "fonts/golos-text-cyrillic-400-normal.woff2",
 "fonts/golos-text-cyrillic-500-normal.woff2",
 "fonts/golos-text-cyrillic-600-normal.woff2",
 "fonts/golos-text-latin-400-normal.woff2",
 "fonts/golos-text-latin-500-normal.woff2",
 "fonts/golos-text-latin-600-normal.woff2",
 "fonts/unbounded-cyrillic-500-normal.woff2",
 "fonts/unbounded-cyrillic-700-normal.woff2",
 "fonts/unbounded-latin-500-normal.woff2",
 "fonts/unbounded-latin-700-normal.woff2"
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(V).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(V);
    const hit = await cache.match(e.request, {ignoreSearch: true}) || (e.request.mode === 'navigate' ? await cache.match('./') : undefined);
    // шрифты и иконки не меняются внутри версии: сразу из кэша
    if (hit && /\/fonts\/|icon-/.test(u.pathname)) return hit;
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()).catch(() => {}); return r; });
    if (!hit) return net;
    net.catch(() => {});
    // сначала сеть, чтобы обновления приходили сразу; при плохой связи через 3 секунды отдаём кэш
    return Promise.race([net, new Promise(res => setTimeout(() => res(hit), 3000))]).catch(() => hit);
  })());
});
