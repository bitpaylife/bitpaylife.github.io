/* BitPayLife PWA service worker.
   IMPORTANT: for full offline/install support this file must live at the
   SITE ROOT as /sw.js (next to index.html) on bitpaylife.com — a service
   worker can only control pages at or below its own folder. Download it
   from the Install page and upload it to the GitHub Pages repo root.
   Paths below are resolved from the registration scope, so the same file
   works at the root (scope /) and, for reachability checks, under assets/. */
var CACHE = "bitpaylife-shell-v6";
var SCOPE = self.registration.scope; /* e.g. https://bitpaylife.com/ */
var ROOT = SCOPE.replace(/assets\/$/, "");
var SHELL = [
  ROOT,
  ROOT + "index.html",
  ROOT + "assets/icon-192.png",
  ROOT + "assets/icon-512.png",
  ROOT + "assets/icon-maskable-512.png",
  ROOT + "assets/apple-touch-icon.png",
  ROOT + "manifest.webmanifest",
  ROOT + "assets/manifest.webmanifest",
  ROOT + "assets/robot-square.webp",
  ROOT + "assets/hero-banner.webp"
];
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(u).catch(function () { /* optional asset missing: skip */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* live APIs: network only */
  if (req.mode === "navigate") {
    /* Page shell: network first, cached shell when offline. */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(ROOT + "index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match(ROOT + "index.html");
      })
    );
    return;
  }
  /* Same-origin assets: cache first, then network + save. */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
