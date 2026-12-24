import os,re,glob,json,io,base64,math,numpy as np
from PIL import Image
S=os.environ.get('KI_DIR','./')
B=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
def feld(x,y):
    "Feldnummer je Punkt: 0 aus, 1 Bull, 2 25, sonst 3+20*ring+sektor (ring 0 einfach,1 T,2 D)"
    r=np.hypot(x,y);s=(((np.degrees(np.arctan2(x,y))+369)%360)//18).astype(int)%20
    ring=np.where((r>=99)&(r<=107),1,np.where(r>=162,2,0));f=3+20*ring+s
    return np.where(r<=6.35,1,np.where(r<=15.9,2,np.where(r>170,0,f)))
def fid(l):
    if l=='0':return 0
    if l in('Bull','DBull','D25','50'):return 1
    if l=='25':return 2
    k='TD'.find(l[0])+1;n=int(l[1:] if k else l);return 3+20*k+B.index(n)
def lade():
    D=[];ids=set()
    for n in sorted(int(m[1]) for f in glob.glob(S+'d*.json') if(m:=re.search(r'/d(\d+)\.json$',f))):
        for d in sorted(json.load(open(S+f'd{n}.json')),key=lambda d:(d['t'],d['k'])):
            if(d['id'],d['k'])in ids:continue
            ids.add((d['id'],d['k']))
            im=np.asarray(Image.open(io.BytesIO(base64.b64decode(d.pop('png').split(',')[1]))).convert('RGB'));d['v']=im[:,:160];d['n']=im[:,160:];d['satz']=n;d['f']=fid(d['so']);D.append(d)
    return D
