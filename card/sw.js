// 카드 게임 전용 오프라인 저장. 파일을 고치면 VERSION을 올림.
const VERSION = "jgcard-2";
const FILES = ["./","style.css","questions.js","engine.js","fx.js","scene.js","img/bg.webp","img/pen-idle.webp","img/pen-act.webp","img/shield-idle.webp","img/shield-act.webp","img/abacus-idle.webp","img/abacus-act.webp","img/letter-idle.webp","img/letter-act.webp","img/box-idle.webp","img/box-act.webp","img/ball-idle.webp","img/ball-act.webp","ui.js","songmyung.woff","manifest.webmanifest","../data/past/01-052.webp","../data/past/05-054.webp","../data/past/01-062.webp","../data/past/03-062.webp","../data/past/06-062.webp","../data/past/03-064.webp","../data/past/07-067.webp","../data/past/05-069.webp","../data/past/01-078.webp","../data/past/06-078.webp","../data/past/01-079.webp","../data/past/03-079.webp"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("jgcard-") && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok){ const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch:true})));
});
