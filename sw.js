// Lưu trang để mở được khi mất sóng. Trang chính: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu.
const CACHE = "xv27-v2";
const CORE = ["./", "./index.html"];
const CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    for (const u of CDN) { try { const r = await fetch(u, { mode: "cors" }); if (r.ok) await c.put(u, r); } catch (err) {} }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

function withTimeout(p, ms) {
  return new Promise((ok, no) => { const t = setTimeout(() => no(new Error("timeout")), ms); p.then(v => { clearTimeout(t); ok(v); }, er => { clearTimeout(t); no(er); }); });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith((async () => {
      try {
        const res = await withTimeout(fetch(req), 5000);
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match("./index.html")) || Response.error();
      }
    })());
  } else if (url.hostname === "cdnjs.cloudflare.com") {
    e.respondWith((async () => (await caches.match(req.url)) || fetch(req))());
  }
});
