// The realistic picture of the "Cheers" game: a 3D goldfish in a glass of water that fills the screen.
// Pass 1 draws the fish. Pass 2 composes room, glass, water and fish. Drops and bubbles go on top.
// Build: node cheers/build.mjs  ->  cheers-scene.js
import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c};
const tex=(c,color=true)=>{const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// smooth curve through [x,y] points
function curve(pts){return x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;
 const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)],h=c[0]-b[0],t=Math.max(0,Math.min(1,(x-b[0])/h));
 const m0=(c[1]-a[1])/(c[0]-a[0]||1)*h,m1=(d[1]-b[1])/(d[0]-b[0]||1)*h,t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*c[1]+(t3-t2)*m1}}
const top=curve([[0,.03],[.02,.075],[.08,.165],[.22,.292],[.4,.36],[.6,.29],[.8,.155],[.93,.108],[1,.118]]);
const low=curve([[0,.03],[.02,.07],[.08,.15],[.22,.265],[.4,.34],[.6,.27],[.8,.125],[.93,.09],[1,.1]]);
const wide=curve([[0,.03],[.02,.066],[.08,.128],[.22,.195],[.4,.21],[.6,.15],[.8,.068],[.93,.032],[1,.012]]);
const NOSE=.9,LEN=1.75,bx=u=>NOSE-u*LEN;

