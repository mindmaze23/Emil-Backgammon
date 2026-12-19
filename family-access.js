window.FamilyAccess=(()=>{
 const config=window.BG_JOURNAL_CONFIG,key='emil.club.family.session.v1',consentKey='emil.club.analytics.v1';
 let session=null,profiles=[];
 try{session=JSON.parse(localStorage.getItem(key))}catch{}
 const headers=()=>session?{'X-Family-Token':session.token}:{};
 async function request(body){
  const response=await fetch(config.url+'/functions/v1/club-family',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json',...headers()},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(response.status===429?'יותר מדי ניסיונות. אפשר לנסות שוב בעוד רבע שעה.':response.status===401?'הקוד לא מתאים, או שהכניסה פגה.':'לא הצלחנו להתחבר. בדקו שיש אינטרנט ונסו שוב.');
  return response.json();
 }
 function clear(){session=null;profiles=[];try{localStorage.removeItem(key)}catch{}}
 const api={
  get isFamily(){return !!session&&profiles.length>0},get profiles(){return profiles},headers,
  get analytics(){return api.isFamily||api.publicAnalytics},
  get publicAnalytics(){try{return localStorage.getItem(consentKey)!=='off'}catch{return false}},
  async login(pin){const result=await request({action:'login',pin});session={token:result.token,expiresAt:result.expiresAt,profiles:result.profiles};localStorage.setItem(key,JSON.stringify(session));location.reload()},
  async logout(){try{await request({action:'logout'})}catch{}clear();location.reload()},
  ready:(async()=>{
   // Family mode needs a successful server check; public games remain offline.
   if(!session||session.expiresAt<=Date.now()){clear();return}
   if(!navigator.onLine&&Array.isArray(session.profiles)){profiles=session.profiles;return}
   try{const result=await request({action:'validate'});profiles=result.profiles;session.profiles=profiles;localStorage.setItem(key,JSON.stringify(session))}catch{clear()}
  })()
 };
 api.ready.then(()=>{
  const bar=document.createElement('aside');bar.id='magicBar';bar.dir='rtl';
  const door=document.createElement('button');door.id='magicDoor';door.type='button';door.textContent=api.isFamily?'יציאה':'🚪 דלת קסמים';bar.append(door);
  const dialog=document.createElement('dialog');dialog.id='magicDialog';dialog.dir='rtl';
  dialog.innerHTML='<form><h2>🚪 דלת קסמים</h2><p>הכניסה למשחקייה המשפחתית</p><label>קוד כניסה <input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" minlength="6" autocomplete="off" required aria-label="קוד כניסה בן שש ספרות"></label><p role="alert"></p><button type="submit">פותחים את הדלת ✨</button><button type="button">סגירה</button></form>';
  const form=dialog.querySelector('form'),message=form.querySelector('[role=alert]');
  form.onsubmit=async event=>{event.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;message.textContent='פותחים…';try{await api.login(form.elements.pin.value)}catch(error){message.textContent=error.message;submit.disabled=false}};
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  door.onclick=()=>{if(api.isFamily){if(confirm('לצאת ממצב המשפחה ולחזור למשחקייה הציבורית?'))api.logout()}else{form.reset();message.textContent='';dialog.showModal()}};
  const privacy=document.createElement('label');privacy.id='analyticsChoice';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=api.analytics;
  checkbox.onchange=()=>{localStorage.setItem(consentKey,checkbox.checked?'on':'off');dispatchEvent(new Event('club-analytics-change'))};
  privacy.append(checkbox,' שיתוף נתוני משחק לשיפור המנוע');privacy.title='מהלכים, רמת קושי ותוצאות נשלחים עם מזהה מכשיר אקראי. בציבורי אין שם שחקן. הנתונים אינם גלויים לשחקנים אחרים.';bar.append(privacy);
  const details=document.createElement('details');details.id='clubPrivacy';details.innerHTML='<summary>על נתוני המשחק</summary><p>המהלכים, רמת הקושי והתוצאות עוזרים לשפר את המשחקים. במשחק ציבורי נשמר מזהה אקראי בלי שם; במשפחה הנתונים משויכים לפרופיל שבחרתם. שחקנים אחרים אינם יכולים לצפות בהם. אפשר לכבות את השיתוף ולהמשיך לשחק.</p>';bar.append(details);
  const closePrivacy=document.createElement('button');closePrivacy.type='button';closePrivacy.textContent='סגירה';closePrivacy.onclick=()=>{details.open=false;details.querySelector('summary').focus()};details.querySelector('p').append(closePrivacy);
  if(api.isFamily){
   document.documentElement.classList.add('family-club');
   const place=target=>{const b=door.cloneNode(true);b.removeAttribute('id');b.className='familyExit';b.onclick=door.onclick;target.prepend(b)};
   const lobby=document.querySelector('#lobby');if(lobby){const avatar=lobby.querySelector(':scope > img');if(avatar){const row=document.createElement('div');row.className='familyLobbyHead';avatar.replaceWith(row);row.append(avatar);place(row)}else place(lobby)}
   const headers=document.querySelectorAll('header');for(const header of headers){const title=header.querySelector('h1,h2');place(title||header)}
   if(!lobby&&!headers.length)place(document.body);
  }else{document.body.prepend(bar);document.body.append(dialog)}
  const intro=document.querySelector('#lobby > p');if(intro)intro.textContent=api.isFamily?'מי משחק עכשיו?':'בוחרים משחק ומתחילים לשחק';
 });
 addEventListener('storage',event=>{if(event.key===key)location.reload()});
 return api;
})();

