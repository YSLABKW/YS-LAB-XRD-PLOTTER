/* 앱 껍데기를 캐시해 두고, 새 판이 올라오면 네트워크 쪽을 먼저 쓴다 */
var CACHE="xrd-plotter-v2";
var SHELL=["/","/index.html","/manifest.webmanifest","/icon-192.png","/icon-512.png","/icon-180.png","/claude-bridge.js"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){return k===CACHE?null:caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET") return;
  var u=new URL(e.request.url);
  if(u.origin!==self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(function(r){
      var copy=r.clone();
      caches.open(CACHE).then(function(c){c.put(e.request,copy);});
      return r;
    }).catch(function(){
      return caches.match(e.request).then(function(m){return m||caches.match("/index.html");});
    })
  );
});
