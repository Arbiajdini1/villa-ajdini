# Calculates bounced light for the villa. usage: blender -b -P bake.py -- <dir> <hdr> <samples> <size>
import bpy, sys, json, time, math, numpy as np
import os; ONLY=os.environ.get('ONLY','')  # one part (probe, lm, site) at a time, so parts can run side by side
D, HDR, SPP, SIZE = sys.argv[sys.argv.index('--')+1:][:4]; SPP=int(SPP); SIZE=int(SIZE)
J=json.load(open(D+'/scene.json')); BIN=open(D+'/scene.bin','rb').read(); t0=time.time()
log=lambda *a: print('##',round(time.time()-t0,1),*a,flush=True)
LMMATS='zellige basket plaster stone trim trav wood plinth ceil cab cabK oak walnut fabric fabric2 linen duvet throw rug rug2'.split()
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
B=lambda p: np.stack([p[:,0],-p[:,2],p[:,1]],1)
def tris(m):
    p=np.frombuffer(BIN,np.float32,m['count']*3,m['pos']).reshape(-1,3)
    i=np.frombuffer(BIN,np.uint32,m['icount'],m['idx']).astype(np.int64) if m['idx']>=0 else np.arange(m['count'])
    return p,i.reshape(-1,3)
mats={}
def mat(key,col,kind='solid',rough=.8):
    if key in mats: return mats[key]
    m=bpy.data.materials.new(key); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    out=n.new('ShaderNodeOutputMaterial'); d=n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(*[min(.88,c) for c in col],1)
    if kind=='glass':
        g=n.new('ShaderNodeBsdfTransparent'); g.inputs[0].default_value=(.88,.9,.9,1); l.new(g.outputs[0],out.inputs[0])
    elif kind=='sheer':
        tr=n.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=d.inputs[0].default_value; mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.5
        l.new(d.outputs[0],mx.inputs[1]); l.new(tr.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    else: l.new(d.outputs[0],out.inputs[0])
    mats[key]=m; return m
def mesh(name,v,f,materials,mi=None,uv=None):
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',np.asarray(v,np.float32).ravel())
    n,k=f.shape; me.loops.add(n*k); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel())
    me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*k,k,dtype=np.int32))
    for m in materials: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',mi.astype(np.int32))
    if uv is not None: me.uv_layers.new(name='lm').data.foreach_set('uv',uv.astype(np.float32).ravel())
    me.update(calc_edges=True); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); return o
# ---- gather
lm=[]  # (meta index, key, positions): the house
lms=[] # the grounds, in the upper half of the picture
SMATS='stone trav oak walnut paving deck linen throw duvet fabric2 cabK basket potT ceramic barkT'.split()
for k,m in enumerate(J['meta']):
    key=m['n'].split('|')[1] if '|' in m['n'] else ''
    if m['g']=='caps' or key in('water',): continue
    if m['cut']>0 and not key in('olLeaf','cyLeaf'): continue
    if m['cut']>0: continue
    p,i=tris(m)
    if key=='stain' or key.startswith('leaf') and m['g']=='site': continue
    if key in SMATS and m['g']=='site' or key=='paving': lms.append((k,key,p)); continue
    if key in LMMATS and m['g'] in('ground','first','roof'): lm.append((k,key,p)); continue
    kind='glass' if key=='glass' else 'sheer' if key=='curtain' else 'solid'
    mesh(m['n'] or 'x',B(p),i,[mat(key+str(m['col']),m['col'],kind)])
