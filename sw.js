const version='emil-club-10a';
const files=['think.js','bg-engine.js','bg-worker.js','index.html','avatar.svg','backgammon.html','engine.js','app.js','chess.js','manifest.webmanifest','icon180.png','icon192.png','icon512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await Promise.all(files.map(async file=>{
 const r=await fetch('./'+file+'?release='+version,{cache:'no-store'});
 if(!r.ok||file==='index.html'&&!(await r.clone().text()).includes('id="lobby"'))throw Error(file);
 await cache.put('./'+file,r)
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 const file=r.url.split('?')[0].slice(self.registration.scope.length)||'index.html';
 if(files.includes(file))e.respondWith(caches.open(version).then(async cache=>(await cache.match('./'+file))||fetch(r)))
});
