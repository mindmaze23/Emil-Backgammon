// Produce the complete fixed narration corpus for all three games.
const fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({});for(const f of ['lessons.js','maya-courses.js'])vm.runInContext(fs.readFileSync(f,'utf8'),context);
const clips=new Map();
function add(text,game,kind){text=text.trim();if(!text)return;if(!clips.has(text))clips.set(text,{text,games:[],kind});const c=clips.get(text);if(!c.games.includes(game))c.games.push(game)}
const chess=vm.runInContext('course',context);
for(const [title,intro,tasks] of chess)for(let i=0;i<tasks.length;i++){
 const task=tasks[i];if(i===0)add(intro,'chess','intro');add(task[2],'chess','instruction');add(task[3],'chess','hint');
 for(const prefix of ['ננסה עם כלי אחר.','המלך עדיין בשח.','אי אפשר לזוז לשם.','זה מהלך חוקי! הפעם נחפש יעד אחר.'])add(prefix,'chess','feedback');
 add('קודם נבחר כלי לבן.','chess','feedback');
}
for(const text of ['שח! נגן על המלך הלבן.','בדיוק כך!','יפה מאוד!','הצלחנו!','שח ומט! המלך לא יכול להינצל.','התור של השחור.','שח ומט! ניצחנו!','השחור עשה מט. כל הכבוד ששיחקנו עד הסוף!','תיקו! סיימנו משחק שלם.','אפשר להזיז את הכלי המסומן ליעד הכתום.']){
 add(text,'chess','feedback');add('סיימנו את השיעור.','chess','feedback');
}
for(const piece of ['רגלי','צריח','פרש','רץ','מלך','מלכה'])for(const tail of ['שח! איך נציל את המלך?','עכשיו התור שלנו.']){add('השחור הזיז '+piece+'.','chess','feedback');add(tail,'chess','feedback')}
for(const tail of ['שח! איך נציל את המלך?','עכשיו התור שלנו.']){add('השחור אכל כלי.','chess','feedback');add(tail,'chess','feedback')}
for(const [game,lessons] of Object.entries(vm.runInContext('mayaCourses',context)))for(const l of lessons)l.tasks.forEach((t,i)=>{if(i===0)add(l.intro,game,'intro');add(t.prompt,game,'instruction');add(t.cue,game,'hint')});
add('יפה מאוד! פתרנו את המשימה.','backgammon','feedback');add('יפה מאוד! פתרנו את המשימה.','draughts','feedback');
const corpus=[...clips.values()].map((clip,index)=>({id:'maya_'+String(index+1).padStart(3,'0'),...clip,characters:[...clip.text].length,estimatedCredits:5*Math.ceil([...clip.text].length/100)}));
const quote={voice:'Shira - Comforting Presence',voice_id:'d0be495c-5e23-4b88-b12d-bc42d38be9a5',model:'cartesia_sonic_3_5',creditsPer100Characters:5,clipCount:corpus.length,characters:corpus.reduce((n,c)=>n+c.characters,0),estimatedCredits:corpus.reduce((n,c)=>n+c.estimatedCredits,0),status:'estimate_only_no_generation_submitted',clips:corpus};
fs.writeFileSync('production/maya-shira-recording-plan.json',JSON.stringify(quote,null,2)+'\n');
const text='# מאיה — רשימת הקלטה אחידה בקול של שירה\n\n'+corpus.length+' קטעים · '+quote.characters+' תווים · אומדן '+quote.estimatedCredits+' קרדיטים\n\nהאומדן לפי 5 קרדיטים לכל 100 תווים בעיגול כל קטע כלפי מעלה. אינו חיוב בפועל. ההפקה טרם אושרה ולא נשלחו עבודות להקלטה.\n\n'+corpus.map(c=>'## '+c.id+' · '+c.games.join(', ')+' · '+c.kind+'\n\n'+c.text).join('\n\n');
fs.writeFileSync('production/maya-shira-recording-script.md',text+'\n');
console.log(JSON.stringify({clips:quote.clipCount,characters:quote.characters,estimatedCredits:quote.estimatedCredits}));
