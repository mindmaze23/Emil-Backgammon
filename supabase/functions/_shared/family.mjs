export const origin='https://mindmaze23.github.io';
export const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'apikey, content-type, x-family-token, x-upload-token, authorization, x-client-info','Vary':'Origin'};
export const response=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
export const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
export function database({url,key,fetcher=fetch}){
 return async(path,method='GET',body)=>{
  const res=await fetcher(url+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!res.ok)throw Error('Database request rejected');
  return res.status===204?null:res.json();
 };
}
export async function familySession(request,db){
 const token=request.headers.get('X-Family-Token')||'';
 if(!/^[a-f0-9]{64}$/.test(token))return null;
 const rows=await db('club_family_sessions?token_hash=eq.'+await hash(token)+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=token_hash');
 return rows.length?rows[0]:null;
}
export async function familyProfiles(db){return (await db('club_family_config?id=eq.true&select=profiles'))[0]?.profiles||[]}
export async function authorizeProfile(request,profile,db){
 if(profile==='public')return 'public';
 if(!await familySession(request,db))return null;
 return (await familyProfiles(db)).some(p=>p.id===profile)?'family':null;
}
