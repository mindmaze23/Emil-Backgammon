// Everything that is drawn: blocks with soft corner shading, Blender models, signs, sky.
import*as T from'three';import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';
import GLB from'./models.glb';import{DRAW,isFull,shapeOf}from'./engine.js';import{ZONES}from'./academy.js';
export{T};
export const rend=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
export const scene=new T.Scene,cam=new T.PerspectiveCamera(70,1,.05,900);cam.rotation.order='YXZ';scene.fog=new T.Fog(0xcfeaf5,80,420);
export const sky=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);
 l.addColorStop(0,'#1573c9');l.addColorStop(.42,'#5bb8ee');l.addColorStop(.52,'#cfeaf5');l.addColorStop(.6,'#ffe9b8');l.addColorStop(1,'#f6c98a');g.fillStyle=l;g.fillRect(0,0,4,256);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.SphereGeometry(800,24,24),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-1;scene.add(m);return m})();
let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const shade=(h,k)=>'#'+new T.Color(h).multiplyScalar(k).getHexString();
const COL={base:'#9aa7bb',goal:'#ff7a2b',step:'#ffd02e',wall:'#4d5b78',roof:'#a93c46',ice:'#a6e4f7',slime:'#74cf57',honey:'#f0a01e',fence:'#b07a45',ladder:'#9a6636',slab:'#ffd02e',trap:'#c08a52',bar:'#7f8b9e',
 plaza:'#e9dcc0',plaza2:'#dccba8',path:'#f3e8cf',edge:'#24385c',pad:'#12a5a0'};
function tex(t){const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d'),h=COL[t],R=(a,b,w,e,k)=>{g.fillStyle=typeof k==='number'?shade(h,k):k;g.fillRect(a,b,w,e)};
  for(let x=0;x<16;x++)for(let y=0;y<16;y++)R(x,y,1,1,.95+rnd()*.08);
  if(t==='ladder'){g.clearRect(0,0,16,16);for(const y of[1,5,9,13])R(1,y,14,2,1);R(2,0,2,16,.7);R(12,0,2,16,.7)}
  else{const s=/plaza|path/.test(t);R(0,0,16,1,s?1.06:1.2);R(0,0,1,16,s?1.06:1.2);R(0,15,16,1,s?.86:.66);R(15,0,1,16,s?.86:.66);
   if(t==='goal')for(let i=0;i<5;i++){R(3+i,8-i,2,2,'#fff3d6');R(11-i,8-i,2,2,'#fff3d6')}
   if(t==='step'||t==='slab'){R(5,5,6,6,.82);R(6,6,4,4,1.12)}
   if(t==='ice')for(let i=0;i<6;i++){R(3+i,9-i,1,1,'#e9fbff');R(8+i,13-i,1,1,'#e9fbff')}
   if(t==='slime'||t==='honey'){R(4,4,8,8,.78);R(5,5,3,2,1.2)}
   if(t==='wall'||t==='roof'||t==='edge'){R(1,7,14,1,.75);R(7,1,1,6,.75);R(4,8,1,7,.75);R(11,8,1,7,.75)}
   if(t==='pad'){R(2,2,12,12,'#fff3d6');R(3,3,10,10,1);R(6,5,2,6,'#fff3d6');R(8,6,1,4,'#fff3d6');R(9,7,1,2,'#fff3d6')}
   if(t==='trap'){R(3,3,4,4,.7);R(9,3,4,4,.7);R(3,9,4,4,.7);R(9,9,4,4,.7)}}
  const x=new T.CanvasTexture(c);x.magFilter=T.NearestFilter;x.minFilter=T.NearestMipmapLinearFilter;x.anisotropy=8;x.colorSpace=T.SRGBColorSpace;x.wrapS=x.wrapT=T.RepeatWrapping;return x}
