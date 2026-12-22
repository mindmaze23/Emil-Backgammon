/* Offline-first backgammon journal. Game records contain no account credentials. */
(function(root){
 'use strict';
 const SCHEMA=1, ENGINE='master-search-2', APP='bg-journal-1';
 const copy=x=>JSON.parse(JSON.stringify(x));
 const uuid=()=>root.crypto.randomUUID();
 function snapshot(s){
  return copy({p:s.p,bar:s.bar,off:s.off,t:s.t,d:s.d,rolled:!!s.rolled,pair:s.pair||null,win:s.win??null});
 }
 function browserStore(){
  let opened;
  function open(){
   if(!opened)opened=new Promise((resolve,reject)=>{
    const request=root.indexedDB.open('emil.backgammon.journal',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('games',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
   });
   return opened;
  }
  async function transaction(mode,action){
   const db=await open();return new Promise((resolve,reject)=>{
    const tx=db.transaction('games',mode),store=tx.objectStore('games');let result;
    action(store,value=>{result=value});tx.oncomplete=()=>resolve(result);
    tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Journal transaction aborted'));
   });
  }
  return {
   get:id=>transaction('readonly',(s,done)=>{s.get(id).onsuccess=e=>done(e.target.result)}),
   all:()=>transaction('readonly',(s,done)=>{s.getAll().onsuccess=e=>done(e.target.result)}),
   change:(id,fn)=>transaction('readwrite',(s,done)=>{
    s.get(id).onsuccess=e=>{const next=fn(e.target.result);if(next)s.put(next);done(next)};
   })
  };
 }
 function createJournal(options={}){
  const store=options.store||browserStore(),now=options.now||(()=>Date.now()),id=options.uuid||uuid;
  const config=options.config||{},fetcher=options.fetch||root.fetch?.bind(root);
  let storage=options.storage;
  if(!storage)try{storage=root.localStorage}catch{}
  let queue=Promise.resolve(),lastError=null,syncing=null,deviceToken=null;
  const changed=()=>{options.onChange?.();};
  function task(fn){
   const result=queue.then(fn);
   queue=result.catch(error=>{lastError=error;changed()});return result;
  }
  function ensure(gameId,pos,meta={}){
   // Capture inputs now: board arrays change before the asynchronous transaction.
   const board=snapshot(pos),info=copy(meta),at=now();
   task(()=>store.change(gameId,game=>game||{
    id:gameId,schema:SCHEMA,app:APP,engine:ENGINE,profile:info.profile,audience:info.profile==='public'?'public':'family',mode:info.mode,
    level:info.level,partial:!!info.partial,analysisEligible:info.mode==='ai'&&!info.partial,
    hasUndo:false,resumes:0,flags:0,status:board.win!==null?'completed':'in_progress',
    startedAt:at,updatedAt:at,revision:1,ackedRevision:0,
    events:[{id:id(),seq:1,at,type:'start',data:{position:board,level:info.level}}]
   }).then(changed)).catch(()=>{});
   return gameId;
  }
  function record(gameId,type,data={}){
   if(!gameId)return Promise.resolve(null);
   const captured=copy(data);
   return task(()=>store.change(gameId,game=>{
    if(!game)return null;
    // IndexedDB callbacks must stay synchronous to keep this update atomic.
    const event={id:id(),seq:game.revision+1,at:now(),type,data:captured};
    game.events.push(event);game.revision=event.seq;game.updatedAt=event.at;
    if(type==='undo'){game.hasUndo=true;game.analysisEligible=false;}
    if(type==='level')game.analysisEligible=false;
    if(type==='resume')game.resumes++;
    if(type==='flag')game.flags++;
    if(type==='result'){game.status='completed';game.result=captured;game.endedAt=event.at;}
    if(type==='abandon'&&game.status!=='completed'){game.status='abandoned';game.endedAt=event.at;}
    return game;
   }).then(game=>{changed();return game?.events.at(-1)||null}));
  }
  function lastDecision(gameId){
   return task(async()=>gameId?(await store.get(gameId))?.events.slice().reverse().find(e=>e.type==='decision'):null);
  }
  function flag(gameId,position,decisionId){
   const board=snapshot(position);
   return task(()=>store.change(gameId,game=>{
    if(!game)return null;
    const decision=game.events.slice().reverse().find(e=>e.type==='decision'&&(!decisionId||e.id===decisionId));
    if(!decision||game.events.some(e=>e.type==='flag'&&e.data.decisionId===decision.id))return game;
    const event={id:id(),seq:game.revision+1,at:now(),type:'flag',data:{decisionId:decision.id,position:board}};
    game.events.push(event);game.revision=event.seq;game.updatedAt=event.at;game.flags++;
    return game;
   }).then(game=>{changed();return game?.events.at(-1)?.type==='flag'}));
  }
  async function games(profile){await queue;return (await store.all()).filter(g=>!profile||g.profile===profile)}
  async function summary(profile){
   const all=await games(profile),complete=all.filter(g=>g.mode==='ai'&&g.status==='completed');
   return {games:all.length,complete:complete.length,wins:complete.filter(g=>g.result?.winner===0).length,
    losses:complete.filter(g=>g.result?.winner===1).length,
    flags:all.reduce((n,g)=>n+g.flags,0),pending:all.filter(g=>g.revision>g.ackedRevision).length,
    eligible:complete.filter(g=>g.analysisEligible).length,error:lastError?String(lastError.message||lastError):null,
    configured:configured()};
  }
  async function exported(profile){
   const all=await games(profile);
   return {schema:SCHEMA,game:'backgammon',exportedAt:now(),games:all.map(g=>{
    const {ackedRevision,...safe}=g;return safe;
   })};
  }
  function configured(){
   // Only public Supabase browser keys belong in a static website.
   if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url||''))return false;
   const key=config.publishableKey||'';
   if(key.startsWith('sb_publishable_'))return true;
   try{return JSON.parse(root.atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}
  }
  async function request(path,body,token){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
   try{
    const response=await fetcher(config.url+path,{method:'POST',signal:controller.signal,
     headers:{apikey:config.publishableKey,'Content-Type':'application/json',...(token?{'X-Upload-Token':token}:{}),...(options.familyHeaders?.()||{})},
     body:JSON.stringify(body)});
    if(!response.ok)throw Error('Sync HTTP '+response.status);
    return response.json();
   }finally{clearTimeout(timeout)}
  }
  function uploadToken(){
   if(deviceToken)return deviceToken;
   const key='bg.journal.device.'+config.url;
   let saved=storage.getItem(key);
   if(!/^[a-f0-9]{64}$/.test(saved||'')){
    const bytes=root.crypto.getRandomValues(new Uint8Array(32));
    saved=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    storage.setItem(key,saved);
   }
   deviceToken=saved;return saved;
  }
  async function sync(){
   if(syncing)return syncing;
   if(options.analytics?.()===false)return {skipped:true};
   if(!configured()||options.online?.()===false||options.visible?.()===false)return {skipped:true};
   syncing=(async()=>{
    const pending=(await games()).filter(g=>g.revision>g.ackedRevision);
    if(!pending.length)return {sent:0};
    const token=uploadToken();let sent=0;
    for(const game of pending){
     if(options.canSyncProfile&&!options.canSyncProfile(game.profile))continue;
     if(options.analytics?.()===false)break;
     const revision=game.revision;
     const {ackedRevision,...payload}=game;
     const ack=await request('/functions/v1/club-journal',{game:payload},token);
     if(ack?.id!==game.id||ack?.revision<revision)throw Error('Sync acknowledgment missing');
     await task(()=>store.change(game.id,current=>{
      if(current)current.ackedRevision=Math.max(current.ackedRevision,revision);
      return current;
     }));sent++;
    }
    lastError=null;changed();return {sent};
   })().catch(error=>{lastError=error;changed();return {error:String(error.message||error)}});
   try{return await syncing}finally{syncing=null}
  }
  return {ensure,record,lastDecision,flag,games,summary,exported,sync,flush:()=>queue,newId:id,snapshot,
   engine:ENGINE,app:APP,configured};
 }
 if(typeof module==='object'&&module.exports)module.exports={createJournal,snapshot};
 if(root.document){
  root.BGJournal=createJournal({config:root.BG_JOURNAL_CONFIG||{},
   online:()=>root.navigator.onLine,visible:()=>!root.document.hidden,
   analytics:()=>root.FamilyAccess?.analytics!==false,
   familyHeaders:()=>root.FamilyAccess?.headers()||{},
   canSyncProfile:profile=>profile==='public'?root.FamilyAccess?.publicAnalytics!==false:root.FamilyAccess?.isFamily===true,
   onChange:()=>root.dispatchEvent(new Event('bg-journal-change'))});
  const sync=()=>root.BGJournal.sync();
  root.addEventListener('online',sync);
  root.document.addEventListener('visibilitychange',()=>{if(!root.document.hidden)sync()});
  root.setInterval(sync,60000);root.setTimeout(sync,1500);
 }
})(typeof window==='object'?window:globalThis);
