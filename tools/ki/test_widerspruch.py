"""Gezeichnete Aufnahmen gegen tools/ki/widerspruch.py und tools/sammelbox.py, ohne Netz. Aufruf: python3 tools/ki/test_widerspruch.py"""
import os,io,sys,json,base64,tempfile,subprocess,urllib.request
from PIL import Image,ImageDraw
hier=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,hier);import widerspruch as W
def b(*l):
    i=Image.new('RGB',(200,200),(200,190,150));z=ImageDraw.Draw(i)
    for x in l:z.rectangle((x,40,x+12,110),fill=(20,20,20))
    o=io.BytesIO();i.save(o,'JPEG',quality=95);return'data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode()
p=lambda u,x=0,y=0,**k:dict({'k':'pfeil','read':'20','true':None,'b':u,'x':x,'y':y},**k)
A=lambda i,*d:{'id':i,'t':1790000000000+len(i),'box':[0,0,200,200],'leer':b(),'d':list(d)}
L=[(A('sauber',p(b(30)),p(b(30,90))),0),
   (A('steckt',p(b(30),true='kein',art='kein'),p(b(30,90))),1),                       # der markierte Pfeil ist beim nächsten noch da
   (A('schatten',p(b(30),true='kein',art='kein'),p(b(90))),0),                        # war wirklich nichts: beim nächsten Pfeil ist es weg
   (A('nichts',p(b(),true='kein',art='kein')),0),
   (A('ende',p(b(30)),p(b(30,90),true='kein',art='kein')),1),                         # danach kein Bild mehr: nicht zu klären, also gesperrt
   (A('doppelt',p(b(30)),p(b(30),3,2,true='kein',art='doppelt',dop=0)),0),
   (A('weit',p(b(30)),p(b(30,90),120,2,true='kein',art='doppelt',dop=0)),1),
   (A('liste',p(b(30))),1),(A('kaputt',p('data:image/jpeg;base64,AAAA',true='kein')),1)]
o=tempfile.mkdtemp();json.dump([{'id':'liste','grund':'von Hand'}],open(o+'/nicht-verwenden.json','w'));json.dump({'aufnahmen':[a for a,_ in L]},open(o+'/alle.json','w'))
S,n=W.sperre(o);f=0
for a,z in L:
    g=(a['id'] in S)==bool(z);f+=not g;print('ok  ' if g else 'FEHLER',a['id'],S.get(a['id'],'frei'))
f+=json.load(open(o+'/sperre.json'))==[] or n!=len(L)
# Prüfung älter als die Aufnahmen: tools/ki/frei.js bricht ab, das Training beginnt nicht
def frei(was,soll,tu=lambda:None):
    global f;tu();r=subprocess.run(['node',hier+'/frei.js',o],capture_output=True,text=True);g=(r.returncode==0)==soll;f+=not g;print('ok  ' if g else 'FEHLER',was,'|',(r.stdout+r.stderr).strip()[:110])
AL=[a for a,_ in L];schreib=lambda l,n='alle.json':json.dump(l if n!='alle.json' else {'aufnahmen':l},open(o+'/'+n,'w'))
frei('frisch geprüft: frei',True)
frei('eine Aufnahme kam dazu: halt',False,lambda:schreib(AL+[A('spaeter',p(b(30)))]))
frei('Markierung seitdem geändert: halt',False,lambda:schreib([dict(AL[0],d=[dict(AL[0]['d'][0],true='19')]+AL[0]['d'][1:])]+AL[1:]))
frei('von Hand gesperrt, Liste kennt es nicht: halt',False,lambda:(schreib(AL),schreib([{'id':'liste'},{'id':'sauber'}],'nicht-verwenden.json')))
frei('neu geprüft: wieder frei',True,lambda:W.sperre(o))
frei('dieselbe Aufnahme steht anders in einer zweiten Datei: neu geprüft ist frei',True,lambda:(json.dump({'aufnahmen':[dict(AL[0],d=AL[0]['d'][:1])]},open(o+'/x-1790000000000.json','w')),W.sperre(o)))
frei('nie geprüft: halt',False,lambda:os.remove(o+'/geprueft.json'))
# Abholen: Widersprüchliches wird kein Prüffall, auch nicht, wenn es schon in faelle.json lag
o=tempfile.mkdtemp();open(o+'/k','w').write('x');json.dump({'aufnahmen':[L[1][0]]},open(o+'/faelle.json','w'));Z=[{'id':i+1,'wer':'aa','d':L[k][0]} for i,k in enumerate((1,2))]
urllib.request.urlopen=lambda r,timeout=0:io.BytesIO(json.dumps([z for z in Z if z['id']>json.loads(r.data)['p_ab']]).encode())
q=hier+'/../sammelbox.py';sys.argv=[q,o,o+'/k'];exec(compile(open(q).read(),q,'exec'),{'__file__':q,'__name__':'__main__'})
i=[a['id'] for a in json.load(open(o+'/faelle.json'))['aufnahmen']];g=i==['schatten'];f+=not g;print('ok  ' if g else 'FEHLER','Prüffälle',i)
print('alles gut' if not f else f'{f} Fehler');sys.exit(bool(f))
