// Add a player with a permanent id and label. Never reuse an id.
const players=Object.freeze([
 {id:'emil',label:'אמיל',icon:'🎲'},
 {id:'dad',label:'אבא',icon:'☕'}
]);
const profileKey='emil.club.active.v1';
function currentPlayer(){
 let id;try{id=localStorage.getItem(profileKey)}catch{}
 return players.find(p=>p.id===id)||players[0]
}
const player=currentPlayer();
const playerData=(()=>{
 // Preserve Emil's existing keys, including legacy backgammon scores.
 const prefix=player.id==='emil'?'':'emil.club.profile.'+player.id+'.';
 return {getItem:key=>localStorage.getItem(prefix+key),setItem:(key,v)=>localStorage.setItem(prefix+key,v)}
})();
function showProfiles(){
 const box=document.getElementById('profiles');
 if(!box)return;
 for(const p of players){
  const button=document.createElement('button'),selected=p.id===player.id;
  button.type='button';button.setAttribute('aria-pressed',String(selected));
  button.textContent=p.icon+' '+p.label+(selected?' ✓':'');
  button.onclick=()=>{
   if(selected)return;
   try{localStorage.setItem(profileKey,p.id);if(currentPlayer().id!==p.id)throw Error();location.reload()}
   catch{alert('אי אפשר לשמור בחירת שחקן במכשיר כרגע. בדקו שהדפדפן מאפשר אחסון מקומי.')}
  };
  box.append(button)
 }
}
window.addEventListener('pageshow',()=>{if(currentPlayer().id!==player.id)location.reload()});
window.addEventListener('storage',e=>{if(e.key===profileKey&&currentPlayer().id!==player.id)location.reload()});
showProfiles();