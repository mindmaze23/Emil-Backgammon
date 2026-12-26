"""Builds the academy's models with Blender (pip install bpy): python3 assets/build_assets.py -> src/models.glb
All designs are original. Ambient occlusion is baked into vertex colours, so the game needs no lights."""
import bpy, bmesh, math, random, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in v]
class Part:
    """collects coloured boxes / prisms; blender axes: x right, y forward(+y = game -z), z up"""
    def __init__(s,name): s.name=name; s.items=[]
    def box(s,c,size,col,bevel=0,rot=None,taper=1):
        s.items.append(('box',c,size,col,bevel,rot,taper)); return s
    def cyl(s,c,r,h,col,n=12,axis='z',r2=None,bevel=0):
        s.items.append(('cyl',c,r,h,col,n,axis,r2,bevel)); return s
    def ball(s,c,r,col,sq=(1,1,1),sub=2):
        s.items.append(('ball',c,r,col,sq,sub)); return s
    def mesh(s):
        bm=bmesh.new(); lay=bm.loops.layers.float_color.new('Col')
        for it in s.items:
            t=bmesh.new()
            if it[0]=='box':
                _,c,size,col,bv,rot,tp=it; bmesh.ops.create_cube(t,size=1)
                for v in t.verts:
                    k=tp if v.co.z>0 else 1; v.co=Vector((v.co.x*size[0]*k,v.co.y*size[1]*k,v.co.z*size[2]))
                if bv: bmesh.ops.bevel(t,geom=t.edges[:],offset=bv,segments=1,affect='EDGES')
                if rot: bmesh.ops.rotate(t,verts=t.verts,cent=(0,0,0),matrix=__import__('mathutils').Euler(rot).to_matrix())
            elif it[0]=='cyl':
                _,c,r,h,col,n,ax,r2,bv=it; bmesh.ops.create_cone(t,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
                if bv: bmesh.ops.bevel(t,geom=[e for e in t.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-5],offset=bv,segments=1,affect='EDGES')
                if ax!='z': bmesh.ops.rotate(t,verts=t.verts,cent=(0,0,0),matrix=__import__('mathutils').Euler((math.pi/2,0,0) if ax=='y' else (0,math.pi/2,0)).to_matrix())
            else:
                _,c,r,col,sq,sub=it; bmesh.ops.create_icosphere(t,subdivisions=sub,radius=r)
                for v in t.verts: v.co=Vector((v.co.x*sq[0],v.co.y*sq[1],v.co.z*sq[2]))
            m={v:bm.verts.new(v.co+Vector(c)) for v in t.verts}; L=lin(col)
            for f in t.faces:
                try: nf=bm.faces.new([m[v] for v in f.verts])
                except ValueError: continue
                for l in nf.loops: l[lay]=(*L,1)
            t.free()
        bm.normal_update(); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        me=bpy.data.meshes.new(s.name); bm.to_mesh(me); bm.free(); return me
SUN=Vector((.45,.35,.82)).normalized()
def bake(objs,rays=48,dist=2.5,floor=None):
    """per-corner light: soft sky occlusion + a warm key light with shadows"""
    vs,fs=[],[]
    for o in objs:
        b=len(vs); vs+=[o.matrix_world@v.co for v in o.data.vertices]; fs+=[[b+i for i in p.vertices] for p in o.data.polygons]
    if floor is not None:
        b=len(vs); vs+=[Vector((-99,-99,floor)),Vector((99,-99,floor)),Vector((99,99,floor)),Vector((-99,99,floor))]; fs.append([b,b+1,b+2,b+3])
    tree=BVHTree.FromPolygons(vs,fs)
    dirs=[]
    for i in range(rays):
        z=1-(i+.5)/rays; a=i*2.39996; r=math.sqrt(1-z*z); dirs.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    for o in objs:
        me=o.data; col=me.color_attributes['Col']
        for p in me.polygons:
            n=(o.matrix_world.to_3x3()@p.normal).normalized(); q=n.to_track_quat('Z','Y'); cen=o.matrix_world@p.center
            for li in p.loop_indices:
                w=o.matrix_world@me.vertices[me.loops[li].vertex_index].co; P=w.lerp(cen,.06)+n*.004; hit=0
                for d in dirs:
                    h=tree.ray_cast(P,q@d,dist)
                    if h[0] is not None: hit+=1-h[3]/dist*.6
                ao=1-hit/rays; k=max(0,n.dot(SUN))
                if k>0 and tree.ray_cast(P,SUN,40)[0] is not None: k=0
                sky=.62+.2*n.z; L=(sky*(.35+.65*ao)+k*.5)
                c=col.data[li].color; warm=(1.03,1.0,.95) if k>.2 else (.95,.99,1.06)
                col.data[li].color=[min(1,c[i]*L*warm[i]) for i in range(3)]+[1]
mat=bpy.data.materials.new('v'); mat.use_nodes=True
nt=mat.node_tree; at=nt.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'
bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); nt.links.new(at.outputs[0],bs.inputs['Base Color'])
def obj(part,loc=(0,0,0),parent=None):
    o=bpy.data.objects.new(part.name,part.mesh()); bpy.context.collection.objects.link(o); o.location=loc; o.data.materials.append(mat)
    if parent: o.parent=parent
    return o
