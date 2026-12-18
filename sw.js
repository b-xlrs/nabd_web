const CACHE_VERSION = '2026-12-18-restore-v221-design-v223';
const STATIC_CACHE = `nabd-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `nabd-runtime-${CACHE_VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './chat.html',
  './ai.html',
  './profile.html',
  './news.html',
  './settings.html',
  './auth.html',
  './exam-countdown.html',
  './nabd-core.css',
  './nabd-core.js',
  './nabd-spa.js',
  './nabd-home2.css',
  './chat-app.css',
  './chat-app.js',
  './assets/nabd-logo.jpg',
  './assets/icons/icon-192.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(async cache => {
        // تخزين مرن: فشل مورد واحد لا يُفشل تثبيت عامل الخدمة كله،
        // والموارد غير المخزنة مسبقاً تُخزَّن عند أول زيارة عبر ذاكرة التشغيل.
        await Promise.allSettled(APP_SHELL.map(async asset => {
          const response = await fetch(new Request(asset, { cache: 'reload' }));
          if (response.ok) await cache.put(asset, response);
        }));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('nabd-static-') || key.startsWith('nabd-runtime-'))
          .filter(key => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return new Response('لا يتوفر هذا المورد دون اتصال.', {
      status: 503,
      statusText: 'Offline',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}


const assetRefreshAt = new Map();
const ASSET_REVALIDATE_MS = 30 * 60 * 1000;
async function staleWhileRevalidateAsset(request, event) {
  const cached = await caches.match(request, { ignoreSearch: true });
  // الملفات المجزّأة (hash) ثابتة، وبقية الملفات لا نعيد جلبها أكثر من مرة كل 10 دقائق: لا طلبات شبكة تنافس الصفحة عند كل انتقال.
  if (cached) {
    const key = request.url; const hashed = /\/assets\/bundle\/.+\.[0-9a-f]{8}\.(?:css|js)$/i.test(key);
    if (hashed || Date.now() - (assetRefreshAt.get(key) || 0) < ASSET_REVALIDATE_MS) return cached;
    assetRefreshAt.set(key, Date.now());
  }
  const refresh = fetch(request).then(async response => {
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  }).catch(() => null);
  if (cached) { event.waitUntil(refresh); return cached; }
  return (await refresh) || new Response('لا يتوفر ملف التصميم أو الشيفرة حاليًا.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

// لا نعيد تنزيل صفحة HTML الكبيرة عند كل تنقل: نحدّثها في الخلفية مرة كل 5 دقائق كحد أقصى.
const NAVIGATION_REVALIDATE_MS = 5 * 60 * 1000;
const lastNavigationRefresh = new Map();

const NAVIGATION_REFRESH_TIMEOUT = 8000;

async function fetchWithTimeout(request, timeout = NAVIGATION_REFRESH_TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function refreshNavigation(request) {
  const response = await fetchWithTimeout(request);
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstNavigation(request) {
  try {
    return await refreshNavigation(request);
  } catch (error) {
    return (await caches.match(request, { ignoreSearch: true }))
      || (await caches.match('./index.html'))
      || new Response('لا تتوفر صفحات التطبيق حاليًا.', {
        status: 503,
        statusText: 'Offline',
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
  }
}

async function staleWhileRevalidateNavigation(request, refresh) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  return (await refresh)
    || (await caches.match('./index.html'))
    || new Response('لا تتوفر صفحات التطبيق حاليًا.', {
      status: 503,
      statusText: 'Offline',
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (/\.(?:css|js)$/i.test(url.pathname)) {
    event.respondWith(staleWhileRevalidateAsset(request, event));
    return;
  }

  if (request.mode === 'navigate') {
    const forceRefresh = url.searchParams.has('__sw_refresh') || /\/auth\.html$/.test(url.pathname);
    if (forceRefresh) {
      // بعد تفعيل عامل جديد، اطلب HTML من الشبكة حتى لا تعود الصفحة القديمة من الكاش.
      event.respondWith(networkFirstNavigation(request));
    } else {
      const key = url.pathname;
      const fresh = Date.now() - (lastNavigationRefresh.get(key) || 0) < NAVIGATION_REVALIDATE_MS;
      event.respondWith((async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached && fresh) return cached; // فوري تماماً، دون أي طلب شبكة
        lastNavigationRefresh.set(key, Date.now());
        const refresh = refreshNavigation(request).catch(() => null);
        event.waitUntil(refresh);
        return staleWhileRevalidateNavigation(request, refresh);
      })());
    }
    return;
  }

  event.respondWith(cacheFirst(request));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || 'chat.html', self.registration.scope).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate(target); return c.focus(); } }
    return clients.openWindow(target);
  }));
});
