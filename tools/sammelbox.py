"""Sammelbox abholen: holt gespendete Aufnahmen und schreibt sie im Format der Kamera-Dateien (art 180s-kamera), damit test/abend.js und tools/ki sie direkt lesen.
Aufruf: python3 -I tools/sammelbox.py ORDNER SCHLUESSELDATEI
Vorher per SQL einen befristeten Schlüssel hinterlegen, die Datei nie ins Repo:
  insert into sammel_schluessel values(true,encode(sha256('…'::bytea),'hex'),now()+interval '2 hours') on conflict(eins) do update set hash=excluded.hash,bis=excluded.bis;
Schon geholte Aufnahmen werden übersprungen (stand.json im Ordner). Danach auf dem Server löschen: delete from sammel where id<=LETZTE_ID;"""
import sys,os,re,json,base64,io,urllib.request
from PIL import Image
ziel,datei=sys.argv[1:3];os.makedirs(ziel,exist_ok=True);hier=os.path.dirname(os.path.abspath(__file__))
js=open(hier+'/../js/dienst.js').read();U=re.search(r"URL_='([^']+)'",js)[1];K=re.search(r"KEY='([^']+)'",js)[1];geheim=open(datei).read().strip()
def hole(ab,n):
    r=urllib.request.Request(U+'/rest/v1/rpc/sammel_hole',json.dumps({'p_key':geheim,'p_ab':ab,'p_n':n}).encode(),{'apikey':K,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(r,timeout=60))
sf=ziel+'/stand.json';stand=json.load(open(sf)) if os.path.exists(sf) else {'ab':0,'leer':{}}
bild=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGB')
def url(i,q=92):
    b=io.BytesIO();i.save(b,'JPEG',quality=q);return'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
je={};ohne=0;anz=0
while True:
    l=hole(stand['ab'],8)
    if not l:break
    for z in l:
        stand['ab']=z['id'];a=z['d'];w=z['wer']
        try:
            W,H=a['box'][2]-a['box'][0],a['box'][3]-a['box'][1]
            if a.get('lbx'):   # nur ein Ausschnitt der leeren Scheibe: in das ganze Bild der Basis einsetzen
                b=stand['leer'].get(w+a['basis'])
                if not b or [b['w'],b['h']]!=[W,H]:ohne+=1;continue
                g=bild(b['u']);t=bild(a['leer']);g.paste(t,(int(a['lbx'][0]),int(a['lbx'][1])));a['leer']=url(g)
            else:stand['leer'][w+a['id']]={'u':a['leer'],'w':W,'h':H}
        except Exception as e:print('übersprungen',z['id'],type(e).__name__);continue
        je.setdefault(w,[]).append(a);anz+=1
    json.dump(stand,open(sf,'w'))
for w,l in je.items():
    l.sort(key=lambda a:a['t']);soll={e['g']:e for a in l for e in a.get('soll',[])}
    for i in range(0,len(l),25):json.dump({'art':'180s-kamera','build':l[i].get('build'),'teil':1,'aufnahmen':l[i:i+25],'soll':list(soll.values())},open(f"{ziel}/{w}-{l[i]['t']}.json",'w'))
alle=[q for l in je.values() for a in l for q in a['d']];d=[q for q in alle if q['k'] not in('bild','hand')]
hand=[q for q in alle if q['k']=='hand' and not q.get('zurueck')]   # von Hand eingetragen, die Kamera hat nichts gemeldet
def art(a,q):   # Fehlerart eines Pfeils. Aufnahmen von früher haben kein art, dann aus gelesen und richtig abgeleitet
    if q['k']=='bild' or q.get('zurueck'):return None
    if q.get('art') not in(None,'gleich'):return q['art']   # gleich: schon von Hand eingetragen und richtig nur einmal gezählt
    if q.get('true')=='kein':return'kein'
    if q['k'] in('hand','unklar'):return'fehlt' if q.get('true') else None
    return'feld' if q.get('true') not in(None,q.get('read')) else None
# Passen Markierung und Bild nicht zusammen, ist die Aufnahme kein Prüffall und geht nicht ins Training (tools/ki/widerspruch.py)
import importlib.util as iu;sp=iu.spec_from_file_location('widerspruch',hier+'/ki/widerspruch.py');wi=iu.module_from_spec(sp);sp.loader.exec_module(wi);zu,_=wi.sperre(ziel)
arten={};faelle=[]
for w,l in je.items():
    for a in l:
        A=[z for z in(art(a,q) for q in a['d']) if z]
        for z in A:arten[z]=arten.get(z,0)+1
        if('doppelt' in A or 'kein' in A)and a['id'] not in zu:faelle.append(a)
if faelle or os.path.exists(ziel+'/faelle.json'):   # zu viel Gezähltes: bleibt als fester Prüffall liegen, jede neue Fassung muss hier besser werden (test/korrektur.js)
    f=f"{ziel}/faelle.json";alt=json.load(open(f))['aufnahmen'] if os.path.exists(f) else []
    neu={a['id']:a for a in alt+faelle if a['id'] not in zu};json.dump({'art':'180s-kamera','aufnahmen':list(neu.values())},open(f,'w'))
print('Fehlerarten:',', '.join(f'{k} {n}' for k,n in sorted(arten.items())) or 'keine',f"| {len(faelle)} neue Prüffälle in faelle.json")
print(f"{anz} Aufnahmen von {len(je)} Spielern, {len(d)} Pfeile, {sum(q.get('true') is not None for q in d)} korrigiert, {len(hand)} von Hand ergänzt ({sum(q.get('sicht')=='gut' for q in hand)} davon gut zu sehen), {ohne} ohne Grundbild. Letzte Nummer {stand['ab']}")
