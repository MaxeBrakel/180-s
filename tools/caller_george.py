#!/usr/bin/env python3
"""Erzeugt das englische Ansage-Paket "George" für den Caller (audio/caller/george/).

Stimme: Kokoro 82M v1.0, Stimme bm_george (Apache 2.0), kein Nachbau einer echten Person.
Arbeitsordner (KOKORO=...) mit model.onnx, bm_george.bin, tokenizer.json als tok.json (huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)
und w/ (Systran/faster-whisper-base.en) zum Gegenhören: Eine Ansage gilt erst, wenn die Spracherkennung genau den Text versteht.
Braucht kokoro-onnx, pyworld, scipy, soundfile, faster-whisper und ffmpeg.
Aufruf: python3 tools/caller_george.py <teil>/<anzahl> [schluessel,...] [--weiter]   danach: python3 tools/caller_george.py manifest
Tempo: Jede Ansage bekommt eine Ziellänge nach Silben (ziel). Sie entsteht gleich in diesem Tempo, nichts wird nachträglich gestaucht oder gedehnt.
Steigerung: 60 ruhig, 100 lebhaft, 140 groß, allein über Tonhöhe und Druck, von 100 bis 177 gleitend. Die 180 (s180.mp3) kommt nicht aus dem Skript.
Hall: läuft nach dem letzten Wort noch kurz aus. Das Ende der Sprache steht je Datei im Manifest (enden), damit der nächste Satz in den Hall hinein beginnt.
"""
import sys,subprocess,shutil
import json,numpy as np,onnxruntime as ort,pyworld as pw,soundfile as sf,os
from scipy.signal import fftconvolve,butter,sosfilt,lfilter,resample_poly
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from kokoro_onnx.tokenizer import Tokenizer
H=os.environ.get('KOKORO','.').rstrip('/')+'/';R=24000
o=ort.SessionOptions();o.intra_op_num_threads=1;M=ort.InferenceSession(H+'model.onnx',o);IN=[i.name for i in M.get_inputs()]
V=json.load(open(H+'tok.json'))['model']['vocab'];TK=Tokenizer()
def ph(t):return TK.phonemize(t,'en-gb')
def ruf(a,hoch=1.,steig=0.,druck=0.,leb=1.):
    "hoch: Tonhöhe, steig: Anstieg zum Ende, druck: Stimme gepresster und heller, leb: Lebendigkeit der Melodie. Die Länge bleibt gleich"
    f,t=pw.dio(a,R,f0_floor=60,f0_ceil=420);f=pw.stonemask(a,f,t,R);sp=pw.cheaptrick(a,f,t,R);ap=pw.d4c(a,f,t,R);n=len(f);x=np.linspace(0,1,n)
    v=f>0;m=np.exp(np.log(f[v]).mean()) if v.any() else 1;g=np.where(v,m*(np.maximum(f,1)/m)**leb,0)*hoch*(1+steig*np.clip((x-.33)/.67,0,1)**1.3)
    hz=np.linspace(0,R/2,sp.shape[1]);sp=sp*10**(druck*np.interp(hz,[0,300,1200,3200,6000,12000],[-3,-1,2.5,5,2.5,0])/10)
    return pw.synthesize(g,sp.copy(order='C'),ap,R)
_r=np.random.default_rng(1)
def halle(a,nass=.16,nach=1.1):
    n=int(nach*R);t=np.arange(n)/R;ir=_r.standard_normal(n)*np.exp(-t*6.9/nach);ir=sosfilt(butter(2,[250,4200],'band',fs=R,output='sos'),ir);ir[:int(.018*R)]=0
    for d,g in((.023,.8),(.041,.6),(.067,.45)):ir[int(d*R)]+=g*np.abs(ir).max()*2
    ir/=np.sqrt((ir**2).sum());a=np.concatenate([a,np.zeros(int(nach*.75*R))]);return a+nass*fftconvolve(a,ir)[:len(a)]
def laut_(x):
    "wie laut der lauteste Abschnitt von 0,4 s wirkt (K-Bewertung wie bei LUFS)"
    y=resample_poly(x,2,1);y=lfilter([1.53512485958697,-2.69169619938640,1.19839281085285],[1,-1.69065929318241,.73248077421585],y);y=lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y)**2
    n=19200;y=np.pad(y,(0,max(0,n-len(y)+1)));c=np.cumsum(np.r_[0,y]);return -.691+10*np.log10(((c[n:]-c[:-n])/n).max()+1e-12)
