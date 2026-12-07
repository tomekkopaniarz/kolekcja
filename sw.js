// Pozwala aplikacji działać bez internetu i nawet wtedy, gdy strona zniknie z serwera.
// Przy zmianie plików programu podnieś numer wersji.
const CACHE = 'kolekcja-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Zapisana kopia pliku (dla stron – zawsze index.html).
function fromCache(req) {
  return caches.match(req, {ignoreSearch: true}).then(r =>
    r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
}

// Najpierw sieć (żeby dostawać poprawki). Gdy nie ma internetu ALBO serwer zwróci błąd
// (np. strona usunięta z GitHuba – 404), używamy zapisanej kopii.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }
      return fromCache(req).then(cached => cached || res);
    }).catch(() => fromCache(req).then(cached => cached || Response.error()))
  );
});
