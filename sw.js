/* Service worker لموقع مواقيت الصلاة */
const CACHE = 'prayer-times-v1';

const CORE = [
    './',
    'index.html',
    'manifest.json',
    'azan.mp3',
    'image.png',
    'image_1.png',
    'icon-192.png',
    'icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(CORE))
            .catch(() => {})
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

function cacheFirst(request) {
    return caches.match(request).then((hit) => {
        if (hit) return hit;
        return fetch(request).then((res) => {
            if (res && res.ok) {
                const copy = res.clone();
                caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
            }
            return res;
        });
    });
}

function networkFirst(request) {
    return fetch(request).then((res) => {
        if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
    }).catch(() => caches.match(request).then((hit) => {
        if (hit) return hit;
        throw new Error('offline');
    }));
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // صفحات الموقع وملفاته
    if (url.origin === self.location.origin) {
        if (request.mode === 'navigate') {
            event.respondWith(
                networkFirst(request).catch(() => caches.match('index.html'))
            );
            return;
        }
        event.respondWith(cacheFirst(request));
        return;
    }

    // الخطوط
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        event.respondWith(cacheFirst(request));
        return;
    }

    // بيانات المواقيت والطقس والبحث عن المدن
    if (url.hostname === 'api.aladhan.com' ||
        url.hostname === 'api.open-meteo.com' ||
        url.hostname === 'geocoding-api.open-meteo.com' ||
        url.hostname === 'api.bigdatacloud.net') {
        event.respondWith(networkFirst(request));
        return;
    }
});
