const cacheName='emil-backgammon-v6.1';
const home=new URL('./',self.registration.scope).href;
async function latest(){
 const res=await fetch(home+'?build=ed859a0',{cache:'no-store'});
 if(!res.ok||!res.headers.get('content-type')?.includes('text/html')||!(await res.clone().text()).includes('id="help"'))throw Error('Update not ready');
 return res;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await c.addAll(['./manifest.webmanifest','./icon180.png','./icon192.png','./icon512.png']);
 await c.put(home,await latest());
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!r.url.startsWith(home))return;
 e.respondWith((async()=>{
 const c=await caches.open(cacheName);
 if(r.mode==='navigate'&&[home,home+'index.html'].includes(r.url.split('?')[0])){
 const saved=await c.match(home);
 try{
 const res=await Promise.race([latest(),new Promise((_,reject)=>setTimeout(reject,3000))]);
 await c.put(home,res.clone());return res;
 }catch{return saved||fetch(r)}
 }
 return await c.match(r,{ignoreSearch:true})||fetch(r);
 })());
});
