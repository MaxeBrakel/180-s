/* 180's – Kamera-Datei: Ändert jemand einen gelesenen Pfeil, merkt sich die App die ganze Aufnahme: leere Scheibe, Bild nach jedem Pfeil, gelesen und richtig.
   Damit lässt sich der Fehler später genau nachspielen (test/korrektur.js). Die Aufnahmen bleiben auf diesem Gerät (IndexedDB) und gehen erst raus, wenn man die Datei selbst teilt.
   Dazu die letzten Entscheidungen der Kamera, nur im Arbeitsspeicher. */
(()=>{
const L=[],MAX=40;let no=0,t0=0;
const lab2=i=>i.x==null?'':lab(hitAt(i.x,i.y));
// Gelesen heißt: das Feld, das im Spiel gezählt hat. Am zweiten Handy ist x/y roh, das Spielgerät rechnet den gelernten Versatz dazu (camlink.js, apply), außer die KI hat den Pfeil verortet
const gelesen=i=>{const[x,y]=!i.ki?.neu&&window.CamLink?.versatz?.()||[0,0];return i.x==null?'':lab(hitAt(i.x+x,i.y+y))};
Watcher.note=(i,w)=>{try{
  if(i.k==='leer'&&!L.length||i.k==='leer'&&L[L.length-1]?.k==='leer')return;
  if(i.k==='neu')return; // wird gleich mit „pfeil“ oder „unklar“ festgehalten
  if((i.k==='gross'||i.k==='weg')&&L[L.length-1]?.k===i.k&&Date.now()-L[L.length-1].t<4000)return;
  const now=Date.now();t0=t0||now;const e={...i,no:++no,t:now,feld:lab2(i),st:Cam.st};L.push(e);if(L.length>MAX)L.shift();
  const[x0,y0,x1,y1]=w.cal.roi,c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const x=c.getContext('2d');x.drawImage(work,x0,y0,c.width,c.height,0,0,c.width,c.height);
  e.roi=[x0,y0,x1,y1];e.pts=(Cam.pts||[]).map(p=>p.map(v=>Math.round(v)));c.toBlob(b=>{e.b=b},'image/jpeg',.85);if(i.k==='pfeil'||i.k==='unklar')shot(i,w)}catch{}};
const NM={leer:'leer',pfeil:'pfeil',unklar:'unklar',weg:'ziehen',gross:'verdeckt'};
/* ---------- Aufnahmen mit Änderung ---------- */
let gleich=null;
const V=[],KEEP=10,MAXV=30;let sent=0;// V: letzte Aufnahmen im Speicher. Testmodus: alle werden gesichert, sonst nur, was geändert wurde
const alle=()=>SET.testspiel!==false;
const jpg=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.82));
// Bild auf 8er-Kästchen verkleinert, für den Vergleich zweier Fotos
function klein(k){const z=document.createElement('canvas');z.width=Math.ceil(k.width/8);z.height=Math.ceil(k.height/8);const x=z.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(k,0,0,z.width,z.height);return x.getImageData(0,0,z.width,z.height).data}
// Wo hat sich etwas geändert? Rechteck um die zusammenhängenden Flächen. Nachbarkästchen zulassen: eine leicht verrutschte Kamera ist keine Änderung
function unter(n,o,w,h,ab=90){const s=8,W=Math.ceil(w/s),H=Math.ceil(h/s),mk=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const j=(y*W+x)*4;let m=999;for(let v=Math.max(0,y-1);v<=Math.min(H-1,y+1)&&m>ab;v++)for(let u=Math.max(0,x-1);u<=Math.min(W-1,x+1);u++){const i=(v*W+u)*4;m=Math.min(m,Math.abs(n[j]-o[i])+Math.abs(n[j+1]-o[i+1])+Math.abs(n[j+2]-o[i+2]))}if(m>ab)mk[y*W+x]=1}
  const F=[];for(let k=0;k<mk.length;k++)if(mk[k]===1){const q=[k],f={n:0,a:W,b:H,c:-1,d:-1};mk[k]=2;while(q.length){const j=q.pop(),X=j%W,Y=j/W|0;f.n++;f.a=Math.min(f.a,X);f.c=Math.max(f.c,X);f.b=Math.min(f.b,Y);f.d=Math.max(f.d,Y);for(let v=-2;v<3;v++)for(let u=-2;u<3;u++){const x=X+u,y=Y+v,i=y*W+x;if(x>=0&&y>=0&&x<W&&y<H&&mk[i]===1){mk[i]=2;q.push(i)}}}F.push(f)}
  const g=Math.max(0,...F.map(f=>f.n)),G=F.filter(f=>f.n>=Math.max(6,g*.1)),nz=G.reduce((t,f)=>t+f.n,0);if(!G.length)return{nz:0,bx:null};
  // Die Nadel ist dünn und zerfällt in Krümel: alles in der Nähe gehört dazu, sonst fehlt am Ende die Spitze
  const l=F.filter(f=>G.some(q=>f.a<q.c+22&&f.c>q.a-22&&f.b<q.d+22&&f.d>q.b-22));
  const p=18,X=Math.max(0,Math.min(...l.map(f=>f.a))-p)*s,Y=Math.max(0,Math.min(...l.map(f=>f.b))-p)*s;return{nz,bx:[X,Y,Math.min(w,(Math.max(...l.map(f=>f.c))+p)*s)-X,Math.min(h,(Math.max(...l.map(f=>f.d))+p)*s)-Y]}}
const teil=(k,bx,g)=>{const q=document.createElement('canvas');q.width=bx[2];q.height=bx[3];q.getContext('2d').drawImage(k,-bx[0],-bx[1]);return new Promise(r=>q.toBlob(r,'image/jpeg',g))};
const lese=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)});
// Gemeldet, aber gegenüber dem Bild davor hat sich kaum etwas geändert: ein kleines Stück um die gemeldete Stelle, sonst lässt sich später nicht klären, was die Kamera gelesen hat. Die Stelle darf knapp neben dem Brett liegen (gesehen: 230 mm, der Pfeil steckte im Double), das Stück selbst reicht nie über das Brett hinaus
function fleck(v,q){if(q.k!=='pfeil'||q.x==null||!(Math.hypot(q.x,q.y)<=260))return null;const H=Vision.homog(Vision.ref,v.pts);if(!H)return null;const m=(x,y)=>{const p=Vision.map(H,x,y);return[p[0]-v.box[0],p[1]-v.box[1]]},K=[...Array(24)].map((_,i)=>m(226*Math.sin(i*Math.PI/12),226*Math.cos(i*Math.PI/12))),g=(f,i)=>f(...K.map(p=>p[i]));
  const[X,Y]=m(q.x,q.y),l=Math.max(0,g(Math.min,0),X-80),o=Math.max(0,g(Math.min,1),Y-80),r=Math.min(v.box[2]-v.box[0],g(Math.max,0),X+80),u=Math.min(v.box[3]-v.box[1],g(Math.max,1),Y+80),b=[Math.ceil(l),Math.ceil(o),Math.floor(r)-Math.ceil(l),Math.floor(u)-Math.ceil(o)];return b[2]>16&&b[3]>16?b:null}
