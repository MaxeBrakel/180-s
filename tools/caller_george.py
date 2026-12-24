#!/usr/bin/env python3
"""Erzeugt das englische Ansage-Paket "George" für den Caller (audio/caller/george/).

Stimme: Kokoro 82M v1.0, Stimme bm_george (Apache 2.0), kein Nachbau einer echten Person.
Arbeitsordner (KOKORO=...) mit model.onnx, bm_george.bin, tokenizer.json als tok.json (huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)
und w/ (Systran/faster-whisper-base.en) zum Gegenhören: Eine Ansage gilt erst, wenn die Spracherkennung genau den Text versteht.
Braucht kokoro-onnx, pyworld, scipy, soundfile, faster-whisper und ffmpeg.
Aufruf: python3 tools/caller_george.py <teil>/<anzahl> [schluessel,...]   danach: python3 tools/caller_george.py manifest
"""
import sys,subprocess
import json,numpy as np,onnxruntime as ort,pyworld as pw,soundfile as sf,os
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
from kokoro_onnx.tokenizer import Tokenizer
H=os.environ.get('KOKORO','.').rstrip('/')+'/';R=24000
o=ort.SessionOptions();o.intra_op_num_threads=1;M=ort.InferenceSession(H+'model.onnx',o);IN=[i.name for i in M.get_inputs()]
V=json.load(open(H+'tok.json'))['model']['vocab'];TK=Tokenizer()
def ph(t):return TK.phonemize(t,'en-gb')
def roh(p,stimme,tempo=1.):
    ids=[V[c] for c in p if c in V]
    if isinstance(stimme,str):stimme={stimme:1.}
    st=sum(g*np.fromfile(H+v+'.bin',np.float32).reshape(-1,1,256)[min(len(ids),509)] for v,g in stimme.items()).astype('f')
    a=M.run(None,{IN[0]:np.array([[0,*ids,0]],np.int64),IN[1]:st.reshape(1,256),IN[2]:np.array([tempo],np.float32)})[0].ravel().astype(float)
    k=np.where(np.abs(a)>.012)[0];return a[max(0,k[0]-300):k[-1]+900]
def ruf(a,hoch=1.,steig=0.,zieh=1.,ab=.6,druck=0.,leb=1.):
    "hoch: Tonhöhe, steig: Anstieg zum Ende, zieh: letzte Strecke ab Anteil `ab` länger, leb: Lebendigkeit der Melodie"
    f,t=pw.dio(a,R,f0_floor=60,f0_ceil=420);f=pw.stonemask(a,f,t,R);sp=pw.cheaptrick(a,f,t,R);ap=pw.d4c(a,f,t,R);n=len(f);x=np.linspace(0,1,n)
    v=f>0;m=np.exp(np.log(f[v]).mean()) if v.any() else 1;g=np.where(v,m*(np.maximum(f,1)/m)**leb,0)*hoch*(1+steig*np.clip((x-ab*.5)/(1-ab*.5),0,1)**1.3)
    if druck:hz=np.linspace(0,R/2,sp.shape[1]);sp=sp*10**(druck*np.interp(hz,[0,300,1200,3200,6000,12000],[-3,-1,2.5,5,2.5,0])/10)
    w=np.where((x>ab)&(x<.93),zieh,1.);pos=np.concatenate([[0],np.cumsum(w)[:-1]]);nn=int(pos[-1])+1;q=np.interp(np.arange(nn),pos,np.arange(n));i=np.floor(q).astype(int);j=np.minimum(i+1,n-1);k=(q-i)[:,None]
    v2=(g[i]>0)&(g[j]>0);g2=np.where(v2,g[i]*(1-k[:,0])+g[j]*k[:,0],np.maximum(g[i],0)*(k[:,0]<.5)+g[j]*(k[:,0]>=.5))
    if zieh>1.2:tt=np.arange(nn)*.005;g2=g2*(1+.012*np.sin(2*np.pi*5.2*tt)*np.clip((tt/tt[-1]-ab)/.2,0,1))
    return pw.synthesize(g2,np.exp(np.log(sp[i])*(1-k)+np.log(sp[j])*k).copy(order='C'),(ap[i]*(1-k)+ap[j]*k).copy(order='C'),R)
_r=np.random.default_rng(1)
def halle(a,nass=.16,nach=1.1):
    n=int(nach*R);t=np.arange(n)/R;ir=_r.standard_normal(n)*np.exp(-t*6.9/nach);ir=sosfilt(butter(2,[250,4200],'band',fs=R,output='sos'),ir);ir[:int(.018*R)]=0
    for d,g in((.023,.8),(.041,.6),(.067,.45)):ir[int(d*R)]+=g*np.abs(ir).max()*2
    ir/=np.sqrt((ir**2).sum());a=np.concatenate([a,np.zeros(int(nach*.75*R))]);return a+nass*fftconvolve(a,ir)[:len(a)]
