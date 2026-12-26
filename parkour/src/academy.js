// The academy: zones, exercises, combo courses and the endless generator.
// Exercises are written in local space: stand at y=1, face +z. place() turns them into world space.
import{World,Player}from'./engine.js';
const run=(n,w=1,t='base')=>[-w,0,1-n,w,0,0,t];
const land=(g,y=0,x=0,w=1,d=2)=>[x-w,y,1+g,x+w,y,1+g+d,'goal'];
const one=(x,y,z,t='step')=>[x,y,z,x,y,z,t];
const X=(id,name,tip,blocks,o={})=>({id,name,tip,blocks,start:[.5,1,o.sz??-4.5],...o});
export const ZONES=[
{id:'base',name:'יסודות',color:'#ffd02e',about:'מרחקים, גבהים ונחיתה מדויקת',ex:[
 X('b1','צעד ראשון','קפיצה מעל בור של בלוק אחד. אפשר גם בלי ספרינט.',[run(6),land(1)]),
 X('b2','בור של שניים','רצים ישר וקופצים קרוב לקצה.',[run(6),land(2)],{easier:'b1'}),
 X('b3','שניים ולמעלה','הנחיתה גבוהה בבלוק. צריך להגיע אליה כשעוד עולים.',[run(6),land(2,1)],{easier:'b2'}),
 X('b4','בור של שלושה','כאן כבר חייבים ספרינט.',[run(8),land(3)],{sz:-6.5,sprint:1,straight:1,easier:'b2'}),
 X('b5','מטרה קטנה','נוחתים על בלוק אחד. משחררים W אם עפים רחוק מדי.',[run(6),one(0,0,3,'goal')],{easier:'b2'}),
 X('b6','מדרגות','ארבע קפיצות למעלה ברצף, בלי לעצור.',[run(6),one(0,1,2),one(0,2,4),one(0,3,6),land(7,4)],{easier:'b3'}),
 X('b7','מטרה קטנה ורחוקה','שלושה בלוקים אוויר ונחיתה על בלוק אחד.',[run(8),one(0,0,4,'goal')],{sz:-6.5,sprint:1,straight:1,easier:'b5'}),
 X('b8','קורות צרות','רצים ישר על קורה ברוחב בלוק וקופצים לבאה.',[run(6),[0,0,3,0,0,6,'step'],[0,0,9,0,0,12,'step'],land(14)],{easier:'b2'}),
]},
{id:'mom',name:'תנופה',color:'#ff7a2b',about:'מהירות, קצב וקפיצות ארוכות',ex:[
 X('m1','שלושה ולמעלה','ספרינט מלא וקפיצה מאוחרת.',[run(12),land(3,1)],{sz:-10.5,sprint:1,straight:1,easier:'b3'}),
 X('m2','שלושה מבלוק אחד','אין מקום לרוץ. מתחילים מהקצה האחורי.',[run(1,0),land(3)],{sz:-.2,sprint:1,straight:1,easier:'b4'}),
 X('m3','קצב קצר','בלוקים בודדים ברצף. לא עוצרים באמצע.',[run(6),one(0,0,3),one(0,0,6),one(0,0,9),land(11)],{easier:'b5'}),
 X('m4','קצב ארוך','רצף של בורות בני שלושה. שומרים על הספרינט.',[run(8),[-1,0,4,1,0,5,'step'],[-1,0,9,1,0,10,'step'],land(13)],{sz:-6.5,sprint:1,easier:'b4'}),
 X('m5','ארבעה ולמטה','הנחיתה נמוכה בבלוק, אז נשארים יותר זמן באוויר.',[run(12),land(4,-1)],{sz:-10.5,sprint:1,straight:1,easier:'b4'}),
 X('m6','בלוק אחד ולמטה','זינוק מבלוק בודד לנחיתה נמוכה בשני בלוקים.',[run(1,0),land(4,-2)],{sz:-.2,sprint:1,straight:1,easier:'m2'}),
 X('m7','בור של ארבעה','הקפיצה הישרה הכי רחוקה על אבן, באותו גובה.',[run(12),land(4)],{sz:-10.5,sprint:1,straight:1,easier:'m5'}),
 X('m8','ארבעה מבלוק אחד','יש כמעט רק רגע אחד נכון. קופצים ממש מהקצה.',[run(1,0),land(4)],{sz:-.2,sprint:1,straight:1,easier:'m6',hard:1}),
 X('m9','חמישה ולמטה','קופצים קפיצה אחת על המסלול, ומיד שוב מהקצה.',[run(12),land(5,-1)],{sz:-10.5,sprint:1,easier:'m5',hard:1}),
]},
{id:'obs',name:'מכשולים',color:'#b07a45',about:'סולמות, גדרות, לוחות ומוטות',ex:[
 X('o1','חצאי בלוקים','כל לוח גבוה בחצי בלוק. קופצים בקצב.',[run(6),one(0,1,3,'slab'),one(0,1,6),one(0,2,9,'slab'),land(11,2)],{easier:'b8'}),
 X('o2','תופסים סולם','קופצים אל הסולם, ממשיכים ללחוץ קדימה ומטפסים.',[run(8),[-1,0,5,1,5,7,'goal'],[0,1,4,0,5,4,'ladder0']],{sz:-6.5,goalY:6,easier:'b4'}),
 X('o3','ראשי גדר','עמודים גבוהים וצרים. מכוונים למרכז העמוד.',[run(6),one(0,0,2,'fence'),one(0,0,5,'fence'),land(7)],{easier:'b5'}),
 X('o4','דלתות מלכודת','משטחים דקים בגבהים משתנים.',[run(6),one(0,1,3,'trap'),one(0,1,6,'trap'),one(0,2,8,'trap'),land(10,1)],{easier:'o1'}),
 X('o5','סולם באלכסון','הסולם בצד. מסתובבים באוויר ונצמדים אליו.',[run(6),[-4,0,4,-2,4,6,'goal'],[-3,1,3,-3,4,3,'ladder0']],{goalY:5,easier:'o2'}),
 X('o6','מוטות דקים','עמוד דק מאוד, אבל אפשר לעמוד עליו גם מהצד.',[run(6),one(0,0,3,'bar'),one(0,0,6,'bar'),land(8)],{easier:'o3'}),
 X('o7','שורת גדרות','ארבע גדרות ברצף, במרחק שניים.',[run(6),one(0,0,2,'fence'),one(0,0,5,'fence'),one(0,0,8,'fence'),one(0,0,11,'fence'),land(13)],{easier:'o3',hard:1}),
]},
{id:'pre',name:'דיוק ותזמון',color:'#e2544e',about:'אלכסונים, תקרות ושינוי כיוון',ex:[
 X('p1','אלכסון','הנחיתה בצד. מסתובבים ורצים לפינה.',[[-2,0,-5,1,0,0,'base'],[-6,0,3,-4,0,5,'goal']],{start:[1.5,1,-4.5],easier:'b2'}),
 X('p2','פנייה באוויר','קופצים קדימה, ומהבלוק פונים ימינה.',[run(6),[-1,0,3,0,0,4,'step'],[-6,0,2,-4,0,5,'goal']],{easier:'p1'}),
 X('p3','זיגזג','ימינה, שמאלה, ימינה. מסובבים את העכבר באוויר.',[run(6),one(-2,0,3),one(1,0,6),one(-2,0,9),[-1,0,12,1,0,14,'goal']],{easier:'p1'}),
 X('p4','תקרה נמוכה','התקרה עוצרת את הקפיצה, אז קופצים שוב ושוב מהר.',[run(8,0),[0,3,-7,0,3,4,'roof'],[0,0,2,0,0,4,'goal']],{sz:-6.5,easier:'b1'}),
 X('p5','מנהרת ראש','שלושה בורות קטנים מתחת לתקרה.',[run(6,0),[0,3,-5,0,3,9,'roof'],[0,0,2,0,0,3,'step'],[0,0,5,0,0,6,'step'],[0,0,8,0,0,10,'goal']],{easier:'p4'}),
 X('p6','שלושה מתחת לתקרה','התקרה גבוהה בחצי קפיצה. קופצים מוקדם ושטוח.',[run(10),[-1,4,-9,1,4,7,'roof'],land(3)],{sz:-8.5,sprint:1,easier:'p4'}),
 X('p7','אלכסון לבלוק אחד','אותו אלכסון, אבל הנחיתה קטנה.',[[-1,0,-5,1,0,0,'base'],one(-4,0,3,'goal')],{easier:'p1',hard:1}),
]},
{id:'neo',name:'ניאו',color:'#6b7fd7',about:'קפיצות מסביב לקירות',ex:[
 X('n1','הניאו הראשון','קופצים מסביב לקיר וחוזרים אל הבלוק שמאחוריו.',[[0,0,-3,0,0,0,'base'],[0,0,1,0,4,1,'wall'],[-1,0,2,1,0,4,'goal']],{sz:-2.5,easier:'p1'}),
 X('n2','ניאו מימין','הקיר סוגר את צד שמאל. עוברים מימין.',[[0,0,-3,0,0,0,'base'],[0,0,1,3,4,1,'wall'],[-1,0,2,1,0,4,'goal']],{sz:-2.5,easier:'n1'}),
 X('n3','ניאו משמאל','עכשיו מהצד השני. כדאי לשלוט בשני הצדדים.',[[0,0,-3,0,0,0,'base'],[-3,0,1,0,4,1,'wall'],[-1,0,2,1,0,4,'goal']],{sz:-2.5,easier:'n1'}),
 X('n4','ניאו צר','ניאו בלי ריצה, אל בלוק בודד שמאחורי הקיר.',[[0,0,-1,0,0,0,'base'],[0,0,1,0,4,1,'wall'],[0,0,2,0,0,3,'goal']],{sz:-.2,easier:'n1'}),
 X('n5','ניאו אחרי ניאו','שני קירות ברצף. אפשר לעצור באמצע.',[[0,0,-3,0,0,0,'base'],[0,0,1,0,4,1,'wall'],[0,0,2,0,0,4,'step'],[0,0,5,0,4,5,'wall'],[-1,0,6,1,0,8,'goal']],{sz:-2.5,easier:'n4'}),
 X('n6','ניאו כפול','הקיר בעובי שניים. צריך מהירות לפני הסיבוב.',[[0,0,-3,0,0,0,'base'],[0,0,1,0,4,2,'wall'],[-1,0,3,1,0,5,'goal']],{sz:-2.5,easier:'n4',hard:1}),
 X('n7','ניאו משולש','קיר בעובי שלושה. אחת הקפיצות הקשות באקדמיה.',[[0,0,-5,0,0,0,'base'],[0,0,1,0,4,3,'wall'],[-1,0,4,1,0,6,'goal']],{easier:'n6',hard:1}),
]},
{id:'phy',name:'פיזיקה מיוחדת',color:'#55b83f',about:'סליים, דבש וקרח',ex:[
 X('f1','קפיצת סליים','נופלים על הסליים בלי Shift, והוא זורק אותך למעלה. ממשיכים קדימה.',[[-1,6,-4,1,6,0,'base'],[-1,0,2,1,0,5,'slime'],[-1,3,8,1,3,11,'goal']],{start:[.5,7,-3.5],easier:'b4'}),
 X('f2','קיר דבש','נצמדים לקיר הדבש מצד ימין. הוא מאט את הנפילה.',[[-1,5,-6,1,5,0,'base'],[-1,0,1,-1,8,8,'honey'],[-1,0,9,2,0,11,'goal']],{start:[.5,6,-4.5],easier:'b4'}),
 X('f3','זינוק מקרח','על קרח המהירות נבנית לאט. קופצים רק בסוף המסלול.',[run(14,1,'ice'),land(4)],{sz:-12.5,sprint:1,straight:1,easier:'b4'}),
 X('f4','רצפת דבש','הדבש מאט ומנמיך את הקפיצה. קופצים מהקצה.',[run(6),[-1,0,3,1,0,6,'honey'],land(7)],{easier:'b2'}),
 X('f5','סליים כפול','קופצים ממשטח סליים אחד לשני.',[[-1,7,-4,1,7,0,'base'],[-1,0,2,1,0,5,'slime'],[-1,0,9,1,0,13,'slime'],land(15,0)],{start:[.5,8,-3.5],easier:'f1'}),
 X('f6','קרח מנוקד','קופצים בין משטחי קרח בלי להחליק החוצה.',[run(6),[-1,0,3,1,0,5,'ice'],[-1,0,8,1,0,10,'ice'],land(12)],{easier:'f3'}),
 X('f7','קרח וחמישה','מחזיקים רווח כבר על הקרח, והקפיצות צוברות מהירות.',[run(14,1,'ice'),land(5)],{sz:-12.5,sprint:1,easier:'f3',hard:1}),
]},
{id:'combo',name:'קומבו',color:'#12a5a0',about:'מסלולים ארוכים עם שעון ושיאים',ex:[],courses:[
 {id:'c1',name:'סיבוב ראשון',tip:'8 קטעים קלים. מתאים לחימום.',seed:11,n:8,d:[1,2]},
 {id:'c2',name:'המגדל',tip:'מטפסים 10 קטעים עד לראש.',seed:23,n:10,d:[1,3],up:1},
 {id:'c3',name:'רכבת ההרים',tip:'12 קטעים עם סליים, קרח ופניות.',seed:47,n:12,d:[2,3]},
 {id:'c4',name:'מסלול המאסטר',tip:'14 קטעים קשים. מיועד למי שסיים את השאר.',seed:91,n:14,d:[3,4]},
]},
{id:'lab',name:'מעבדת תזמון',color:'#a93c46',about:'טכניקות של טיקים בודדים',ex:[
 X('t1','Jam','לוחצים W ורווח באותו רגע בדיוק, עם ספרינט.',[run(1,0),land(2)],{sz:.2,need:'jam',sprint:1}),
 X('t2','HH','W קודם, ורווח טיק אחד אחריו.',[run(1,0),land(2)],{sz:-.2,need:'hh',sprint:1,easier:'t1'}),
 X('t3','Pessi','רווח קודם, ורק אחר כך W. מתחילים לזוז כבר באוויר.',[run(1,0),land(1)],{sz:.2,need:'pessi',easier:'t1'}),
 X('t4','FMM','קופצים עם W בלי ספרינט, ומפעילים ספרינט באוויר. ואז קופצים שוב מהקצה.',[run(4,0),land(2)],{sz:-2.7,need:'fmm',easier:'t2'}),
 X('t5','45 strafe','באוויר מסובבים את המבט 45 מעלות ולוחצים גם A או D, וממשיכים ישר.',[run(8),land(3)],{sz:-6.5,need:'s45',sprint:1,easier:'b4'}),
]}];
export const EX=ZONES.flatMap((z,zi)=>z.ex.map(e=>({...e,zi})));
/* ---------- short verified links for courses and endless mode: 3x3 platform to 3x3 platform ---------- */
const plat=(x,y,z)=>[x-1,y,z-1,x+1,y,z+1,'goal'];const PAD=[-1,0,-2,1,0,0,'base'];
const G=(id,name,d,to,mid=[],o={})=>({id,name,d,to,blocks:[PAD,...mid,plat(...to)],start:[.5,1,-1.2],...o});
export const LINKS=[
 G('g1','בור של אחד',1,[0,0,3]),G('g2','בור של שניים',1,[0,0,4]),G('gd','שניים ולמטה',1,[0,-1,4]),G('g2u','שניים ולמעלה',2,[0,1,4]),
 G('g3','בור של שלושה',2,[0,0,5]),G('g3d','שלושה ולמטה',2,[0,-1,5]),G('st','אבני דרך',1,[0,0,9],[[0,0,3,0,0,3,'step'],[0,0,6,0,0,6,'step']]),
 G('up','מדרגות',2,[0,3,8],[[0,1,2,0,1,2,'step'],[0,2,4,0,2,4,'step']],{}),G('fe','גדרות',3,[0,0,8],[[0,0,2,0,0,2,'fence'],[0,0,5,0,0,5,'fence']]),
 G('di','אלכסון',2,[-4,0,4]),G('dl','אלכסון שמאלה',2,[4,0,4]),G('zz','זיגזג',3,[0,0,11],[[-2,0,3,-2,0,3,'step'],[1,0,6,1,0,6,'step']]),
 G('la','סולם',2,[0,5,5],[[-1,0,4,1,4,6,'wall'],[0,1,3,0,5,3,'ladder0']]),
 G('sb','לוחות',2,[0,1,9],[[0,1,3,0,1,3,'slab'],[0,1,6,0,1,6,'step']]),G('ba','מוטות',3,[0,0,8],[[0,0,3,0,0,3,'bar'],[0,0,5,0,0,5,'bar']]),
 G('ic','קרח',3,[0,0,14],[[-1,0,2,1,0,8,'ice']]),G('sl','סליים',3,[0,-3,11],[[-1,-6,2,1,-6,6,'slime']]),
 G('ne','ניאו',4,[0,0,6],[[0,0,1,0,0,2,'step'],[0,0,3,0,4,3,'wall']]),G('ce','תקרה',3,[0,0,7],[[0,0,2,0,0,4,'step'],[-1,3,0,1,3,6,'roof']]),
 G('g4','ארבעה ולמטה',4,[0,-1,6]),G('g3u','שלושה ולמעלה',4,[0,1,5]),G('hw','קיר דבש',3,[0,-5,11],[[-1,-5,1,-1,3,8,'honey']]),
];
/* ---------- placement ---------- */
const R4=[[1,0],[0,1],[-1,0],[0,-1]]; // cos, sin of rot*90
export function place(l,ox,oy,oz,rot){const[c,s]=R4[rot];
  const P=(x,z)=>[ox+x*c-z*s,oz+x*s+z*c],I=(x,z)=>{const a=x-ox,b=z-oz;return[a*c+b*s,b*c-a*s]};
  // block (0,0) of local space maps to the unit cell between the turned corners
  const box=b=>{const[a,d]=P(b[0],b[2]),[e,f]=P(b[3]+1,b[5]+1);let t=b[6];if(t.startsWith('ladder'))t='ladder'+(+t[6]+rot)%4;
    return[Math.min(a,e),b[1]+oy,Math.min(d,f),Math.max(a,e)-1,b[4]+oy,Math.max(d,f)-1,t]};
  const[sx,sz]=P(l.start[0],l.start[2]);
  return{l,rot,yaw:rot*90,box,blocks:l.blocks.map(box),start:[sx,l.start[1]+oy,sz],oy,P,local:(x,z)=>I(x,z)}}
