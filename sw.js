const CACHE_NAME = 'speedup-v18';
const STATIC_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './ai.js',
  './converter.js',
  './i18n.js',
  './manifest.json',
  './lib/lame.min.js',
  './lib/amr.wasm.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function extractSharedFile(formData) {
  const keys = ['audio', 'file', 'files'];
  for (const key of keys) {
    const items = formData.getAll(key);
    for (const item of items) {
      if (item && typeof item.arrayBuffer === 'function' && item.size > 0) {
        return item;
      }
    }
  }
  for (const value of formData.values()) {
    if (value && typeof value.arrayBuffer === 'function' && value.size > 0) {
      return value;
    }
  }
  return null;
}

function saveSharedFile(db, record) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('shared-files', 'readwrite');
    const store = tx.objectStore('shared-files');
    store.clear();
    store.put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (event.request.method === 'POST') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const file = extractSharedFile(formData);

          if (file) {
            const arrayBuffer = await file.arrayBuffer();
            const db = await openShareDB();
            await saveSharedFile(db, {
              name: file.name || ('shared-' + Date.now() + '.aac'),
              type: file.type || '',
              data: arrayBuffer,
              timestamp: Date.now()
            });
          }
        } catch (e) {
          console.warn('Share target error:', e);
        }
        return Response.redirect('./?shared=1', 303);
      })()
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && event.request.method === 'GET') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        const accept = event.request.headers.get('accept') || '';
        if (accept.includes('text/html')) {
          return caches.match('./index.html').then((r) => r || Response.error());
        }
        return Response.error();
      });
    })
  );
});

function openShareDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('speedup-share', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('shared-files')) {
        db.createObjectStore('shared-files', { keyPath: 'timestamp' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
