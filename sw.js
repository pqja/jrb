/* Only the static application shell is cached. Firebase and all API traffic stay outside the service worker. */
const PREFIX='student-assistant:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'v5-20261226';
const ROOT=new URL(self.registration.scope);
const url=path=>new URL(path,ROOT).href;
const SHELL=url('index.html');
const ASSETS=[SHELL,url('manifest.webmanifest'),url('icons/icon-192.png'),url('icons/icon-512.png'),url('icons/icon-maskable-512.png'),url('icons/apple-touch-icon.png')];
const ASSET_SET=new Set(ASSETS);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting()})())
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})())
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==ROOT.origin)return;
 const shellNavigation=req.mode==='navigate'&&(u.pathname===ROOT.pathname||u.pathname===new URL(SHELL).pathname);
 const asset=ASSET_SET.has(u.href);
 if(!shellNavigation&&!asset)return;
 const key=shellNavigation?SHELL:u.href;
 // Serve the installed shell immediately and check for an updated version in the background.
 const refresh=(async()=>{
  try{
   const res=await fetch(shellNavigation?new Request(SHELL,{cache:'no-cache',credentials:'same-origin'}):req);
   if(res.ok&&(!shellNavigation||res.headers.get('content-type')?.includes('text/html'))){const cache=await caches.open(CACHE);await cache.put(key,res.clone())}
   return res
  }catch{return null}
 })();
 event.waitUntil(refresh.then(()=>{}));
 event.respondWith((async()=>{const cached=await (await caches.open(CACHE)).match(key);if(cached)return cached;return await refresh||new Response('تعذر فتح التطبيق. اتصل بالإنترنت ثم حاول مرة أخرى.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})})())
});
