// Brand Root service worker: installable apps + works without internet.
//  - the app files are saved on the device and opened from there when offline
//  - Supabase (database) calls are never cached here; the POS keeps its own offline database
const V = "brandroot-v5";
const SHELL = ["./", "index.html", "menu.html", "config.js", "css/style.css", "css/customer.css", "js/app.js", "js/sync.js", "js/customer.js",
  "manifest.webmanifest", "pos.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/brand-mark.svg", "icons/brand-mark-dark.svg"];
const CDN = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"];
const CACHEABLE = /(^|\.)(jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    await Promise.all(CDN.map(u => fetch(new Request(u, { mode: "no-cors" })).then(r => c.put(u, r)).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin === location.origin) {                                   // our own files: network first, saved copy when offline
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === "navigate" ? caches.match(u.pathname.includes("menu") ? "menu.html" : "index.html") : undefined))));
    return;
  }
  if (CACHEABLE.test(u.hostname)) {                                      // libraries + fonts: saved copy first
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })));
  }
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then(l => (l.length ? l[0].focus() : clients.openWindow("menu.html"))));
});
