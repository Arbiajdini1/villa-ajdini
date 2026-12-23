# Photo-quality stills of the villa.
# usage: blender -b -P foto.py -- <dir with villa.glb, mats.json, scene.json> <site folder> <view> <out.png> <width> <samples>
import bpy, sys, os, json, math, time, numpy as np
from mathutils import Vector, Matrix, bvhtree
D, SITE, VIEW, OUT, W, SPP = sys.argv[sys.argv.index('--')+1:][:6]; W=int(W); SPP=int(SPP); t0=time.time()
log=lambda *a: print('##',round(time.time()-t0,1),*a,flush=True)
S=json.load(open(D+'/scene.json')); INFO=json.load(open(D+'/mats.json')); TEX=SITE+'/assets/tex/'
P=lambda x,y,z: Vector((x,-z,y))   # site coordinates (y up) -> Blender (z up)
# name: camera, target, lens in mm, exposure in stops, aperture, picture shape
VIEWS={
 'ndenja':   dict(eye=(5.75,1.62,2.75), at=(9.2,1.25,1.15), lens=21, ev=2.25, f=5.6, shape=1.5),
 'ngrenia':  dict(eye=(5.6,1.8,8.2), at=(8.0,1.4,3.6), lens=21, ev=2.25, f=8, shape=1.5),
 'kuzhina':  dict(eye=(5.85,1.8,6.0), at=(8.9,1.4,10.0), lens=21, ev=2.25, f=8, shape=1.5),
 'gjumi':    dict(eye=(5.6,5.05,3.45), at=(8.9,4.45,1.0), lens=21, ev=2.25, f=5.6, shape=1.5),
 'banjo':    dict(eye=(3.45,5.1,4.5), at=(1.2,4.75,5.3), lens=20, ev=2.7, f=8, shape=1.5),
 'holli':    dict(eye=(4.1,1.85,6.6), at=(4.6,1.5,10.0), lens=22, ev=2.9, f=5.6, shape=1.5),
 'fasada':   dict(eye=(21.6,1.5,-2.2), at=(9.5,2.9,6.0), lens=26, ev=.8, f=8, shape=1.5),
 'pishina':  dict(eye=(30.6,1.5,11.8), at=(14,2.2,2.0), lens=26, ev=.8, f=8, shape=1.5),
 'pavijoni': dict(eye=(13.0,1.55,-3.0), at=(14.6,1.3,-8.0), lens=24, ev=2.0, f=5.6, shape=1.5),
}
v=VIEWS[VIEW]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=D+'/villa.glb'); log('imported',len(bpy.data.objects),'objects',len(bpy.data.materials),'materials')
# ---------------------------------------------------------------- materials
img=lambda f,srgb=False: (lambda i: (setattr(i.colorspace_settings,'name','sRGB' if srgb else 'Non-Color'),i)[1])(bpy.data.images.load(TEX+f,check_existing=False))
def bsdf(m): return next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
def srgb(h): c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def edges(m,r=.006):   # softly rounded corners, as plaster and timber have
    n=m.node_tree.nodes; l=m.node_tree.links; b=bsdf(m); bv=n.new('ShaderNodeBevel'); bv.samples=4; bv.inputs['Radius'].default_value=r
    nm=next((x for x in n if x.type=='NORMAL_MAP'),None)
    if nm: # bumps on top of the rounded edge: mix the two directions
        a=n.new('ShaderNodeVectorMath'); a.operation='ADD'; g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeVectorMath'); s.operation='SUBTRACT'
        l.new(bv.outputs[0],s.inputs[0]); l.new(g.outputs['Normal'],s.inputs[1]); l.new(nm.outputs[0],a.inputs[0]); l.new(s.outputs[0],a.inputs[1])
        nz=n.new('ShaderNodeVectorMath'); nz.operation='NORMALIZE'; l.new(a.outputs[0],nz.inputs[0]); l.new(nz.outputs[0],b.inputs['Normal'])
    else: l.new(bv.outputs[0],b.inputs['Normal'])