allobjs=[]
def group(name,parts,floor=None,rays=48,dist=2.5,spread=[0]):
    """parts: [(Part, pivot)] ; baked together, exported under one empty"""
    e=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(e)
    os_=[obj(p,l,e) for p,l in parts]; bpy.context.view_layer.update(); bake(os_,rays,dist,floor); allobjs.append(e); return e
# ---------------------------------------------------------------- Emil (game units; faces -y here, which is +z in the game)
U=.9375/16
def px(x,y,z): return (x*U,y*U,z*U)
SK,HA,HA2,OR,OR2,CR,NA,NA2,WH='#f2c096','#f6cf52','#dba62f','#ff7a2b','#d9591a','#fff3d6','#27467a','#1b3158','#f7f7f2'
h=Part('head'); h.box(px(0,0,4),px(8,8,8),SK,.012)
h.box(px(0,.35,7.3),px(8.7,8.2,2.2),HA,.014); h.box(px(0,3.4,4.2),px(8.7,2.2,7.4),HA,.014)            # cap of hair and back
for sx in(-1,1): h.box(px(sx*4.1,1.2,4.9),px(.9,4.6,4.4),HA2,.01)                                      # sides
for i,(x,l,c) in enumerate([(-3.3,2.6,HA),(-1.7,1.7,HA2),(0,2.3,HA),(1.8,1.5,HA2),(3.3,2.8,HA)]): h.box(px(x,-4.25,8.1-l/2),px(1.7,.9,l),c,.008)
for x,y,z,l in[(-2,0,8.7,2.4),(.6,-1.4,8.9,2.8),(2.4,1.2,8.7,2.2),(-.6,2,8.8,2.4)]: h.box(px(x,y,z),px(2.2,l,1.5),HA if x<1 else HA2,.01,(.22,.1*x,.3*x))  # tufts
for sx in(-1,1):
    h.box(px(sx*2,-4.02,3.9),px(1.9,.25,1.5),WH); h.box(px(sx*1.55,-4.14,3.9),px(1,.2,1.5),'#2a6fb0'); h.box(px(sx*2,-4.1,5.5),px(1.7,.3,.38),HA2)
for sx in(-1,1):
    for dx,dz,w,t in((0,1.25,2.7,.36),(0,-1.25,2.7,.36),(1.25,0,.36,2.8),(-1.25,0,.36,2.8)): h.box(px(sx*1.95+dx,-4.42,3.9+dz),px(w,.3,t),'#1b3158')
    h.box(px(sx*4.2,-2.2,4.3),px(.25,4.4,.4),'#1b3158')
h.box(px(0,-4.42,4.1),px(1.3,.3,.36),'#1b3158')
h.box(px(0,-4.2,2.7),px(1,.5,.9),'#e6ab7c',.005); h.box(px(0,-4.03,1.3),px(2.6,.2,.6),'#a8483f'); h.box(px(0,-4.09,1.42),px(2.2,.2,.36),WH)
for sx in(-1,1): h.box(px(sx*1.6,-4.03,1.75),px(.6,.2,.6),'#a8483f')
b=Part('body'); b.box(px(0,0,0),px(8,4,12),OR,.014); b.box(px(0,-2.05,-3),px(5,.4,3),OR2,.008); b.box(px(0,0,-1),px(8.15,4.15,1.1),CR,.006)
b.box(px(0,1.9,4.9),px(6.6,2.6,2.6),OR2,.02); b.box(px(0,-2,5.4),px(4,.5,1.1),OR2,.006)                       # hood
for sx in(-1,1): b.box(px(sx*1.1,-2.25,3.6),px(.35,.3,2.6),CR)
b.box(px(0,3.1,-.6),px(5.4,2.4,6.6),NA,.02); b.box(px(0,4.4,-1.8),px(3.8,.7,2.8),NA2,.012)                     # backpack
for sx in(-1,1): b.box(px(sx*2.6,-2.1,1.8),px(.9,.35,8),NA)
def arm(n): 
    p=Part(n); p.box(px(0,0,-3.6),px(4,4,8.8),OR,.014); p.box(px(0,0,-8.2),px(4.25,4.25,1),CR,.008); p.box(px(0,0,-10.2),px(3.8,3.8,3.4),SK,.014); return p