// Aufnahme fürs Verschicken verkleinern: ganze Fotos nach dem ersten auf den geänderten Ausschnitt kürzen
async function schlank(v){try{const bild=u=>new Promise((r,n)=>{const i=new Image;i.onload=()=>r(i);i.onerror=n;i.src=u}),W=v.box[2]-v.box[0],H=v.box[3]-v.box[1],k=document.createElement('canvas');k.width=W;k.height=H;const x=k.getContext('2d');x.drawImage(await bild(v.leer),0,0);let o=klein(k);
    if(v.leer.length>800000)v.leer=await lese(await teil(k,[0,0,W,H],.86));
    for(const q of v.d){const i=await bild(q.b),matt=q.k==='hand'&&q.sicht!=='gut';x.drawImage(i,q.bx?q.bx[0]:0,q.bx?q.bx[1]:0);const n=klein(k);
      if(matt){if(!q.bx)q.bx=[0,0,W,H]}   // Der Pfeil ist kaum zu sehen: Dann hilft nur das ganze Bild, ein Ausschnitt läge daneben
      else if(!q.bx||q.bx[2]*q.bx[3]>W*H*.4){const u=unter(n,o,W,H),bx=u.bx||fleck(v,q)||[0,0,16,16];if(bx[2]*bx[3]<W*H*.7){q.b=await lese(await teil(k,bx,.9));q.bx=bx}else if(q.b.length>800000)q.b=await lese(await teil(k,q.bx||(q.bx=[0,0,W,H]),.86))}o=n}
  }catch{}return v}
// Drei Zahlen zum Licht: Rauschen zwischen zwei ruhigen Bildern, Helligkeit der hellen Felder und ihr Abstand zu den dunklen. Zeigt später, ab wann die Erkennung schlechter wird
const licht=w=>{const l=w?.lichtSt,o={...(w?.nz!=null?{rau:+w.nz.toFixed(2)}:{}),...(l?{hell:Math.round(l.hell),abstand:Math.round(l.abstand)}:{}),...(window.CamTakt?.wert?{takt:CamTakt.wert}:{})};return Object.keys(o).length?o:undefined};
function shot(i,w){let v=V[V.length-1];
  if(!v||v.e!==w.empty||v.rd!==(w.runde||0)){const[a,b,c,d]=w.cal.roi,x0=Math.max(0,a-40),y0=Math.max(0,b-40),x1=Math.min(w.cal.w,c+40),y1=Math.min(w.cal.h,d+40);
    v={id:uid(),t:Date.now(),rd:w.runde||0,e:w.empty,box:[x0,y0,x1,y1],w:w.cal.w,h:w.cal.h,pts:Vision.ref.map(([x,y])=>Vision.map(w.cal.H,x,y).map(q=>+q.toFixed(2))),zoom:window.CamZoom?.cur?.()||1,shift:window.CamLink?.versatz?.()||window.CamLearn?.s||[0,0],licht:licht(w),d:[]};
    const k=document.createElement('canvas');k.width=x1-x0;k.height=y1-y0;k.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(w.empty),w.cal.w,w.cal.h),-x0,-y0);v.leer=jpg(k);v.kl=klein(k);v.hk=wann();V.push(v);if(V.length>KEEP)V.shift()}
  const[x0,y0,x1,y1]=v.box,k=document.createElement('canvas');k.width=x1-x0;k.height=y1-y0;k.getContext('2d').drawImage(work,x0,y0,k.width,k.height,0,0,k.width,k.height);
  // Testmodus: nur der Ausschnitt, der sich seit dem vorigen Bild geändert hat, unabhängig davon, was die Erkennung meint. Hält ein ganzes Spiel klein
  let bx=null,c=null;if(alle()){const n=klein(k),o=v.kl;v.kl=n;v.nz=0;if(o){const u=unter(n,o,k.width,k.height);v.nz=u.nz;bx=u.bx;if(bx)c=teil(k,bx,.88)}}else v.kl=klein(k);
  const r=i.k==='pfeil'&&!window.CamLink?.dev?window.KiTraining?.on()?KiTraining.letzt():REC[REC.length-1]:null,mine=r&&Date.now()-r.t<1500&&!v.d.some(q=>q.rec===r.id);
  v.d.push({t:Date.now()-v.t,ev:window.CamLink?.dev?CamLink.devState.seq:null,rec:mine?r.id:null,k:i.k,x:i.x,y:i.y,conf:i.conf,...(i.ki?{ki:[i.ki.l,i.ki.p,i.ki.um||0]}:{}),...(i.rand?{rand:1}:{}),...(i.ms?{ms:i.ms}:{}),read:i.k==='pfeil'?(mine?r.read:gelesen(i)):null,true:null,b:jpg(k),bx,c});{const q=v.d[v.d.length-1];
    if(i.k==='unklar'&&bw){if(Date.now()-bw.t<1500){Bl.set(bw.id,{v,q});if(Bl.size>40)Bl.delete(Bl.keys().next().value)}bw=null}
    // Derselbe Pfeil steht schon von Hand auf dem Zettel: Dann ist das Eingetragene die Wahrheit
    if(i.k==='pfeil'&&gleich&&Date.now()-gleich.t<1500){if(q.read!==gleich.l)q.true=gleich.l;q.art='gleich';Dp.set(gleich.id,{v,q});gleich=null}}
  window.Dienst?.wurf(v,v.d[v.d.length-1]);if(alle()){clearTimeout(v.tm);v.tm=setTimeout(()=>keep(v),2500)}}
// Änderung eintragen. Ohne Nummer: der letzte Pfeil, den die Kamera gesehen, aber nicht gelesen hat
// ja: Der Spieler hat das gelesene Feld bestätigt. Wird nur gemerkt, wenn er dem Text zugestimmt hat, in dem das steht, sonst bleibt die Aufnahme, wie sie ist
const merkJa=q=>!q.ja&&q.k==='pfeil'&&window.Sammel?.wort()>=3&&!!(q.ja=1);
function mark(id,l,ja){for(let a=V.length-1;a>=0;a--)for(let b=V[a].d.length-1;b>=0;b--){const q=V[a].d[b];if(id!=null?q.rec===id:q.k==='unklar'&&q.true==null&&Date.now()-V[a].t<180000&&passtU(V[a],q,l)){if(q.read===l){const n=ja&&merkJa(q);if(q.true!=null){q.true=null;keep(V[a]);window.Dienst?.richtig(V[a],q)}else if(n)keep(V[a]);return}q.true=l;delete q.ja;q.mT=Date.now();keep(V[a]);window.Dienst?.richtig(V[a],q);return{v:V[a],q}}}}
// Beim Üben und Einwerfen: Feld für einen nie erkannten Pfeil. id: seine Nummer dort, damit ein zweites Feld denselben trifft. l null nimmt es wieder weg
const Bl=new Map;let bw=null;
// Gerade nicht erkannt: Die Aufnahme dazu kommt gleich (shot). So gehört das Feld auch dann zu diesem Bild, wenn es erst nach dem nächsten Pfeil eingetragen wird
function blindDa(id){bw={id,t:Date.now()};window.CamLink?.blindDa?.(id)}
function blind(id,l){const h=Bl.get(id);if(!h){const n=l!=null&&mark(null,l);if(n){Bl.set(id,n);if(Bl.size>40)Bl.delete(Bl.keys().next().value)}return}
  h.q.true=l!=null&&passtU(h.v,h.q,l)?l:null;h.q.mT=Date.now();keep(h.v);window.Dienst?.richtig(h.v,h.q)}
