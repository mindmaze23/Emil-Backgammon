const cacheName='emil-backgammon-v6';
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon180.png','./icon192.png','./icon512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('emil-backgammon-v5')])));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)));
});
