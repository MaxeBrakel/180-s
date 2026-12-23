from ki import *
D=sauber(lade());Z=[];n=0
for s in(3,4,5,6,7):
    if not os.path.exists(S+f'p{s}.pkl'):continue
    _,R=pickle.load(open(S+f'p{s}.pkl','rb'));T=[d for d in D if d['satz']==s]
    for i,(d,r) in enumerate(zip(T,R)):Z.append((s,i,d,r,int(feld(np.array(d['x']),np.array(d['y'])))))
al=lambda z:z[4]==z[2]['f'];kr=lambda z:z[3][0]==z[2]['f']
print('gesamt',len(Z),'alt',sum(map(al,Z)),'KI',sum(map(kr,Z)),'mind. eine',sum(al(z)or kr(z) for z in Z))
e=[z for z in Z if z[3][0]==z[4]];print('einig',len(e),'davon richtig',sum(map(kr,e)))
u=[z for z in Z if z[3][0]!=z[4]]
for t in(.5,.6,.7,.8,.9):
    a=[z for z in u if z[3][1]>=t];print('uneinig, KI>=',t,len(a),'KI richtig',sum(map(kr,a)),'alt richtig',sum(map(al,a)))
for t in(.5,.7,.8,.9,.95):
    a=[z for z in Z if z[3][1]>=t];print('KI sicher>=',t,len(a),'richtig',sum(map(kr,a)))
F=[z for z in Z if not kr(z)];print('KI falsch',len(F))
from PIL import ImageDraw
W=Image.new('RGB',(8*220,min(6,-(-len(F)//8))*220))
for j,(s,i,d,r,a) in enumerate(F[:48]):
    im=Image.fromarray(d['n'][25:135,25:135]).resize((220,220),3);g=ImageDraw.Draw(im)
    for X,Y,c in((d['x'],d['y'],(0,255,255)),(r[2],r[3],(255,255,0))):
        px,py=110+(X-d['x'])*4,110-(Y-d['y'])*4;g.ellipse((px-4,py-4,px+4,py+4),outline=c,width=2)
    g.rectangle((0,0,219,13),fill=(0,0,0));g.text((3,1),f"{s}.{i} ist {d['so']} KI {name(r[0])} {r[1]:.2f} alt {name(a)}",fill=(255,255,255));W.paste(im,(j%8*220,j//8*220))
W.save('fehler.png')
