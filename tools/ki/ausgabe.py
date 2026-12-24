"""Gewichte fürs Handy schreiben: python ausgabe.py netz.pkl ziel.js [mm je Punkt]  (8 Bit je Zahl, Maßstab je Ausgangskanal)"""
import sys,pickle,base64,json,numpy as np
P=pickle.load(open(sys.argv[1],'rb'));P=P[0] if isinstance(P,tuple) else P;O={}
for k,q in P.items():
    w=np.asarray(q['w']);m=np.abs(w).max((0,1,2))/127+1e-12;O[k]={'s':list(w.shape),'m':[float(f'{v:.6g}') for v in m],'b':[float(f'{v:.5g}') for v in np.asarray(q['b'])],'w':base64.b64encode(np.clip(np.round(w/m),-127,127).astype(np.int8).tobytes()).decode()}
open(sys.argv[2],'w').write('/* 180\'s – gelernte Gewichte der Pfeil-KI, erzeugt mit tools/ki/ausgabe.py */\nwindow.KINETZ='+json.dumps(O,separators=(',',':'))+';\nwindow.KINETZ_MM='+(sys.argv[3] if len(sys.argv)>3 else '.5')+';\n')
