import cv2,numpy as np,sys,glob,os
from PIL import Image
S=os.path.dirname(os.path.abspath(__file__))+'/';O=S+'../../images/bakery/'
os.makedirs(O+'turn',exist_ok=True)
def done(f,o,size,q,h):
    im=np.array(Image.open(S+f)).astype(np.float32); a=im[...,3]/255; H,W=a.shape
    bg=np.array([243,195,155],np.float32); flat=im[...,:3]*a[...,None]+bg*(1-a[...,None])
    c=cv2.fastNlMeansDenoisingColored(cv2.cvtColor(flat.astype(np.uint8),cv2.COLOR_RGB2BGR),None,h,h,5,15); c=cv2.cvtColor(c,cv2.COLOR_BGR2RGB).astype(np.float32)
    solid=a>.985; near=cv2.dilate((a>.9).astype(np.uint8),np.ones((3,3)))>0
    rgb=np.where(solid[...,None],c,im[...,:3])
    # soft shadow: smooth it and let it fade before the picture ends
    core=cv2.morphologyEx((a>.93).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)))
    sh=np.where(core>0,np.nan,a); m=(core==0).astype(np.float32); s0=cv2.GaussianBlur(np.where(core>0,0,a),(0,0),9*W/1080); w=cv2.GaussianBlur(m,(0,0),9*W/1080); s=s0/np.maximum(w,1e-3)
    x=np.linspace(0,1,W);y=np.linspace(0,1,H); st=lambda v,e:np.clip(v/e,0,1)**2*(3-2*np.clip(v/e,0,1)); fade=np.outer(np.minimum(1,st(1-y,.16)),st(x,.10)*st(1-x,.14))
    edge=near&(core==0)&(a>s+.12)
    al=np.where(core>0,a,np.where(edge,a,s*fade)); 
    shc=(core==0)&~edge; rgb[shc]=[70,30,14]
    out=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8),'RGBA')
    if size and size!=W: out=out.resize((size,H*size//W),Image.LANCZOS)
    out.save(O+o,**({} if o.endswith('png') else dict(quality=q,method=6))); return os.path.getsize(O+o)
def frame(i): cv2.setNumThreads(1); return done('turn-%02d.png'%i,'turn/k%d.png'%i,760,72,7)
def mid(i): # the frame halfway between two rendered ones
    A,B=[np.array(Image.open(O+'turn/k%d.png'%k)).astype(np.float32) for k in (i,i+1)]; bg=np.array([243,195,155])
    for x in (A,B): x[...,:3]*=x[...,3:]/255
    g=lambda x:cv2.cvtColor((x[...,:3]+bg*(1-x[...,3:]/255)).clip(0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY)
    d=cv2.DISOpticalFlow_create(2);f=d.calc(g(A),g(B),None);r=d.calc(g(B),g(A),None);h,w=f.shape[:2];Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    m=(cv2.remap(A,X-f[...,0]/2,Y-f[...,1]/2,1)+cv2.remap(B,X-r[...,0]/2,Y-r[...,1]/2,1))/2; m[...,:3]/=np.maximum(m[...,3:]/255,1e-3)
    Image.fromarray(m.clip(0,255).astype(np.uint8),'RGBA').save(O+'turn/%d.webp'%(2*i+1),quality=68,method=4)
def turn():
    from concurrent.futures import ProcessPoolExecutor as P
    with P(5) as p: list(p.map(frame,range(17))); list(p.map(mid,range(16)))
    for i in range(17): Image.open(O+'turn/k%d.png'%i).save(O+'turn/%d.webp'%(2*i),quality=68,method=4)
    for i in range(17): os.remove(O+'turn/k%d.png'%i)
    return sum(os.path.getsize(O+'turn/%d.webp'%i) for i in range(33))
if __name__=='__main__':
    for j in sys.argv[1:]:
        if j=='cake': print(j,done('turn-08.png','cake.webp',0,86,5))
        if j=='pastry': print(j,done('pastry.png','pastries.webp',0,86,3))
        if j=='turn': print(j,turn())
