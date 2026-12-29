// 轻量离线加速 Service Worker v6（支持安卓原生全屏 App + 自动更新）
const CACHE_NAME = 'eggcraft-v6';
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/styles.css?v=6',
  './vendor/three.min.js?v=6',
  './js/sound.js?v=6',
  './js/qrcode.js?v=6',
  './js/themes.js?v=6',
  './js/curriculum.js?v=6',
  './js/storage.js?v=6',
  './js/avatar.js?v=6',
  './js/sprites.js?v=6',
  './js/mode_runner.js?v=6',
  './js/mode_survivor.js?v=6',
  './js/mode_voxel3d.js?v=6',
  './js/app.js?v=6'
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
