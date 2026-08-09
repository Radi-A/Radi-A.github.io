const CACHE_NAME="bolus-pwa-v4-20260809";
const APP_SHELL=[
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

async function warmCache(){
  const cache=await caches.open(CACHE_NAME);

  // Add each file individually so one bad response does not hide which one failed.
  for(const item of APP_SHELL){
    const req=new Request(item,{cache:"reload"});
    const res=await fetch(req);
    if(!res.ok){
      throw new Error(`Cache-Download fehlgeschlagen: ${item} (${res.status})`);
    }
    await cache.put(req,res.clone());
  }
}

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    await warmCache();
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(
      keys
        .filter(k=>k.startsWith("bolus-pwa-")&&k!==CACHE_NAME)
        .map(k=>caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("message",event=>{
  if(event.data?.type==="WARM_CACHE"){
    event.waitUntil(warmCache());
  }
});

self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET") return;

  const url=new URL(req.url);
  if(url.origin!==self.location.origin) return;

  // For page navigations, always try the cached index first.
  if(req.mode==="navigate"){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      const cached=
        await cache.match(new Request("./index.html")) ||
        await cache.match("./index.html") ||
        await cache.match("./");

      if(cached) return cached;

      try{
        const net=await fetch(req);
        if(net.ok) await cache.put("./index.html",net.clone());
        return net;
      }catch(_){
        return new Response(
          "<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width'><title>Bolusrechner</title><body style='font-family:-apple-system;padding:24px'><h1>Bolusrechner</h1><p>Die Offline-Dateien wurden noch nicht vollständig gespeichert.</p></body>",
          {headers:{"Content-Type":"text/html; charset=utf-8"}}
        );
      }
    })());
    return;
  }

  // Static assets: cache first, network fallback.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(req);
    if(cached) return cached;

    try{
      const net=await fetch(req);
      if(net.ok) await cache.put(req,net.clone());
      return net;
    }catch(_){
      return new Response("",{status:504,statusText:"Offline"});
    }
  })());
});
