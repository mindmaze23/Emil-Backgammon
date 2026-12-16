// Shared playback for all games. Fixed text segments can reuse the same recording.
window.MayaVoice=(()=>{
 let serial=0,audio=null,manifest=null;
 const loaded=fetch('maya-voice-manifest.json').then(r=>r.ok?r.json():null).then(m=>manifest=m).catch(()=>{});
 function stop(){serial++;if(audio){audio.pause();audio=null}window.speechSynthesis?.cancel()}
 async function speak(text,errorElement){
  stop();const run=serial;await loaded;if(run!==serial)return;
  const parts=Array.isArray(text)?text:[text];
  for(const part of parts){
   if(run!==serial)return;
   const source=manifest?.clips?.[part];
   if(source){
    await new Promise(resolve=>{audio=new Audio(source);audio.onended=resolve;audio.onerror=()=>{if(run===serial&&errorElement)errorElement.textContent='לא הצלחנו לנגן את ההקלטה. אפשר ללחוץ על לשמוע שוב.';resolve()};audio.play().catch(audio.onerror)});continue;
   }
   // A completed Shira pack never mixes in another voice when a clip is missing.
   if(manifest?.status==='ready'){if(errorElement)errorElement.textContent='ההקלטה חסרה כרגע. אפשר לקרוא את ההוראות על המסך.';continue}
   const synth=window.speechSynthesis;
   const unavailable=()=>{if(run===serial&&errorElement)errorElement.textContent='אפשר לקרוא את ההוראות על המסך. הקול של שירה יתווסף בהמשך.'};
   if(!synth){unavailable();continue}
   const voices=synth.getVoices().filter(v=>/^(he|iw)(-|_|$)/i.test(v.lang));
   const voice=voices.find(v=>/carmit|hila|liat|ayala|female|כרמית|הילה/i.test(v.name))||voices[0];
   if(!voice&&synth.getVoices().length){unavailable();continue}
   if(errorElement)errorElement.textContent='בינתיים: קול המכשיר. ההקלטות של שירה יתווספו בהמשך.';
   await new Promise(resolve=>{const u=new SpeechSynthesisUtterance(part);u.lang='he-IL';if(voice)u.voice=voice;u.rate=.87;u.onend=resolve;u.onerror=()=>{unavailable();resolve()};synth.speak(u)});
  }
 }
 addEventListener('pagehide',stop);return {speak,stop};
})();