export function goalTest(l){const g=l.blocks.filter(b=>b[6]==='goal'),y=l.goalY??g[0][4]+1;
  return(p,x,z,oy=0)=>p.ground&&Math.abs(p.y-oy-y)<.01&&g.some(b=>x+.3>b[0]&&x-.3<b[3]+1&&z+.3>b[2]&&z-.3<b[5]+1)}
export const lowY=l=>Math.min(...l.blocks.map(b=>b[1]));
/* ---------- timing techniques, read from the tick log of one attempt ---------- */
export function technique(log){const w=log.findIndex(k=>k.w),j=log.findIndex(k=>k.J);if(j<0)return{};
  const s=log.findIndex(k=>k.s),first=w<0?null:j-w;
  let diag=0;for(let i=log.map(k=>k.J).lastIndexOf(true)+1;i<log.length;i++)if(!log[i].g&&log[i].w&&log[i].a&&Math.abs(Math.abs(log[i].dy)-45)<14)diag++;
  return{offset:first,jam:first===0,hh:first===1,pessi:first!==null&&first<0,fmm:first===0&&s>j&&!log[s].g,s45:diag>=4,sprintAt:s<0?null:s-j,diag}}
export const needText={jam:t=>t.offset===null?'':t.offset>0?`W הקדים את הרווח ב-${t.offset} טיקים. צריך יחד.`:`הרווח הקדים את W ב-${-t.offset} טיקים. צריך יחד.`,
  hh:t=>t.offset===0?'לחצת יחד. צריך W, ואז רווח טיק אחד אחריו.':t.offset>1?`הרווח הגיע ${t.offset} טיקים אחרי W. צריך טיק אחד.`:'הרווח הקדים את W. צריך להפך.',
  pessi:()=>'צריך לקפוץ לפני שלוחצים W.',fmm:t=>t.offset!==0?'מתחילים ב-W ורווח יחד, בלי ספרינט.':'הספרינט צריך להתחיל רק באוויר, אחרי הקפיצה.',
  s45:()=>'באוויר צריך להחזיק W עם A או D, ולהסתובב 45 מעלות לצד השני.'};
