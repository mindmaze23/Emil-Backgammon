// Java Edition player movement, 20 ticks/second. MC coordinates: +x east, +y up, +z south, yaw 0 = +z.
const S3=3/16;
export const SHAPE={
  fence:[[.375,0,.375,.625,1.5,.625]], honey:[[1/16,0,1/16,15/16,15/16,15/16]],
  // ladderN hangs on the block in direction N: 0 +z, 1 -x, 2 -z, 3 +x
  ladder0:[[0,0,1-S3,1,1,1]],ladder1:[[0,0,0,S3,1,1]],ladder2:[[0,0,0,1,1,S3]],ladder3:[[1-S3,0,0,1,1,1]],
  slab:[[0,0,0,1,.5,1]], trap:[[0,0,0,1,S3,1]], bar:[[7/16,0,7/16,9/16,1,9/16]],
};
const FULL=[[0,0,0,1,1,1]];
export const shapeOf=t=>SHAPE[t]||FULL;
export const isFull=t=>!!t&&!SHAPE[t]&&t!=='solid';
export const DRAW={...SHAPE,fence:[[.375,0,.375,.625,1,.625]]};
const SLIP={ice:.98,slime:.8};
export const key=(x,y,z)=>((x+2048)*4096+(z+2048))*512+y+128;
const unkey=k=>{const y=k%512-128,q=Math.floor(k/512);return[Math.floor(q/4096)-2048,y,q%4096-2048]};
export class World{
  constructor(){this.m=new Map()}
  set(x,y,z,t){this.m.set(key(x,y,z),t)}
  del(x,y,z){this.m.delete(key(x,y,z))}
  each(f){for(const[k,t]of this.m)f(...unkey(k),t)}
  get(x,y,z){return this.m.get(key(x,y,z))}
  fill([x0,y0,z0,x1,y1,z1,t]){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)this.set(x,y,z,t)}
  boxes(a){const r=[];
    for(let x=Math.floor(a[0]);x<=Math.floor(a[3]);x++)for(let y=Math.floor(a[1])-1;y<=Math.floor(a[4]);y++)for(let z=Math.floor(a[2]);z<=Math.floor(a[5]);z++){
      const t=this.get(x,y,z);if(!t)continue;
      for(const s of shapeOf(t))r.push([x+s[0],y+s[1],z+s[2],x+s[3],y+s[4],z+s[5]]);}
    return r}
}
const E=1e-7,W=.3;
const hit=(a,b)=>a[0]<b[3]-E&&a[3]>b[0]+E&&a[1]<b[4]-E&&a[4]>b[1]+E&&a[2]<b[5]-E&&a[5]>b[2]+E;
const mv=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z,a[3]+x,a[4]+y,a[5]+z];
const ext=(a,x,y,z)=>[a[0]+Math.min(x,0),a[1]+Math.min(y,0),a[2]+Math.min(z,0),a[3]+Math.max(x,0),a[4]+Math.max(y,0),a[5]+Math.max(z,0)];
function clip(a,bs,ax,d){
  if(Math.abs(d)<E)return 0;const p=(ax+1)%3,q=(ax+2)%3;
  for(const b of bs){
    if(a[p]>=b[p+3]-E||a[p+3]<=b[p]+E||a[q]>=b[q+3]-E||a[q+3]<=b[q]+E)continue;
    if(d>0&&b[ax]>=a[ax+3]-E)d=Math.min(d,b[ax]-a[ax+3]);
    else if(d<0&&b[ax+3]<=a[ax]+E)d=Math.max(d,b[ax+3]-a[ax]);
  }return d}
function collide(a,bs,v){
  const o=[0,0,0];let c=a;
  for(const ax of Math.abs(v[0])<Math.abs(v[2])?[1,2,0]:[1,0,2]){const d=clip(c,bs,ax,v[ax]);o[ax]=d;c=mv(c,ax==0?d:0,ax==1?d:0,ax==2?d:0)}
  return o}