// Gesehen, aber nicht gelesen: Das getippte Feld gehört nur dazu, wenn dort im Bild auch etwas dazukam
const passtU=(v,q,l)=>{try{return q.k!=='unklar'||!q.bx||dort(waechter(),v,q.bx,l)!==false}catch{return true}};
// Vom Spielgerät geändert: Pfeil über die laufende Nummer der Meldung finden
function markEv(ev,l,ja){for(let a=V.length-1;a>=0;a--)for(const q of V[a].d)if(q.ev===ev){if(l&&!passtU(V[a],q,l))return true;const t=!l||q.read===l?null:l;   // leer: Das Feld wurde zurückgenommen
      const n=ja&&l&&!t&&merkJa(q);const weg=!l&&q.ja;if(t||!l)delete q.ja;if((q.true??null)!==t){q.true=t;keep(V[a]);window.Dienst?.richtig(V[a],q)}else if(n||weg)keep(V[a]);return true}return false}
const dbo=()=>new Promise((ok,no)=>{const r=indexedDB.open('180kamera',1);r.onupgradeneeded=()=>r.result.createObjectStore('v',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,f){const d=await dbo();try{return await new Promise((ok,no)=>{const t=d.transaction('v',mode),r=f(t.objectStore('v'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
let count=0,chain=Promise.resolve();const recount=()=>tx('readonly',s=>s.count()).then(n=>{count=n}).catch(()=>{});
function keep(v){chain=chain.then(async()=>{const{e,kl,hk,tm,rd,nz,...o}=v,bad=o.d.some(q=>q.true!=null||q.k==='hand')||!!o.fehlt?.length;
    if(!bad&&!v.ueb&&!alle()){await tx('readwrite',s=>s.delete(v.id));return recount()}
    const url=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)});
    o.leer=await url(await v.leer);o.d=[];for(const q of v.d){const{c,bx,mT,...r}=q,ganz=bad||!c;o.d.push({...r,...(ganz?{}:{bx}),b:await url(await(ganz?q.b:c))})}await tx('readwrite',s=>s.put(o));
    // Verzeichnis im Kleinen führen statt alle Bilder zu laden. Zu viele: zuerst die ältesten ohne Änderung löschen
    const ix=store.get('camIdx',[]).filter(x=>x.id!==v.id);ix.push({id:v.id,t:v.t,bad,ok:!!v.gepr,n:v.d.filter(q=>q.k!=='bild'&&!q.zurueck).length});ix.sort((a,b)=>a.t-b.t);while(ix.length>(window.Sammel?.on?120:MAXV)){let i=ix.findIndex(x=>window.Sammel?.oben(x.id));if(i<0)i=ix.findIndex(x=>!x.bad);if(i<0)i=0;const[x]=ix.splice(i,1);await tx('readwrite',s=>s.delete(x.id))}store.set('camIdx',ix);window.Sammel?.neu(v.id);
    return recount()}).catch(()=>{});return chain}
/* ---------- Testmodus: Ablauf und Bilder, auch wenn die Kamera nichts meldet ---------- */
let E=store.get('camVerlauf',[]),eT=0;const ereignis=e=>{E.push({t:Date.now(),...e});if(E.length>1200)E=E.slice(-1000);clearTimeout(eT);eT=setTimeout(()=>store.set('camVerlauf',E.slice(-1000)),4000)};
const _no=Watcher.note;Watcher.note=function(i,w){if(alle()&&Cam.stream){const{e,D,k,x,y,conf,zugleich,ki,kms,ms}=i;ereignis({k,...(x!=null?{x,y,conf,f:lab2(i)}:{}),...(zugleich?{zugleich}:{}),...(ki?{ki,kms}:{}),...(ms?{ms}:{}),...(D?{D}:{}),...(e?{e}:{}),darts:w?.darts})}return _no.apply(this,arguments)};
// Hat sich das Bild gegenüber dem zuletzt gespeicherten sichtbar geändert? Dann auch ohne Meldung festhalten: So sieht man später übersehene Pfeile und hängendes Ziehen
function stumm(w){let v=V[V.length-1];const cal=w.cal;if(!v||v.e!==w.empty||v.rd!==(w.runde||0)){if(!w.empty)return;const n=V.length;shot({k:'bild'},w);v=V[V.length-1];if(!v.d[0]?.bx||flaeche(v)<25){V.pop();clearTimeout(v.tm)}return}
  if(v.d.length>9)return;const alt=v.kl;shot({k:'bild'},w);const q=v.d[v.d.length-1];if(!q.bx||flaeche(v)<25){v.d.pop();v.kl=alt;if(!v.d.length)clearTimeout(v.tm)}}
const flaeche=v=>v.nz||0;
const _fe=Watcher.prototype.feed;Watcher.prototype.feed=function(){
  if(!Cam.stream||!alle()||this.cal.w!==work.width)return _fe.apply(this,arguments);
  if(!this.zl){this.zl=1;const o=this.cb.state;this.cb.state=s=>{if(s!==this.zs){this.zs=s;const r=this.rz||[0,0,0];ereignis({k:'zustand',s,ms:r[1]?Math.round(r[0]/r[1]):0,max:Math.round(r[2]),mv:this.last?.mv,disp:this.last?.disp});this.rz=null}return o(s)}}
  const t=performance.now(),r=_fe.apply(this,arguments),d=performance.now()-t,z=this.rz=this.rz||[0,0,0];z[0]+=d;z[1]++;z[2]=Math.max(z[2],d);
  try{if(this.quiet===8&&!this.voll&&this.empty)stumm(this)}catch{}return r};
/* ---------- Von Hand eingetragen: Bild trotzdem mitnehmen ----------
   Laufend liegt je ruhiger Phase das letzte Bild der Scheibe im Speicher (höchstens acht, nie auf Platte), dazu die leere Scheibe vom Beginn der Aufnahme.
   Trägt der Spieler einen Pfeil ein, den die Kamera nicht gemeldet hat, wird das Bild gesucht, auf dem etwas dazukam, ohne dass die Kamera es gemeldet hat.
   Liegt dort das eingetragene Feld, gehört das Bild zu diesem Pfeil. Sonst kommt das neueste Bild mit und es steht dabei, dass der Pfeil nicht zu finden ist (sicht). Geraten wird nichts. */
const RG=[],MAXR=8,Hd=new Map,Dp=new Map;let pin=null,pinAlt=null,pinne='start',lw=null;
const wann=()=>window.CamLink?.dev?CamLink.devState?.auf||'':Leer.key(),waechter=()=>window.CamLink?.dev?CamLink.devState?.w:Cam.w;
const voll3=()=>window.CamLink?.dev?(CamLink.devState?.tu?.l.length||0)>2:!!G&&G.over===null&&judge().done;
function ablicht(w,alt){const[a,b,c,d]=w.cal.roi,box=[Math.max(0,a-40),Math.max(0,b-40),Math.min(w.cal.w,c+40),Math.min(w.cal.h,d+40)],f=alt||{c:document.createElement('canvas')};
  const W=box[2]-box[0],H=box[3]-box[1];if(f.c.width!==W||f.c.height!==H){f.c.width=W;f.c.height=H}f.x=f.x||f.c.getContext('2d',{willReadFrequently:true});f.x.drawImage(work,box[0],box[1],W,H,0,0,W,H);
  const ph=w.phase||0,k=wann();f.box=box;f.t=Date.now();if(f.ph!==ph||f.k!==k||!f.t0)f.t0=f.t;f.k=k;f.ph=ph;f.kl=null;f.fuer=null;return f}
function ruhig(w){if(w!==lw){lw=w;RG.length=0;pin=pinAlt=null;pinne=pinne||'start'}
  let f=RG[RG.length-1];
  if(f&&f.ph===(w.phase||0)&&f.k===wann()&&f!==pin&&!f.fuer&&!pinne)ablicht(w,f);
  else{const i=RG.length>=MAXR?RG.findIndex(q=>q!==pin&&q!==pinAlt):-1;f=ablicht(w,i>=0?RG.splice(i,1)[0]:null);RG.push(f)}
  f.gem=w.meldPh===f.ph;if(pinne){pinAlt=pinne==='zug'&&pin&&(pin.vis??f.k)===f.k?pin:null;pin=f;f.vis=pinne==='zug'?null:f.k;pinne=''}return f}   // nach dem Ziehen ist oft noch die alte Aufnahme dran: vis steht erst beim nächsten Blick fest
// Leere Scheibe merken: nach dem Ziehen, oder wenn eine Hand an der Scheibe war und eine neue Aufnahme läuft. Mitten in der Aufnahme könnte ein übersehener Pfeil schon mit darauf sein
const _nt=Watcher.note;Watcher.note=function(i,w){try{if(i.k==='pfeil'||i.k==='unklar'){w.meldPh=w.phase||0;w.meldN=(w.meldN||0)+1}
    if(pin&&pin.vis===null)pin.vis=wann();
    if(i.k==='leer'&&i.hand===undefined){w.stk=null;if(!i.licht){w.offen=[];w.einT=0}}   // gezogen: Die Bewegung war kein Wurf. Bei neuem Licht (licht) wurde nichts gezogen, die Würfe ohne Meldung bleiben gemerkt
    if(i.k==='leer'&&Cam.stream&&w===waechter()&&w.cal.w===work.width&&(i.hand===undefined||w!==lw||!pin||i.hand>=700&&(pin.vis!==wann()||voll3()))){pinne=i.hand===undefined?'zug':'neu';ruhig(w)}}catch{}return _nt.apply(this,arguments)};
const _f2=Watcher.prototype.feed;Watcher.prototype.feed=function(){const ref=this.refI,mt=this.meldN||0,r=_f2.apply(this,arguments);
  try{if(!Cam.stream||this!==waechter())return r;const t=Date.now();
    // Die Kamera war weg (Ausfall, App im Hintergrund): Was sie beim ersten Blick danach neu sieht, kann schon die ganze Zeit stecken
    if(this.fT&&t-this.fT>800)this.weg=[this.fT,t];this.fT=t;
    // Zeiten für die Frage, ob ein Pfeil schon von Hand eingetragen ist (js/fehlt.js). blickT: Alles, was da steckte, kennt die Kamera, was sie danach meldet, kam später dazu.
    // einT: erste Bewegung seitdem. offen: Bewegungen dieser Aufnahme, nach denen sie nichts gemeldet hat, da könnte ein übersehener Pfeil dabei sein
    // ruckT: zuletzt hat sich etwas geregt, auch viel weniger als bei einem Wurf, oder das Handy stand nicht ganz still
    if(this.moveN>0||!this.stab.ok||this.last?.mv>1||this.last?.disp>=.15)this.ruckT=t;
    // hz: so lange war eine Hand da. Ändert sich auf einen Schlag ein Sechstel des Bilds, war es sicher eine, auch wenn sie nur kurz kam: Ein Pfeil, der herausfällt, ändert rund ein Hundertstel
    if(this.last?.mv>this.last?.n*.04||!this.stab.ok)this.hz=(this.hz||0)+Math.max(this.stab.ok&&this.last?.mv>this.last?.n/6?120:0,Math.min(200,t-(this.hzT||t)));this.hzT=t;
    if(this.moveN>0){this.einT=this.einT||t;this.letztT=t}
    if(this.refI&&this.refI!==ref){const k=wann();if(this.offK!==k){this.offK=k;this.offen=[]}
      if(this.einT&&(this.meldN||0)===mt&&(this.letztT-this.einT<2500||t-(pin?.t||t)>4000))this.offen.push(this.einT);this.blickT=t;this.einT=0}
    if(this.moveN>0){if(!this.bewA){this.bewA=t;this.phase=(this.phase||0)+1}this.bewT=t}
    else if(this.quiet===8&&this.empty&&!this.voll&&!this.big&&!this.pull&&this.cal.w===work.width){ruhig(this);
      steckt(this);
      // Kurz bewegt wie bei einem Wurf, aber nichts gemeldet: zählt für den Hinweis am Knopf (js/fehlt.js)
      if(this.bewA){if(this.bewT-this.bewA<2500&&this.meldPh!==this.phase)this.husch=(this.husch||0)+1;this.bewA=0}}}catch{}return r};
/* ---------- Pfeile, die die Kamera nicht gelesen hat: stecken sie noch? ----------
   Auf den ruhigen Bildern ist im Vergleich zur leeren Scheibe trotzdem etwas zu sehen. Verschwindet es wieder, wurde gezogen, und das Spiel erfährt es wie sonst auch (Cam.gezogen).
   alt: Es steckte schon, bevor diese Aufnahme begann. Das Ziehen gehört dann zur vorigen. Hat die Kamera Pfeile gelesen, meldet der Wächter das Ziehen selbst */
function steckt(w){const f=RG[RG.length-1],k=wann();if(!pin||!f||f===pin||f.ph===w.stP&&k===w.stK)return;w.stP=f.ph;w.stK=k;const hz=w.hz||0;
  if(w.darts){w.stk=null;w.hz=0;return}const s=sieht(f,pin).s,q=w.stk;if(s==='verdeckt')return;w.hz=0;
  if(s!=='nichts'){w.stk={k:q&&!q.weg?q.k:k};return}
  if(!q||q.weg)return;q.weg=1;if(q.k===k&&!window.CamLink?.devState?.ew)w.cb.takeout?.({n:0,hand:Math.round(hz),bild:1})}
// Lage vor einem neuen Pfeil: noch, der von Hand eingetragene steckt nachweislich. gez, in dieser Aufnahme steckte etwas und ist wieder weg
const lage=()=>{const q=waechter()?.stk;return!q||q.k!==wann()?{}:q.weg?{gez:1}:{noch:1}};
// Netz nachgezogen: Der Ausschnitt ist ein paar Punkte gewandert, das andere Bild entsprechend verschieben
const passe=(f,box)=>{if(f.box.join()===box.join())return f;const c=document.createElement('canvas');c.width=box[2]-box[0];c.height=box[3]-box[1];c.getContext('2d').drawImage(f.c,f.box[0]-box[0],f.box[1]-box[1]);return{c,box}};
const kl=f=>f.kl||(f.kl=klein(f.c)),gr=f=>[f.box[2]-f.box[0],f.box[3]-f.box[1]];
// Wie gut ist zu sehen, was seit dem Bild davor dazukam? verdeckt: jemand steht davor, nichts: kein Unterschied
function sieht(f,vor){const[W,H]=gr(f),k0=kl(passe(vor,f.box)),u=unter(kl(f),k0,W,H);if(u.nz>W*H/64*.15)return{s:'verdeckt'};if(u.nz>=6)return{s:'gut',bx:u.bx};const m=unter(kl(f),k0,W,H,42);return m.nz>=4?{s:'schwach',bx:m.bx}:{s:'nichts'}}
// Steckt das eingetragene Feld dort, wo etwas dazukam? Daneben und Summe haben keinen festen Ort
function dort(w,f,bx,l){const m=/^([DT]?)(\d+)$/.exec(l==='Bull'?'25':l||'');if(!m||m[2]==='0')return null;const n=+m[2],a=ORDER.indexOf(n)*Math.PI/10,tol=Math.max(...gr(f))*.06;
  const P=n===25?[[0,0]]:(m[1]==='T'?[103]:m[1]==='D'?[166]:[40,60,80,120,134,150]).map(r=>[r*Math.sin(a),r*Math.cos(a)]);
  return P.some(([x,y])=>{const p=Vision.map(w.cal.H,x,y),X=p[0]-f.box[0],Y=p[1]-f.box[1];return X>bx[0]-tol&&X<bx[0]+bx[2]+tol&&Y>bx[1]-tol&&Y<bx[1]+bx[3]+tol})}
// Ausschnitt um das eingetragene Feld, für die Spende
function feldBox(a,l){const m=/^([DT]?)(\d+)$/.exec(l==='Bull'?'25':l||'');if(!m||m[2]==='0')return null;const n=+m[2],g=ORDER.indexOf(n)*Math.PI/10,H=Vision.homog(Vision.ref,a.pts),W=a.box[2]-a.box[0],h=a.box[3]-a.box[1];if(!H)return null;
  const P=(n===25?[0]:m[1]==='T'?[103]:m[1]==='D'?[166]:[40,150]).map(r=>Vision.map(H,r*Math.sin(g),r*Math.cos(g))),X=P.map(p=>p[0]-a.box[0]),Y=P.map(p=>p[1]-a.box[1]),R=Math.max(W,h)*.2;
  const x=Math.max(0,Math.round(Math.min(...X)-R)),y=Math.max(0,Math.round(Math.min(...Y)-R)),b=[x,y,Math.min(W,Math.round(Math.max(...X)+R))-x,Math.min(h,Math.round(Math.max(...Y)+R))-y];return b[2]>40&&b[3]>40?b:null}
// Alle Bilder dieser Aufnahme der Reihe nach: Wo kam etwas dazu, das die Kamera nicht gemeldet hat?
function suche(w,l,k,bis,L,ab,zug){const K=[];let vor=L;for(const f of RG){if(f===L||f===pin||f.k!==k||f.t<L.t||f.t<ab||f.t0>bis)continue;const s=sieht(f,vor);if(s.s==='verdeckt')continue;
    if(sieht(f,L).s==='nichts'){vor=L;continue}   // gezogen
    if(s.s!=='nichts'){if(!f.gem&&!f.fuer)K.push({f,vor,...s,zug});vor=f}}
  const mit=K.map(c=>({c,o:dort(w,c.f,c.bx,l)})),ja=mit.filter(q=>q.o).map(q=>q.c);if(ja.length)return ja[ja.length-1];
  const offen=mit.filter(q=>q.o===null).map(q=>q.c);return offen.length===1?offen[0]:null}
const ausLeer=(w,box)=>{const c=document.createElement('canvas');c.width=box[2]-box[0];c.height=box[3]-box[1];c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(w.empty),w.cal.w,w.cal.h),-box[0],-box[1]);return{c,box}};
function hand(id,o){const h=Hd.get(id),d=Dp.get(id);if(d&&(o.weg||o.l!=null)){d.q.true=o.weg||d.q.read===o.l?null:o.l;keep(d.v);window.Dienst?.richtig(d.v,d.q)}
  if(o.weg||h){if(!h)return;const q=h.q;if(o.weg){q.true=null;delete q.summe;if(q.k==='hand')q.zurueck=1}else if(o.sum!=null)q.summe=o.sum;else{q.true=q.read===o.l?null:o.l;delete q.zurueck}
    keep(h.v);window.Dienst?.richtig(h.v,q);return}
  const w=waechter();if(!Cam.stream||!w?.empty||w.cal.w!==work.width||o.alter>20000)return;
  // Gesehen, aber nicht gelesen: Dann gibt es das Bild schon
  const lv=V[V.length-1],lq=lv&&lv.d.filter(q=>q.k!=='bild').pop();
  if(o.l!=null&&lq?.k==='unklar'&&passtU(lv,lq,o.l)&&Date.now()-lv.t<180000&&![...Hd.values()].some(z=>z.q===lq)&&(lq.true==null||lq.true===o.l&&Date.now()-(lq.mT||0)<4000)){if(lq.true==null){lq.true=o.l;keep(lv);window.Dienst?.richtig(lv,lq)}Hd.set(id,{v:lv,q:lq});return'gut'}
  const k=o.g||wann(),jetzt=Date.now()-(o.alter||0);if(w.quiet>=4&&!w.big&&!w.pull&&!w.voll)ruhig(w);
  let z=null;if(pin&&o.sum==null)z=suche(w,o.l,k,jetzt+900,pin,0,0);if(!z&&o.sum==null&&pinAlt&&(pinAlt.vis??k)===k)z=suche(w,o.l,k,Math.min(pin.t-1,jetzt+900),pinAlt,0,1);
  let f=z?.f,vor=z?.vor,sicht=z?.s||'nichts';
  if(!f){const R=RG.filter(q=>q!==pin&&q.k===k&&q.t0<=jetzt+900);f=R[R.length-1]||(w.quiet<4||w.big?null:ablicht(w));if(!f){f=ablicht(w);sicht='verdeckt'}vor=pin||null}
  vor=vor?passe(vor,f.box):ausLeer(w,f.box);const[W,H]=gr(f);if(!z){const s=sieht(f,vor).s;if(s==='verdeckt'||o.sum!=null)sicht=s}   // bei einer Summe: sind überhaupt Pfeile auf dem Bild?
  // In dieselbe Aufnahme, wenn seit ihrem letzten Bild nichts anderes dazukam. Sonst eine eigene, damit zwischen beiden Bildern nur dieser Pfeil liegt
  let v=lv;if(!(v&&v.hk===k&&v.kl&&v.box.join()===f.box.join()&&v.d.length<12&&!unter(kl(vor),v.kl,W,H,42).nz&&!unter(v.kl,kl(vor),W,H,42).nz)){
    v={id:uid(),t:Date.now(),rd:w.runde||0,e:null,box:f.box.slice(),w:w.cal.w,h:w.cal.h,pts:Vision.ref.map(([x,y])=>Vision.map(w.cal.H,x,y).map(q=>+q.toFixed(2))),zoom:window.CamZoom?.cur?.()||1,shift:window.CamLink?.versatz?.()||window.CamLearn?.s||[0,0],licht:licht(w),d:[],hk:k};
    v.leer=jpg(vor.c);v.kl=kl(vor);V.push(v);if(V.length>KEEP)V.shift()}
  const q={t:Math.max(0,Date.now()-v.t),ev:null,rec:null,k:'hand',read:null,true:o.sum!=null?null:o.l,...(o.sum!=null?{summe:o.sum}:{}),sicht,...(o.mit?.length?{mit:o.mit}:{}),...(z?.zug?{zug:1}:{})};
  // Kopie, denn das ruhige Bild wird überschrieben. Ausschnitt nur, wenn der Pfeil klar zu sehen ist
  const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(f.c,0,0);q.b=jpg(c);q.bx=sicht==='gut'&&z.bx||null;q.c=q.bx?teil(c,q.bx,.88):null;
  if(z)f.fuer=id;v.kl=kl(f);if(f===RG[RG.length-1]&&f.ph===(w.phase||0)){v.e=w.empty;v.rd=w.runde||0}else v.e=null;
  v.d.push(q);Hd.set(id,{v,q});if(Hd.size>40)Hd.delete(Hd.keys().next().value);
  window.Dienst?.wurf(v,q);window.Dienst?.richtig(v,q);clearTimeout(v.tm);v.tm=setTimeout(()=>keep(v),2500);return sicht}
// Was die Kamera über den Zeitpunkt eines gerade gelesenen Pfeils weiß
const zeiten=t=>{const w=waechter();return w?{p:w.blickT||0,on:w.einT||null,of:w.offK===wann()?(w.offen||[]).slice(-9):[],r:w.ruckT||0,...(w.weg&&(w.blickT||0)<w.weg[1]?{weg:w.weg,...(t.gr>1.5?{dick:1}:{})}:{}),...(davor(t)?{vor:1}:{}),...(schonDa(t)?{wie:schonBild(t)}:{})}:null};
// Steckte dicht bei diesem Pfeil schon auf dem letzten ruhigen Bild vor der Bewegung etwas, das zu Beginn der Aufnahme nicht da war?
function davor(t){try{const w=waechter(),f=t?.img&&pin&&[...RG].reverse().find(f=>f!==pin&&f.k===wann()&&f.t<=(w.bewA||1e15));if(!f||f.t<pin.t)return false;const A=kl(f),B=kl(passe(pin,f.box)),[bw,bh]=gr(f),W=Math.ceil(bw/8),H=Math.ceil(bh/8),X=(t.img[0]-f.box[0])/8|0,Y=(t.img[1]-f.box[1])/8|0;let n=0;
    for(let y=Math.max(0,Y-5);y<=Math.min(H-1,Y+5);y++)for(let x=Math.max(0,X-5);x<=Math.min(W-1,X+5);x++){const i=(y*W+x)*4;if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>42)n++}return n>=4}catch{return false}}
// Zu welchem eingetragenen Pfeil gehört das Bild, auf dem er schon genau so steckte wie jetzt? Verglichen wird mit dem Bild vom Eintragen: Dort war an der Stelle etwas neu, und seitdem hat sich dort nichts geändert
function schonBild(t){const w=waechter(),jetzt=ablicht(w),C=kl(jetzt),[bw,bh]=gr(jetzt),W=Math.ceil(bw/8),H=Math.ceil(bh/8),X=(t.img[0]-jetzt.box[0])/8|0,Y=(t.img[1]-jetzt.box[1])/8|0;
  for(const f of[...RG].reverse()){if(!f.fuer||f.k!==wann())continue;const A=kl(passe(f,jetzt.box)),B=kl(passe(pin,jetzt.box)),ab=(P,Q,i)=>Math.abs(P[i]-Q[i])+Math.abs(P[i+1]-Q[i+1])+Math.abs(P[i+2]-Q[i+2])>42;let war=0,neu=0;
    for(let y=Math.max(0,Y-5);y<=Math.min(H-1,Y+5);y++)for(let x=Math.max(0,X-5);x<=Math.min(W-1,X+5);x++){const i=(y*W+x)*4;if(ab(A,B,i))war++;if(ab(C,A,i))neu++}
    if(war>=4&&neu<2)return f.fuer}
  return null}
/* KI trainieren (js/kitraining.js): Aufnahmen seit Beginn der Runde kennzeichnen. ueb: das Ziel. Hat der Spieler bestätigt (ja), bekommt jeder genannte Pfeil ok:
   wahr heißt richtig gelesen, falsch heißt berichtigt (true) oder kein Pfeil. gepr gibt es nur, wenn alle Pfeile der Aufnahme genannt sind. Ohne Bestätigung bleibt beides weg.
   o: {ziel, ja, alter: Beginn vor so vielen ms, l und kein: Nummern der Pfeile (rec, am Kamera-Handy ev), hand: Nummern der eingetragenen} */
/* Was war falsch? art an jedem Pfeil, der nicht stimmte: doppelt (derselbe Pfeil zweimal gelesen), kein (dort steckte keiner), feld (falsches Feld), fehlt (nicht gelesen, von Hand eingetragen).
   doppelt und kein haben beide true „kein“. Bei doppelt dazu dop, die Stelle des echten Pfeils in d, und dt, die Millisekunden seit ihm. Steht der echte in einer anderen Aufnahme, fehlt dop.
   feld: das Feld des echten. Ist es gleich read, war richtig gelesen und nur falsch gezählt. Fürs Üben ist so ein Pfeil also nie „hier steckt keiner“.
   gleich ist kein Fehler: Die Kamera las einen Pfeil, der schon von Hand eingetragen war, und das Spiel hat ihn nur einmal gezählt */
function zuviel(v,o,num){for(const q of v.d)if(q.k==='pfeil'&&num(q)!=null&&(o.kein||[]).includes(num(q))){q.true='kein';q.art='kein';delete q.dop;delete q.dt;delete q.feld;
    const p=(o.dop||[]).find(p=>p[0]===num(q));if(!p)continue;q.art='doppelt';let ev=null,ei=-1;for(const w of V){const i=w.d.findIndex(z=>z!==q&&(p[1]!=null&&z.k==='pfeil'&&num(z)===p[1]||p[2]!=null&&(Hd.get(p[2])?.q===z||Dp.get(p[2])?.q===z)));if(i>=0){ev=w;ei=i}}
    if(ev){const e=ev.d[ei];q.dt=Math.round(v.t+q.t-ev.t-e.t);const f=e.true??e.read;if(f&&f!=='kein')q.feld=f;if(ev===v)q.dop=ei}}}
// nur: Rückgängig im Spiel nach „zweimal gezählt?“ (js/fehlt.js). Nur der eine Pfeil, alles andere an der Aufnahme bleibt ungeprüft
function geprueft(o){if(o.nur){const num=q=>window.CamLink?.dev?q.ev:q.rec;for(const v of V)if(v.d.some(q=>q.k==='pfeil'&&num(q)!=null&&(o.kein||[]).includes(num(q)))){zuviel(v,o,num);clearTimeout(v.tm);keep(v)}return}
  const ab=Date.now()-o.alter-300,num=q=>window.CamLink?.dev?q.ev:q.rec,in_=(L,q)=>q.k==='pfeil'&&num(q)!=null&&(L||[]).includes(num(q));
  for(const v of V){const alle=v.d.filter(q=>q.k!=='bild'&&!q.zurueck),Q=alle.filter(q=>v.t+q.t>=ab);if(!Q.length)continue;v.ueb=String(o.ziel).slice(0,12);
    if(o.ja)zuviel(v,o,num);
    if(o.ja){for(const q of Q){if(in_(o.kein,q)){q.true='kein';q.ok=false}else if(in_(o.l,q)||q.k==='unklar'&&q.true!=null||q.k==='hand'&&(o.hand||[]).some(id=>Hd.get(id)?.q===q)){q.ok=q.true==null;if(!q.ok)q.art=q.k==='pfeil'?'feld':'fehlt';else delete q.art}}
      if(alle.every(q=>q.ok!=null))v.gepr=1}
    clearTimeout(v.tm);keep(v)}}
// Kamera aus: Bilder sofort freigeben
const _cs=Cam.stop;Cam.stop=function(){const r=_cs.apply(this,arguments);for(const f of RG)f.c.width=f.c.height=0;RG.length=0;pin=pinAlt=lw=null;pinne='start';return r};
// War an dieser Stelle schon vor der letzten Bewegung etwas zu sehen, und kam daneben seitdem nichts dazu? Dann ist es kein neuer Pfeil
function schonDa(t){try{if(!pin||!t?.img)return false;const w=waechter(),f0=[...RG].reverse().find(f=>f!==pin&&f.t<=(w.bewA||1e15));if(!f0||f0.t<pin.t)return false;
    const jetzt=ablicht(w),A=kl(passe(f0,jetzt.box)),B=kl(passe(pin,jetzt.box)),C=kl(jetzt),W=Math.ceil(gr(jetzt)[0]/8),H=Math.ceil(gr(jetzt)[1]/8),X=(t.img[0]-jetzt.box[0])/8|0,Y=(t.img[1]-jetzt.box[1])/8|0;let n=0,neu=0;const war=(x,y)=>{for(let v=Math.max(0,y-1);v<=Math.min(H-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(W-1,x+1);u++)if(ab(A,B,(v*W+u)*4))return true;return false};
    const ab=(P,Q,i)=>Math.abs(P[i]-Q[i])+Math.abs(P[i+1]-Q[i+1])+Math.abs(P[i+2]-Q[i+2])>42;
    for(let y=Math.max(0,Y-5);y<=Math.min(H-1,Y+5);y++)for(let x=Math.max(0,X-5);x<=Math.min(W-1,X+5);x++){const i=(y*W+x)*4;if(ab(A,B,i))n++;if(ab(C,A,i)&&!war(x,y))neu++}return n>=4&&neu<=Math.max(1,n*.2)}catch{return false}}
// Aufnahme nach dem Prüfen sichern, auch wenn sie noch im Speicher liegt
async function put(o){const v=V.find(v=>v.id===o.id);if(v){v.gepr=o.gepr;v.fehlt=o.fehlt;o.d.forEach((q,i)=>{if(v.d[i])for(const k of['true','tip','ok'])if(q[k]!==undefined)v.d[i][k]=q[k]})}
  chain=chain.then(async()=>{await tx('readwrite',s=>s.put(o));const ix=store.get('camIdx',[]),x=ix.find(x=>x.id===o.id);if(x){x.ok=!!o.gepr;x.bad=o.d.some(q=>q.true!=null||q.k==='hand')||!!o.fehlt?.length;store.set('camIdx',ix)}window.Sammel?.neu(o.id)}).catch(()=>{});return chain}
const hole=id=>tx('readonly',s=>s.get(id)),liste=()=>store.get('camIdx',[]);
const sichern=async()=>{if(alle())for(const v of V)if(v.tm){clearTimeout(v.tm);v.tm=0;keep(v)}await chain};
const _mk=recMark;recMark=function(id,w){_mk.apply(this,arguments);try{if(id!=null)mark(id,lab(w),true)}catch{}};
// Im Spiel von Hand nachgetragen, was die Kamera gesehen, aber nicht gelesen hat
const _td=throwDart;throwDart=function(d,src){const v=V[V.length-1],q=v&&v.d.filter(q=>q.k!=='bild').pop();if(src==='tap'&&sel===null&&d&&q&&q.k==='unklar'&&q.true==null&&Date.now()-v.t<180000)try{mark(null,lab(d))}catch{}return _td.apply(this,arguments)};
// Was am Ende wirklich auf dem Zettel stand, je Aufnahme eines Menschen: So fallen auch Pfeile auf, die die Kamera nie gesehen hat
let hin=[];function soll(l){const a=store.get('camSoll',[]);let neu=false;for(const e of l||[]){const i=a.findIndex(x=>x.g===e.g);if(i>=0&&a[i].t>=e.t)continue;if(i>=0)a.splice(i,1);a.push(e);neu=true}if(neu)store.set('camSoll',a.slice(-120))}
// Für eine schon gebuchte Aufnahme nachgetragen (js/nachtrag.js)
function nachtrag(k,l){const g=k.split('|').slice(0,3).join('|'),a=hin.find(x=>x.g===g);if(!a)return;const e={g,t:Date.now(),l:[...a.l,l[l.length-1]+'(tap)']};hin=hin.map(x=>x.g===g?e:x);if(Cam.on)soll([e])}
const _nx=next;next=function(){try{if(alle()&&human()&&(Cam.on||window.CamLink?.hold())){const e={g:G.t0+'|'+G.leg+'|'+G.log.length,t:Date.now(),l:G.turn.map(d=>lab(d)+'('+d.src+')')};hin=[...hin.filter(x=>x.g!==e.g),e].slice(-3);if(Cam.on)soll([e])}}catch{}return _nx.apply(this,arguments)};
async function send(){
  await sichern();const ids=(await tx('readonly',s=>s.getAllKeys()).catch(()=>[]))||[],v=ids,T=[];{const t=Object.fromEntries(liste().map(x=>[x.id,x.t]));ids.sort((a,b)=>(t[a]||0)-(t[b]||0))}
  const rd=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)}),l=L.slice();
  if(!v.length&&!l.length)return toast('Noch keine Kamerabilder vorhanden.');
  const o={art:'180s-kamera',build:BUILD,video:[video.videoWidth,video.videoHeight],bild:[work.width,work.height],aufnahmen:[],frage:window.CamFrage?{...CamFrage.d,grenze:CamFrage.grenze()}:null,
    verlauf:l.map(e=>({...e,b:undefined,t:+((e.t-t0)/1000).toFixed(1)})),soll:store.get('camSoll',[]),quote:window.Quote?.liste()||[],ereignisse:E.slice(-1000),meldungen:window.KamZ?.meldungen()||[],geraet:{ua:navigator.userAgent,kerne:navigator.hardwareConcurrency||0},wuerfe:G?[...G.log,...G.turn].map(d=>lab(d)+'('+d.src+')'):[]};
  if(!v.length)o.bilder=await Promise.all(l.filter(e=>e.b).slice(-12).map(async e=>({no:e.no,k:e.k,feld:e.feld,url:await rd(e.b)})));
  // Einzeln laden, verkleinern und auf Dateien von höchstens 20 MB verteilen: mehr nimmt der Chat nicht an
  if(ids.length)openModal('<h2>Spiel wird gepackt</h2><p class="soft" id="cpS" role="status">Einen Moment</p>');const meta=[];
  let g=1e9;for(const[i,id]of ids.entries()){const e=$('cpS');if(e)e.textContent=`Aufnahme ${i+1} von ${ids.length}`;const a=await hole(id).catch(()=>null);if(!a)continue;const j=JSON.stringify(await schlank(a));meta.push(a.t);if(g+j.length>GRENZE){T.push([]);g=0}T[T.length-1].push(new Blob([j]));g+=j.length}
  if(!T.length)T.push([]);const n=new Date,nm=`180s-kamera-${n.getMonth()+1}-${n.getDate()}-${n.getHours()}${String(n.getMinutes()).padStart(2,'0')}`;
  ready=T.map((l,i)=>{const[ka,kb]=JSON.stringify(i?{art:o.art,build:o.build,video:o.video,bild:o.bild,teil:i+1,aufnahmen:[]}:{...o,teil:1,teile:T.length}).split('"aufnahmen":[]');return new File([ka+'"aufnahmen":[',...l.flatMap((x,k)=>[k?',':'',x]),']'+kb],nm+(T.length>1?`-teil${i+1}`:'')+'.json',{type:'application/json'})});sent=v.length;weg.clear();view2()}
