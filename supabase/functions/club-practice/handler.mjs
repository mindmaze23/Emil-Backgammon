import {origin,cors,response,database,hash,authorizeProfile} from '../_shared/family.mjs';
export function makeHandler(options){
 const db=database(options);
 return async request=>{
  if(request.headers.get('Origin')!==origin)return response(403,{error:'Origin not allowed'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(request.method!=='POST')return response(405,{error:'POST required'});
  try{
   const raw=await request.text();if(raw.length>2048)return response(413,{error:'Too large'});
   const b=JSON.parse(raw),token=request.headers.get('X-Upload-Token')||'';
   if(!/^[a-f0-9]{64}$/.test(token))return response(401,{error:'Upload credential required'});
   if(!/^[a-f0-9-]{36}$/.test(b.id)||!['chess','backgammon','draughts'].includes(b.game)||!Number.isInteger(b.lesson)||b.lesson<1||b.lesson>10||!Number.isInteger(b.task)||b.task<1||b.task>3||!['wrong_piece','illegal','wrong_target','hint','solved','assisted','win','draw','loss'].includes(b.outcome)||!Number.isFinite(Date.parse(b.practiced_at))||Date.parse(b.practiced_at)>Date.now()+86400000)return response(400,{error:'Invalid practice'});
   const audience=await authorizeProfile(request,b.profile,db);if(!audience)return response(401,{error:'Family session required'});
   const owner_id=await hash(token);
   const existing=await db('club_practice?id=eq.'+b.id+'&select=owner_id');
   if(existing.length)return existing[0].owner_id===owner_id?response(200,{id:b.id}):response(409,{error:'Identifier already used'});
   await db('club_practice','POST',{id:b.id,owner_id,audience,profile:b.profile,game:b.game,lesson:b.lesson,task:b.task,outcome:b.outcome,practiced_at:b.practiced_at});
   return response(200,{id:b.id});
  }catch{return response(503,{error:'Practice upload unavailable'})}
 };
}
