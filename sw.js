const CACHE='kodeai-v1-'+self.registration.scope
const ASSETS=['./','index.html','style.css','main.js','manifest.webmanifest','icon.svg','mark.svg','icon192.png','icon180.png','icon512.png','manrope.woff2','grotesk.woff2','plex.woff2','icons.js','graphics.js','engine.js','luau.js','ai.js','view.js','geometry.js','kits.js','runner.js','checks.js','inference.wasm','compat.wasm']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE)
 await c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('kodeai-')&&k.endsWith('-'+self.registration.scope))await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const c=await caches.open(CACHE)
  return (await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)
 })())
})