def fertig(a,laut=.9,nass=.12,nach=.8):
    a=sosfilt(butter(2,90,'high',fs=R,output='sos'),a);a=a/np.abs(a).max();e=np.sqrt(fftconvolve(a*a,np.ones(480)/480,'same').clip(1e-9));a=a*np.minimum(1,(.16/e)**.45);a=halle(a/np.abs(a).max(),nass,nach);a=np.tanh(a*1.3);a=a/np.abs(a).max()*laut;n=int(.25*R);a[-n:]*=np.linspace(1,0,n);return a
def zahl(n):
    O='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();Z='- - twenty thirty forty fifty sixty seventy eighty ninety'.split()
    if n>=100:return'one hundred'+(' and '+zahl(n-100) if n>100 else '')
    return O[n] if n<20 else Z[n//10]+('-'+O[n%10] if n%10 else '')
Z=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','audio','caller','george','')
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
WM=WhisperModel(H+'w',compute_type='int8',cpu_threads=1)
def hoere(a,r):
    if a.ndim>1:a=a.mean(1)
    a=resample_poly(a,16000,r).astype('f');s,_=WM.transcribe(a,language='en',temperature=0,beam_size=3,without_timestamps=True);return ' '.join(x.text.strip() for x in s)
import sys,re,json,subprocess
T,A={}, {}
def z(k,t,a='ruhig',s=None):T.setdefault(k,[]).append((t,a,s))
z('start','Game on!','gross');z('start','Best of order, please. Game on!','hoch');z('first','Game on!','hoch')
z('noscore','No score.');z('bust','Bust. No score.');z('bull','Bullseye!','hoch')
ORD='first second third fourth fifth sixth seventh eighth ninth tenth'.split()
z('leg','Game shot! And the leg!','gross')
for i,o_ in enumerate(ORD):z(f'leg{i+1}',f'Game shot! And the {o_} leg!','gross')
z('set','Game shot! And the set!','ganz');z('match','Game shot! And the match!','ganz')
for k,t in dict(zeit='Time!',ready='Ready.',done='Well done!',ende='Training complete.',ton='Sound on.',zieh='Please remove your darts.',nix='No dart detected.',knapp='Too close. Throw again.',miss='Missed.').items():z(k,t)
alt=json.load(open(Z+'../thorsten/manifest.json'))['clips']
c=lambda s:s[0].upper()+s[1:]
for k in alt:
    m=re.match(r'([snr])(\d+)$',k)
    if not m or k=='s000':continue
    n=int(m[2]);w=c(zahl(n))
    if m[1]=='s':
        a='ganz' if n==180 else 'gross' if n>=140 else 'hoch' if n>=100 else 'ruhig';z(k,w+('.' if n<100 else '!'),a)
        if len(alt[k])>1:z(k,w+('.' if n<100 else '!'),a)
    elif m[1]=='n':z(k,f'You require {zahl(n)}.')
    else:z(k,f'{w} remaining.')
for n in range(1,21):z(f'd{n:03d}',f'Double {zahl(n)}.');z(f't{n:03d}',f'Treble {zahl(n)}.')
W2={w:str(i) for i,w in enumerate(ORD,1)}
def norm(t):
    t=t.lower().replace('-',' ').replace('trebel','treble');t=re.sub(r"\b(\d+)(st|nd|rd|th)\b",r'\1',t);t=re.sub(r'[^a-z0-9 ]',' ',t)
    t=' '.join(W2.get(w,w) for w in t.split())
    for n in range(180,-1,-1):t=re.sub(rf'\b{zahl(n).replace("-"," ")}\b',str(n),t)
    return re.sub(r'\b100 (?:and )?(\d{1,2})\b',lambda m:str(100+int(m[1])),t).replace(' ','')
def klar(a):
    "ruhige Ansagen ohne Umrechnung der Stimme, das klingt am natürlichsten"
    return fertig(a,.86,.07,.6)
def bau(t,art,ver):
    s,off=[(1.,0),(.9,0),(.95,12),(.85,20),(1.,30),(.8,40)][ver]
    p=ph(t).replace('hˈʌndɹɪd and ','hˈʌndɹɪd ənd ')
    ids=[V[c] for c in p if c in V];st=np.fromfile(H+'bm_george.bin',np.float32).reshape(-1,1,256)[min(len(ids)+off,509)]
    tem=dict(ruhig=1.0,hoch=.96,gross=.9,ganz=.85)[art]*s
    a=M.run(None,{IN[0]:np.array([[0,*ids,0]],np.int64),IN[1]:st.reshape(1,256),IN[2]:np.array([tem],np.float32)})[0].ravel().astype(float)
    u=np.abs(a);k0=np.where(u>.004)[0][0];k1=np.where(u>.012)[0][-1];a=a[max(0,k0-900):k1+700].copy();a[-600:]*=np.linspace(1,0,600)
    if art=='ruhig':return klar(a)
    P=dict(hoch=(1.12,.06,1.2,.4,.66,.5,.9,.12),gross=(1.25,.14,1.5,.8,.66,1.,.92,.17),ganz=(1.3,.22,2.1,.8,.72,1.,.95,.22))[art]
    return fertig(ruf(a,P[0],P[1],P[2],P[4],P[5],P[3]*0+1.25),P[6],P[7],dict(hoch=.9,gross=1.3,ganz=1.6)[art])
VOR=['Ladies and gentlemen.','He throws again, and scores.','Quiet, please.','Thank you.','The next player scores.']
def schnitt(t,vor,sp,nach=''):
    p=ph(vor+' '+t+nach);ids=[V[c] for c in p if c in V];st=np.fromfile(H+'bm_george.bin',np.float32).reshape(-1,1,256)[len(ids)]
    a=M.run(None,{IN[0]:np.array([[0,*ids,0]],np.int64),IN[1]:st.reshape(1,256),IN[2]:np.array([sp],np.float32)})[0].ravel().astype(float)
    e=np.sqrt(fftconvolve(a*a,np.ones(360)/360,'same').clip(0));u=e>.012*e.max()*2;l=[];i=0
    while i<len(u):
        if u[i]:
            j=i
            while j<len(u) and (u[j] or u[j:j+int(.11*R)].any()):j+=1
            l.append((i,j));i=j
        else:i+=1
    if len(l)<2:return None
    i,j=l[-1];a=a[max(0,i-900):j+500].copy();a[:200]*=np.linspace(0,1,200);a[-500:]*=np.linspace(1,0,500);return a
def retten(k,j=0):
    t,art,_=T[k][j];f=k+('' if not j else f'_{j+1}');soll=norm(t);hs=[]
    for sp in(.9,1.,.8):
        for v in VOR[j*2:]+VOR[:j*2]:
            a=schnitt(t.replace('!','.') if art=='ruhig' else t,v,sp)
            if a is None or not .25*R<len(a)<(4 if art!='ruhig' else 2.6)*R:hs.append('-');continue
            if art!='ruhig':
                P=dict(hoch=(1.12,.06,1.2,.66,.5,1.25),gross=(1.25,.14,1.5,.66,1.,1.25),ganz=(1.3,.22,2.1,.72,1.,1.25))[art];a=ruf(a,*P)
            a=fertig(a,.86 if art=='ruhig' else .9,.07 if art=='ruhig' else .12,.6 if art=='ruhig' else .9);g=norm(hoere(a,R));hs.append(g)
            if g==soll:
                sf.write(f'{H}george/{f}.wav',a,R);subprocess.run(['ffmpeg','-v','error','-y','-i',f'{H}george/{f}.wav','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','48k',f'{Z}{f}.mp3'],check=True);print('GERETTET',f,v,sp,flush=True);return
    print('NEIN',f,soll,hs,flush=True)
def lang(k,j=0):
    "lange und gerufene Ansagen am Stück; klappt es nicht, aus einem ganzen Satz schneiden"
    t,art,_=T[k][j];f=k+('' if not j else f'_{j+1}')
    for ver in(range(6) if not j else (2,1,3,4,0,5)):
        a=bau(t,art,ver)
        if norm(hoere(a,R))==norm(t):
            sf.write(f'{H}george/{f}.wav',a,R);subprocess.run(['ffmpeg','-v','error','-y','-i',f'{H}george/{f}.wav','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','48k',f'{Z}{f}.mp3'],check=True);print('OK',f,flush=True);return
    retten(k,j)
def manifest():
    C={k:[k+('' if not j else f'_{j+1}')+'.mp3' for j in range(len(v))] for k,v in T.items()};C['s000']=C['noscore']
    b=sum(os.path.getsize(Z+f) for f in os.listdir(Z) if f.endswith('.mp3'))
    json.dump({'voice':'George','model':'Kokoro 82M v1.0, bm_george (Apache 2.0)','version':1,'bytes':b,'clips':C},open(Z+'manifest.json','w'),separators=(',',':'))
if __name__=='__main__':
    os.makedirs(H+'george',exist_ok=True);os.makedirs(Z,exist_ok=True)
    if sys.argv[1]=='manifest':manifest();sys.exit()
    i,n=map(int,sys.argv[1].split('/'));nur=sys.argv[2].split(',') if len(sys.argv)>2 else None
    for q,(k,j) in enumerate([(k,j) for k,v in T.items() for j in range(len(v))]):
        if q%n==i%n and(not nur or k in nur):(retten if re.match(r's0\d\d$|miss$|ready$|noscore$|zeit$|ton$',k) else lang)(k,j)