// Erst bauen, dann teilen: Teilen erlaubt der Browser nur direkt nach einem Tipp
let ready=null;const fixN=()=>alle()?store.get('camIdx',[]).filter(x=>x.bad).length:count;
let GRENZE=20*1048576;const mb=b=>(b/1048576).toFixed(1).replace('.',',')+' MB';
// Ein Knopf für alles. Kann das Gerät mehrere Dateien auf einmal teilen, gehen alle Teile zusammen raus
const zusammen=()=>ready.length>1&&!!navigator.canShare?.({files:ready});
function view2(){const n=ready.length,z=n<2||zusammen();openModal(`<h2>Fertig zum Verschicken</h2><p class="soft" style="margin:6px 0 14px">${sent?`${sent} ${sent===1?'Aufnahme':'Aufnahmen'}, ${fixN()} davon hast du im Spiel korrigiert oder ergänzt`:'Die letzten Kamerabilder'}. ${mb(ready.reduce((t,f)=>t+f.size,0))}${n>1?` in ${n} Dateien`:''}.</p>
  <div class="col" style="gap:8px">${z?`<button class="btn-acc" data-act="camLogGo" ${n>1?'data-i="alle"':''}>${n>1?'Alle Dateien sichern':'Datei sichern'}</button>`:ready.map((f,i)=>`<button class="btn-acc" data-act="camLogGo" data-i="${i}">Teil ${i+1} von ${n} sichern</button>`).join('')}</div>`)}