# ---- unwrap: grow charts of roughly flat, connected triangles; project; pack
# outdoors only what stands near the house and the pool gets a place in the picture, plus all paving and decking
inside=lambda c:(c[:,0]>-3)&(c[:,0]<34)&(c[:,2]>-13.5)&(c[:,2]<37)&~((c[:,2]>15)&(np.abs(c[:,0]-4.4)>4.5))&(c[:,1]>-.2)
def unwrap(lm,name,grounds=False):
    P=np.concatenate([p for _,_,p in lm]).astype(np.float64); nt=len(P)//3; V=P.reshape(nt,3,3)
    src=np.concatenate([np.full(len(p)//3,j) for j,(_,_,p) in enumerate(lm)])
    N=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]); A=np.linalg.norm(N,axis=1); good=A>1e-9; CC=V.mean(1); good&= inside(CC) if grounds else True; N=N/np.maximum(A,1e-12)[:,None]; A*=.5
    q=np.round(P*2e3).astype(np.int64); _,wid=np.unique(np.c_[q,np.repeat(src,3)],axis=0,return_inverse=True); W=wid.reshape(nt,3)
    from collections import defaultdict
    E=defaultdict(list)
    for t in range(nt):
        if good[t]:
            a,b,c=W[t]
            for x,y in((a,b),(b,c),(c,a)): E[(x,y) if x<y else (y,x)].append(t)
    chart=np.full(nt,-1); charts=[]
    adj=[[] for _ in range(nt)]
    for ts in E.values():
        if len(ts)<9:
            for x in ts:
                for y in ts:
                    if x!=y: adj[x].append(y)
    for s in np.argsort(-A):
        if chart[s]>=0 or not good[s]: continue
        c=len(charts); chart[s]=c; st=[s]; mem=[s]; n0=N[s]
        while st:
            t=st.pop()
            for y in adj[t]:
                if chart[y]<0 and N[y]@n0>.62: chart[y]=c; st.append(y); mem.append(y)
        charts.append((np.array(mem),n0))
    rect=[]
    for mem,n in charts:
        a=np.array([0,1,0]) if abs(n[1])<.7 else np.array([1,0,0]); u=np.cross(a,n); u/=np.linalg.norm(u); v=np.cross(n,u)
        pts=V[mem].reshape(-1,3); uv=np.c_[pts@u,pts@v]; uv-=uv.min(0); rect.append((uv,uv.max(0)))
    log('charts',len(charts),'tris',nt,'area',A.sum())
    def pack(dens):
        # shelf packing, tallest first; long side along u
        it=[]
        for i,(uv,s) in enumerate(rect):
            w,h=[int(math.ceil(x*dens))+1 for x in s]; r=h>w; it.append((min(w,h),max(w,h),r,i))
        it.sort(reverse=True); x=y=1; sh=0; pos={}
        for h,w,r,i in it:
            if w+2>SIZE: return None
            if x+w+2>SIZE: x=1; y+=sh+2; sh=0
            if y+h+2>SIZE: return None
            pos[i]=(x,y,r); x+=w+2; sh=max(sh,h)
        return pos
    lo,hi=2.,400.
    for _ in range(18):
        mid=(lo+hi)/2
        if pack(mid): lo=mid
        else: hi=mid
    pos=pack(lo); log('texels per metre',lo)
    UV=np.zeros((nt*3,2))
    for i,(mem,_) in enumerate(charts):
        uv,s=rect[i]; x,y,r=pos[i]; uv=uv*lo
        if r: uv=uv[:,::-1]
        UV[(mem[:,None]*3+np.arange(3)).ravel()]=(uv+[x+.5,y+.5])/SIZE
    # ---- lightmapped mesh; plaster is white inside and ochre outside
    C=V.mean(1); ext=(np.abs(N[:,0])>.9)&((C[:,0]<.01)|(C[:,0]>10.47)) | (np.abs(N[:,2])>.9)&((C[:,2]<.01)|(C[:,2]>10.965))
    ml=[]; mi=np.zeros(nt,int); s=0
    for k,key,p in lm:
        n=len(p)//3; col=(.82,.8,.76) if key=='ceil' else (.42,.25,.16) if key=='rug' else J['meta'][k]['col']
        if key=='plaster':
            ml+= [mat('plIn',(.86,.82,.74)),mat('plOut',(.8,.5,.27))]; mi[s:s+n]=len(ml)-2+ext[s:s+n]
        elif grounds: ml.append(mat('S'+key,J['meta'][k]['col'])); mi[s:s+n]=len(ml)-1
        else: ml.append(mat('L'+key,col)); mi[s:s+n]=len(ml)-1
        s+=n
    ob=mesh(name,B(P),np.arange(nt*3).reshape(-1,3),ml,mi,UV)
    return ob,UV,np.repeat(chart,3)
LM,UV,CH=unwrap(lm,'LM'); LMS,UVS,CHS=unwrap(lms,'LMS',True)
# far ground so the horizon does not glow from below
g=mesh('far',np.array([[-400,-400,-3.6],[400,-400,-3.6],[400,400,-3.6],[-400,400,-3.6]]),np.array([[0,1,2,3]]),[mat('far',(.15,.16,.07))])
# ---- probes: little cubes, one texel per side
G0=np.array([-.8,-.2,-.8]); STEP=.4; DIM=np.array([31,20,32])
gx,gy,gz=np.meshgrid(*[np.arange(d) for d in DIM],indexing='ij'); order=np.argsort((gz*DIM[1]+gy)*DIM[0]+gx,axis=None)
PP=np.c_[gx.ravel(),gy.ravel(),gz.ravel()][order]*STEP+G0; np_=len(PP)
dirs=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]; quads=[]
for d in dirs:
    d=np.array(d,float); a=np.array([0,1,0.]) if d[1]==0 else np.array([1,0,0.]); u=np.cross(a,d); v=np.cross(d,u)
    quads.append(np.array([d-u-v,d+u-v,d+u+v,d-u+v])*.006)
