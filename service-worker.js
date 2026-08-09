const CACHE_NAME="bolus-pwa-v3-20260809";
const APP_SHELL=[
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

async function cacheAppShell(){
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  const checks=await Promise.all(APP_SHELL.map(async url=>({url,ok:!!(await cache.match(url))})));
  const missing=checks.filter(x=>!x.ok).map(x=>x.url);
  return {ready:missing.length===0,missing};
}

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    await cacheAppShell();
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith("bolus-pwa-")&&k!==CACHE_NAME).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message",event=>{
  if(event.data?.type==="PREPARE_OFFLINE"){
    const port=event.ports?.[0];
    event.waitUntil((async()=>{
      try{
        const result=await cacheAppShell();
        port?.postMessage(result);
      }catch(err){
        port?.postMessage({ready:false,error:String(err)});
      }
    })());
  }
});

self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET") return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin) return;

  if(req.mode==="navigate"){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      const cached=await cache.match("./index.html")||await cache.match("./");
      if(cached){
        event.waitUntil(fetch("./index.html",{cache:"no-store"}).then(r=>{
          if(r.ok) return cache.put("./index.html",r.clone());
        }).catch(()=>{}));
        return cached;
      }
      try{
        const network=await fetch(req);
        if(network.ok) await cache.put("./index.html",network.clone());
        return network;
      }catch(e){
        return new Response(
          "<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width'><title>Bolusrechner</title><body style='font-family:-apple-system;padding:24px'><h1>Bolusrechner</h1><p>Die Offline-Dateien wurden noch nicht vollständig gespeichert. Bitte die App einmal mit Internet öffnen.</p></body>",
          {headers:{"Content-Type":"text/html; charset=utf-8"}}
        );
      }
    })());
    return;
  }

  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(req);
    if(cached) return cached;
    try{
      const network=await fetch(req);
      if(network.ok) await cache.put(req,network.clone());
      return network;
    }catch(e){
      return new Response("",{status:504,statusText:"Offline"});
    }
  })());
});
