// Load profile-dependent code only after the server has checked family access.
(async()=>{
 const page=document.currentScript.dataset.page;
 const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error(src));document.body.append(s)});
 try{
  await load('bg-journal-config.js');await load('family-access.js');await FamilyAccess.ready;
  await load('profiles.js');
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
  }else for(const src of ['practice.js','chess.js','engine.js','app.js'])await load(src);
  document.documentElement.classList.remove('club-loading');
 }catch(error){
  document.documentElement.classList.remove('club-loading');
  const p=document.createElement('p');p.textContent='לא הצלחנו לטעון את המשחקייה. אפשר לרענן ולנסות שוב.';p.setAttribute('role','alert');document.body.prepend(p);console.error(error);
 }
})();