const MAT={};const matOf=t=>{const k=t.startsWith('ladder')?'ladder':t;return MAT[k]??=new T.MeshBasicMaterial({map:tex(k),vertexColors:true,...(k==='ladder'?{alphaTest:.5,side:T.DoubleSide}:{})})};
const FACES=[[0,1,.7],[0,-1,.62],[1,1,1],[1,-1,.5],[2,1,.86],[2,-1,.78]],AO=[.52,.7,.86,1];
// cells: [[x,y,z,type]] ; w is the world used to hide touching faces and to shade corners
export function meshCells(cells,w){const by={},g=new T.Group;
  for(const[x,y,z,t]of cells){if(t==='solid')continue;const B=by[t.startsWith('ladder')?'ladder':t]??={t,P:[],U:[],C:[],I:[]},full=isFull(t),c0=[x,y,z];
    for(const s of DRAW[t]||shapeOf(t)){const b=[x+s[0],y+s[1],z+s[2],x+s[3],y+s[4],z+s[5]];
      for(const[a,d,k]of FACES){const nb=[...c0];nb[a]+=d;if(full&&isFull(w.get(...nb)))continue;
        const p=(a+1)%3,q=(a+2)%3,n=B.P.length/3,ao=[];
        for(const[u,v]of[[0,0],[1,0],[1,1],[0,1]]){const o=[];o[a]=d>0?b[a+3]:b[a];o[p]=u?b[p+3]:b[p];o[q]=v?b[q+3]:b[q];B.P.push(...o);B.U.push(...(a===0?[o[2],o[1]]:a===1?[o[0],o[2]]:[o[0],o[1]]));
          let l=3;if(full){const m=(e,f)=>{const r=[...nb];r[p]+=e;r[q]+=f;return isFull(w.get(...r))?1:0},e=u?1:-1,f=v?1:-1,s1=m(e,0),s2=m(0,f);l=s1&&s2?0:3-s1-s2-m(e,f)}ao.push(l);const c=k*AO[l];B.C.push(c,c,c)}
        const fl=ao[0]+ao[2]<ao[1]+ao[3],T1=fl?[1,2,3,1,3,0]:[0,1,2,0,2,3];for(let i=0;i<6;i+=3)d>0?B.I.push(n+T1[i],n+T1[i+1],n+T1[i+2]):B.I.push(n+T1[i],n+T1[i+2],n+T1[i+1])}}}
  for(const k in by){const B=by[k],e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(B.P,3));e.setAttribute('uv',new T.Float32BufferAttribute(B.U,2));e.setAttribute('color',new T.Float32BufferAttribute(B.C,3));e.setIndex(B.I);g.add(new T.Mesh(e,matOf(B.t)))}
  return g}
export const freeMesh=g=>{scene.remove(g);g.traverse(o=>o.geometry?.dispose())};
export function worldMesh(w){const ch={};w.each((x,y,z,t)=>(ch[Math.floor(x/32)+','+Math.floor(z/32)]??=[]).push([x,y,z,t]));for(const k in ch)scene.add(meshCells(ch[k],w))}
/* ---------- signs ---------- */
export function sign(text,color,stars=0){const c=document.createElement('canvas');c.width=512;c.height=150;const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.material.map.colorSpace=T.SRGBColorSpace;s.scale.set(3.4,1,1);
  s.redraw=(n)=>{const g=c.getContext('2d');g.clearRect(0,0,512,150);g.fillStyle='#10233f';g.beginPath();g.roundRect(4,4,504,122,18);g.fill();g.fillStyle=color;g.fillRect(24,108,464,8);
    g.direction='rtl';g.textAlign='center';g.textBaseline='middle';let f=52;do{g.font=`700 ${f}px Rubik,Arial`;f-=3}while(g.measureText(text).width>470&&f>20);g.fillStyle='#fff';g.fillText(text,256,n<0?58:44);
    if(n>=0)for(let i=0;i<3;i++){g.fillStyle=i<n?'#ffd02e':'#3b5075';star(g,206+i*50,86,16)}s.material.map.needsUpdate=true};s.redraw(stars);return s}
