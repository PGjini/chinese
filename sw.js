// Keeps the app working with a bad connection: page and lessons come from the network when it
// answers within 3 seconds, otherwise from the last copy. Audio packs are cached by the page itself.
const C='zh-app-v2';
const CORE=['./','index.html','data.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(u.origin===location.origin){
  if(u.pathname.includes('/audio/'))return;
  e.respondWith((async()=>{
   const c=await caches.open(C);
   const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r});
   const cached=await c.match(req,{ignoreSearch:true});
   if(!cached)return net;
   return Promise.race([net.catch(()=>cached),new Promise(r=>setTimeout(()=>r(cached),3000))]);
  })());
  return;
 }
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
  e.respondWith(caches.open(C).then(async c=>{const m=await c.match(req);if(m)return m;const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}));
 }
});
