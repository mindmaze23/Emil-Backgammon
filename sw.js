const version='emil-club-mobile-18';
const files=['club-bootstrap.js','family-access.js','club.css','maya-courses.js','maya-school.js','maya-voice.js','maya-voice-manifest.json','bg-match.js','school.html','school.js','lessons.js','practice.js','bg-routes.js','bg-journal.js','bg-journal-config.js','profiles.js','think.js','bg-engine.js','bg-training.js','celebration.js','chess-puzzles.html','chess-puzzles.js','chess-puzzle-core.js','chess-puzzle-worker.js','bg-master.js','bg-resign.js','bg-worker.js','index.html','cheers.html','cheers-core.js','cheers.js','cheers-scene.js','clocks.html','avatar.svg','backgammon.html','engine.js','anti.js','app.js','chess.js','manifest.webmanifest','icon180.png','icon192.png','icon512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await Promise.all(files.map(async file=>{
 const r=await fetch('./'+file+'?release='+version,{cache:'no-store'});
 if(!r.ok||(['index.html','backgammon.html'].includes(file)&&!(await r.clone().text()).includes('club-bootstrap.js'))||(file==='app.js'&&!(await r.clone().text()).includes('playerData.')))throw Error(file);
 await cache.put('./'+file,r)
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('emil-club-')&&key!==version)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 const file=new URL(r.url).pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
 if(files.includes(file))e.respondWith(caches.open(version).then(async cache=>(await cache.match('./'+file))||fetch(r)))
});