Q=np.array(quads); PV=(PP[:,None,None,:]+Q[None]).reshape(-1,3); nq=np_*6; PW=512; PH=int(math.ceil(nq/PW))
qx=(np.arange(nq)%PW)[:,None]; qy=(np.arange(nq)//PW)[:,None]; cu=np.array([0,1,1,0]); cv=np.array([0,0,1,1])
PUV=np.stack([(qx+cu)/PW,(qy+cv)/PH],2).reshape(-1,2)
PO=mesh('probes',B(PV),np.arange(nq*4).reshape(-1,4),[mat('probe',(.5,.5,.5))],None,PUV)
# ---- light
sun=bpy.data.lights.new('sun','SUN'); sun.energy=J['sunE']; sun.color=J['suncol']; sun.angle=.0093
so=bpy.data.objects.new('sun',sun); sc.collection.objects.link(so)
from mathutils import Vector
sx,sy,sz=J['sun']; so.rotation_euler=Vector((sx,-sz,sy)).to_track_quat('Z','Y').to_euler()
lamps=[]
def lamp(x,y,z,W,kind,size):
    l=bpy.data.lights.new('l',kind); l.energy=W; l.color=(1,.76,.52)
    if kind=='AREA': l.shape='DISK'; l.size=size
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l); o.location=(x,-z,y); sc.collection.objects.link(o); lamps.append(o)
for x,z in((4.39,5.6),(4.39,9.3),(1.9,4.9),(1.9,6.44),(3.03,7.8)): lamp(x,3.33,z,5,'AREA',.34)
for x,z in((4.39,4.9),(3.7,9.0),(1.9,4.9),(1.9,6.5)): lamp(x,6.41,z,5,'AREA',.34)
lamp(2.6,3.33,2.1,8,'AREA',.34)
for x,z in((2.7,2.0),(7.95,1.9),(7.95,5.45),(7.95,9.2)): lamp(x,6.41,z,8,'AREA',.34)
# bedside and desk lamps: light above and below the shade
for f,L_ in((.443,((.46,.45),(.46,2.665))),(3.693,((.46,.55),(.46,2.75),(6.84,.5),(9.05,.5),(6.94,4.14),(9.13,4.14),(6.81,10.52),(9.0,10.52)))):
    for x,z in L_: lamp(x,f+1.0,z,1.6,'POINT',.05); lamp(x,f+.7,z,1.1,'POINT',.05)