def grenze(a,d=.78):
    "Begrenzer mit Vorlauf, hält Platz für die Spitzen, die beim MP3 dazukommen"
    m=np.abs(resample_poly(a,4,1))[:len(a)*4].reshape(-1,4).max(1);w=int(.003*R);g=uniform_filter1d(minimum_filter1d(np.minimum(1,d/(m+1e-9)),2*w+1),w);return a*g
def fertig(a,ziel,nass=.1,nach=.6):
    "Raum, Lautheit und Ausklang. Gibt den Ton und das Ende der Sprache in Sekunden zurück"
    a=sosfilt(butter(2,90,'high',fs=R,output='sos'),a);a=a/np.abs(a).max();e=np.sqrt(fftconvolve(a*a,np.ones(480)/480,'same').clip(1e-9));a=a*np.minimum(1,(.16/e)**.45);a/=np.abs(a).max()
    k=np.where(np.sqrt(fftconvolve(a*a,np.ones(240)/240,'same').clip(0))>.03)[0];a=a[max(0,k[0]-int(.02*R)):];ende=(k[-1]-max(0,k[0]-int(.02*R)))/R
    a=np.tanh(halle(a,nass,nach)*1.3)
    for _ in range(5):a=grenze(a*10**((ziel-laut_(a))/20))
    n=min(len(a),int((ende+.38)*R));a=a[:n].copy();f=int(.3*R);a[-f:]*=np.cos(np.linspace(0,np.pi/2,f))**2;return a,ende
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
z('start','Game on!','gross');z('first','Game on!','hoch')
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
def silben(p):return sum(c in 'aeiouæɑɒɔəɛɜɪʊʌAIOWYQᵊ' for c in p.replace('iə','i').replace('aɪ','a').replace('aʊ','a').replace('eɪ','e').replace('ɔɪ','ɔ').replace('əʊ','ə').replace('ɪə','ɪ').replace('eə','e').replace('ʊə','ʊ'))
def kraft(k,art):
    "0 ist ruhig, 1 ist groß. Punktzahlen steigen gleitend, bei 140 kommt ein kleiner Sprung dazu"
    if art=='ruhig':return 0
    m=re.match(r's(\d+)$',k)
    if m:n=int(m[1]);return .25+.4*(n-100)/40 if n<140 else .75+.25*(n-140)/37
    return dict(hoch=.45,gross=.9,ganz=1.)[art]
def ziel(p,art,w):
    "Ziellänge in Sekunden nach Silben, bei großen Ansagen kaum mehr als bei ruhigen"
    if art=='ruhig':return .30+.150*silben(p)+(.35 if p.count('.')>1 else 0)
    return .42+(.145+.004*w)*silben(p)+(.28 if p.count('!')>1 else 0)
def lautziel(k,art,w):return -12. if art=='ruhig' else -11.6+1.4*w
def klang(a,k,art):
    w=kraft(k,art)
    if art!='ruhig':a=ruf(a,1.08+.18*w,.05+.11*w,.4+.65*w,1.25)
    return fertig(a,lautziel(k,art,w),.07 if art=='ruhig' else .09+.05*w,.5 if art=='ruhig' else .6+.3*w)
def sprich(p,tem,off=0):
    ids=[V[c] for c in p if c in V];st=np.fromfile(H+'bm_george.bin',np.float32).reshape(-1,1,256)[min(len(ids)+off,509)]
    return M.run(None,{IN[0]:np.array([[0,*ids,0]],np.int64),IN[1]:st.reshape(1,256),IN[2]:np.array([tem],np.float32)})[0].ravel().astype(float)
def bau(p,tem,off):
    a=sprich(p,tem,off);u=np.abs(a);k0=np.where(u>.004)[0][0];k1=np.where(u>.012)[0][-1];a=a[max(0,k0-900):k1+700].copy();a[-600:]*=np.linspace(1,0,600);return a
VOR=['Ladies and gentlemen.','He throws again, and scores.','Quiet, please.','Thank you.','The next player scores.']
def schnitt(t,vor,sp):
    "kurze Ansagen klingen am Ende eines ganzen Satzes natürlicher als allein: letzten Teil herausschneiden"
    a=sprich(ph(vor+' '+t),sp);e=np.sqrt(fftconvolve(a*a,np.ones(360)/360,'same').clip(0));u=e>.012*e.max()*2;l=[];i=0
    while i<len(u):
        if u[i]:
            j=i
            while j<len(u) and (u[j] or u[j:j+int(.11*R)].any()):j+=1
            l.append((i,j));i=j
        else:i+=1
    if len(l)<2:return None
    i,j=l[-1];a=a[max(0,i-900):j+500].copy();a[:200]*=np.linspace(0,1,200);a[-500:]*=np.linspace(1,0,500);return a
