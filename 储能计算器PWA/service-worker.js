/**
 * 储能计算器 PWA Service Worker
 * 版本管理：修改 CACHE_VERSION 即可触发更新
 */

const CACHE_VERSION = 'v1.0.0';
const CACHE_NAME = `energy-storage-calc-${CACHE_VERSION}`;

// 需要缓存的静态资源列表
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// 安装阶段：缓存所有静态资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] 缓存静态资源:', STATIC_ASSETS);
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('[SW] 安装完成，跳过等待');
        return self.skipWaiting();
      })
      .catch((err) => {
        console.error('[SW] 缓存失败:', err);
      })
  );
});

// 激活阶段：清理旧版本缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name.startsWith('energy-storage-calc-') && name !== CACHE_NAME)
            .map((name) => {
              console.log('[SW] 删除旧缓存:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        console.log('[SW] 激活完成');
        return self.clients.claim();
      })
  );
});

// 拦截请求：缓存优先策略，离线从缓存读取
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // 只缓存 GET 请求
  if (request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        // 缓存命中，直接返回
        if (cachedResponse) {
          return cachedResponse;
        }

        // 缓存未命中，发起网络请求
        return fetch(request)
          .then((networkResponse) => {
            // 只缓存同源的成功响应
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // 离线且无缓存时，返回主页面（单页应用模式）
            if (request.mode === 'navigate') {
              return caches.match('./index.html');
            }
            return new Response('离线状态，请检查网络连接', {
              status: 503,
              statusText: 'Service Unavailable',
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            });
          });
      })
  );
});

// 接收消息：手动触发更新
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
