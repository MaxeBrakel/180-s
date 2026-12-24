"""Weiterlernen: ein vorhandenes Netz mit neuen Aufnahmen nachschulen und an weggelassenen Sätzen messen.
KI_DIR=… python weiter.py <Startnetz ohne .pkl> <weggelassene Sätze, z. B. 9 oder -> <Schritte> <Name> [Lernrate]"""
import sys;from ki import *
start,weg,n,nam=sys.argv[1],[] if sys.argv[2]=='-' else list(map(int,sys.argv[2].split(','))),int(sys.argv[3]),sys.argv[4]
P=pickle.load(open(S+start+'.pkl','rb'));P=P[0] if isinstance(P,tuple) else P;P=jax.tree.map(jnp.asarray,P)
D=sauber(lade());L=[d for d in D if d['gut'] and d['satz'] not in weg]
if n:P=lern(L+kunst(['1','2','3','4']),n,1,P,float(sys.argv[5]) if len(sys.argv)>5 else 8e-4);pickle.dump(jax.tree.map(np.asarray,P),open(S+nam+'.pkl','wb'))
O={}
for s in weg:
    T=[d for d in D if d['satz']==s];R=[lies(P,d) for d in T];O[s]=[(d['id'],d['k'],d['so'],d['damals'],name(int(feld(np.array(d['x']),np.array(d['y'])))),name(r[0]),r[1],d['neu'],r[2],r[3]) for d,r in zip(T,R)]
    print('Satz',s,len(T),'alt',sum(z[4]==z[2].replace('Bull','Bull') for z in O[s]),'KI',sum(r[0]==d['f'] for r,d in zip(R,T)),flush=True)
json.dump(O,open(S+nam+'.json','w'),default=float)
