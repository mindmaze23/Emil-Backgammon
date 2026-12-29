// Load profile-dependent code only after the server has checked family access.
(async()=>{
 const page=document.currentScript.dataset.page;
 const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error(src));document.body.append(s)});
 try{
  await load('bg-journal-config.js');await load('family-access.js');await FamilyAccess.ready;
  await load('profiles.js');
  if(page==='backgammon'&&!FamilyAccess.isFamily){const bar=document.querySelector('#magicBar');if(bar)new ResizeObserver(()=>document.querySelector('main').style.height='calc(100dvh - '+bar.offsetHeight+'px)').observe(bar)}
  const toggles=document.querySelector('.game-toggles');
  if(toggles){
   const gear=document.createElement('button'),panel=document.createElement('dialog');
   gear.id='gameSettingsButton';
   gear.setAttribute('aria-label','הגדרות משחק');
   gear.setAttribute('aria-haspopup','dialog');
   gear.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M19.4 8.9L19.8 10.1L22.3 10.2L22.3 13.8L19.8 13.9L19.4 15.1L18.9 16.1L20.6 18.0L18.0 20.6L16.1 18.9L15.1 19.4L13.9 19.8L13.8 22.3L10.2 22.3L10.1 19.8L8.9 19.4L7.9 18.9L6.0 20.6L3.4 18.0L5.1 16.1L4.6 15.1L4.2 13.9L1.7 13.8L1.7 10.2L4.2 10.1L4.6 8.9L5.1 7.9L3.4 6.0L6.0 3.4L7.9 5.1L8.9 4.6L10.1 4.2L10.2 1.7L13.8 1.7L13.9 4.2L15.1 4.6L16.1 5.1L18.0 3.4L20.6 6.0L18.9 7.9z"/><circle cx="12" cy="12" r="3.4"/></svg>';
   panel.id='gameSettings';
   panel.setAttribute('aria-labelledby','gameSettingsTitle');
   panel.innerHTML='<h2 id="gameSettingsTitle">הגדרות משחק</h2><label class="appearance">מראה<select id="clubLook"><option value="regular">רגיל</option><option value="dark">כהה</option></select></label><button class="done">סיום</button>';
   toggles.before(gear);
   panel.querySelector('.done').before(toggles);
   const homeRow=document.getElementById('homeRow');
   if(homeRow)toggles.before(homeRow);
   document.body.append(panel);
   const privacy=document.querySelector('#analyticsChoice');
   if(privacy){
    const play=document.querySelector('#play'),game=document.querySelector('#game');
    const positionPrivacy=()=>{
     if(play?.hidden||game?.hidden)document.querySelector('#clubPrivacy').before(privacy);
     else panel.querySelector('.done').before(privacy);
    };
    positionPrivacy();
    new MutationObserver(positionPrivacy).observe(play||game,{attributeFilter:['hidden']});
   }
   const look=panel.querySelector('select');
   try{if(playerData.getItem('club.look')==='dark')look.value='dark'}catch{}
   document.documentElement.dataset.look=look.value;
   look.onchange=()=>{
    document.documentElement.dataset.look=look.value;
    try{playerData.setItem('club.look',look.value)}catch{}
   };
   gear.onclick=()=>panel.showModal();
   panel.querySelector('.done').onclick=()=>panel.close();
  }
  if(page==='backgammon'){
   for(const src of ['bg-engine.js','bg-training.js','celebration.js','bg-master.js','bg-resign.js','bg-match.js','bg-routes.js','bg-journal.js'])await load(src);
   for(const original of document.querySelectorAll('script[type="text/club"]')){const s=document.createElement('script');s.textContent=original.textContent;document.body.append(s)}
   document.getElementById('activePlayer').textContent=player.label;document.title=FamilyAccess.isFamily?'שש־בש של '+player.label:'שש־בש · המשחקייה של אמיל';
  }else if(page==='puzzles'){
   for(const src of ['chess.js','chess-puzzle-core.js','celebration.js','chess-puzzles.js'])await load(src);
  }else if(page==='school'){
   await load('practice.js');await load('maya-voice.js');
   const game=new URLSearchParams(location.search).get('game')||'chess';
   if(game==='chess')for(const src of ['chess.js','engine.js','lessons.js','school.js'])await load(src);
   else for(const src of ['engine.js','bg-engine.js','maya-courses.js','maya-school.js'])await load(src);
  }else for(const src of ['practice.js','chess.js','engine.js','anti.js','app.js'])await load(src);
  document.documentElement.classList.remove('club-loading');
 }catch(error){
  document.documentElement.classList.remove('club-loading');
  const p=document.createElement('p');p.textContent='לא הצלחנו לטעון את המשחקייה. אפשר לרענן ולנסות שוב.';p.setAttribute('role','alert');document.body.prepend(p);console.error(error);
 }
})();
