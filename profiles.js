// Add a player with a permanent id and label. Never reuse an id.
const players=Object.freeze(window.FamilyAccess?.isFamily?window.FamilyAccess.profiles:[{id:'public',label:'שחקן',icon:'🎲'}]);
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
 if(!box||!window.FamilyAccess?.isFamily)return;
 const menu=document.createElement('details'),label=document.createElement('summary'),list=document.createElement('div');
 label.textContent=player.icon+' '+player.label+'  ▾';
 label.setAttribute('aria-label','החלפת שחקן, עכשיו '+player.label);
 menu.append(label,list);box.append(menu);
 document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;label.focus()}});
 for(const p of players){
  const button=document.createElement('button'),selected=p.id===player.id;
  button.type='button';button.setAttribute('aria-pressed',String(selected));
  button.textContent=p.icon+' '+p.label+(selected?' ✓':'');
  button.onclick=()=>{
   menu.open=false;if(selected)return;
   try{localStorage.setItem(profileKey,p.id);if(currentPlayer().id!==p.id)throw Error();location.reload()}
   catch{alert('אי אפשר לשמור בחירת שחקן במכשיר כרגע. בדקו שהדפדפן מאפשר אחסון מקומי.')}
  };
  list.append(button)
 }
}
window.addEventListener('pageshow',()=>{if(currentPlayer().id!==player.id)location.reload()});
window.addEventListener('storage',e=>{if(e.key===profileKey&&currentPlayer().id!==player.id)location.reload()});
// Parkour is Emil's own game: the launcher shows it only while his family profile is active.
const parkourLink=document.getElementById('parkourLink');
if(parkourLink)parkourLink.hidden=!(window.FamilyAccess?.isFamily&&player.id==='emil');
showProfiles();