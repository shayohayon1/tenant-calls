// Service Worker: שומר רק את קבצי האפליקציה עצמה, כדי שתיפתח מהר וגם בלי רשת.
// קריאות לשרת (Google) לא נשמרות כאן אף פעם: הן עוברות ישירות לרשת.
const CACHE = 'tenant-calls-v2';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // לא נוגעים בבקשות לשרת

  // הדף עצמו: קודם מהרשת (כדי לקבל עדכונים), ואם אין רשת – מהעותק השמור
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // אייקונים וקבצים קבועים: מהעותק השמור, ואם אין – מהרשת
  event.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