def leg(n):
    p=Part(n); p.box(px(0,0,-4),px(3.95,3.95,8.4),NA,.012); p.box(px(0,0,-8.3),px(4.05,4.05,.8),NA2,.006); p.box(px(0,-.5,-10.4),px(4.05,5,3.2),WH,.014); p.box(px(0,-.5,-11.7),px(4.2,5.2,.6),OR,.005); return p
group('hero',[(h,px(0,0,24)),(b,px(0,0,18)),(arm('armL'),px(6,0,23)),(arm('armR'),px(-6,0,23)),(leg('legL'),px(2,0,12)),(leg('legR'),px(-2,0,12))],rays=64,dist=.6)
# the arms hang from y=24-1 and the baked shade assumes the standing pose
# ---------------------------------------------------------------- floating islands, voxel style
def island(name,r,depth,seed,trees):
    rd=random.Random(seed); p=Part(name); H={}
    ph=[rd.random()*6.28 for _ in range(4)]
    for x in range(-r-2,r+3):
        for y in range(-r-2,r+3):
            a=math.atan2(y,x); R=r*(.8+.13*math.sin(3*a+ph[0])+.1*math.sin(5*a+ph[1])); d=math.hypot(x,y)/R
            if d<=1: H[x,y]=max(1,int(depth*(1-d**1.7)+rd.random()*2.2))
    G=['#74ba4b','#6aae45','#7dc353']; DI=['#a37149','#946541']; ST=['#8c7f78','#7c706b','#978a82']
    cells={}
    for(x,y),d in H.items():
        for k in range(d+1): cells[x,y,-k]=rd.choice(G) if k==0 else rd.choice(DI) if k<=2 else rd.choice(ST)
    faces=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
    p.cells=cells
    for _ in range(trees):
        x,y=rd.choice([c for c in H if math.hypot(*c)<r*.7]); t=rd.randint(3,5); p.box((x,y,.5+t/2),(.8,.8,t),'#7b5433',.05)
        g=rd.choice(['#3f9440','#4aa347','#5bb04a']); p.box((x,y,t+1),(3.6,3.6,2),g,.12); p.box((x,y,t+2.6),(2.4,2.4,1.4),'#6cbf55',.12)
    for _ in range(trees*2):
        x,y=rd.choice([c for c in H if math.hypot(*c)<r*.8]); c=rd.choice(['#fff3d6','#ffd02e','#ff8d5c']); p.box((x,y,.75),(.12,.12,.5),'#4d8f3a'); p.box((x,y,1.05),(.34,.34,.2),c)
    base=p.mesh
    def mesh():
        me=base(); bm=bmesh.new(); bm.from_mesh(me); lay=bm.loops.layers.float_color.get('Col') or bm.loops.layers.float_color.new('Col')
        for(x,y,z),col in cells.items():
            L=lin(col)
            for n in faces:
                if(x+n[0],y+n[1],z+n[2]) in cells: continue
                N=Vector(n); a=Vector((n[1],n[2],n[0])); b=N.cross(a); c=Vector((x,y,z))+N*.5
                f=bm.faces.new([bm.verts.new(c+a*i*.5+b*j*.5) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
                for l in f.loops: l[lay]=(*L,1)
        bm.to_mesh(me); bm.free(); return me
    p.mesh=mesh; return p
group('isleA',[(island('isleA_m',7,8,3,3),(0,0,0))],rays=20,dist=4)
group('isleB',[(island('isleB_m',5,10,8,2),(0,0,0))],rays=20,dist=4)
group('isleC',[(island('isleC_m',10,9,15,6),(0,0,0))],rays=16,dist=4)
# ---------------------------------------------------------------- hot-air balloon
bl=Part('balloon_m')
for i in range(12):
    a=i*math.pi/6
for k in range(9):
    t0=k/9*math.pi*.93; t1=(k+1)/9*math.pi*.93; r0,r1=math.sin(t0)*4.2,math.sin(t1)*4.2; z0,z1=math.cos(t0)*4.8,math.cos(t1)*4.8
    bl.cyl((0,0,(z0+z1)/2+9),max(r1,.05),abs(z0-z1),['#ff7a2b','#fff3d6','#ffd02e'][k%3],16,'z',max(r0,.05))
bl.box((0,0,1.1),(1.8,1.8,1.4),'#9a6636',.08); bl.box((0,0,1.85),(2,2,.2),'#7b5433',.04)
for sx in(-1,1):
    for sy in(-1,1): bl.box((sx*.85,sy*.85,3.2),(.08,.08,2.8),'#7b5433')
group('balloon',[(bl,(0,0,0))],rays=24)
# ---------------------------------------------------------------- hub monument: a runner's podium with a big arrow
mo=Part('monument_m'); mo.box((0,0,.4),(5,5,.8),'#e9dcc0',.08).box((0,0,1.1),(3.8,3.8,.7),'#ff7a2b',.08).box((0,0,1.8),(2.6,2.6,.8),'#e9dcc0',.08)
for i,(z,w,c) in enumerate([(2.8,1.1,'#ffd02e'),(3.8,1.1,'#ffd02e'),(4.8,1.1,'#ffd02e')]): mo.box((0,0,z),(w,w,1),c,.06)
for i in range(4): mo.box((0,0,5.6+i*.62),(3.6-i*.95,1.1,.62),'#ff9a3d',.05)
group('monument',[(mo,(0,0,0))],floor=0,dist=3)
# ---------------------------------------------------------------- zone gates: pillars, lintel and one emblem each
COL=['#ffd02e','#ff7a2b','#b07a45','#e2544e','#6b7fd7','#55b83f','#12a5a0','#a93c46']
def gate(i):
    c=COL[i]; p=Part(f'gate{i}_m'); S='#e9dcc0'; D='#24385c'
    for sx in(-1,1):
        p.box((sx*3,0,.35),(1.5,1.5,.7),D,.06).box((sx*3,0,2.6),(1,1,3.9),S,.06).box((sx*3,0,4.75),(1.3,1.3,.5),c,.05)
        for k in range(3): p.box((sx*3,-.52,1.5+k*1.1),(.5,.08,.5),c,.02)
    p.box((0,0,5.4),(8.2,1.2,.9),c,.08).box((0,0,5.95),(7.2,.9,.3),S,.04)
    z=7.3
    def e(*a,**k): p.box(*a,**k)
    if i==0:                                                                  # steps
        for k in range(4): e((-1.2+k*.8,0,6.3+k*.3),(.8,.8,.5+k*.6),c,.04)
    if i==1:                                                                  # double chevron
        for q in(-.7,.6):
            for k in range(4): e((q+k*.28,0,6.5+k*.3),(.55,.7,.32),c,.02); e((q+k*.28,0,8.6-k*.3),(.55,.7,.32),c,.02)
    if i==2:                                                                  # ladder
        for sx in(-.7,.7): e((sx,0,7.5),(.28,.4,2.8),c,.03)
        for k in range(4): e((0,0,6.6+k*.6),(1.3,.3,.24),'#d9a066',.02)
    if i==3:                                                                  # target
        for r,cc in((1.35,'#fff3d6'),(1,c),(.62,'#fff3d6'),(.28,c)): p.cyl((0,-(1.4-r)*.12,7.6),r,.45+(1.4-r)*.3,cc,20,'y')
    if i==4:                                                                  # wall with a path around it
        e((0,0,7.4),(.7,1.1,2.4),D,.05)
        for a in range(7): t=math.pi*(1+a/6); e((math.cos(t)*1.5,0,7.2+math.sin(t)*-.0+a*.18),(.42,.42,.42),c,.04)
    if i==5: e((0,0,7.3),(2,2,1.9),'#8fdc6a',.12); e((0,0,7.3),(1.1,2.1,1.0),'#3f9a2d',.08)      # slime cube
    if i==6:                                                                  # trophy
        p.cyl((0,0,8),.65,1.4,'#ffd02e',14,'z',1.05); p.cyl((0,0,7.1),.2,.7,'#ffd02e',10); e((0,0,6.5),(1.3,1.3,.5),D,.05)
        for sx in(-1,1): e((sx*1.25,0,8.2),(.5,.22,.2),'#ffd02e'); e((sx*1.42,0,7.9),(.2,.22,.7),'#ffd02e')
    if i==7:                                                                  # stopwatch
        p.cyl((0,0,7.6),1.35,.6,c,24,'y',None,.05); p.cyl((0,-.3,7.6),1.08,.14,'#fff3d6',24,'y'); e((0,0,9.1),(.5,.5,.5),D,.04); e((0,-.42,7.95),(.14,.08,.8),D); e((.28,-.42,7.6),(.6,.08,.14),D)
    group(f'gate{i}',[(p,(0,0,0))],floor=0,rays=32)
for i in range(8): gate(i)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','models.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_texcoords=False,export_normals=False,export_vertex_color='NAME',export_vertex_color_name='Col',export_materials='EXPORT')
print('GLB',os.path.getsize(out),'tris',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
# preview render