def dauer(a):e=np.sqrt(fftconvolve(a*a,np.ones(240)/240,'same').clip(0));k=np.where(e>.03*e.max())[0];return (k[-1]-k[0])/R
def mache(k,j=0):
    "Tempo auf die Ziellänge einstellen, neu sprechen, gegenhören. Kurzes zuerst aus einem Satz, Langes zuerst am Stück"
    t,art,_=T[k][j];f=k+('' if not j else f'_{j+1}');p=ph(t).replace('hˈʌndɹɪd and ','hˈʌndɹɪd ənd ');w=kraft(k,art);z_=ziel(p,art,w);soll=norm(t);hs=[]
    kurz=bool(re.match(r's0\d\d$|miss$|ready$|noscore$|zeit$|ton$',k));satz=[('satz',v) for v in VOR[j*2:]+VOR[:j*2]];stueck=[('stueck',o_) for o_ in((0,12,25,6,40,60) if not j else (20,8,33,14,50,0))]
    for spiel in(1.,1.12,1.25):   # erst genau auf Länge, notfalls etwas länger
        for wie,x in(satz+stueck if kurz else stueck+satz):
            mach=(lambda s_:schnitt(t.replace('!','.') if art=='ruhig' else t,x,s_)) if wie=='satz' else (lambda s_:bau(p,s_,x));tem=1.2
            for _ in range(4):
                a=mach(tem)
                if a is None:break
                d=dauer(a);neu=float(np.clip(tem*d/(z_*spiel),.9,1.45))
                if abs(d/(z_*spiel)-1)<.05 or abs(neu-tem)<.02:break
                tem=neu
            if a is None or not .8<dauer(a)/(z_*spiel)<1.09:hs.append('-');continue
            b,ende=klang(a,k,art);g=norm(hoere(b,R));hs.append(g)
            if g!=soll:continue
            w_=f'{H}george/{f}.wav';m_=f'{H}george/{f}.mp3';sf.write(w_,b,R);subprocess.run(['ffmpeg','-v','error','-y','-i',w_,'-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','48k',m_],check=True)
            c_=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',m_,'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float);g=norm(hoere(c_,R));hs.append('mp3 '+g)
            if g!=soll:continue   # auch die fertige Datei muss verstanden werden
            shutil.copy(m_,Z+f+'.mp3')
            json.dump(round(ende,2),open(f'{H}george/{f}.ende','w'));print('OK',f,wie,x,'tempo %.2f ziel %.2f ist %.2f versuche %d'%(tem,z_,dauer(a),len(hs)),flush=True);return
    print('NEIN',f,soll,hs,flush=True)
def manifest():
    C={k:[k+('' if not j else f'_{j+1}')+'.mp3' for j in range(len(v))] for k,v in T.items()};C['s000']=C['noscore']
    b=sum(os.path.getsize(Z+f) for f in os.listdir(Z) if f.endswith('.mp3'))
    E={f[0:-4]+'.mp3':json.load(open(f'{H}george/{f[:-4]}.ende')) for v in C.values() for f in v if os.path.exists(f'{H}george/{f[:-4]}.ende') and f!='s180.mp3'}
    json.dump({'voice':'George','model':'Kokoro 82M v1.0, bm_george (Apache 2.0)','version':2,'bytes':b,'clips':C,'enden':E},open(Z+'manifest.json','w'),separators=(',',':'))
if __name__=='__main__':
    os.makedirs(H+'george',exist_ok=True);os.makedirs(Z,exist_ok=True)
    if sys.argv[1]=='manifest':manifest();sys.exit()
    i,n=map(int,sys.argv[1].split('/'));nur=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2][0]!='-' else None
    for q,(k,j) in enumerate([(k,j) for k,v in T.items() for j in range(len(v))]):
        if '--weiter' in sys.argv and os.path.exists(f"{H}george/{k+('' if not j else f'_{j+1}')}.ende"):continue
        if q%n==i%n and k!='s180' and(not nur or k in nur):mache(k,j)