function star(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.fill()}
/* ---------- models ---------- */
const vm=new T.MeshBasicMaterial({vertexColors:true}),gm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.5,depthWrite:false});
export const models=await_();
function await_(){const b=atob(GLB),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  return new Promise((ok,no)=>new GLTFLoader().parse(u.buffer,'',g=>{const m={};for(const c of g.scene.children)m[c.name]=c;g.scene.traverse(o=>{if(o.isMesh)o.material=vm});ok(m)},no))}
export const LOOKS=[['#ff7a2b','#f6cf52'],['#2f7fe0','#6b4128'],['#3fae49','#2a2320'],['#d93a4a','#b5562a'],['#12a5a0','#8a5a35'],['#e667a8','#3a2a22'],['#8a5bd6','#d9b26a'],['#ffd02e','#4a3022']]; // hoodie, hair
// other looks: repaint the orange and blond corners of the model and keep their baked shading
function repaint(g,i){const[h,r]=LOOKS[i].map(c=>new T.Color(c)),O=new T.Color(LOOKS[0][0]),B=new T.Color(LOOKS[0][1]);
  g.traverse(o=>{if(!o.isMesh)return;o.geometry=o.geometry.clone();const src=o.geometry.attributes.color,c=new Float32Array(src.count*3);
    for(let k=0;k<src.count;k++){let x=src.getX(k),y=src.getY(k),z=src.getZ(k);const gr=y/(x+1e-6),br=z/(x+1e-6);
      if(gr<.33&&br<.1){const l=x/O.r;x=h.r*l;y=h.g*l;z=h.b*l}else if(gr>.44&&gr<.8&&br<.24){const l=x/B.r;x=r.r*l;y=r.g*l;z=r.b*l}c.set([x,y,z],k*3)}
    o.geometry.setAttribute('color',new T.BufferAttribute(c,3))})}
export function dropHero(h){scene.remove(h.g);h.g.traverse(o=>{if(o.isMesh&&h.own)o.geometry.dispose()})}
export function dropSign(s){scene.remove(s);s.material.map.dispose();s.material.dispose()}
export function hero(m,ghost,look=0){const g=m.hero.clone(true);if(look)repaint(g,look);if(ghost)g.traverse(o=>{if(o.isMesh)o.material=gm});const f=n=>g.getObjectByName(n);scene.add(g);g.rotation.order='YXZ';return{g,own:!!look,head:f('head'),body:f('body'),la:f('armL'),ra:f('armR'),ll:f('legL'),rl:f('legR')}}
export function scenery(m,gates,side){const put=(n,x,y,z,s=1,ry=0)=>{const o=m[n].clone(true);o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.y=ry;scene.add(o);return o};
  put('monument',.5,1,.5);
  for(const g of gates)put('gate'+g.zi,g.x+.5,1,g.z+.5,.72,g.rot*-Math.PI/2+Math.PI);
  const K=['isleA','isleB','isleC'];let n=0;
  for(let i=0;i<400&&n<58;i++){const a=rnd()*6.283,d=20+rnd()*rnd()*230,x=Math.cos(a)*d,z=Math.sin(a)*d;const near=Math.max(Math.abs(x),Math.abs(z))<side+45;if(x<-130&&Math.abs(z)<110)continue;
    put(K[Math.floor(rnd()*3)],x,near?-20-rnd()*16:-24+rnd()*34,z,.8+rnd()*.8,Math.floor(rnd()*4)*Math.PI/2);n++}
  const B=[];for(const[x,y,z,s]of[[36,16,30,1.1],[-40,24,-34,1.3],[120,30,-60,1.6],[-34,20,44,.9],[70,34,120,1.8]])B.push(Object.assign(put('balloon',x,y,z,s),{y0:y}));
  const cg=new T.BoxGeometry(1,1,1),cm=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.86}),im=new T.InstancedMesh(cg,cm,120),M=new T.Matrix4;
  for(let i=0;i<60;i++){const x=-330+rnd()*660,z=-330+rnd()*660,y=66+rnd()*50,w=16+rnd()*26,d=10+rnd()*16;im.setMatrixAt(i*2,M.compose(new T.Vector3(x,y,z),new T.Quaternion,new T.Vector3(w,2.6,d)));im.renderOrder=-.5;im.setMatrixAt(i*2+1,M.compose(new T.Vector3(x+3,y+2.4,z),new T.Quaternion,new T.Vector3(w*.6,2.4,d*.6)))}scene.add(im);
  return t=>{B.forEach((b,i)=>{b.position.y=b.y0+Math.sin(t/2600+i*2)*1.4});im.position.x=(t/900)%60}}
export const blob=new T.Mesh(new T.CircleGeometry(.36,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));blob.rotation.x=-Math.PI/2;scene.add(blob);
export const beacon=(()=>{const m=new T.Mesh(new T.CylinderGeometry(.55,.55,40,16,1,true),new T.MeshBasicMaterial({color:'#ffd02e',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false,fog:false}));m.visible=false;scene.add(m);return m})();
