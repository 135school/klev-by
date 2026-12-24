/* Service worker: офлайн-оболочка приложения. */
const VERSION = "klev-by-v1.19.0";
const SHELL = [
  "./",
  "./index.html",
  "./css/app.css",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./js/data-fish.js",
  "./js/data-waters.js",
  "./js/data-model.js",
  "./js/store.js",
  "./js/water.js",
  "./js/moon.js",
  "./js/forecast.js",
  "./js/weather.js",
  "./js/ui.js",
  "./js/calibration.js",
  "./js/travel.js",
  "./js/advice.js",
  "./js/data-advice.js",
  "./js/data-extra.js",
  "./js/data-recipes.js",
  "./js/recipe-match.js",
  "./js/screen-forecast.js",
  "./js/screen-species.js",
  "./js/screen-recipes.js",
  "./js/screen-waters.js",
  "./js/screen-where.js",
  "./js/screen-accuracy.js",
  "./js/screen-plan.js",
  "./js/screen-diary.js",
  "./js/screen-more.js",
  "./js/screen-map.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  // Сеть в приоритете: обновления подхватываются сразу, кэш — запасной вариант офлайн.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: request.mode === "navigate" }).then((hit) => {
          if (hit) return hit;
          if (request.mode === "navigate") return caches.match("./index.html");
          return new Response("Офлайн", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        })
      )
  );
});
