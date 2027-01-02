/* BookMyCall AI PWA service worker — app-shell cache only.
   Never cache API responses, auth, or call/patient data. */
const CACHE = "bookmycall-shell-v16-app-download";
const SHELL = [
  "/", "/index.html", "/dashboard.html", "/agent.html", "/billing.html",
  "/settings.html", "/login.html", "/signup.html", "/onboarding.html",
  "/download.html","/compliance.html", "/privacy.html", "/terms.html", "/success.html",
  "/styles.css","/mobile.css", "/app.css", "/app.js", "/script.js", "/pwa.js", "/premium.js",
  "/ux.css", "/ux.js", "/conversion.css", "/conversion.js", "/logo.svg","/icon-192.png","/icon-512.png","/manifest.webmanifest", "/track.js", "/calendar-ui.js"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match("/index.html")))
  );
});
