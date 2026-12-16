import {database,authorizeProfile} from '../_shared/family.mjs';
// Each browser owns a random 256-bit upload credential. Its SHA-256 hash is the
// only device identifier saved server-side. No browser can read journal rows.
export function makeHandler({url,key,fetcher=fetch}){
 const db=database({url,key,fetcher});
 const origin='https://mindmaze23.github.io';
 const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'apikey, content-type, x-upload-token, x-family-token, authorization, x-client-info','Vary':'Origin'};
 const response=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
 return async request=>{
  if(request.headers.get('Origin')!==origin)return response(403,{error:'Origin not allowed'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(request.method!=='POST')return response(405,{error:'POST required'});
  const token=request.headers.get('X-Upload-Token')||'';
  if(!/^[a-f0-9]{64}$/.test(token))return response(401,{error:'Upload credential required'});
  try{
   const raw=await request.text();
   if(new TextEncoder().encode(raw).length>1500000)return response(413,{error:'Journal too large'});
   const body=JSON.parse(raw),game=body.game;
   if(!game||typeof game!=='object'||!Array.isArray(game.events))return response(400,{error:'Invalid journal'});
   const audience=await authorizeProfile(request,game.profile,db);
   if(!audience)return response(401,{error:'Family session required'});
   game.audience=audience;
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
   const owner_key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
   const saved=await fetcher(url+'/rest/v1/rpc/club_ingest_game',{
    method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({game,owner_key})
   });
   if(!saved.ok)return response(saved.status>=500?503:400,{error:'Journal upload rejected'});
   const ack=await saved.json();
   return response(200,{id:ack.id,revision:ack.revision});
  }catch{return response(400,{error:'Invalid journal request'})}
 };
}
