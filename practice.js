// Persist before upload. Each event has its own key, so retries cannot lose later answers.
const Practice=(()=>{
 const prefix='club.practice.v1.',config=window.BG_JOURNAL_CONFIG;
 let busy=false;
 function pending(){
  return Object.keys(localStorage).filter(k=>k.startsWith(prefix));
 }
 function status(){
  if(!document.getElementById('cloud'))return;
  try{
   const n=pending().filter(k=>JSON.parse(localStorage.getItem(k))?.profile===player.id).length;
   document.getElementById('cloud').textContent=player.id==='guest'?'התקדמות אורח נשמרת במכשיר הזה בלבד':n?'נשמר במכשיר · ממתינים לסנכרון '+n+' עדכונים':'התקדמות במכשיר · אין עדכונים שממתינים לשליחה';
  }catch{}
 }
 async function sync(){
  if(busy||!navigator.onLine||document.hidden||!config)return;
  busy=true;
  try{
   for(const key of pending()){
    const body=localStorage.getItem(key);
    if(!body)continue;
    const res=await fetch(config.url+'/rest/v1/chess_practice',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json',Prefer:'return=minimal'},body,signal:AbortSignal.timeout(12000)});
    if(!res.ok&&!(res.status===409&&(await res.json()).code==='23505'))break;
    localStorage.removeItem(key);
   }
  }catch{}finally{busy=false;status()}
 }
 function record(lesson,task,outcome){
  if(player.id==='guest')return;
  const id=crypto.randomUUID();
  localStorage.setItem(prefix+id,JSON.stringify({id,profile:player.id,lesson,task,outcome,practiced_at:new Date().toISOString()}));
  status();sync();
 }
 window.addEventListener('online',sync);
 document.addEventListener('visibilitychange',sync);
 setInterval(sync,60000);setTimeout(sync,500);
 return {record,status};
})();
