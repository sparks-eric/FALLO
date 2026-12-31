// Service Worker para F.A.L.L.O - Finder And Logger of Lost Occurrences
// Versión 1.0 - Soporte offline con cache de archivos

const CACHE_NAME = 'fallo-v3';
const URLS_TO_CACHE = [
    './',
    './index.html',
    './FALLO.html',
    './manifest.json',
    './icons/icon-16.png',
    './icons/icon-32.png',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

// Instalar Service Worker y cachear archivos
self.addEventListener('install', (event) => {
    console.log('Service Worker instalando...');
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Cache abierto');
            // Uno a uno: si falta un archivo, los demás se guardan igual
            return Promise.allSettled(URLS_TO_CACHE.map((url) => cache.add(url)));
        })
    );
    self.skipWaiting();
});

// Activar Service Worker
self.addEventListener('activate', (event) => {
    console.log('Service Worker activando...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Eliminando cache antiguo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Estrategia: Network first para HTML, cache first para otros recursos
self.addEventListener('fetch', (event) => {
    // No cachear requests POST u otras operaciones que modifiquen datos
    if (event.request.method !== 'GET') {
        return;
    }

    const url = event.request.url;
    const pathname = new URL(url).pathname;

    // Para archivos HTML: Network first (siempre actualizar)
    if (event.request.mode === 'navigate' || pathname.endsWith('.html') || pathname.endsWith('/')) {
        event.respondWith(
            fetch(event.request).then((response) => {
                // Guardar la última versión para cuando no haya red
                if (response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                }
                return response;
            }).catch(() => {
                // Si la red falla, intentar cache
                return caches.match(event.request);
            })
        );
        return;
    }

    // Para otros archivos: Cache first, fallback a network
    event.respondWith(
        caches.match(event.request).then((response) => {
            if (response) {
                console.log('Sirviendo desde cache:', url);
                return response;
            }

            return fetch(event.request).then((response) => {
                if (!response || response.status !== 200 || response.type === 'error') {
                    return response;
                }

                const responseToCache = response.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                });

                return response;
            }).catch(() => {
                return new Response(
                    'Recurso no disponible en modo offline',
                    { status: 503, statusText: 'Service Unavailable' }
                );
            });
        })
    );
});
