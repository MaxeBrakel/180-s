"""Zweite Stufe der Pfeil-KI: weiter Ausschnitt (288 Punkte), dazu die Antwort „hier steckt keine Spitze“. Im Zweifel wird daneben weitergesucht.
KI_DIR=… python suche.py <Startnetz> <weggelassene Sätze oder -> <Schritte> <Name>"""
import sys;from ki import *
W=288;AB=float(os.environ.get('KI_AB','45'));SUCHEN=float(os.environ.get('KI_SUCHEN','.5'))
def rahmen(im):
    h=im.shape[0]
    if h==W:return im
    p=(W-h)//2;return np.pad(im,((p,W-h-p),(p,W-h-p),(0,0)),mode='edge')
def laden():
    D=lade2();g=np.arange(W)-W/2+.5;rr=np.hypot(*np.meshgrid(g,g))<36;O=[]
    for d in D:
        d['neu']=float((np.abs(d['n'].astype(int)-d['v'].astype(int)).max(-1)[rr]>40).mean())
        d['gut']=not(d['satz']%20==7 and d['so']=='20' and d['l']=='5') and not((d['id'],d['k']) in RAUS)
        O.append(d)
    return O
# von Hand gesichtet: Vorgabe passt nicht zum Bild
RAUS=set(map(tuple,json.load(open(S+'raus.json')))) if os.path.exists(S+'raus.json') else set()
def lade2():
    D=[]
    for n in range(3,60):
        if not os.path.exists(S+f'd{n}.json'):continue
        for d in sorted(json.load(open(S+f'd{n}.json')),key=lambda d:(d['t'],d['k'])):
            im=np.asarray(Image.open(io.BytesIO(base64.b64decode(d.pop('png').split(',')[1]))).convert('RGB'));w=im.shape[0];d['v']=im[:,:w];d['n']=im[:,w:];d['satz']=n;d['f']=fid(d['so']);D.append(d)
    return D
def ein2(v,n,x,y,a):   # die Ausschnitte haben immer .5 mm je Punkt, geschaut wird mit MM
    c,s=jnp.cos(a[0]),jnp.sin(a[0]);X=GX*a[1];ox=(X*c-GY*s)*a[2]+a[3];oy=(X*s+GY*c)*a[2]+a[4]
    co=jnp.stack([W/2-.5-oy/.5,W/2-.5+ox/.5]);f=lambda im:jnp.stack([jax.scipy.ndimage.map_coordinates(im[...,k],co,1,mode='nearest') for k in range(3)],-1)
    V,Q=f(v)/255.,f(n)/255.;g=lambda z:jnp.clip(z,0,1)**a[5]*(1+a[6:9])+a[9];V,Q=g(V),g(Q)
    return jnp.concatenate([V-.4,Q-.4,(Q-V)*2],-1),feldj(x+ox,y+oy),ox,oy
def logp(P,x):
    "letzte Stelle: keine Spitze im Ausschnitt"
    z=netz(P,x);return jax.nn.log_softmax(jnp.concatenate([z,jnp.zeros((z.shape[0],1))],1))
def verl(P,x,F,ox,oy,f,ank,zx,zy,sicher):
    l=logp(P,x);b=len(f);m=F.reshape(b,-1)==f[:,None];q=l[:,:-1];ln=l[:,-1];e=jnp.zeros_like
    zx=zx[:,None,None];zy=zy[:,None,None];r2=(ox-zx)**2+(oy-zy)**2;drin=r2.reshape(b,-1).min(1)<1.;nah=r2.reshape(b,-1).min(1)<16.
    fe=-jax.scipy.special.logsumexp(jnp.where(m,q,-1e9),1);h=jax.nn.softmax((-r2/8.).reshape(b,-1));an=-(h*q).sum(1)
    offen=-jnp.logaddexp(-fe,ln)              # Spitze nicht genau bekannt: im Feld oder nicht im Ausschnitt
    L=jnp.where(sicher>0,jnp.where(drin,jnp.minimum(fe,8.)+ank*an,jnp.where(nah,0.,-ln)),jnp.minimum(offen,8.));return L.mean()