function skin(){
 const W=1024,H=512,HEAD=.27;
 const each=(g,fn)=>{const dx=W*.031,dy=H*.083;for(let i=Math.ceil(W/dx)+1;i>=0;i--)for(let j=-1;j<14;j++){const x=i*dx,y=(j+(i%2)*.5)*dy,edge=(HEAD+.028*Math.cos((y/H-.5)*3))*W;if(x>edge)fn(x,y,dx,dy)}};
 const color=canvas(W,H,g=>{
  const v=g.createLinearGradient(0,0,0,H);for(const[a,c]of[[0,'#8f2402'],[.16,'#c43c04'],[.42,'#e85d0a'],[.66,'#f58522'],[.84,'#fbbd70'],[1,'#ffe9c6']])v.addColorStop(a,c);g.fillStyle=v;g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){const x=rnd()*W,y=rnd()*H*.6,r=30+rnd()*90,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,rnd()<.5?'#c8420822':'#ffb04a1e');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  each(g,(x,y,dx,dy)=>{const q=g.createRadialGradient(x-dx*.5,y,1,x,y,dx*1.15);q.addColorStop(0,'#fff0c03c');q.addColorStop(.62,'#ffc56a14');q.addColorStop(.9,'#8c2a0440');q.addColorStop(1,'#8c2a0400');g.fillStyle=q;g.beginPath();g.ellipse(x,y,dx*1.15,dy*.62,0,-1.57,1.57);g.fill()});
  // gill cover, cheek and nostril
  g.lineCap='round';for(const[w,c]of[[16,'#7a240416'],[8,'#7a24042c'],[3,'#5c1a0270']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(W*.235,H*.27);g.bezierCurveTo(W*.285,H*.42,W*.28,H*.68,W*.2,H*.85);g.stroke()}
  g.strokeStyle='#7a240438';g.lineWidth=4;g.beginPath();g.moveTo(W*.17,H*.4);g.quadraticCurveTo(W*.195,H*.58,W*.14,H*.72);g.stroke();
  const ch=g.createRadialGradient(W*.2,H*.55,4,W*.2,H*.55,W*.07);ch.addColorStop(0,'#ffe2a066');ch.addColorStop(1,'#ffe2a000');g.fillStyle=ch;g.fillRect(W*.1,H*.3,W*.2,H*.5);
  g.fillStyle='#5a1a0299';g.beginPath();g.ellipse(W*.05,H*.3,6,8,0,0,7);g.fill();
 });
 const bump=canvas(W,H,g=>{g.fillStyle='#808080';g.fillRect(0,0,W,H);
  each(g,(x,y,dx,dy)=>{const q=g.createLinearGradient(x-dx*.2,0,x+dx*1.15,0);q.addColorStop(0,'#707070');q.addColorStop(.8,'#c4c4c4');q.addColorStop(1,'#8a8a8a');g.fillStyle=q;g.beginPath();g.ellipse(x,y,dx*1.15,dy*.62,0,-1.57,1.57);g.fill()});
  g.strokeStyle='#303030';g.lineWidth=7;g.beginPath();g.moveTo(W*.235,H*.27);g.bezierCurveTo(W*.285,H*.42,W*.28,H*.68,W*.2,H*.85);g.stroke()});
 return{color:tex(color),bump:tex(bump,false)};
}
function finTexture(){
 return tex(canvas(512,512,(g,W,H)=>{const id=g.createImageData(W,H),d=id.data,N=17;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=1-y/H, // v: 0 at the body, 1 at the tip
   k=u*N+Math.sin(v*5+u*9)*.05*v,split=v>.45?2:1,r=Math.abs(((k*split)%1)-.5)*2,ray=Math.pow(r,7),
   cross=.5+.5*Math.sin(v*150+Math.floor(k)*1.7),n=Math.sin(u*63)*.012+Math.sin(u*151)*.008,edge=1-Math.min(1,Math.max(0,(v-(.965+n))/.02));
   const a=(.86-.52*Math.pow(v,.7)+ray*(.38+.1*cross))*edge,i=(y*W+x)*4,p=Math.pow(v,1.3);
   d[i]=246+p*9;d[i+1]=104+p*92-ray*34*(1-p*.4);d[i+2]=22+p*110-ray*14;d[i+3]=Math.max(0,Math.min(1,a))*255}
  g.putImageData(id,0,0)}));
}
function buildFish(){
 const u={t:{value:0},amp:{value:1},turn:{value:0}},group=new T.Group,model=new T.Group;group.add(model);
 // the whole body bends in one travelling wave; fins add their own ripple
 const bend=(m,fin)=>{m.onBeforeCompile=s=>{s.uniforms.uT=u.t;s.uniforms.uA=u.amp;s.uniforms.uTurn=u.turn;
  s.vertexShader='uniform float uT,uA,uTurn;'+(fin?'attribute float soft;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float q=clamp((.9-position.x)/2.6,0.,1.);
   transformed.z+=(.012+.27*q*q)*uA*sin(uT-q*4.6)+uTurn*q*q*.55;
   ${fin?'transformed.z+=soft*soft*(.075*sin(uT*.55+position.x*5.+position.y*7.)+.03*sin(uT*.9+position.y*13.));':''}`)};m.customProgramCacheKey=()=>fin?'fin':'body';return m};
 const maps=skin(),mat=bend(new T.MeshPhysicalMaterial({map:maps.color,bumpMap:maps.bump,bumpScale:2.2,roughness:.36,metalness:.22,clearcoat:.75,clearcoatRoughness:.2,iridescence:.35,iridescenceIOR:1.35,sheen:0}));
 const A=96,B=48,pos=[],uv=[],ix=[];
 for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const s=i/A,a=j/B*Math.PI*2,c=Math.cos(a),n=Math.sin(a);
  pos.push(bx(s),c>0?c*top(s):c*low(s),Math.sign(n)*Math.pow(Math.abs(n),.9)*wide(s));uv.push(s,1-(j<=B/2?j:B-j)/(B/2))}
 for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
 {const n=geo.attributes.normal;for(let i=0;i<=A;i++){const a=i*(B+1),b=a+B,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),l=Math.hypot(x,y)||1;n.setXYZ(a,x/l,y/l,0);n.setXYZ(b,x/l,y/l,0)}}
 const body=new T.Mesh(geo,mat);body.frustumCulled=false;model.add(body);
 const finMat=bend(new T.MeshPhysicalMaterial({map:finTexture(),transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.42,metalness:0,clearcoat:.3,emissive:0xff7a20,emissiveIntensity:.1}),true);
 // a sheet between a base line and a tip line, both functions of 0..1 giving [x,y,z]
 const sheet=(base,tip,parent=model,order=1)=>{const P=[],U=[],S=[],I=[],a=40,b=14;for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){const s=i/a,t=j/b,p=base(s),q=tip(s);P.push(...p.map((v,k)=>v+(q[k]-v)*t));U.push(s,t);S.push(t)}
  for(let i=0;i<a;i++)for(let j=0;j<b;j++){const k=i*(b+1)+j;I.push(k,k+1,k+b+1,k+b+1,k+1,k+b+2)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('soft',new T.Float32BufferAttribute(S,1));g.setIndex(I);g.computeVertexNormals();const m=new T.Mesh(g,finMat);m.frustumCulled=false;m.renderOrder=order;parent.add(m);return m};
 const long=curve([[0,.56],[.13,1.04],[.3,.86],[.5,.54],[.7,.84],[.87,1.],[1,.54]]);
 sheet(s=>[-.74-.05*Math.sin(s*Math.PI),.112-s*.205,0],s=>{const a=(.5-s)*1.95,l=long(s);return[-.8-Math.cos(a)*l,Math.sin(a)*l*1.02,0]});
 const back=curve([[0,.1],[.1,.3],[.25,.34],[.6,.24],[1,.13]]);
 sheet(s=>{const k=.33+s*.42;return[bx(k),top(k)-.03,0]},s=>{const k=.33+s*.42;return[bx(k)-.1-s*.16,top(k)+back(s),0]});
 sheet(s=>{const k=.7+s*.14;return[bx(k),-low(k)+.02,0]},s=>{const k=.7+s*.14;return[bx(k)-.16-s*.1,-low(k)-.25+s*.12,0]});
 for(const z of[1,-1])sheet(s=>{const k=.4+s*.07;return[bx(k),-low(k)+.04,z*.07]},s=>{const k=.4+s*.07;return[bx(k)-.13-s*.13,-low(k)-.27+s*.12,z*(.15-s*.04)]});
 const pecs=[1,-1].map(z=>{const g=new T.Group;g.position.set(bx(.285),-.1,z*.15);model.add(g);
  const m=sheet(s=>[0,.035-s*.09,0],s=>{const a=.35-s*1.25;return[-Math.cos(a)*(.36-.1*s),Math.sin(a)*.32,0]},g,2);m.material=finMat.clone();m.material.onBeforeCompile=()=>{};m.material.customProgramCacheKey=()=>'pec';g.userData.z=z;return g});
 // eyes
 const eye=tex(canvas(1024,512,(g,W,H)=>{g.fillStyle='#d8873a';g.fillRect(0,0,W,H);for(const x of[W/4,W*.75]){const q=g.createRadialGradient(x,H/2,0,x,H/2,150);for(const[a,c]of[[0,'#030303'],[.5,'#050505'],[.54,'#6b3a08'],[.62,'#e0a83a'],[.8,'#f7d98a'],[.9,'#a8641c'],[1,'#7d3a0c']])q.addColorStop(a,c);g.fillStyle=q;g.beginPath();g.arc(x,H/2,150,0,7);g.fill()}}));
 const eyeMat=new T.MeshPhysicalMaterial({map:eye,roughness:.12,clearcoat:1,clearcoatRoughness:.02}),lid=new T.MeshPhysicalMaterial({color:0xd9691a,roughness:.4,clearcoat:.6});
 for(const z of[1,-1]){const m=new T.Mesh(new T.SphereGeometry(.056,40,28),eyeMat);m.position.set(bx(.125),.055,z*.125);m.scale.z=.42;m.rotation.y=z*.2;model.add(m);
  const r=new T.Mesh(new T.TorusGeometry(.056,.009,12,40),lid);r.position.copy(m.position);r.position.z-=z*.002;r.rotation.y=z*.2;model.add(r)}
 // mouth
 const mouth=new T.Group;mouth.position.set(NOSE-.002,-.004,0);const lip=new T.Mesh(new T.TorusGeometry(.034,.016,12,28),lid),hole=new T.Mesh(new T.CircleGeometry(.032,24),new T.MeshBasicMaterial({color:0x2a0a02}));lip.rotation.y=hole.rotation.y=Math.PI/2;hole.position.x=.003;mouth.add(lip,hole);model.add(mouth);
 group.rotation.order='YXZ';
 return{group,u,pecs,mouth};
}
// a soft daylight room, far out of focus
function room(){
 const small=canvas(96,144,(g,W,H)=>{
  let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#cfd8d6');q.addColorStop(.6,'#b9b6a8');q.addColorStop(.66,'#c09a74');q.addColorStop(1,'#9a7350');g.fillStyle=q;g.fillRect(0,0,W,H);
  g.fillStyle='#f7fbfa';g.fillRect(8,10,36,66);q=g.createLinearGradient(0,30,0,76);q.addColorStop(0,'#dcebe600');q.addColorStop(1,'#87a97c');g.fillStyle=q;g.fillRect(8,30,36,46);g.fillStyle='#a5a79c';g.fillRect(25,10,2,66);g.fillRect(8,42,36,2);
  g.fillStyle='#8a9b94';g.fillRect(60,18,30,30);g.fillStyle='#c98d54';g.fillRect(64,22,22,22);g.fillStyle='#55705a';g.fillRect(72,62,15,30);g.fillStyle='#6c5140';g.fillRect(50,78,12,16);
 });
 const mid=canvas(24,36,(g,W,H)=>{g.imageSmoothingQuality='high';g.drawImage(small,0,0,W,H)});
 const c=canvas(192,288,(g,W,H)=>{g.imageSmoothingQuality='high';const m2=canvas(48,72,(h)=>{h.imageSmoothingQuality='high';h.drawImage(mid,0,0,48,72)});g.drawImage(m2,0,0,W,H);
  for(let i=0;i<16;i++){const x=rnd()*W,y=rnd()*H*.55,r=7+rnd()*15;const q=g.createRadialGradient(x,y,r*.7,x,y,r);const a=(18+rnd()*28|0).toString(16).padStart(2,'0');q.addColorStop(0,'#fff6dc'+a);q.addColorStop(1,'#fff6dc00');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
 return tex(c);
}
const FRAG=`precision highp float;varying vec2 vUv;uniform vec2 res;uniform vec4 glass;uniform float level,tilt,time,ring,wave[48];uniform sampler2D tFish,tRoom;
float waveAt(float x){float k=clamp((x-glass.x+glass.y)/(2.*glass.y)*47.,0.,46.99);int i=int(k);float f=fract(k);f=f*f*(3.-2.*f);return mix(wave[i],wave[i+1],f);}
float surf(float x){return level+(x-glass.x)*tilt+waveAt(x)+sin(x*.021+time*1.7)*1.1+sin(x*.047-time*2.3)*.6;}
vec3 roomAt(vec2 p){return texture2D(tRoom,vec2(.5+(p.x-res.x*.5)/max(res.x,res.y*.667),1.-p.y/res.y)).rgb;}
float caustic(vec2 p){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float t=time*.55*(1.-3.5/float(n+1));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}c=1.17-pow(c/4.,1.4);return min(1.6,pow(abs(c),8.));}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
vec4 fishAt(vec2 p){vec4 f=texture2D(tFish,vec2(p.x/res.x,1.-p.y/res.y));f.rgb=f.a>.001?aces(f.rgb/f.a*.92)*f.a:vec3(0.);return f;}
void main(){
 vec2 p=vec2(vUv.x*res.x,(1.-vUv.y)*res.y);float nx=(p.x-glass.x)/glass.y,ax=abs(nx);
 vec3 col=roomAt(p);
 if(ax<1.){
  float bow=sqrt(1.-nx*nx),s=surf(p.x),slope=(surf(p.x+9.)-surf(p.x-9.))/18.,ry=glass.y*.105*bow;
  float front=s+ry,back=s-ry,depth=(p.y-front)/res.y;
  float rim=smoothstep(.86,1.,ax);
  if(p.y>front){
   vec2 d=vec2(sin(p.y*.017+time*1.3)+sin(p.y*.041-time*1.9)*.5,cos(p.x*.02+time*1.1))*1.6;d.x+=slope*26.*exp(-depth*16.);
   // the filled glass is a thick lens: the room behind it is flipped sideways
   float bend=nx*(.62+.75*ax*ax*ax);vec3 b=roomAt(vec2(res.x*.5-bend*glass.y*1.25,p.y*.72+res.y*.04)+d*5.);
   vec3 absorb=exp(-vec3(.34,.06,.035)*(.5+depth)*(.5+.5*bow));
   float ca=caustic(vec2(nx*2.7+slope,p.y/glass.y*2.1-time*.05)-250.)*exp(-depth*1.7);
   float shaft=pow(.5+.5*sin(nx*6.+depth*2.6+sin(time*.3)*1.4),3.)*exp(-depth*2.6);
   col=b*absorb+vec3(.55,.9,1.)*(ca*.17+shaft*.09);
   vec4 f=fishAt(p+d);col=mix(col,vec3(0),f.a)+f.rgb*mix(vec3(1),absorb*1.12,.62)*(.93+ca*.85+shaft*.22);
   // soft dark core line and light under the surface edge
   col*=1.-.3*exp(-(p.y-front)*.12);col+=vec3(.75,.95,1.)*.5*exp(-pow((p.y-front-3.)*.42,2.));
   col*=1.-.55*smoothstep(.9,.985,ax)*(1.-smoothstep(.985,1.,ax));
  }else if(p.y>back){
   float k=(p.y-back)/(front-back),rip=slope*2.2+sin(p.x*.06+k*7.-time*3.)*.05+sin(p.x*.13-k*11.+time*2.2)*.03;
   vec3 sky=roomAt(vec2(p.x+rip*230.,res.y*(.36-.3*k)+rip*110.)),under=roomAt(vec2(res.x-p.x,p.y+90.))*vec3(.52,.8,.86);
   col=mix(sky*1.04,under,.2+.5*k)+pow(max(0.,1.-abs(rip+nx*.35+.12)*5.),4.)*.45;
   col+=.35*exp(-pow((p.y-back)*.5,2.))+.55*exp(-pow((front-p.y)*.4,2.));
   vec4 f=fishAt(p);col=col*(1.-f.a)+f.rgb;
  }else{
   col=roomAt(p+vec2(nx*ax*ax*ax*-70.,0.))*.97;
   vec4 f=fishAt(p);col=col*(1.-f.a)+f.rgb;
  }
  // glass walls and base
  float base=smoothstep(glass.z-res.y*.045,glass.z-res.y*.035,p.y+bow*res.y*.012);
  vec3 thick=roomAt(vec2(res.x*.5+nx*glass.y*2.1,res.y*(.2+.5*fract((glass.z-p.y)/res.y*9.))))*vec3(.8,.95,.95);
  thick+=.4*pow(.5+.5*sin(nx*9.+(p.y-glass.z)*.09),12.);col=mix(col,thick,base*.72);
  col+=.35*exp(-pow((p.y+bow*res.y*.012-glass.z+res.y*.041)*.35,2.));
  col=mix(col,roomAt(vec2(res.x-p.x,p.y*.7))*.62,rim*.5);
  col+=vec3(1.,.99,.95)*(.3*exp(-pow((nx+.83)*21.,2.))+.1*exp(-pow((nx+.7)*46.,2.))+.17*exp(-pow((nx-.88)*30.,2.)))*smoothstep(0.,.2,p.y/res.y)*(1.-smoothstep(.6,.92,p.y/res.y));
  col+=.55*exp(-pow((ax-.992)*190.,2.));
 }else col*=.82;
 col+=vec3(1.,.93,.75)*ring*.55*exp(-p.y/res.y*5.);
 col*=1.-.22*pow(length(vUv-.5)*1.25,2.6);
 col+=(fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}`;
const DOT_V=`attribute vec4 dot;varying float kind;varying vec2 at;uniform vec2 res;uniform float dpr;void main(){at=dot.xy;kind=dot.w;gl_Position=vec4(dot.x/res.x*2.-1.,1.-dot.y/res.y*2.,0.,1.);gl_PointSize=dot.z*2.*dpr;}`;
// kind 0 flying drop, 1 drop on the glass, 2 bubble in the water
const DOT_F=`precision highp float;varying float kind;varying vec2 at;uniform vec2 res;uniform sampler2D tRoom;void main(){
 vec2 q=gl_PointCoord*2.-1.;if(kind>.5&&kind<1.5){q.x*=1.25+.3*q.y*-1.;}float r=length(q);if(r>1.)discard;float z=sqrt(1.-r*r);
 vec2 uv=vec2(at.x/res.x-q.x*.42,1.-at.y/res.y+q.y*.4);vec3 c=pow(texture2D(tRoom,clamp(uv,.01,.99)).rgb,vec3(1./2.2));
 float hi=smoothstep(.3,.0,length(q-vec2(-.36,-.42))),lo=smoothstep(.55,.95,r);
 if(kind>1.5){float a=.12+.75*pow(r,5.);gl_FragColor=vec4(mix(vec3(.8,.96,1.),vec3(1.),hi),max(a*.75,hi*.95)*smoothstep(1.,.88,r));}
 else gl_FragColor=vec4(c*(1.05-.5*lo*step(q.y,.2)-.18*lo)+hi*.85+.16*smoothstep(.2,1.,q.y)*lo,smoothstep(1.,.82,r)*(kind<.5?.95:.85));
}`;
export function create(cv){
 const r=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'});r.outputColorSpace=T.LinearSRGBColorSpace;r.autoClear=false;
 const scene=new T.Scene,pm=new T.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment,.03).texture;scene.environmentIntensity=.75;
 const sun=new T.DirectionalLight(0xfff3dd,2.6);sun.position.set(-.5,1.4,1.1);scene.add(sun);const fill=new T.DirectionalLight(0xa8dcff,.7);fill.position.set(.8,-.6,.7);scene.add(fill);
 const fish=buildFish();scene.add(fish.group);
 const cam=new T.OrthographicCamera(0,1,1,0,-4000,4000),rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});
 const bg=room(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1),shared={res:{value:new T.Vector2},tRoom:{value:bg}};
 const U={...shared,glass:{value:new T.Vector4},level:{value:0},tilt:{value:0},time:{value:0},ring:{value:0},wave:{value:new Array(48).fill(0)},tFish:{value:rt.texture}};
 const quad=new T.Scene;quad.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FRAG})));
 const MAX=160,dots=new Float32Array(MAX*4),dg=new T.BufferGeometry;dg.setAttribute('position',new T.BufferAttribute(new Float32Array(MAX*3),3));dg.setAttribute('dot',new T.BufferAttribute(dots,4).setUsage(T.DynamicDrawUsage));
 const dU={...shared,dpr:{value:1}},pts=new T.Points(dg,new T.ShaderMaterial({uniforms:dU,vertexShader:DOT_V,fragmentShader:DOT_F,transparent:true,depthTest:false,depthWrite:false}));pts.frustumCulled=false;const top2=new T.Scene;top2.add(pts);
 let W=1,H=1,D=1,phase=0;
 const api={
  size(w,h,scale=1){W=w;H=h;D=Math.min(2,devicePixelRatio||1)*scale;r.setPixelRatio(D);r.setSize(w,h,false);rt.setSize(Math.round(w*D),Math.round(h*D));cam.right=w;cam.top=h;cam.updateProjectionMatrix();shared.res.value.set(w,h);dU.dpr.value=D},
  render({G,fish:f,level,tilt,time,ring,wave,drops,dt}){
   fish.group.visible=f.on;
   if(f.on){const sp=Math.hypot(f.vx,f.vy),air=f.mode!=='swim'&&!f.wet;phase+=dt*(f.mode==='swim'?4.2+sp*.05:23);
    fish.u.t.value=phase;fish.u.amp.value=f.mode==='swim'?Math.min(1.25,.5+sp/170):air?1.15:1.3;fish.u.turn.value=(f.dir-f.face)*.3*(f.dir>0?1:-1);
    const s=G.s/2.45*(1+.1*Math.sin(time*.37));fish.group.scale.setScalar(s);fish.group.position.set(f.x,H-f.y,0);
    fish.group.rotation.set(Math.sin(time*.7)*.05+.08,(1-Math.max(-1,Math.min(1,f.face)))*Math.PI/2+Math.sin(time*.53)*.13,-f.rot);
    for(const p of fish.pecs){const z=p.userData.z,k=Math.sin(time*(f.mode==='swim'?4.5:20)+(z>0?0:.7));p.rotation.set(z*(.25+.12*k),z*(.62+.34*k),-.2+.12*k)}
    fish.mouth.scale.setScalar(.8+.35*Math.max(0,Math.sin(time*2.6)))}
   r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();if(f.on)r.render(scene,cam);r.setRenderTarget(null);
   U.glass.value.set(G.cx,G.half,G.bot,0);U.level.value=level;U.tilt.value=tilt;U.time.value=time;U.ring.value=ring;for(let i=0;i<48;i++)U.wave.value[i]=wave[i];
   r.render(quad,flat);
   const n=Math.min(MAX,drops.length);for(let i=0;i<n;i++){const d=drops[i];dots.set([d.x,d.y,d.r,d.kind],i*4)}dg.setDrawRange(0,n);dg.attributes.dot.needsUpdate=true;if(n)r.render(top2,flat);
  }
 };
 return api;
}
