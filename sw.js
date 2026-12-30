const CACHE_NAME = "dncc-citizen-app-v10";
const ALLOWED_PATHS = new Set([
  "/",
  "/app.html",
  "/index.html",
  "/services.html",
  "/login.html",
  "/showcase.html",
  "/styles.css",
  "/i18n.js",
  "/app.js",
  "/app-shell.js",
  "/showcase.js",
  "/manifest.json",
  "/app-icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/assets/leader-pm.jpg",
  "/assets/leader-minister.jpg",
  "/assets/leader-state-minister.jpg",
  "/assets/leader-administrator.jpg",
  "/assets/bg-heritage-pattern.svg",
  "/assets/bg-jamdani-emerald.svg",
  "/assets/dncc-logo.svg",
  "/assets/bd-govt-logo.png",
  "/assets/bg-civic-waves.svg"
]);

const ASSETS = [
  "./app.html",
  "./index.html",
  "./services.html",
  "./login.html",
  "./showcase.html",
  "./styles.css",
  "./i18n.js",
  "./app.js",
  "./app-shell.js",
  "./showcase.js",
  "./manifest.json",
  "./app-icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/leader-pm.jpg",
  "./assets/leader-minister.jpg",
  "./assets/leader-state-minister.jpg",
  "./assets/leader-administrator.jpg",
  "./assets/bg-heritage-pattern.svg",
  "./assets/bg-jamdani-emerald.svg",
  "./assets/dncc-logo.svg",
  "./assets/bd-govt-logo.png",
  "./assets/bg-civic-waves.svg"
];

function isAllowedStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.search) return false; // Never cache query strings that may contain citizen searches/IDs
  const basePath = self.registration.scope
    ? new URL(self.registration.scope).pathname.replace(/\/$/, "")
    : "";
  const relPath = basePath && url.pathname.startsWith(basePath)
    ? url.pathname.slice(basePath.length) || "/"
    : url.pathname;
  return ALLOWED_PATHS.has(relPath);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return; // Never intercept cross-origin requests

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic" && isAllowedStaticAsset(reqUrl)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || caches.match("./app.html"))
      )
  );
});
