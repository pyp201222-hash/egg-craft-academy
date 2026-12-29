// 轻量离线加速 Service Worker v10（全部 5 座 3D 岛屿独立永久自动保存）
const CACHE_NAME = 'eggcraft-v10';
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/styles.css?v=10',
  './vendor/three.min.js?v=10',
  './js/sound.js?v=10',
  './js/qrcode.js?v=10',
  './js/themes.js?v=10',
  './js/curriculum.js?v=10',
  './js/storage.js?v=10',
  './js/avatar.js?v=10',
  './js/sprites.js?v=10',
  './js/mode_runner.js?v=10',
  './js/mode_survivor.js?v=10',
  './js/mode_voxel3d.js?v=10',
  './js/app.js?v=10'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE).catch(() => {})));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/') || url.hostname === 'api.github.com' || url.hostname.includes('youdao.com')) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