// Danach aufräumen, sonst steckt das alte Spiel auch in der nächsten Datei
const weg=new Set;
function danach(){if(!sent)return closeModal();openModal(`<h2>Hat das Hochladen geklappt?</h2><p class="soft" style="margin:6px 0 14px">Dann mach Platz für das nächste Spiel. Gelöscht werden nur die Fotos, keine Statistiken.</p><div class="col" style="gap:8px"><button class="btn-acc" data-act="camLogDel">Ja, Fotos löschen</button><button class="btn-ghost" data-act="closeM">Noch nicht, Fotos behalten</button></div>`)}
async function out(i=0){const l=i==='alle'?ready:ready?.[i]&&[ready[i]];if(!l)return;let ok=false;
  try{if(navigator.canShare?.({files:l})){await navigator.share({files:l});ok=true}}catch(e){if(e?.name==='AbortError')return}
  if(!ok)for(const f of l){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
  if(i==='alle')ready.forEach((f,k)=>weg.add(k));else weg.add(+i);if(ready.every((f,k)=>weg.has(k)))danach()}
window.CamLog={V,hand,geprueft,zeiten,lage,nachtrag,feldBox,gleicher:(l,id)=>{gleich={l,id,t:Date.now()}},ruhe:RG,schlank,licht,grenze:g=>{GRENZE=g},n:()=>count||L.filter(e=>e.b).length,fixes:()=>fixN(),soll,hin:()=>hin,put,hole,liste,sichern,offen:()=>liste().filter(x=>x.n&&!x.ok).length,mark,markEv,blind,blindDa,wait:()=>chain,send,list:L};
recount();
ACT.camLog=()=>send();
ACT.testspiel=()=>{SET.testspiel=SET.testspiel===false;saveS();settingsModal()};
ACT.camLogGo=e=>{const i=e?.dataset?.i;out(i==='alle'?i:+(i||0))};
ACT.camLogDel=async()=>{V.length=0;await tx('readwrite',s=>s.clear()).catch(()=>{});store.set('camIdx',[]);store.set('camSoll',[]);E=[];store.set('camVerlauf',[]);await recount();closeModal();toast('Fotos gelöscht. Bereit für das nächste Spiel.')};
})();
