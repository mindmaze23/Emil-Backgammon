import {origin,cors,response,database,hash,familySession,familyProfiles} from '../_shared/family.mjs';
export function makeHandler(options){
 const db=database(options);
 return async request=>{
  if(request.headers.get('Origin')!==origin)return response(403,{error:'Origin not allowed'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(request.method!=='POST')return response(405,{error:'POST required'});
  try{
   const raw=await request.text();if(raw.length>1024)return response(413,{error:'Request too large'});
   const body=JSON.parse(raw);
   if(body.action==='login'){
    const address=request.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown';
    const bucket=await hash(options.key+':gate:'+address);
    if(!await db('rpc/club_gate_attempt','POST',{bucket_key:bucket}))return response(429,{error:'Try later'});
    if(!/^[0-9]{6}$/.test(body.pin||''))return response(401,{error:'Invalid code'});
    const config=(await db('club_family_config?id=eq.true&select=salt,pin_hash,profiles'))[0];
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(body.pin),'PBKDF2',false,['deriveBits']);
    const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(config.salt),iterations:210000,hash:'SHA-256'},material,256);
    const digest=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    let diff=digest.length^config.pin_hash.length;for(let i=0;i<digest.length;i++)diff|=digest.charCodeAt(i)^config.pin_hash.charCodeAt(i);
    if(diff)return response(401,{error:'Invalid code'});
    const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''),expiresAt=Date.now()+30*86400000;
    await db('club_family_sessions','POST',{token_hash:await hash(token),expires_at:new Date(expiresAt).toISOString()});
    return response(200,{token,expiresAt,profiles:config.profiles});
   }
   const session=await familySession(request,db);if(!session)return response(401,{error:'Family session required'});
   if(body.action==='validate')return response(200,{profiles:await familyProfiles(db)});
   if(body.action==='logout'){await db('club_family_sessions?token_hash=eq.'+session.token_hash,'DELETE');return response(200,{ok:true})}
   return response(400,{error:'Unknown action'});
  }catch{return response(503,{error:'Family access unavailable'})}
 };
}