def lern2(D,n,P,seed=1,lr=1.2e-3,bs=16):
    V=np.stack([rahmen(d['v']) for d in D]);Q=np.stack([rahmen(d['n']) for d in D]);A=lambda k:np.array(k,'f')
    X=A([d['x'] for d in D]);Y=A([d['y'] for d in D]);f=np.array([d['f'] for d in D]);syn=np.array(['tx' in d for d in D])
    ZX=A([d.get('tx',d['x'])-d['x'] for d in D]);ZY=A([d.get('ty',d['y'])-d['y'] for d in D])
    passt=np.array([int(feld(np.array(d['x']),np.array(d['y'])))==d['f'] and (d['c'] or 0)>.45 for d in D]);si=A(syn|passt);ank=A(np.where(syn,.4,ANK))
    w=np.array([2. if d.get('fix') else 1. for d in D]);w[syn]*=w[~syn].sum()*SYN/w[syn].sum();w/=w.sum()
    opt=optax.chain(optax.clip_by_global_norm(1.),optax.adamw(optax.warmup_cosine_decay_schedule(0,lr,60,n,1e-5),weight_decay=1e-3));st=opt.init(P);r=np.random.default_rng(seed)
    @jax.jit
    def step(P,st,v,q,x,y,a,f,an,zx,zy,si):
        I,F,ox,oy=jax.vmap(ein2)(v,q,x,y,a);l,g=jax.value_and_grad(verl)(P,I,F,ox,oy,f,an,zx,zy,si);u,st=opt.update(g,st,P);return optax.apply_updates(P,u),st,l
    t=time.time();z=0
    for i in range(n):
        k=r.choice(len(D),bs,p=w);a=zuf(r,bs);weit=(r.random(bs)<.4)&~syn[k];a[weit,3:5]=r.uniform(-AB,AB,(weit.sum(),2))
        if MM>.5:a[syn[k],3:5]*=.5
        P,st,l=step(P,st,V[k].astype('f'),Q[k].astype('f'),X[k],Y[k],a,f[k],ank[k],ZX[k],ZY[k],si[k]);z+=float(l)
        if i%200==199:print(f'  {i+1} {z/200:.3f} {time.time()-t:.0f}s',flush=True);z=0
    return P
vor2=jax.jit(lambda P,x:jnp.exp(logp(P,x)));einb2=jax.jit(jax.vmap(ein2))
def blick(P,d,ab,T=TTA[:2]):
    "Feldverteilung (63 Felder, Rest keine), Schwerpunkt; ab: Verschiebungen in mm"
    a=np.concatenate([T+np.array([0,0,0,x,y,0,0,0,0,0],'f') for x,y in ab]);k=len(a);v,q=rahmen(d['v']).astype('f'),rahmen(d['n']).astype('f')
    I,F,ox,oy=einb2(np.repeat(v[None],k,0),np.repeat(q[None],k,0),np.full(k,d['x'],'f'),np.full(k,d['y'],'f'),a);p=np.asarray(vor2(P,I));F=np.asarray(F).reshape(k,-1);ox,oy=np.asarray(ox).reshape(k,-1),np.asarray(oy).reshape(k,-1);O=[];n=len(T)
    for j in range(len(ab)):
        s=slice(j*n,j*n+n);q=p[s,:-1];m=np.bincount(F[s].ravel(),weights=q.ravel(),minlength=63)/n;g=q.sum()+1e-9;O.append((m,float(p[s,-1].mean()),float((q*ox[s]).sum()/g),float((q*oy[s]).sum()/g)))
    return O
NEBEN=[(x,y) for x in(-40,-20,0,20,40) for y in(-20,0,20) if (x,y)!=(0,0)]
def lies2(P,d,ab=SUCHEN):
    "erst am vermuteten Ort; steckt dort wohl keine Spitze, daneben suchen und am besten Ort noch einmal genau hinsehen"
    m,k,x,y=blick(P,d,[(0,0)])[0];w=0
    if k>ab:
        B=blick(P,d,NEBEN);j=min(range(len(B)),key=lambda j:B[j][1])
        if B[j][1]<k:m,k,x,y=blick(P,d,[(B[j][2],B[j][3])])[0];w=1
    return int(m.argmax()),float(m.max()),d['x']+x,d['y']+y,k,w
if __name__=='__main__':
    start,weg,n,nam=sys.argv[1],[] if sys.argv[2]=='-' else list(map(int,sys.argv[2].split(','))),int(sys.argv[3]),sys.argv[4]
    P=pickle.load(open(S+start+'.pkl','rb'));P=P[0] if isinstance(P,tuple) else P;P=jax.tree.map(jnp.asarray,P);D=laden()
    if n:
        d=D[0];z=float(jax.scipy.special.logsumexp(netz(P,einb2(rahmen(d['v'])[None].astype('f'),rahmen(d['n'])[None].astype('f'),np.zeros(1),np.zeros(1),TTA[:1])[0])))
        if not start.startswith('w'):P['o']['b']=P['o']['b']-z+3
        P=lern2([d for d in D if d['gut'] and d['satz'] not in weg]+kunst(['1','2','3','4']),n,P);pickle.dump(jax.tree.map(np.asarray,P),open(S+nam+'.pkl','wb'))
    O={}
    for s in weg:
        O[s]=[(d['id'],d['k'],d['so'],d['damals'],name(int(feld(np.array(d['x']),np.array(d['y'])))),name(r[0]),r[1],d['neu'],r[2],r[3],r[4],r[5]) for d in D if d['satz']==s for r in[lies2(P,d)]]
        print('Satz',s,len(O[s]),'alt',sum(z[4]==z[2] for z in O[s]),'KI',sum(z[5]==z[2] for z in O[s]),'weitergesucht',sum(z[11] for z in O[s]),flush=True)
    json.dump(O,open(S+nam+'.json','w'),default=float)
