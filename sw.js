/* Keeps the closet opening offline. Shows the saved copy at once, then fetches a fresh one for next time.
   Bump the number in CACHE with every change, so phones pick it up. */
const CACHE="closet-v4";
const SHELL=["./","index.html","store.js","art.js","cloth.js","manifest.webmanifest","room-tall.webp","room-wide.webp","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"];
/* "reload" skips the browser's own cache, which can hold a file for 10 minutes after a publish */
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
/* other apps on the same github.io address keep their offline copies here too, so only remove this app's old ones */
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^closet-v\d+$/.test(x)&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET"||!r.url.startsWith(self.registration.scope))return;
  const cache=caches.open(CACHE),hit=cache.then(c=>c.match(r,{ignoreSearch:true}));
  const net=fetch(r).then(res=>{if(res.ok){const copy=res.clone();e.waitUntil(cache.then(c=>c.put(r,copy)).catch(()=>{}))}return res}).catch(()=>hit);
  e.waitUntil(net);e.respondWith(hit.then(h=>h||net));
});
