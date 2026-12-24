import sys,os,time,pickle,io,base64,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lade import *
from PIL import Image
import jax,jax.numpy as jnp,optax
from jax import lax,random
N=96;MM=float(os.environ.get('KI_MM','.5')) # mm je Bildpunkt, .75 = weiter Blick
def init(key,ch=(8,16,32,48),inp=9):
    P={};ks=iter(random.split(key,40))
    def c(n,i,o,k=3):P[n]={'w':random.normal(next(ks),(k,k,i,o))*np.sqrt(2/(k*k*i)),'b':jnp.zeros(o)}
    c('a0',inp,ch[0]);c('a1',ch[0],ch[0]);i=ch[0]
    for l,o in enumerate(ch[1:],1):c(f'd{l}',i,o);c(f'e{l}',o,o);i=o
    c('m1',i,i);c('m2',i,i)
    for l in(3,2,1):o=ch[l-1];c(f'u{l}',ch[l]+o,o);c(f'v{l}',o,o)
    c('o',ch[0],1,1);return P
def conv(p,x,s=1,d=1):return lax.conv_general_dilated(x,p['w'],(s,s),'SAME',rhs_dilation=(d,d),dimension_numbers=('NHWC','HWIO','NHWC'))+p['b']
def netz(P,x):
    r=jax.nn.relu;x=r(conv(P['a0'],x));x=r(conv(P['a1'],x));S=[x]
    for l in(1,2,3):x=r(conv(P[f'd{l}'],x,2));x=x+r(conv(P[f'e{l}'],x));S.append(x)
    x=x+r(conv(P['m1'],x,1,2));x=x+r(conv(P['m2'],x,1,3))
    for l in(3,2,1):
        x=jnp.repeat(jnp.repeat(x,2,1),2,2);x=r(conv(P[f'u{l}'],jnp.concatenate([x,S[l-1]],-1)));x=x+r(conv(P[f'v{l}'],x))
    return conv(P['o'],x)[...,0].reshape(x.shape[0],-1)
