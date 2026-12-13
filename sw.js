'use strict';
// Caches belong to this path only. Several project sites may share a github.io origin.
const ROOT=self.registration.scope;
const prefix='lobotryas:'+new URL(ROOT).pathname+':';
const CACHE=prefix+'4.3.0';
const FILES=[
  './','./index.html','./style.css','./app.js','./scripts/core.js','./scripts/media.js','./scripts/views.js','./scripts/training.js',
  './data/course.js','./data/stories.js','./data/conspecto.html','./assets/icon.svg','./assets/icon-192.png','./assets/icon-512.png',
  './assets/cover.webp','./manifest.webmanifest','./assets/fonts/Manrope_400Regular.woff','./assets/fonts/Manrope_700Bold.woff',
  './assets/fonts/PlayfairDisplay_400Regular_Italic.woff','./assets/fonts/Caveat_700Bold.woff','./assets/fonts/pictures.woff'
].map(p=>new URL(p,ROOT).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(ROOT))return;
  const url=new URL(req.url);
  url.search='';url.hash='';
  const gif=url.href.startsWith(ROOT+'assets/gif/')&&url.pathname.endsWith('.gif');
  if(!gif&&!FILES.includes(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(url.href);
    if(!gif&&cached)return cached;
    // Optional reactions are independent of installation. Revalidate each used GIF online.
    try{
      const response=await fetch(req,{cache:'no-cache'});
      if(response.ok){
        try{await cache.put(url.href,response.clone())}catch{}
        return response;
      }
      if(response.status===404){await cache.delete(url.href);return response}
      return cached||response;
    }catch{
      return cached||Response.error();
    }
  })());
});
