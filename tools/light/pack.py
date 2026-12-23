# out.npz -> gi.webp (light on surfaces, sqrt-encoded) + gi.bin (uv per vertex, light in the air)
import bpy, sys, json, numpy as np, os
D,OUT=sys.argv[sys.argv.index('--')+1:][:2]
Z={}
for n in('','probe','lm','site'):
    if os.path.exists(D+f'/out{n}.npz'): Z.update(np.load(D+f'/out{n}.npz'))
S=Z['lm_sky'].shape[0]
MAX=1.0
def enc(x): return np.sqrt(np.clip(x/MAX,0,1))
# Intel Open Image Denoise (ships with Blender), lightmap mode
import ctypes, glob, time
def oidn(x):
    p=glob.glob(os.path.dirname(bpy.app.binary_path)+'/**/OpenImageDenoise.dll',recursive=True)[0]; os.add_dll_directory(os.path.dirname(p))
    l=ctypes.CDLL(p); V=ctypes.c_void_p; Z_=ctypes.c_size_t
    for f in('oidnNewDevice','oidnNewFilter'): getattr(l,f).restype=V
    d=V(l.oidnNewDevice(1)); l.oidnCommitDevice(d); f=V(l.oidnNewFilter(d,b'RT'))
    x=np.ascontiguousarray(x,np.float32); y=np.zeros_like(x); h,w,_=x.shape
    l.oidnSetSharedFilterImage.argtypes=[V,ctypes.c_char_p,V,ctypes.c_int,Z_,Z_,Z_,Z_,Z_]
    for n,a in((b'color',x),(b'output',y)): l.oidnSetSharedFilterImage(f,n,a.ctypes.data_as(V),3,w,h,0,0,0)
    l.oidnSetFilterBool.argtypes=[V,ctypes.c_char_p,ctypes.c_bool]; l.oidnSetFilterBool(f,b'hdr',True)
    l.oidnCommitFilter(f); l.oidnExecuteFilter(f)
    m=ctypes.c_char_p(); 
    if l.oidnGetDeviceError(d,ctypes.byref(m)): print('## oidn',m.value)
    return y
def clean(L):
    s=L.sum(2); m=(s>0)&(sum(np.roll(s,(a,b),(0,1)) for a in(-1,0,1) for b in(-1,0,1))/9>.015); # what is buried inside another piece counts as empty
    L=np.minimum(L,4.); raw=L; L=L.copy(); f=m.copy()
    for _ in range(12):   # empty texels (gaps, dark corners) take their neighbours' light, so nothing dark bleeds in
        a=np.zeros_like(L); c=np.zeros(f.shape,np.float32)
        for sy in(-1,0,1):
            for sx in(-1,0,1): g=np.roll(f,(sy,sx),(0,1)); c+=g; a+=np.roll(L,(sy,sx),(0,1))*g[:,:,None]
        n_=(~f)&(c>0); L[n_]=a[n_]/c[n_][:,None]; f|=n_
    L=oidn(L)
    print('## denoised, mean',raw[m].mean(),L[m].mean())
    # last grain in dim corners: average neighbours of similar brightness, so real shadow edges stay
    for _ in range(3):
        y=L.sum(2)+1e-4; a=np.zeros_like(L); c=np.zeros(y.shape,np.float32)
        for sy in range(-2,3):
            for sx in range(-2,3):
                q=np.roll(y,(sy,sx),(0,1)); w=np.exp(-(sx*sx+sy*sy)/5-(np.log(q/y)/.3)**2).astype(np.float32); c+=w; a+=np.roll(L,(sy,sx),(0,1))*w[:,:,None]
        L=a/c[:,:,None]
    return L
L=np.concatenate([clean(Z[k+'_sky']+Z[k+'_sun']) for k in('lm','site')])
im=bpy.data.images.new('g',S,2*S,alpha=False); im.colorspace_settings.name='Non-Color'
px=np.ones((2*S,S,4),np.float32); px[:,:,:3]=enc(L); im.pixels.foreach_set(px.ravel()); im.update()
sc=bpy.context.scene; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='WEBP'; sc.render.image_settings.quality=90; sc.render.image_settings.color_mode='RGB'
im.save_render(OUT+'/gi.webp',scene=sc)
dx,dy,dz=[int(v) for v in Z['DIM']]; n=dx*dy*dz
P=(Z['probe_sky']*float(os.environ.get('SKY','1'))+Z['probe_sun']).reshape(-1,3)[:n*6].reshape(n,6,3).transpose(1,0,2).reshape(6,dz,dy,dx,3)
bad=P.sum((0,4))<.004; print('## probes in solids',bad.sum(),'of',n)
P=P.copy()
for _ in range(6):
    if not bad.any(): break
    g=(~bad).astype(np.float32); a=np.zeros_like(P); c=np.zeros_like(g)
    for ax in(0,1,2):
        for s in(1,-1):
            r=np.roll(g,s,ax); idx=[slice(None)]*3; idx[ax]=0 if s==1 else -1; r[tuple(idx)]=0
            c+=r; a+=np.roll(P,s,ax+1)*r[None,:,:,:,None]
    f=bad&(c>0); P[:,f]=(a/np.maximum(c,1)[None,:,:,:,None])[:,f]; bad=bad&~f
pb=np.full((6*n,4),255,np.uint8); pb[:,:3]=np.round(enc(P).reshape(-1,3)*255)
uv=np.round(np.clip(Z['uv'],0,1)*65535).astype('<u2')
h=json.dumps(dict(max=MAX,g0=Z['G0'].tolist(),step=float(Z['STEP']),dim=[dx,dy,dz],m=[[str(a),int(b)] for a,b in zip(Z['names'],Z['counts'])])).encode(); h+=b' '*((-len(h)-4)%4)
open(OUT+'/gi.bin','wb').write(np.uint32(len(h)).tobytes()+h+pb.tobytes()+uv.tobytes())
print('## webp',os.path.getsize(OUT+'/gi.webp')//1024,'KB bin',os.path.getsize(OUT+'/gi.bin')//1024,'KB max',L.max(), 'p99.9',np.percentile(L,99.9))
