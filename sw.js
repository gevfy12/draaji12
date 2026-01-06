const CACHE_NAME = 'quran-app-v1';
const STATIC_CACHE = 'quran-static-v1';
const PAGES_CACHE = 'quran-pages-v1';

// الملفات الأساسية التي يجب تخزينها مؤقتاً
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/styles.css',
    '/memorization-styles.css',
    '/offline-notification.css',
    '/icon-fallbacks.css',
    '/offline-icons.css',
    '/dua-notifications.css',
    '/app.js',
    '/audio-player.js',
    '/manifest.json',
    '/icon-192.jpg',
    '/icon-512.jpg',
    '/favicon.jpg',
    '/data/quran-data.js',
    '/data/quran-pages.js',
    '/data/quran-audio.js',
    '/data/quran-tafsir.js',
    '/data/tafsir-images.js',
    '/data/tafsir/tafsir-part-1.js'
];

// تثبيت Service Worker
self.addEventListener('install', (event) => {
    console.log('📦 Service Worker: Installing...');
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then((cache) => {
                console.log('📦 Service Worker: Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => self.skipWaiting())
    );
});

// تفعيل Service Worker
self.addEventListener('activate', (event) => {
    console.log('✅ Service Worker: Activating...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== STATIC_CACHE && cacheName !== PAGES_CACHE) {
                        console.log('🗑️ Service Worker: Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// التعامل مع الطلبات
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // تخطي الطلبات الخارجية (مثل الخطوط من Google)
    if (!url.origin.includes(self.location.origin)) {
        // للخطوط من Google، استخدم استراتيجية Network First
        if (url.origin.includes('fonts.googleapis.com') || url.origin.includes('fonts.gstatic.com')) {
            event.respondWith(
                fetch(request)
                    .then(response => {
                        const responseClone = response.clone();
                        caches.open(STATIC_CACHE).then(cache => {
                            cache.put(request, responseClone);
                        });
                        return response;
                    })
                    .catch(() => caches.match(request))
            );
        }
        return;
    }

    // صفحات القرآن - Cache First
    if (url.pathname.includes('/pages/')) {
        event.respondWith(
            caches.open(PAGES_CACHE).then((cache) => {
                return cache.match(request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    return fetch(request).then((networkResponse) => {
                        cache.put(request, networkResponse.clone());
                        return networkResponse;
                    });
                });
            })
        );
        return;
    }

    // الملفات الثابتة - Cache First
    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }
            return fetch(request).then((networkResponse) => {
                // تخزين الملفات الجديدة
                if (request.method === 'GET') {
                    const responseClone = networkResponse.clone();
                    caches.open(STATIC_CACHE).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }
                return networkResponse;
            });
        }).catch(() => {
            // في حالة عدم وجود اتصال وعدم وجود نسخة مخزنة
            if (request.destination === 'document') {
                return caches.match('/index.html');
            }
        })
    );
});

// استقبال رسائل من التطبيق لتخزين صفحات القرآن
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'CACHE_PAGES') {
        const pages = event.data.pages;

        caches.open(PAGES_CACHE).then((cache) => {
            let cached = 0;
            const batchSize = 10; // تخزين 10 صفحات في كل مرة

            const cacheBatch = (startIndex) => {
                const batch = pages.slice(startIndex, startIndex + batchSize);

                if (batch.length === 0) {
                    // انتهى التخزين
                    event.ports[0].postMessage({
                        type: 'CACHE_COMPLETE',
                        count: cached
                    });
                    return;
                }

                Promise.all(
                    batch.map(page =>
                        fetch(page)
                            .then(response => {
                                if (response.ok) {
                                    cached++;
                                    return cache.put(page, response);
                                }
                            })
                            .catch(err => console.log('Error caching:', page))
                    )
                ).then(() => {
                    // الانتقال للدفعة التالية
                    cacheBatch(startIndex + batchSize);
                });
            };

            cacheBatch(0);
        });
    }
});
