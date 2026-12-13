// Kill switch: o quiz nao usa mais service worker (sem autoplay forcado).
// Quem tinha o SW antigo registrado recebe esta versao e ele se desregistra.
self.addEventListener("install", function (event) { event.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", function (event) {
  event.waitUntil(
    Promise.all([
      self.registration.unregister(),
      caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      })
    ]).then(function () { return self.clients.claim(); })
  );
});

// deploy 2026-12-13

// deploy v3 destaque