for f,x,z in((.443,4.8,.78),(3.693,4.88,.5),(3.693,8.0,3.55),(3.693,8.0,7.05),(3.693,8.0,7.57),(.503,4.95,8.88)): lamp(x,f+.99,z,1.0,'POINT',.05); lamp(x,f+.76+.22,z,1.4,'POINT',.05)
for x,z,y in((7.25,5.72,2.5),(8.05,5.72,2.5),(7.55,8.65,2.4),(8.55,8.65,2.4)): lamp(x,y,z,7,'POINT',.06)
img=bpy.data.images.load(HDR); a=np.empty(img.size[0]*img.size[1]*4,np.float32); img.pixels.foreach_get(a); a=a.reshape(-1,4)
lum=a[:,:3].mean(1); log('hdr percentiles',[round(float(np.percentile(lum,p)),3) for p in(5,50,90,99,99.9,100)])
CL=float(np.percentile(lum,99)); a[:,:3]*=np.minimum(1,CL/np.maximum(lum,1e-6))[:,None]
sk=bpy.data.images.new('sky',*img.size,float_buffer=True); sk.colorspace_settings.name=img.colorspace_settings.name; sk.pixels.foreach_set(a.ravel()); sk.update(); sk.pack()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; bg=n.get('Background') or n.new('ShaderNodeBackground')
ot=next((x for x in n if x.type=='OUTPUT_WORLD'),None) or n.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0],ot.inputs[0])
e=n.new('ShaderNodeTexEnvironment'); e.image=sk; w.node_tree.links.new(e.outputs[0],bg.inputs[0])
sc.render.engine='CYCLES'; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('THREADS','10')); cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.max_bounces=10; cy.diffuse_bounces=8; cy.use_adaptive_sampling=False
cy.transparent_max_bounces=16; cy.sample_clamp_indirect=6; cy.caustics_reflective=cy.caustics_refractive=False
if ONLY in('','lm'): bpy.ops.wm.save_as_mainfile(filepath=D+'/villa.blend')
def bake(ob,wd,ht,world,sunE,passes,margin):
    im=bpy.data.images.new('b',wd,ht,float_buffer=True,alpha=False); im.colorspace_settings.name='Non-Color'
    for m in ob.data.materials:
        nd=m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image=im; m.node_tree.nodes.active=nd
    bg.inputs[1].default_value=world; so.hide_render=sunE==0
    for o in lamps: o.hide_render=sunE!=0
    for o in sc.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active=ob
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes,margin=margin,margin_type='EXTEND',use_clear=True)
    r=np.empty(wd*ht*4,np.float32); im.pixels.foreach_get(r); bpy.data.images.remove(im); return r.reshape(ht,wd,4)[:,:,:3]
r={}
for nm,ob,wd,ht,mg in(('probe',PO,PW,PH,0),('lm',LM,SIZE,SIZE,3),('site',LMS,SIZE,SIZE,3)):
    if ONLY and nm!=ONLY: continue
    PO.hide_render= ob is not PO
    if ob is PO: cy.samples=SPP*3
    else: cy.samples=SPP//2 if ob is LMS else SPP
    for ps,wv,s_,pf in(('sky',.85,0,{'DIRECT','INDIRECT'}),('sun',0,1,{'INDIRECT'})):
        r[nm+'_'+ps]=bake(ob,wd,ht,wv,s_,pf,mg); log(nm,ps,'mean',r[nm+'_'+ps].mean(),'max',r[nm+'_'+ps].max())
UV=np.where((CH>=0)[:,None],UV*[1,.5],0); UVS=np.where((CHS>=0)[:,None],UVS*[1,.5]+[0,.5],0); lm+=lms
np.savez(D+f'/out{ONLY}.npz',**r,uv=np.concatenate([UV,UVS]),counts=[len(p) for _,_,p in lm],names=[J['meta'][k]['n'] for k,_,_ in lm],G0=G0,STEP=STEP,DIM=DIM,clamp=CL)
log('done')
