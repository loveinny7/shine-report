/* 샤인영어 리포트 데스크 — 최소 서비스 워커 (network-first, 오프라인엔 캐시) */
var CACHE = "shine-desk-v13";
var SHELL = ["./", "./index.html", "./version.json", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.origin !== location.origin) return;   /* GitHub API 등 외부 요청은 건드리지 않는다 */
  /* 화면(index.html)은 HTTP 캐시도 건너뛰고 항상 새로 받아 온다 — 폰에 옛 화면이 남지 않게 */
  var isPage = req.mode === "navigate" || /\.html?$/.test(url.pathname) || /\/desk\/?$/.test(url.pathname);
  e.respondWith(
    fetch(req, isPage ? {cache:"reload"} : undefined).then(function(res){
      if(res && res.ok){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(req).then(function(hit){ return hit || caches.match("./index.html"); });
    })
  );
});
