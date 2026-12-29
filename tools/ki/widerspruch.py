"""Prüfung vor dem Training: sperrt Aufnahmen, bei denen Markierung und Bild nicht zusammenpassen.
Aufruf: python3 -I tools/ki/widerspruch.py ORDNER [DATEI …]   (ohne DATEI alle Kamera-Dateien im Ordner)
Schreibt ORDNER/sperre.json: [{id, grund}]. Was von Hand in ORDNER/nicht-verwenden.json steht, ist immer dabei. Aufnahmen selbst werden nie geändert oder gelöscht.
Dazu ORDNER/geprueft.json: {id: [Abdruck, …]}, einer je Datei, in der sie steht, damit auffällt, wenn die Prüfung älter ist als die Aufnahmen.
tools/ki/export.js lernt nur aus geprüften Ordnern (tools/ki/frei.js), lässt alles Gesperrte weg und bricht ab, wenn die Prüfung nicht mehr passt."""
import sys,os,re,json,io,base64,glob,hashlib
import numpy as np
from PIL import Image
bild=lambda u:np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGB')).astype(np.int16)
def bilder(a):
    "leere Scheibe und danach der Stand nach jedem Eintrag, None ohne Bild"
    im=bild(a['leer']).copy();O=[im.copy()]
    for q in a['d']:
        if q.get('b'):
            n=bild(q['b']);x,y=(int(v) for v in q['bx'][:2]) if q.get('bx') else (0,0);n=n[:im.shape[0]-y,:im.shape[1]-x];im[y:y+n.shape[0],x:x+n.shape[1]]=n
        O.append(im.copy())
    return O
anders=lambda a,b:np.abs(a-b).max(-1)>40
def pruefe(a):
    "Grund für die Sperre oder None"
    d=a['d'];B=None
    for k,q in enumerate(d):
        if q.get('zurueck'):continue
        if q.get('art')=='doppelt' and q.get('dop') is not None and 0<=q['dop']<len(d):   # derselbe Pfeil zweimal, aber weit auseinander
            e=d[q['dop']]
            if None not in(q.get('x'),e.get('x')) and np.hypot(q['x']-e['x'],q['y']-e['y'])>80:return'doppelt, aber die beiden stecken weit auseinander'
        if q.get('k')!='pfeil' or q.get('true')!='kein' or q.get('art')=='doppelt':continue
        B=B or bilder(a);neu=anders(B[k+1],B[k])&anders(B[k+1],B[0]);n=int(neu.sum())
        if n<neu.size*.0015:continue                                                      # dort hat sich fast nichts geändert: passt zu „kein Pfeil“
        w=[i for i in range(k+1,len(d)) if d[i]['k']=='pfeil']                             # beim nächsten Pfeil steckt der davor noch
        if not w:return'kein Pfeil markiert, im Bild ist aber etwas dazugekommen'
        if (anders(B[w[0]+1],B[0])&neu).sum()>n*.6:return'kein Pfeil markiert, beim nächsten Pfeil steckt dort aber noch etwas'
    return None
def abdruck(a):
    "derselbe wie in tools/ki/frei.js"
    return hashlib.sha1('|'.join('' if v is None else str(v) for v in [a.get('leer')]+[q.get(k) for q in a['d'] for k in('k','read','true','art','dop','b')]).encode()).hexdigest()
def sperre(ordner,dateien=None):
    f=ordner+'/nicht-verwenden.json';S={e['id']:e.get('grund','von Hand gesperrt') for e in json.load(open(f))} if os.path.exists(f) else {}
    if dateien is None:dateien=[f for f in sorted(glob.glob(ordner+'/*.json')) if re.search(r'(-\d{13}|/alle)\.json$',f)]
    n=0;G={}
    for f in dateien:
        for a in json.load(open(f))['aufnahmen']:
            n+=1;G.setdefault(a['id'],[]).append(abdruck(a))
            if a['id'] in S:continue
            try:g=pruefe(a)
            except Exception as e:g='Bild nicht lesbar ('+type(e).__name__+')'
            if g:S[a['id']]=g
    json.dump([{'id':i,'grund':g} for i,g in S.items()],open(ordner+'/sperre.json','w'),ensure_ascii=False,indent=0);json.dump(G,open(ordner+'/geprueft.json','w'));return S,n
if __name__=='__main__':
    S,n=sperre(sys.argv[1].rstrip('/'),sys.argv[2:] or None);print(f'{n} Aufnahmen geprüft, {len(S)} gesperrt');[print(' ',i,g) for i,g in S.items()]