B_=jnp.array(B)
def feldj(x,y):
    r=jnp.hypot(x,y);s=(((jnp.degrees(jnp.arctan2(x,y))+369)%360)//18).astype(int)%20
    ring=jnp.where((r>=99)&(r<=107),1,jnp.where(r>=162,2,0))
    return jnp.where(r<=6.35,1,jnp.where(r<=15.9,2,jnp.where(r>170,0,3+20*ring+s)))
u=(jnp.arange(N)-N/2+.5)*MM;GX,GY=jnp.meshgrid(u,-u) # mm, y nach oben
def ein(v,n,x,y,a):
    "a: winkel,spiegel,skala,dx,dy,licht6"
    c,s=jnp.cos(a[0]),jnp.sin(a[0]);X=GX*a[1];ox=(X*c-GY*s)*a[2]+a[3];oy=(X*s+GY*c)*a[2]+a[4]
    co=jnp.stack([80-.5-oy/MM,80-.5+ox/MM]);f=lambda im:jnp.stack([jax.scipy.ndimage.map_coordinates(im[...,k],co,1,mode='nearest') for k in range(3)],-1)
    V,Q=f(v)/255.,f(n)/255.;g=lambda z:jnp.clip(z,0,1)**a[5]*(1+a[6:9])+a[9];V,Q=g(V),g(Q)
    return jnp.concatenate([V-.4,Q-.4,(Q-V)*2],-1),feldj(x+ox,y+oy),ox,oy
einb=jax.jit(jax.vmap(ein))
def zuf(r,b):
    return np.stack([r.uniform(0,2*np.pi,b),r.choice([-1,1],b),r.uniform(.88,1.14,b),r.uniform(-9,9,b),r.uniform(-9,9,b),r.uniform(.7,1.4,b),*[r.uniform(-.12,.12,b) for _ in range(3)],r.uniform(-.04,.04,b)],1).astype('f')
ANK=.1;SYN=.8 # Anteil kuenstlicher Wuerfe im Verhaeltnis zu den echten
def verlust(P,x,F,ox,oy,f,ank,zx=0.,zy=0.):
    l=jax.nn.log_softmax(netz(P,x));m=(F.reshape(len(f),-1)==f[:,None]);da=m.any(1)
    a=-jax.scipy.special.logsumexp(jnp.where(m,l,-1e9),1);zx=jnp.reshape(zx,(-1,1,1));zy=jnp.reshape(zy,(-1,1,1));h=-((ox-zx)**2+(oy-zy)**2)/(2*2.**2);h=jax.nn.softmax(h.reshape(len(f),-1));z=-(h*l).sum(1)
    return (jnp.where(da,jnp.minimum(a,8.),0)+ank*z).mean()
def lern(D,schritte,seed=0,P=None,lr=2e-3,bs=16):
    V=np.stack([d['v'] for d in D]).astype('f');Q=np.stack([d['n'] for d in D]).astype('f');X=np.array([d['x'] for d in D],'f');Y=np.array([d['y'] for d in D],'f');f=np.array([d['f'] for d in D])
    ank=np.array([d['c'] is not None and d['c']>.45 and int(feld(np.array(d['x']),np.array(d['y'])))==d['f'] for d in D]).astype('f')*ANK
    syn=np.array(['tx' in d for d in D]);ank=np.where(syn,.4,ank).astype('f');ZX=np.array([d.get('tx',d['x'])-d['x'] for d in D],'f');ZY=np.array([d.get('ty',d['y'])-d['y'] for d in D],'f');ank=np.where(np.hypot(ZX,ZY)>25,0,ank).astype('f')
    P=P or init(random.PRNGKey(seed));opt=optax.chain(optax.clip_by_global_norm(1.),optax.adamw(optax.warmup_cosine_decay_schedule(0,lr,60,schritte,1e-5),weight_decay=1e-3));st=opt.init(P);r=np.random.default_rng(seed)
    @jax.jit
    def step(P,st,v,q,x,y,a,f,an,zx,zy):
        I,F,ox,oy=jax.vmap(ein)(v,q,x,y,a);L,g=jax.value_and_grad(verlust)(P,I,F,ox,oy,f,an,zx,zy);u,st=opt.update(g,st,P);return optax.apply_updates(P,u),st,L
    # korrigierte Pfeile etwas öfter zeigen
    w=np.array([2. if d.get('fix') else 1. for d in D]);
    if syn.any():w[syn]*=w[~syn].sum()*SYN/w[syn].sum()
    w/=w.sum();t=time.time();s=0
    for i in range(schritte):
        k=r.choice(len(D),bs,p=w);P,st,L=step(P,st,V[k],Q[k],X[k],Y[k],zuf(r,bs),f[k],ank[k],ZX[k],ZY[k]);s+=float(L)
        if i%200==199:print(f'  {i+1} {s/200:.3f} {time.time()-t:.0f}s',flush=True);s=0
    return P
vor=jax.jit(lambda P,x:jax.nn.softmax(netz(P,x)))
TTA=np.array([[w,m,1,dx,dy,1,0,0,0,0] for w,m,dx,dy in[(0,1,0,0),(.25,1,3,0),(-.25,1,-3,0),(0,-1,0,3),(.2,-1,0,-3),(-.2,-1,2,2)]],'f')
def lies(P,d):
    k=len(TTA);I,F,ox,oy=einb(np.repeat(d['v'][None].astype('f'),k,0),np.repeat(d['n'][None].astype('f'),k,0),np.full(k,d['x'],'f'),np.full(k,d['y'],'f'),TTA)
    p=np.asarray(vor(P,I));m=np.bincount(np.asarray(F).ravel(),weights=p.ravel(),minlength=63)/k;px=(p*np.asarray(ox).reshape(k,-1)).sum()/k;py=(p*np.asarray(oy).reshape(k,-1)).sum()/k
    return int(m.argmax()),float(m.max()),d['x']+px,d['y']+py
def name(f):return'0'if f==0 else'Bull'if f==1 else'25'if f==2 else' TD'[(f-3)//20].strip()+str(B[(f-3)%20])
def kunst(liste):
    O=[]
    for n in liste:
        for d in json.load(open(S+f's{n}.json')):
            im=np.asarray(Image.open(io.BytesIO(base64.b64decode(d.pop('png').split(',')[1]))).convert('RGB'));d['v']=im[:,:160];d['n']=im[:,160:];d['f']=fid(d['so']);d['satz']=100;O.append(d)
    return O
def sauber(D):
    "Ausschnitte ohne neuen Pfeil ganz weg; fast verdeckte und widerspruechliche nur beim Lernen weg"
    g=np.arange(160)-79.5;rr=np.hypot(*np.meshgrid(g,g))<36;O=[]
    for d in D:
        e=float((np.abs(d['n'].astype(int)-d['v'].astype(int)).max(-1)[rr]>40).mean());d['neu']=e;d['gut']=e>=.015 and not(d['satz']==7 and d['so']=='20' and d['l']=='5')
        if e>=.005:O.append(d)
    return O
if __name__=='__main__':
    # python ki.py <weggelassene Saetze, z. B. 5,7 oder alle> <Schritte> <kuenstliche Saetze 1,2,3> <Name>
    D=sauber(lade());n=int(sys.argv[2]);X=kunst(sys.argv[3].split(',')) if sys.argv[3]!='-' else [];weg=[] if sys.argv[1]=='alle' else list(map(int,sys.argv[1].split(',')))
    P=lern([d for d in D if d['gut'] and d['satz'] not in weg]+X,n,1);pickle.dump(jax.tree.map(np.asarray,P),open(S+sys.argv[4]+'.pkl','wb'))
    for s in weg:
        T=[d for d in D if d['satz']==s];R=[lies(P,d) for d in T];print('Satz',s,len(T),'alt',sum(int(feld(np.array(d['x']),np.array(d['y'])))==d['f'] for d in T),'KI',sum(r[0]==d['f'] for r,d in zip(R,T)),flush=True)