def cloth(m,thread=.0026,fold=.012,weave=.0011):   # visible threads, uneven yarn and soft wrinkles
    n=m.node_tree.nodes; l=m.node_tree.links; b=bsdf(m); ge=n.new('ShaderNodeTexCoord'); P_=ge.outputs['Object']
    # threads run along the two directions of the surface: pick the plane each spot faces
    ng=n.new('ShaderNodeNewGeometry'); sn=n.new('ShaderNodeSeparateXYZ'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(ng.outputs['True Normal'],sn.inputs[0]); l.new(P_,sp.inputs[0])
    def M(op,a,c=None):
        q=n.new('ShaderNodeMath'); q.operation=op
        for i,x in enumerate((a,c)):
            if x is None: continue
            if isinstance(x,(int,float)): q.inputs[i].default_value=x
            else: l.new(x,q.inputs[i])
        return q.outputs[0]
    ax,ay,az=[M('ABSOLUTE',sn.outputs[i]) for i in range(3)]; isz=M('MULTIPLY',M('GREATER_THAN',az,ax),M('GREATER_THAN',az,ay)); isx=M('MULTIPLY',M('SUBTRACT',1,isz),M('GREATER_THAN',ax,ay))
    pick=lambda a,c,s: M('ADD',M('MULTIPLY',a,s),M('MULTIPLY',c,M('SUBTRACT',1,s)))
    wob=n.new('ShaderNodeTexNoise'); wob.inputs['Scale'].default_value=9; l.new(P_,wob.inputs['Vector']); wo=M('MULTIPLY',wob.outputs[0],.012)
    u=M('ADD',pick(sp.outputs[1],sp.outputs[0],isx),wo); w_=M('ADD',pick(sp.outputs[1],sp.outputs[2],isz),wo); k=math.pi/thread
    su,sw=M('SINE',M('MULTIPLY',u,k)),M('SINE',M('MULTIPLY',w_,k)); wv=M('MULTIPLY',su,sw)                       # over and under
    def noise(sx,sy,sc_,det=2):
        c=n.new('ShaderNodeCombineXYZ'); l.new(M('MULTIPLY',u,sx),c.inputs[0]); l.new(M('MULTIPLY',w_,sy),c.inputs[1]); q=n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=sc_; q.inputs['Detail'].default_value=det; l.new(c.outputs[0],q.inputs['Vector']); return q.outputs[0]
    slub=M('ADD',noise(1,18,24),noise(18,1,24))      # thicker and thinner yarn, both ways
    h=M('ADD',M('MULTIPLY',wv,.5),M('MULTIPLY',slub,.9)); fo=n.new('ShaderNodeTexNoise'); fo.inputs['Scale'].default_value=5.5; fo.inputs['Detail'].default_value=2.5; fo.inputs['Distortion'].default_value=.8; l.new(P_,fo.inputs['Vector'])
    b1=n.new('ShaderNodeBump'); b1.inputs['Strength'].default_value=1; b1.inputs['Distance'].default_value=fold; l.new(fo.outputs[0],b1.inputs['Height'])
    b2=n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=1; b2.inputs['Distance'].default_value=weave; l.new(h,b2.inputs['Height']); l.new(b1.outputs[0],b2.inputs['Normal']); l.new(b2.outputs[0],b.inputs['Normal'])
    inp=b.inputs['Base Color']; tone=M('ADD',M('MULTIPLY',h,.16),.80); mx=n.new('ShaderNodeVectorMath'); mx.operation='SCALE'; l.new(tone,mx.inputs['Scale'])
    if inp.is_linked: l.new(inp.links[0].from_socket,mx.inputs[0])
    else: mx.inputs[0].default_value=inp.default_value[:3]
    l.new(mx.outputs[0],inp)
def fresh(m):
    m.use_nodes=True; n=m.node_tree.nodes; n.clear(); o=n.new('ShaderNodeOutputMaterial'); return n,m.node_tree.links,o
def rgb(n,l,src,fn):   # separate/apply helper
    return None
def tint(m,var=.12,scale=1.3):  # broad uneven tone
    n=m.node_tree.nodes; l=m.node_tree.links; b=bsdf(m); inp=b.inputs['Base Color']
    if not inp.is_linked: return
    src=inp.links[0].from_socket; tc=n.new('ShaderNodeNewGeometry'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=4
    l.new(tc.outputs['Position'],no.inputs['Vector']); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=1-var; mr.inputs[4].default_value=1+var*.5
    l.new(no.outputs[0],mr.inputs[0]); mx=n.new('ShaderNodeVectorMath'); mx.operation='SCALE'; l.new(src,mx.inputs[0]); l.new(mr.outputs[0],mx.inputs['Scale']); l.new(mx.outputs[0],inp)
for m in bpy.data.materials:
    if not m.use_nodes or not bsdf(m): continue
    k=m.name; b=bsdf(m); n=m.node_tree.nodes; l=m.node_tree.links; I=INFO.get(k,{})
    if k in('glass',):       # window panes: thin, with a real reflection
        n,l,o=fresh(m); t=n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(.94,.96,.955,1); g=n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=0
        f=n.new('ShaderNodeFresnel'); io=n.new('ShaderNodeMapRange'); io.inputs[3].default_value=1.5; io.inputs[4].default_value=1/1.5; ge=n.new('ShaderNodeNewGeometry'); l.new(ge.outputs['Backfacing'],io.inputs[0]); l.new(io.outputs[0],f.inputs[0]); mx=n.new('ShaderNodeMixShader'); l.new(f.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(g.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    elif k=='water':
        n,l,o=fresh(m); g=n.new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value=1.33; g.inputs[0].default_value=(.80,.95,.97,1); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.6; no.inputs['Detail'].default_value=3
        ge=n.new('ShaderNodeNewGeometry'); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.05; l.new(ge.outputs['Position'],no.inputs['Vector']); l.new(no.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],g.inputs['Normal'])
        t=n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(.75,.93,.96,1); lp=n.new('ShaderNodeLightPath'); mx=n.new('ShaderNodeMixShader'); l.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); l.new(g.outputs[0],mx.inputs[1]); l.new(t.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    elif k=='curtain':       # sheer linen: daylight shines through
        src=b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].is_linked else None; out=next(x for x in n if x.type=='OUTPUT_MATERIAL')
        tl=n.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(.8,.77,.7,1)
        if src: l.new(src,tl.inputs[0])
        mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.45; l.new(b.outputs[0],mx.inputs[1]); l.new(tl.outputs[0],mx.inputs[2])
        tr=n.new('ShaderNodeBsdfTransparent'); m2=n.new('ShaderNodeMixShader'); m2.inputs[0].default_value=.12; l.new(mx.outputs[0],m2.inputs[1]); l.new(tr.outputs[0],m2.inputs[2]); l.new(m2.outputs[0],out.inputs[0])
    elif k=='plaster':       # lime wash inside, weathered ochre outside
        ge=n.new('ShaderNodeNewGeometry'); se=n.new('ShaderNodeSeparateXYZ'); l.new(ge.outputs['Position'],se.inputs[0]); src=next(x for x in n if x.type=='TEX_IMAGE' and 'yellow_plaster' in x.image.name or x.type=='TEX_IMAGE' and x.image.colorspace_settings.name=='sRGB')
        def cmp(a,op,val):
            c=n.new('ShaderNodeMath'); c.operation=op; l.new(a,c.inputs[0]); c.inputs[1].default_value=val; return c.outputs[0]
        def add(a,c):
            q=n.new('ShaderNodeMath'); q.operation='MAXIMUM'; l.new(a,q.inputs[0]); l.new(c,q.inputs[1]); return q.outputs[0]
        ext=add(add(cmp(se.outputs[0],'LESS_THAN',.01),cmp(se.outputs[0],'GREATER_THAN',10.47)),add(cmp(se.outputs[1],'GREATER_THAN',-.01),cmp(se.outputs[1],'LESS_THAN',-10.965)))
        rel=n.new('ShaderNodeVectorMath'); rel.operation='DIVIDE'; l.new(src.outputs[0],rel.inputs[0]); rel.inputs[1].default_value=(.2604,.1888,.0745)
        bw=n.new('ShaderNodeRGBToBW'); l.new(rel.outputs[0],bw.inputs[0]); mr=n.new('ShaderNodeMapRange'); l.new(bw.outputs[0],mr.inputs[0]); mr.clamp=False; mr.inputs[1].default_value=0; mr.inputs[2].default_value=1; mr.inputs[3].default_value=.80; mr.inputs[4].default_value=1.0
        no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.1; no.inputs['Detail'].default_value=5; l.new(ge.outputs['Position'],no.inputs['Vector']); m2=n.new('ShaderNodeMapRange'); m2.inputs[1].default_value=.3; m2.inputs[2].default_value=.7; m2.inputs[3].default_value=.93; m2.inputs[4].default_value=1.03; l.new(no.outputs[0],m2.inputs[0])
        mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; l.new(mr.outputs[0],mu.inputs[0]); l.new(m2.outputs[0],mu.inputs[1])
        ins=n.new('ShaderNodeVectorMath'); ins.operation='SCALE'; ins.inputs[0].default_value=(.83,.785,.70); l.new(mu.outputs[0],ins.inputs['Scale'])
        gm=n.new('ShaderNodeVectorMath'); gm.operation='POWER'; l.new(rel.outputs[0],gm.inputs[0]); gm.inputs[1].default_value=(.8,.8,.8)
        ou=n.new('ShaderNodeVectorMath'); ou.operation='MULTIPLY'; l.new(gm.outputs[0],ou.inputs[0]); ou.inputs[1].default_value=(.85,.53,.27); o2=n.new('ShaderNodeVectorMath'); o2.operation='SCALE'; l.new(ou.outputs[0],o2.inputs[0]); l.new(m2.outputs[0],o2.inputs['Scale'])
        mx=n.new('ShaderNodeMix'); mx.data_type='VECTOR'; l.new(ext,mx.inputs[0]); l.new(ins.outputs[0],mx.inputs[4]); l.new(o2.outputs[0],mx.inputs[5]); l.new(mx.outputs[1],b.inputs['Base Color']); edges(m,.008)
    elif I.get('alpha') and k!='stain':        # leaves cut out of photos, light glowing through
        a=n.new('ShaderNodeTexImage'); a.image=img('garden/'+I['alpha']); uv=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,-1,1); l.new(uv.outputs['UV'],mp.inputs[0]); l.new(mp.outputs[0],a.inputs[0]); st=n.new('ShaderNodeMath'); st.operation='GREATER_THAN'; st.inputs[1].default_value=I['at']; l.new(a.outputs[0],st.inputs[0]); b.inputs['Roughness'].default_value=.6
        out=next(x for x in n if x.type=='OUTPUT_MATERIAL'); ng=n.new('ShaderNodeNewGeometry'); l.new(ng.outputs['True Normal'],b.inputs['Normal']); tl=n.new('ShaderNodeBsdfTranslucent'); l.new(ng.outputs['True Normal'],tl.inputs['Normal']); tl.inputs[0].default_value=(.25,.3,.08,1)
        if b.inputs['Base Color'].is_linked: l.new(b.inputs['Base Color'].links[0].from_socket,tl.inputs[0])
        mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.35; l.new(b.outputs[0],mx.inputs[1]); l.new(tl.outputs[0],mx.inputs[2])
        tr=n.new('ShaderNodeBsdfTransparent'); m2=n.new('ShaderNodeMixShader'); l.new(st.outputs[0],m2.inputs[0]); l.new(tr.outputs[0],m2.inputs[1]); l.new(mx.outputs[0],m2.inputs[2]); l.new(m2.outputs[0],out.inputs[0])
        for x in b.inputs['Alpha'].links: l.remove(x)
        b.inputs['Alpha'].default_value=1
    elif k=='shade':         # linen lampshade, lit from inside
        b.inputs['Emission Strength'].default_value=0; out=next(x for x in n if x.type=='OUTPUT_MATERIAL'); tl=n.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(.9,.8,.62,1); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.5; l.new(b.outputs[0],mx.inputs[1]); l.new(tl.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    elif k in('fabric','fabric2','linen','duvet','throw','rug','rug2','canvas') or k.startswith('fabric '):
        b.inputs['Sheen Weight'].default_value=.15; b.inputs['Sheen Roughness'].default_value=.5; b.inputs['Specular IOR Level'].default_value=.1; b.inputs['Roughness'].default_value=1
        if not k.startswith('fabric '): cloth(m,*{'rug':(.007,.004,.003),'rug2':(.007,.004,.003),'linen':(.0018,.016,.0006),'duvet':(.0022,.018,.0008),'throw':(.0034,.012,.0014)}.get(k,(.0032,.010,.0013)))
    elif k in('trav','paving','plinth'): edges(m,.003)
    elif k in('oak','walnut','cab','cabK','frame','trim'): edges(m,.003)
    elif k=='ceramic': b.inputs['Coat Weight'].default_value=.4
    elif k=='mirror': b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=0; b.inputs['Base Color'].default_value=(.9,.92,.92,1)
    elif k=='ceil': b.inputs['Base Color'].default_value=(.84,.82,.775,1)
    if k=='modern_coffee_table_01': b.inputs['Coat Weight'].default_value=.15
    if k in('grass','site_39'):   # soil and short grass under the 3D blades
        tint(m,.35,.5)
for k,(lo,hi) in {'site_41':((.03,.055,.018),(.075,.10,.04)),'site_42':((.72,.66,.55),(.9,.85,.76)),'site_43':((.32,.12,.06),(.45,.2,.1))}.items():   # far trees and houses: each its own tone
    m=bpy.data.materials.get(k)
    if m:
        n=m.node_tree.nodes; oi=n.new('ShaderNodeObjectInfo'); mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*lo,1); mx.inputs[7].default_value=(*hi,1); m.node_tree.links.new(oi.outputs['Random'],mx.inputs[0]); m.node_tree.links.new(mx.outputs[2],bsdf(m).inputs['Base Color'])
for ob in bpy.data.objects:   # stones of the roof that lie in the same plane as the wall below: a hair wider
    if ob.name.startswith(('roof__roof|stone','roof__roof|trim')):
        C=Matrix.Translation((5.24,-5.49,0)); ob.matrix_world=C@Matrix.Diagonal((1.002,1.002,1,1))@C.inverted()@ob.matrix_world
m=bpy.data.materials['cyCore']; bsdf(m).inputs['Base Color'].default_value=(.05,.075,.03,1)
m=bpy.data.materials['cyLeaf']; b=bsdf(m); l=m.node_tree.links; s_=b.inputs['Base Color'].links[0].from_socket; g=m.node_tree.nodes.new('ShaderNodeVectorMath'); g.operation='MULTIPLY'; g.inputs[1].default_value=(2.9,3.0,2.1); tg=[x.to_socket for x in s_.links]; l.new(s_,g.inputs[0])
for x in tg: l.new(g.outputs[0],x)
bpy.context.view_layer.update(); log('materials done')
# ---------------------------------------------------------------- light
sun=bpy.data.lights.new('sun','SUN'); sun.energy=S['sunE']*1.15; sun.color=S['suncol']; sun.angle=.0093*1.5; so=bpy.data.objects.new('sun',sun); sc.collection.objects.link(so)
sx,sy,sz=S['sun']; so.rotation_euler=Vector((sx,-sz,sy)).to_track_quat('Z','Y').to_euler()
def lamp(x,y,z,p,kind,size):
    q=bpy.data.lights.new('l',kind); q.energy=p; q.color=(1,.80,.58)
    if kind=='AREA': q.shape='DISK'; q.size=size
    else: q.shadow_soft_size=size
    o=bpy.data.objects.new('l',q); o.location=P(x,y,z); o.visible_camera=False; o.visible_glossy=False; sc.collection.objects.link(o)
src=open(SITE+'/tools/light/bake.py').read(); a=src.index("for x,z in((4.39,5.6)"); e=src.index('img=bpy.data.images.load(HDR)'); exec(src[a:e])
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; n.clear(); l=w.node_tree.links
hd=next((SITE+'/'+f for f in('../foto-sky.hdr','../foto-sky.exr') if os.path.exists(SITE+'/'+f)),TEX+'sky_1k.hdr')
im=bpy.data.images.load(hd); en=n.new('ShaderNodeTexEnvironment'); en.image=im; en.interpolation='Cubic'
px=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(px); lum=px.reshape(-1,4)[:,:3].mean(1); CL=float(np.percentile(lum,99)); del px
cl=n.new('ShaderNodeVectorMath'); cl.operation='MINIMUM'; cl.inputs[1].default_value=(CL,)*3; bg=n.new('ShaderNodeBackground'); bg.inputs[1].default_value=.85; o=n.new('ShaderNodeOutputWorld'); l.new(en.outputs[0],cl.inputs[0]); l.new(cl.outputs[0],bg.inputs[0]); l.new(bg.outputs[0],o.inputs[0])
# ---------------------------------------------------------------- grass blades around the house
def grass():
    rs=np.random.default_rng(4); gm=bpy.data.materials.new('blade'); n,l,o=fresh(gm); d=n.new('ShaderNodeBsdfDiffuse'); t=n.new('ShaderNodeBsdfTranslucent'); at=n.new('ShaderNodeAttribute'); at.attribute_name='c'
    for q in(d,t): l.new(at.outputs[0],q.inputs[0])
    gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.45; mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.4; l.new(d.outputs[0],mx.inputs[1]); l.new(t.outputs[0],mx.inputs[2]); m2=n.new('ShaderNodeMixShader'); m2.inputs[0].default_value=.05; l.new(mx.outputs[0],m2.inputs[1]); l.new(gl.outputs[0],m2.inputs[2]); l.new(m2.outputs[0],o.inputs[0])
    tufts=[]
    for k in range(6):
        N=1900; x=rs.uniform(-.27,.27,(N,2)); h=rs.gamma(9,.0062,N); a=rs.uniform(0,6.283,N); wd=rs.uniform(.0016,.0032,N); ln=rs.uniform(.2,.9,N)*h; V=np.zeros((N,5,3)); ux=np.c_[np.cos(a),np.sin(a)]; pr=np.c_[-ux[:,1],ux[:,0]]
        for j,(s,ww) in enumerate(((0,-1),(0,1),(.55,-.8),(.55,.8),(1,0))): V[:,j,:2]=x+ux*(ln*s*s)[:,None]+pr*(wd*ww)[:,None]; V[:,j,2]=h*s*(1-.15*s)
        F=[(5*i,5*i+1,5*i+3,5*i+2) for i in range(N)]+[(5*i+2,5*i+3,5*i+4) for i in range(N)]
        me=bpy.data.meshes.new('tuft'); me.from_pydata(V.reshape(-1,3),[],F); c=me.color_attributes.new('c','FLOAT_COLOR','POINT'); dry=rs.random(N)<.1; base=np.array([.085,.135,.028])*rs.uniform(.65,1.35,(N,1)); base[dry]=np.array([.27,.21,.085])*rs.uniform(.7,1.1,(dry.sum(),1))
        col=np.ones((N,5,4)); 
        for j,s in enumerate((.6,.6,.95,.95,1.3)): col[:,j,:3]=base*s
        c.data.foreach_set('color',col.ravel().astype(np.float32)); me.materials.append(gm); tufts.append(me)
    vs=[];fs=[];off=0;ok=[]
    for ob in bpy.data.objects:
        if ob.type!='MESH' or ob.instance_type!='NONE': continue
        k=ob.data.materials[0].name if ob.data.materials else ''; 
        if not ob.name.startswith(('site__','land__')) and k!='paving': continue
        if k in('water','olLeaf','cyLeaf','cyCore','lemLeaf','bougFlower','leafDry','leafOl','leafRed','barkT') or k.startswith('site_4'): continue
        me=ob.data; me.calc_loop_triangles(); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)@np.array(ob.matrix_world.to_3x3()).T+np.array(ob.matrix_world.translation); tr=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',tr)
        vs.append(co); fs.append(tr.reshape(-1,3)+off); off+=len(co); ok.append(np.full(len(tr)//3,k in('grass','site_39')))
    T=bvhtree.BVHTree.FromPolygons(np.concatenate(vs).tolist(),np.concatenate(fs).tolist()); ok=np.concatenate(ok); cam=np.array(v['eye'])[[0,2]]; n_=0; col=bpy.data.collections.new('grass'); sc.collection.children.link(col)
    st=.42; R=26 if VIEW in('ndenja','ngrenia','kuzhina') else 34
    for x in np.arange(-22,46,st):
        for z in np.arange(-22,40,st):
            r=math.hypot(x-cam[0],z-cam[1])
            if r>R or -.3<x<10.8 and -.3<z<11.3: continue
            px,pz=x+rs.uniform(-.1,.1),z+rs.uniform(-.1,.1); good=True; h=None
            for dx,dz in((0,0),(.24,0),(-.24,0),(0,.24),(0,-.24)):
                p=T.ray_cast(Vector((px+dx,-(pz+dz),2.0)),Vector((0,0,-1)))
                if p[0] is None or not ok[p[2]]: good=False; break
                if h is None: h=p[0]; nr=p[1]
            if not good: continue
            ob=bpy.data.objects.new('t',tufts[rs.integers(6)]); s=rs.uniform(.8,1.25)*(1+.25*math.sin(x*.9)*math.sin(z*.8)); ob.matrix_world=Matrix.Translation(h-Vector((0,0,.004)))@nr.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(rs.uniform(0,6.28),4,'Z')@Matrix.Diagonal((1.05,1.05,s,1)); col.objects.link(ob); n_+=1
    log('grass patches',n_)
grass()
# ---------------------------------------------------------------- camera and film
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; eye=P(*v['eye']); at=P(*v['at']); co.location=eye; d=at-eye; flat=Vector((d.x,d.y,0))
co.rotation_euler=flat.to_track_quat('-Z','Y').to_euler(); c.sensor_width=36; c.lens=v['lens']; c.shift_y=(d.z/flat.length)*c.lens/36   # camera level, picture shifted: walls stay upright
c.clip_start=.02; c.clip_end=20000; c.dof.use_dof=True; c.dof.focus_distance=d.length; c.dof.aperture_fstop=v['f']
r=sc.render; r.engine='CYCLES'; r.resolution_x=W; r.resolution_y=int(W/v['shape']); r.threads_mode='FIXED'; r.threads=int(os.environ.get('THREADS','8')); cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.012
cy.max_bounces=12; cy.diffuse_bounces=7; cy.glossy_bounces=6; cy.transmission_bounces=10; cy.transparent_max_bounces=24; cy.sample_clamp_indirect=6; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.blur_glossy=.5
cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_input_passes='RGB_ALBEDO_NORMAL'; cy.denoising_prefilter='ACCURATE'; r.use_persistent_data=False
if os.environ.get('CROP'):   # a cut-out at full size, for checking detail: x0,y0,x1,y1 from the lower left, 0..1
    r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=map(float,os.environ['CROP'].split(','))
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=v['ev']; sc.view_settings.use_white_balance=True; sc.view_settings.white_balance_temperature=v.get('wb',5600 if v['ev']>1.5 else 6000); r.image_settings.file_format='PNG'; r.filepath=OUT
bpy.ops.render.render(write_still=True); log('saved',OUT)
r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'; bpy.data.images['Render Result'].save_render(OUT[:-4]+'.exr',scene=sc)