// does the recorded solution work at this exact place in the world?
export function replay(w,q,d){const p=new Player(...q.start,q.yaw);for(const k of d.seq){p.tick(w,{f:k[0],s:k[1],jump:!!k[2],yaw:k[3]+q.yaw,sprint:!!k[4],sneak:false});if(p.y<q.kill)return false}
  const[x,z]=q.local(p.x,p.z);return q.done(p,x,z,q.oy)}
/* ---------- chains of links ---------- */
export const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
export class Chain{
  constructor(w,x,y,z,rot,seed,opt={}){Object.assign(this,{w,x,y,z,rot,r:rng(seed),segs:[],opt,last:''})}
  // cells a link needs, with head room, so that paths never cross each other
  add(dmin,dmax){for(let t=0;t<240;t++){const wide=t>120;
    const pool=LINKS.filter(l=>l.d>=(wide?1:dmin)&&l.d<=dmax&&l.id!==this.last);let l=pool[Math.floor(this.r()*pool.length)];
    if(this.opt.up&&this.r()<.6){const u=pool.filter(k=>k.to[1]>0);if(u.length)l=u[Math.floor(this.r()*u.length)]}
    let rot=this.rot;if(this.segs.length&&this.r()<.55)rot=(rot+(this.r()<.5?1:3))%4;
    // the current platform's centre block is local (0,-1)
    const[c,s]=R4[rot],ox=this.x+.5-(.5*c+.5*s),oz=this.z+.5-(.5*s-.5*c),q=place(l,ox,this.y,oz,rot);
    const[ex,ez]=q.P(l.to[0]+.5,l.to[2]+.5),nx=Math.floor(ex),nz=Math.floor(ez),ny=this.y+l.to[1];
    const b=this.opt.box;if(b&&(nx<b[0]||nx>b[2]||nz<b[1]||nz>b[3]||ny<b[4]||ny>b[5]))continue;
    const body=q.blocks.slice(1);let ok=true;
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const k of body){for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],k[i]);hi[i]=Math.max(hi[i],k[i+3])}}
    for(let x=lo[0]-1;x<=hi[0]+1&&ok;x++)for(let z=lo[2]-1;z<=hi[2]+1&&ok;z++)for(let y=lo[1]-1;y<=hi[1]+5;y++)
      if(this.w.get(x,y,z)&&!(Math.abs(x-this.x)<=1&&Math.abs(z-this.z)<=1&&y===this.y)){ok=false;break}
    if(!ok)continue;
    body.forEach(k=>this.w.fill(k));const seg={...q,l,kill:this.y+lowY(l)-3,body,done:goalTest(l),from:[this.x,this.y,this.z]};
    if(this.opt.demos&&!replay(this.w,seg,this.opt.demos[l.id])){ // something nearby is in the way: take it back
      for(const k of body)for(let x=k[0];x<=k[3];x++)for(let y=k[1];y<=k[4];y++)for(let z=k[2];z<=k[5];z++)this.w.del(x,y,z);continue}
    this.segs.push(seg);this.x=nx;this.y=ny;this.z=nz;this.rot=rot;this.last=l.id;return seg}
   return null}
}
/* ---------- world plan ---------- */
export const HUB={r:12},SIDE=66;
export function buildWorld(demos){
  const w=new World,F=(...b)=>w.fill(b),ex={},pads=[],courses=[],gates=[];
  // hub plaza
  for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){const d=Math.hypot(x,z);if(d<12.6)w.set(x,0,z,d>11.4?'edge':(Math.abs(x)<2||Math.abs(z)<2)?'path':((x+z)&1)?'plaza':'plaza2')}
  F(-2,1,-2,2,4,2,'solid'); // body of the monument; the gates' pillars below are solid too
  for(let rot=0;rot<4;rot++){const[c,s]=R4[rot],P=(x,z)=>[x*c-z*s,x*s+z*c];
    const fill=(x0,y0,z0,x1,y1,z1,t)=>{const[a,b]=P(x0,z0),[d,e]=P(x1,z1);F(Math.min(a,d),y0,Math.min(b,e),Math.max(a,d),y1,Math.max(b,e),t)};
    fill(-1,0,12,1,0,SIDE-6,'path');                       // bridge
    fill(-SIDE-1,0,SIDE-5,SIDE+1,0,SIDE-1,'plaza');        // promenade
    fill(-SIDE-1,0,SIDE-5,SIDE+1,0,SIDE-5,'edge');
    for(const half of[0,1]){const zi=rot*2+half,z=ZONES[zi],items=z.ex.length?z.ex:[...z.courses,{id:'endless'}],wd=items.map(e=>e.blocks?[Math.min(...e.blocks.map(b=>b[0])),Math.max(...e.blocks.map(b=>b[3]))]:[-1,1]);let cur=6;
      const gx=half?-6:6,[gwx,gwz]=P(gx,SIDE-3);gates.push({zi,x:gwx,z:gwz,rot});for(const d of[-2,2])fill(gx+d,1,SIDE-3,gx+d,4,SIDE-3,'solid');
      items.forEach((e,i)=>{ // from the bridge outwards
        const[a,b]=wd[i],lx=half?-(cur+b):cur-a;cur+=b-a+(z.ex.length?4:9);if(cur>SIDE+3)throw Error('zone too wide '+z.id);
        const[px,pz]=P(lx,SIDE-1);w.set(px,0,pz,'pad');
        const pad={x:px,z:pz,id:e.id,zi,rot};pads.push(pad);
        if(z.ex.length){const len=-Math.min(...e.blocks.map(b=>b[2])),floor=e.blocks[0][1];
          // centre block of the lane sits on column lx; the run-up begins 4 blocks behind the pad
          const[ox0,oz0]=P(lx+.5-.5,SIDE+3+len),ox=rot===0?ox0:rot===1?ox0+1:rot===2?ox0+1:ox0,oz=rot===0?oz0:rot===1?oz0:rot===2?oz0+1:oz0+1;
          const q=place(e,ox,-floor,oz,rot);q.blocks.forEach(b=>w.fill(b));
          ex[e.id]={...q,...{id:e.id,name:e.name,tip:e.tip,need:e.need,sprint:e.sprint,straight:e.straight,easier:e.easier,hard:e.hard},l:e,zi,kill:-floor+lowY(e)-2,done:goalTest(e),pad}}
      })}}
  ZONES[6].courses.forEach((c,i)=>{const p=pads.find(p=>p.id===c.id),y=c.up?4:26+i*4,cx=170+i*0,ch=new Chain(w,0,0,0,p.rot,c.seed,{up:c.up});
    // each course has its own quarter of sky, west of the combo zone
    const bx=[[-190,-60],[-190,0],[-190,60],[-250,0]][i];ch.x=bx[0];ch.z=bx[1];ch.y=y;ch.rot=(i*1)%4;ch.opt.demos=demos;ch.opt.box=[bx[0]-34,bx[1]-28,bx[0]+34,bx[1]+28,y-14,y+50];
    w.fill([ch.x-1,y,ch.z-1,ch.x+1,y,ch.z+1,'base']);
    for(let k=0;k<c.n;k++)if(!ch.add(c.d[0],c.d[1]))break;
    courses.push({...c,segs:ch.segs,start:[bx[0]+.5,y+1,bx[1]+.5],yaw:ch.segs[0].yaw,pad:p,zi:6})});
  return{w,ex,pads,courses,gates}}
/* ---------- replay helpers used by the tools and tests ---------- */
export function localWorld(l){const w=new World;l.blocks.forEach(b=>w.fill(b));return w}
export{Player};
