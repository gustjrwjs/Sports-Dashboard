// SPORTS LIVE! - 서비스 워커
// 화면 파일(index.html · css/ · js/ · 아이콘)만 저장해 두고, 항상 인터넷에서 최신 버전을 먼저 받습니다.
// 인터넷이 안 될 때만 저장해 둔 화면을 보여줍니다. 경기 데이터는 저장하지 않습니다.
const CACHE = "shell-v4";  // 화면을 css/·js/ 파일로 나눔 (2026-12-10)
const SHELL = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon-64.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.includes("/espn/")) return; // 데이터 요청은 그대로 통과

  const isPage = req.mode === "navigate";
  e.respondWith((async () => {
    try {
      const net = fetch(req, { cache: "no-cache" }).then(async res => {  // 브라우저 캐시를 건너뛰고 최신 확인
        if (res.ok) { const c = await caches.open(CACHE); c.put(isPage ? "./" : url.origin + url.pathname, res.clone()); }
        return res;
      });
      // 화면(페이지) 받기가 8초 넘게 막히면 저장해 둔 화면을 먼저 보여줌 (끝없이 '새 탭'으로 도는 것 방지)
      if (isPage){
        const slow = new Promise(r => setTimeout(r, 8000, null));
        const first = await Promise.race([net, slow]);
        if (first) return first;
        const hit = await caches.match("./");
        if (hit) return hit;
      }
      return await net;
    } catch (err) {
      const hit = await caches.match(isPage ? "./" : url.origin + url.pathname);
      if (hit) return hit;
      throw err;
    }
  })());
});

// 경기 알림을 누르면 앱 창으로 이동
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(list => {
    for (const c of list) if ("focus" in c) { c.navigate && c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
