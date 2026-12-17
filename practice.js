// Persist before upload. Keep family and public practice separate, including retries.
const Practice=(()=>{
 const prefix='club.practice.v1.',config=window.BG_JOURNAL_CONFIG;
 let busy=false;
 const analytics=()=>window.FamilyAccess?.analytics!==false;
 function pending(){return Object.keys(localStorage).filter(k=>k.startsWith(prefix))}
 function status(){
  const el=document.getElementById('cloud');if(!el)return;
  try{const n=pending().filter(k=>JSON.parse(localStorage.getItem(k))?.profile===player.id).length;
   el.textContent=!analytics()?'התקדמות נשמרת במכשיר · שיתוף נתונים כבוי':n?'נשמר במכשיר · ממתינים לסנכרון '+n+' עדכונים':'התקדמות במכשיר · אין עדכונים שממתינים לשליחה';
  }catch{}
 }
 function token(){
  const key='bg.journal.device.'+config.url;let t=localStorage.getItem(key);
  if(!/^[a-f0-9]{64}$/.test(t||'')){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(key,t)}return t;
 }
 async function sync(){
  if(busy||!analytics()||!navigator.onLine||document.hidden||!config)return;
  busy=true;
  try{
   for(const key of pending()){
    if(!analytics())break;
    const original=localStorage.getItem(key);if(!original)continue;
    const event=JSON.parse(original);event.game||='chess';
    if(event.profile==='public'&&window.FamilyAccess?.publicAnalytics===false)continue;
    if(event.profile!=='public'&&!window.FamilyAccess?.isFamily)continue;
    const res=await fetch(config.url+'/functions/v1/club-practice',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json','X-Upload-Token':token(),...(window.FamilyAccess?.headers()||{})},body:JSON.stringify(event),signal:AbortSignal.timeout(12000)});
    if(!res.ok)break;
    if((await res.json()).id!==event.id)break;
    localStorage.removeItem(key);
   }
  }catch{}finally{busy=false;status()}
 }
 function record(lesson,task,outcome,game='chess'){
  if(player.id==='guest'||!analytics())return;
  const id=crypto.randomUUID();localStorage.setItem(prefix+id,JSON.stringify({id,profile:player.id,game,lesson,task,outcome,practiced_at:new Date().toISOString()}));status();sync();
 }
 window.addEventListener('online',sync);window.addEventListener('club-analytics-change',status);
 document.addEventListener('visibilitychange',sync);setInterval(sync,60000);setTimeout(sync,500);
 return {record,status};
})();
