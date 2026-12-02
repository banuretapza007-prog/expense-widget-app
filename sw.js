const CACHE="wallet-v11",FILES=["./","./index.html","./manifest.json","./extras.js","./extras2.js","./icon-192.png","./icon-512.png"],
CDN=["https://cdn.tailwindcss.com","https://unpkg.com/lucide@latest","https://cdn.jsdelivr.net/npm/chart.js","https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js","https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Prompt:wght@300;400;500;600;700&display=swap"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all([...FILES.map(f=>c.add(f).catch(()=>0)),...CDN.map(u=>c.add(new Request(u,{mode:"no-cors"})).catch(()=>0))])));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=="shared").map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method==="POST"&&u.pathname.endsWith("/share-target")){
    e.respondWith((async()=>{
      try{const fd=await e.request.formData(),f=fd.get("slip");
        if(f){const c=await caches.open("shared");await c.put("slip",new Response(f,{headers:{"Content-Type":f.type||"image/jpeg"}}))}}catch(_){}
      return Response.redirect(new URL("./index.html?shared=1",self.registration.scope).href,303);
    })());return;
  }
  if(e.request.method!=="GET"||!/^https?:/.test(u.protocol))return;
  const same=u.origin===location.origin,skip=/traineddata|tessdata/.test(u.href);
  e.respondWith(fetch(same?new Request(e.request.url,{cache:"no-cache"}):e.request).then(r=>{
    if(!skip&&(r.ok||r.type==="opaque")){const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c)).catch(()=>0)}return r
  }).catch(()=>caches.match(e.request)));
});
