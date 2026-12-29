// 轻量离线加速 Service Worker（支持安卓原生“安装到桌面全屏 App” + 弱网秒开）
const CACHE_NAME = 'eggcraft-v3';
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/styles.css?v=3',
  './vendor/three.min.js?v=3',
  './js/sound.js?v=3',
  './js/qrcode.js?v=3',
  './js/themes.js?v=3',
  './js/curriculum.js?v=3',
  './js/storage.js?v=3',
  './js/avatar.js?v=3',
  './js/mode_runner.js?v=3',
  './js/mode_survivor.js?v=3',
  './js/mode_voxel3d.js?v=3',
  './js/app.js?v=3'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE).catch(() => {}))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 网络优先，断网/慢网兜底缓存（保证每次更新立刻生效，同时二次打开飞快）
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/') || url.hostname === 'api.github.com') return;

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
