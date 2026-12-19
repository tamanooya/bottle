// 比重瓶濃度換算：離線快取
// 有網路：拿最新的（4 秒內沒回應就先用手機裡的）；沒網路：用上次存下來的
const CACHE = "concalc-v2";
const ASSETS = ["./", "./index.html", "./bottles.json", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const net = await Promise.race([
        fetch(req.url, { cache: "no-cache", credentials: "same-origin" }),
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))
      ]);
      if (net && net.ok) cache.put(req.url, net.clone());
      return net;
    } catch (err) {
      const hit = (await cache.match(req.url, { ignoreSearch: true }))
        || (req.mode === "navigate" ? await cache.match("./index.html") : undefined);
      if (hit) return hit;
      throw err;
    }
  })());
});
