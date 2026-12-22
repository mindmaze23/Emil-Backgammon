const R=require;
const {Vec3}=R('vec3'),v='1.20.4',md=R('minecraft-data')(v),B=R('prismarine-block')(v),{Physics,PlayerState}=R('prismarine-physics');
(async()=>{const{World,Player}=await import('../src/engine.js');
let worst=0,n=0;const rnd=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})();
for(let c=0;c<60;c++){const w=new World;w.fill([-30,0,-30,30,0,30,c%3?'base':'ice']);for(let i=0;i<260;i++)w.set(Math.floor(rnd()*30-15),1+(rnd()<.25?2:0),Math.floor(rnd()*30-15),'base');
 for(const x of[-1,0,1])for(const z of[-1,0,1])for(const y of[1,2,3])w.m.delete([x,y,z].join());
 const pw={getBlock(p){const x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z),t=w.get(x,y,z);const b=B.fromStateId(md.blocksByName[t?(t=='ice'?'packed_ice':'stone'):'air'].defaultState,0);b.position=new Vec3(x,y,z);return b}};
 const ph=Physics(md,pw),a=new Player(.5,1,.5),e={entity:{position:new Vec3(.5,1,.5),velocity:new Vec3(0,0,0),onGround:true,yaw:Math.PI,pitch:0,effects:{},attributes:{}},inventory:{slots:[]},jumpTicks:0,jumpQueued:false,version:v,fireworkRocketDuration:0};
 let yaw=0,cur={f:1,s:0,jump:false};
 for(let t=0;t<100;t++){if(rnd()<.15)cur={f:rnd()<.8?1:0,s:[0,0,1,-1][rnd()*4|0],jump:rnd()<.5};yaw+=rnd()*20-10;
  a.tick(w,{...cur,sprint:true,sneak:false,yaw});
  const s=new PlayerState(e,{forward:cur.f>0,back:false,left:cur.s>0,right:cur.s<0,jump:cur.jump,sprint:a.sprint,sneak:false});s.yaw=Math.PI-yaw*Math.PI/180;ph.simulatePlayer(s,pw).apply(e);
  const d=Math.hypot(a.x-e.entity.position.x,a.y-e.entity.position.y,a.z-e.entity.position.z);n++;
  if(d>worst){worst=d;}if(d>.01){console.log('diverge case',c,'tick',t,d.toFixed(4),'ice',!(c%3),'step/hc',a.hc,cur);break}}}
console.log('ticks',n,'worst',worst)})()