export class Player{
  constructor(x,y,z,yaw=0){Object.assign(this,{x,y,z,yaw,vx:0,vy:0,vz:0,ground:true,sprint:false,sneak:false,h:1.8,jd:0,hc:false,minor:false,tap:0,pf:false,jumped:false,ix:0,iz:0,bounced:false,sliding:false})}
  clone(){return Object.assign(Object.create(Player.prototype),this)}
  bb(h=this.h){return[this.x-W,this.y,this.z-W,this.x+W,this.y+h,this.z+W]}
  free(w,a){return!w.boxes(a).some(b=>hit(a,b))}
  // block that carries the player (1.20+): when hanging over an edge it is the nearest block that still supports him
  below(w,d){const y=Math.floor(this.y-d);let b=null,m=1e9;
    if(this.ground){const a=this.bb();for(let x=Math.floor(a[0]);x<=Math.floor(a[3]);x++)for(let z=Math.floor(a[2]);z<=Math.floor(a[5]);z++)for(const yy of[Math.floor(this.y-1e-6),Math.floor(this.y-1e-6)-1]){
      const t=w.get(x,yy,z);if(!t||!shapeOf(t).some(s=>Math.abs(yy+s[4]-this.y)<1e-4&&a[0]<x+s[3]-E&&a[3]>x+s[0]+E&&a[2]<z+s[5]-E&&a[5]>z+s[2]+E))continue;
      const q=(x+.5-this.x)**2+(yy+.5-this.y)**2+(z+.5-this.z)**2;if(q<m){m=q;b=[x,z]}}}
    return b?w.get(b[0],y,b[1]):w.get(Math.floor(this.x),y,Math.floor(this.z))}
  climb(w){const t=w.get(Math.floor(this.x),Math.floor(this.y),Math.floor(this.z));return!!t&&t.startsWith('ladder')}
  // i: {f,s,jump,sprint,sneak,yaw}  f: +1 forward, s: +1 left
  tick(w,i){
    this.yaw=i.yaw;this.jumped=this.bounced=this.sliding=false;
    // pose
    let sneak=i.sneak;if(!sneak&&this.h<1.8&&!this.free(w,this.bb(1.8)))sneak=true;
    this.sneak=sneak;this.h=sneak?1.5:1.8;
    // sprint rules
    const fw=i.f>0;if(this.tap>0)this.tap--;
    if(fw&&!sneak&&!this.sprint){
      if(i.sprint)this.sprint=true;
      else if(!this.pf){if(this.tap>0){this.sprint=true;this.tap=0}else this.tap=7}
    }
    if(this.sprint&&(!fw||(this.hc&&!this.minor)))this.sprint=false;
    this.pf=fw;
    for(const k of['vx','vy','vz'])if(Math.abs(this[k])<.003)this[k]=0;
    // jump
    if(this.jd>0)this.jd--;
    const r=this.yaw*Math.PI/180,sn=Math.sin(r),cs=Math.cos(r);
    if(i.jump){
      if(this.ground&&this.jd===0){
        const on=w.get(Math.floor(this.x),Math.floor(this.y),Math.floor(this.z))||this.below(w,.500001);
        this.vy=Math.max(this.vy,.42*(on==='honey'?.5:1)); // since 1.21.2 a jump no longer cancels a slime bounce
        this.jumped=true;
        if(this.sprint){this.vx-=sn*.2;this.vz+=cs*.2}
        this.jd=10}
    }else this.jd=0;
    // input acceleration
    let st=i.s*.98,f=i.f*.98;if(sneak){st*=.3;f*=.3}
    this.ix=st*cs-f*sn;this.iz=f*cs+st*sn;
    const under=this.below(w,.500001);
    const slip=SLIP[under]||.6,fr=this.ground?slip*.91:.91;
    const sp=this.ground?(this.sprint?.13:.1)*(.21600002/(slip*slip*slip)):(this.sprint?.026:.02);
    const L=st*st+f*f;if(L>1e-7){const k=sp/(L>1?Math.sqrt(L):1);st*=k;f*=k;this.vx+=st*cs-f*sn;this.vz+=f*cs+st*sn}
    if(this.climb(w)){this.vx=Math.max(-.15,Math.min(.15,this.vx));this.vz=Math.max(-.15,Math.min(.15,this.vz));this.vy=Math.max(this.vy,-.15);if(this.vy<0&&sneak)this.vy=0}
    this.move(w,sneak);
    if((this.hc||i.jump)&&this.climb(w))this.vy=.2;
    this.vy=(this.vy-.08)*.98;this.vx*=fr;this.vz*=fr;
  }
  move(w,sneak){
    let{vx:dx,vy:dy,vz:dz}=this;const a=this.bb();
    if(sneak&&this.ground&&dy<=0){ // edge guard
      const air=(x,z)=>this.free(w,[a[0]+x,a[1]-.6,a[2]+z,a[3]+x,a[1],a[5]+z]);
      const st=v=>Math.abs(v)<=.05?0:v-Math.sign(v)*.05;
      while(dx&&air(dx,0))dx=st(dx);while(dz&&air(0,dz))dz=st(dz);
      while(dx&&dz&&air(dx,dz)){dx=st(dx);dz=st(dz)}
      this.vx=dx;this.vz=dz}
    const v=[dx,dy,dz];let bs=w.boxes(ext(a,dx,dy,dz)),o=collide(a,bs,v);
    const ch=Math.abs(o[0]-dx)>1e-9||Math.abs(o[2]-dz)>1e-9,down=dy<0&&Math.abs(o[1]-dy)>1e-9;
    if(ch&&(this.ground||down)){ // step up to 0.6
      const base=down?mv(a,0,o[1],0):a;bs=w.boxes(ext(base,dx,.6,dz));
      const up=clip(base,bs,1,.6),b=mv(base,0,up,0),h=collide(b,bs,[dx,0,dz]);
      if(h[0]**2+h[2]**2>o[0]**2+o[2]**2+1e-12){const c=mv(b,h[0],0,h[2]),dn=clip(c,bs,1,-up);o=[h[0],(down?o[1]:0)+up+dn,h[2]]}
    }
    this.x+=o[0];this.y+=o[1];this.z+=o[2];
    const cx=Math.abs(o[0]-dx)>1e-5,cz=Math.abs(o[2]-dz)>1e-5;
    this.hc=cx||cz;this.minor=false;
    if(this.hc){const l1=Math.hypot(this.ix,this.iz),l2=Math.hypot(o[0],o[2]);if(l1>1e-3&&l2>1e-3)this.minor=Math.acos(Math.max(-1,Math.min(1,(this.ix*o[0]+this.iz*o[2])/l1/l2)))<.13962634}
    this.ground=dy<0&&Math.abs(o[1]-dy)>1e-9;const cy=Math.abs(o[1]-dy)>1e-9;
    if(cx)this.vx=0;if(cz)this.vz=0;
    const on=this.ground&&this.below(w,.2);
    if(cy){if(on==='slime'&&!sneak){this.vy=-this.vy;this.bounced=this.vy>.1}else this.vy=0}
    if(on==='slime'&&!sneak&&Math.abs(this.vy)<.1){const k=.4+Math.abs(this.vy)*.2;this.vx*=k;this.vz*=k}
    // honey: slide on its sides, slow on top
    const q=this.bb();
    if(!this.ground&&this.vy<-.08)for(let x=Math.floor(q[0]);x<=Math.floor(q[3]);x++)for(let z=Math.floor(q[2]);z<=Math.floor(q[5]);z++)for(let y=Math.floor(q[1]);y<=Math.floor(q[4]);y++){
      if(w.get(x,y,z)!=='honey'||this.sliding||this.y>y+.9375-E)continue;
      const m=.4375+W;if(Math.abs(x+.5-this.x)+E>m||Math.abs(z+.5-this.z)+E>m){
        if(this.vy<-.13){const k=-.05/this.vy;this.vx*=k;this.vz*=k}this.vy=-.05;this.sliding=true}}
    if((w.get(Math.floor(this.x),Math.floor(this.y),Math.floor(this.z))||this.below(w,.500001))==='honey'){this.vx*=.4;this.vz*=.4}
  }
}
