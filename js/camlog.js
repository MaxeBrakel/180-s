/* 180's – Kamera-Datei: Ändert jemand einen gelesenen Pfeil, merkt sich die App die ganze Aufnahme: leere Scheibe, Bild nach jedem Pfeil, gelesen und richtig.
   Damit lässt sich der Fehler später genau nachspielen (test/korrektur.js). Die Aufnahmen bleiben auf diesem Gerät (IndexedDB) und gehen erst raus, wenn man die Datei selbst teilt.
   Dazu die letzten Entscheidungen der Kamera, nur im Arbeitsspeicher. */
(()=>{
const L=[],MAX=40;let no=0,t0=0;
const lab2=i=>i.x==null?'':lab(hitAt(i.x,i.y));
// Gelesen heißt: das Feld, das im Spiel gezählt hat. Am zweiten Handy ist x/y roh, das Spielhandy rechnet den gelernten Versatz dazu (camlink.js, apply), außer die KI hat den Pfeil verortet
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
const V=[],KEEP=10,MAXV=30;let sent=0;// V: letzte Aufnahmen im Speicher. Testmodus: alle werden gesichert, sonst nur, was geändert wurde
const alle=()=>SET.testspiel!==false;
const jpg=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.82));
// Bild auf 8er-Kästchen verkleinert, für den Vergleich zweier Fotos
function klein(k){const z=document.createElement('canvas');z.width=Math.ceil(k.width/8);z.height=Math.ceil(k.height/8);const x=z.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(k,0,0,z.width,z.height);return x.getImageData(0,0,z.width,z.height).data}
// Wo hat sich etwas geändert? Rechteck um die zusammenhängenden Flächen. Nachbarkästchen zulassen: eine leicht verrutschte Kamera ist keine Änderung
function unter(n,o,w,h){const s=8,W=Math.ceil(w/s),H=Math.ceil(h/s),mk=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const j=(y*W+x)*4;let m=999;for(let v=Math.max(0,y-1);v<=Math.min(H-1,y+1)&&m>90;v++)for(let u=Math.max(0,x-1);u<=Math.min(W-1,x+1);u++){const i=(v*W+u)*4;m=Math.min(m,Math.abs(n[j]-o[i])+Math.abs(n[j+1]-o[i+1])+Math.abs(n[j+2]-o[i+2]))}if(m>90)mk[y*W+x]=1}
  const F=[];for(let k=0;k<mk.length;k++)if(mk[k]===1){const q=[k],f={n:0,a:W,b:H,c:-1,d:-1};mk[k]=2;while(q.length){const j=q.pop(),X=j%W,Y=j/W|0;f.n++;f.a=Math.min(f.a,X);f.c=Math.max(f.c,X);f.b=Math.min(f.b,Y);f.d=Math.max(f.d,Y);for(let v=-2;v<3;v++)for(let u=-2;u<3;u++){const x=X+u,y=Y+v,i=y*W+x;if(x>=0&&y>=0&&x<W&&y<H&&mk[i]===1){mk[i]=2;q.push(i)}}}F.push(f)}
  const g=Math.max(0,...F.map(f=>f.n)),G=F.filter(f=>f.n>=Math.max(6,g*.1)),nz=G.reduce((t,f)=>t+f.n,0);if(!G.length)return{nz:0,bx:null};
  // Die Nadel ist dünn und zerfällt in Krümel: alles in der Nähe gehört dazu, sonst fehlt am Ende die Spitze
  const l=F.filter(f=>G.some(q=>f.a<q.c+22&&f.c>q.a-22&&f.b<q.d+22&&f.d>q.b-22));
  const p=18,X=Math.max(0,Math.min(...l.map(f=>f.a))-p)*s,Y=Math.max(0,Math.min(...l.map(f=>f.b))-p)*s;return{nz,bx:[X,Y,Math.min(w,(Math.max(...l.map(f=>f.c))+p)*s)-X,Math.min(h,(Math.max(...l.map(f=>f.d))+p)*s)-Y]}}
const teil=(k,bx,g)=>{const q=document.createElement('canvas');q.width=bx[2];q.height=bx[3];q.getContext('2d').drawImage(k,-bx[0],-bx[1]);return new Promise(r=>q.toBlob(r,'image/jpeg',g))};
const lese=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)});
// Aufnahme fürs Verschicken verkleinern: ganze Fotos nach dem ersten auf den geänderten Ausschnitt kürzen
async function schlank(v){try{const bild=u=>new Promise((r,n)=>{const i=new Image;i.onload=()=>r(i);i.onerror=n;i.src=u}),W=v.box[2]-v.box[0],H=v.box[3]-v.box[1],k=document.createElement('canvas');k.width=W;k.height=H;const x=k.getContext('2d');x.drawImage(await bild(v.leer),0,0);let o=klein(k);
    if(v.leer.length>800000)v.leer=await lese(await teil(k,[0,0,W,H],.86));
    for(const q of v.d){const i=await bild(q.b);x.drawImage(i,q.bx?q.bx[0]:0,q.bx?q.bx[1]:0);const n=klein(k);
      if(!q.bx||q.bx[2]*q.bx[3]>W*H*.4){const u=unter(n,o,W,H),bx=u.bx||[0,0,16,16];if(bx[2]*bx[3]<W*H*.7){q.b=await lese(await teil(k,bx,.9));q.bx=bx}else if(q.b.length>800000)q.b=await lese(await teil(k,q.bx||(q.bx=[0,0,W,H]),.86))}o=n}
  }catch{}return v}
// Drei Zahlen zum Licht: Rauschen zwischen zwei ruhigen Bildern, Helligkeit der hellen Felder und ihr Abstand zu den dunklen. Zeigt später, ab wann die Erkennung schlechter wird
const licht=w=>{const l=w?.lichtSt,o={...(w?.nz!=null?{rau:+w.nz.toFixed(2)}:{}),...(l?{hell:Math.round(l.hell),abstand:Math.round(l.abstand)}:{})};return Object.keys(o).length?o:undefined};
function shot(i,w){let v=V[V.length-1];
  if(!v||v.e!==w.empty||v.rd!==(w.runde||0)){const[a,b,c,d]=w.cal.roi,x0=Math.max(0,a-40),y0=Math.max(0,b-40),x1=Math.min(w.cal.w,c+40),y1=Math.min(w.cal.h,d+40);
    v={id:uid(),t:Date.now(),rd:w.runde||0,e:w.empty,box:[x0,y0,x1,y1],w:w.cal.w,h:w.cal.h,pts:Vision.ref.map(([x,y])=>Vision.map(w.cal.H,x,y).map(q=>+q.toFixed(2))),zoom:window.CamZoom?.cur?.()||1,shift:window.CamLink?.versatz?.()||window.CamLearn?.s||[0,0],licht:licht(w),d:[]};
    const k=document.createElement('canvas');k.width=x1-x0;k.height=y1-y0;k.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(w.empty),w.cal.w,w.cal.h),-x0,-y0);v.leer=jpg(k);if(alle())v.kl=klein(k);V.push(v);if(V.length>KEEP)V.shift()}
  const[x0,y0,x1,y1]=v.box,k=document.createElement('canvas');k.width=x1-x0;k.height=y1-y0;k.getContext('2d').drawImage(work,x0,y0,k.width,k.height,0,0,k.width,k.height);
  // Testmodus: nur der Ausschnitt, der sich seit dem vorigen Bild geändert hat, unabhängig davon, was die Erkennung meint. Hält ein ganzes Spiel klein
  let bx=null,c=null;if(alle()){const n=klein(k),o=v.kl;v.kl=n;v.nz=0;if(o){const u=unter(n,o,k.width,k.height);v.nz=u.nz;bx=u.bx;if(bx)c=teil(k,bx,.88)}}
  const r=i.k==='pfeil'&&!window.CamLink?.dev?REC[REC.length-1]:null,mine=r&&Date.now()-r.t<1500&&!v.d.some(q=>q.rec===r.id);
  v.d.push({t:Date.now()-v.t,ev:window.CamLink?.dev?CamLink.devState.seq:null,rec:mine?r.id:null,k:i.k,x:i.x,y:i.y,conf:i.conf,read:i.k==='pfeil'?(mine?r.read:gelesen(i)):null,true:null,b:jpg(k),bx,c});window.Dienst?.wurf(v,v.d[v.d.length-1]);if(alle()){clearTimeout(v.tm);v.tm=setTimeout(()=>keep(v),2500)}}
// Änderung eintragen. Ohne Nummer: der letzte Pfeil, den die Kamera gesehen, aber nicht gelesen hat
function mark(id,l){for(let a=V.length-1;a>=0;a--)for(let b=V[a].d.length-1;b>=0;b--){const q=V[a].d[b];if(id!=null?q.rec===id:q.k==='unklar'&&q.true==null&&Date.now()-V[a].t<180000){if(q.read===l){if(q.true!=null){q.true=null;keep(V[a]);window.Dienst?.richtig(V[a],q)}return}q.true=l;keep(V[a]);window.Dienst?.richtig(V[a],q);return}}}
// Vom Hauptgerät geändert: Pfeil über die laufende Nummer der Meldung finden
function markEv(ev,l){for(let a=V.length-1;a>=0;a--)for(const q of V[a].d)if(q.ev===ev){const t=q.read===l?null:l;if(q.true!==t){q.true=t;keep(V[a]);window.Dienst?.richtig(V[a],q)}return true}return false}
const dbo=()=>new Promise((ok,no)=>{const r=indexedDB.open('180kamera',1);r.onupgradeneeded=()=>r.result.createObjectStore('v',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,f){const d=await dbo();try{return await new Promise((ok,no)=>{const t=d.transaction('v',mode),r=f(t.objectStore('v'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
let count=0,chain=Promise.resolve();const recount=()=>tx('readonly',s=>s.count()).then(n=>{count=n}).catch(()=>{});
function keep(v){chain=chain.then(async()=>{const{e,kl,tm,rd,nz,...o}=v,bad=o.d.some(q=>q.true!=null)||!!o.fehlt?.length;
    if(!bad&&!alle()){await tx('readwrite',s=>s.delete(v.id));return recount()}
    const url=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)});
    o.leer=await url(await v.leer);o.d=[];for(const q of v.d){const{c,bx,...r}=q,ganz=bad||!c;o.d.push({...r,...(ganz?{}:{bx}),b:await url(await(ganz?q.b:c))})}await tx('readwrite',s=>s.put(o));
    // Verzeichnis im Kleinen führen statt alle Bilder zu laden. Zu viele: zuerst die ältesten ohne Änderung löschen
    const ix=store.get('camIdx',[]).filter(x=>x.id!==v.id);ix.push({id:v.id,t:v.t,bad,ok:!!v.gepr,n:v.d.filter(q=>q.k!=='bild').length});ix.sort((a,b)=>a.t-b.t);while(ix.length>(window.Sammel?.on?120:MAXV)){let i=ix.findIndex(x=>window.Sammel?.oben(x.id));if(i<0)i=ix.findIndex(x=>!x.bad);if(i<0)i=0;const[x]=ix.splice(i,1);await tx('readwrite',s=>s.delete(x.id))}store.set('camIdx',ix);window.Sammel?.neu(v.id);
    return recount()}).catch(()=>{});return chain}
/* ---------- Testmodus: Ablauf und Bilder, auch wenn die Kamera nichts meldet ---------- */
let E=store.get('camVerlauf',[]),eT=0;const ereignis=e=>{E.push({t:Date.now(),...e});if(E.length>1200)E=E.slice(-1000);clearTimeout(eT);eT=setTimeout(()=>store.set('camVerlauf',E.slice(-1000)),4000)};
const _no=Watcher.note;Watcher.note=function(i,w){if(alle()&&Cam.stream){const{e,D,k,x,y,conf,zugleich,ki,kms}=i;ereignis({k,...(x!=null?{x,y,conf,f:lab2(i)}:{}),...(zugleich?{zugleich}:{}),...(ki?{ki,kms}:{}),...(D?{D}:{}),...(e?{e}:{}),darts:w?.darts})}return _no.apply(this,arguments)};
// Hat sich das Bild gegenüber dem zuletzt gespeicherten sichtbar geändert? Dann auch ohne Meldung festhalten: So sieht man später übersehene Pfeile und hängendes Ziehen
function stumm(w){let v=V[V.length-1];const cal=w.cal;if(!v||v.e!==w.empty||v.rd!==(w.runde||0)){if(!w.empty)return;const n=V.length;shot({k:'bild'},w);v=V[V.length-1];if(!v.d[0]?.bx||flaeche(v)<25){V.pop();clearTimeout(v.tm)}return}
  if(v.d.length>9)return;const alt=v.kl;shot({k:'bild'},w);const q=v.d[v.d.length-1];if(!q.bx||flaeche(v)<25){v.d.pop();v.kl=alt;if(!v.d.length)clearTimeout(v.tm)}}
const flaeche=v=>v.nz||0;
const _fe=Watcher.prototype.feed;Watcher.prototype.feed=function(){
  if(!Cam.stream||!alle()||this.cal.w!==work.width)return _fe.apply(this,arguments);
  if(!this.zl){this.zl=1;const o=this.cb.state;this.cb.state=s=>{if(s!==this.zs){this.zs=s;const r=this.rz||[0,0,0];ereignis({k:'zustand',s,ms:r[1]?Math.round(r[0]/r[1]):0,max:Math.round(r[2]),mv:this.last?.mv,disp:this.last?.disp});this.rz=null}return o(s)}}
  const t=performance.now(),r=_fe.apply(this,arguments),d=performance.now()-t,z=this.rz=this.rz||[0,0,0];z[0]+=d;z[1]++;z[2]=Math.max(z[2],d);
  try{if(this.quiet===8&&!this.voll&&this.empty)stumm(this)}catch{}return r};
// Aufnahme nach dem Prüfen sichern, auch wenn sie noch im Speicher liegt
async function put(o){const v=V.find(v=>v.id===o.id);if(v){v.gepr=o.gepr;v.fehlt=o.fehlt;o.d.forEach((q,i)=>{if(v.d[i])for(const k of['true','tip','ok'])if(q[k]!==undefined)v.d[i][k]=q[k]})}
  chain=chain.then(async()=>{await tx('readwrite',s=>s.put(o));const ix=store.get('camIdx',[]),x=ix.find(x=>x.id===o.id);if(x){x.ok=!!o.gepr;x.bad=o.d.some(q=>q.true!=null)||!!o.fehlt?.length;store.set('camIdx',ix)}window.Sammel?.neu(o.id)}).catch(()=>{});return chain}
const hole=id=>tx('readonly',s=>s.get(id)),liste=()=>store.get('camIdx',[]);
const sichern=async()=>{if(alle())for(const v of V)if(v.tm){clearTimeout(v.tm);v.tm=0;keep(v)}await chain};
const _mk=recMark;recMark=function(id,w){_mk.apply(this,arguments);try{if(id!=null)mark(id,lab(w))}catch{}};
// Im Spiel von Hand nachgetragen, was die Kamera gesehen, aber nicht gelesen hat
const _td=throwDart;throwDart=function(d,src){const v=V[V.length-1],q=v&&v.d.filter(q=>q.k!=='bild').pop();if(src==='tap'&&sel===null&&d&&q&&q.k==='unklar'&&q.true==null&&Date.now()-v.t<180000)try{mark(null,lab(d))}catch{}return _td.apply(this,arguments)};
// Was am Ende wirklich auf dem Zettel stand, je Aufnahme eines Menschen: So fallen auch Pfeile auf, die die Kamera nie gesehen hat
let hin=[];function soll(l){const a=store.get('camSoll',[]);let neu=false;for(const e of l||[]){const i=a.findIndex(x=>x.g===e.g);if(i>=0&&a[i].t>=e.t)continue;if(i>=0)a.splice(i,1);a.push(e);neu=true}if(neu)store.set('camSoll',a.slice(-120))}
const _nx=next;next=function(){try{if(alle()&&human()&&(Cam.on||window.CamLink?.hold())){const e={g:G.t0+'|'+G.leg+'|'+G.log.length,t:Date.now(),l:G.turn.map(d=>lab(d)+'('+d.src+')')};hin=[...hin.filter(x=>x.g!==e.g),e].slice(-3);if(Cam.on)soll([e])}}catch{}return _nx.apply(this,arguments)};
async function send(){
  await sichern();const ids=(await tx('readonly',s=>s.getAllKeys()).catch(()=>[]))||[],v=ids,T=[];{const t=Object.fromEntries(liste().map(x=>[x.id,x.t]));ids.sort((a,b)=>(t[a]||0)-(t[b]||0))}
  const rd=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)}),l=L.slice();
  if(!v.length&&!l.length)return toast('Noch keine Kamerabilder vorhanden.');
  const o={art:'180s-kamera',build:BUILD,video:[video.videoWidth,video.videoHeight],bild:[work.width,work.height],aufnahmen:[],frage:window.CamFrage?{...CamFrage.d,grenze:CamFrage.grenze()}:null,
    verlauf:l.map(e=>({...e,b:undefined,t:+((e.t-t0)/1000).toFixed(1)})),soll:store.get('camSoll',[]),quote:window.Quote?.liste()||[],ereignisse:E.slice(-1000),geraet:{ua:navigator.userAgent,kerne:navigator.hardwareConcurrency||0},wuerfe:G?[...G.log,...G.turn].map(d=>lab(d)+'('+d.src+')'):[]};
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
function view2(){const n=ready.length,z=n<2||zusammen();openModal(`<h2>Fertig zum Verschicken</h2><p class="soft" style="margin:6px 0 14px">${sent?`${sent} ${sent===1?'Aufnahme':'Aufnahmen'}, ${fixN()} davon hast du im Spiel korrigiert`:'Die letzten Kamerabilder'}. ${mb(ready.reduce((t,f)=>t+f.size,0))}${n>1?` in ${n} Dateien`:''}.</p>
  <div class="col" style="gap:8px">${z?`<button class="btn-acc" data-act="camLogGo" ${n>1?'data-i="alle"':''}>${n>1?'Alle Dateien sichern':'Datei sichern'}</button>`:ready.map((f,i)=>`<button class="btn-acc" data-act="camLogGo" data-i="${i}">Teil ${i+1} von ${n} sichern</button>`).join('')}</div>`)}
// Danach aufräumen, sonst steckt das alte Spiel auch in der nächsten Datei
const weg=new Set;
function danach(){if(!sent)return closeModal();openModal(`<h2>Hat das Hochladen geklappt?</h2><p class="soft" style="margin:6px 0 14px">Dann mach Platz für das nächste Spiel. Gelöscht werden nur die Fotos, keine Statistiken.</p><div class="col" style="gap:8px"><button class="btn-acc" data-act="camLogDel">Ja, Fotos löschen</button><button class="btn-ghost" data-act="closeM">Noch nicht, Fotos behalten</button></div>`)}
async function out(i=0){const l=i==='alle'?ready:ready?.[i]&&[ready[i]];if(!l)return;let ok=false;
  try{if(navigator.canShare?.({files:l})){await navigator.share({files:l});ok=true}}catch(e){if(e?.name==='AbortError')return}
  if(!ok)for(const f of l){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
  if(i==='alle')ready.forEach((f,k)=>weg.add(k));else weg.add(+i);if(ready.every((f,k)=>weg.has(k)))danach()}
window.CamLog={schlank,licht,grenze:g=>{GRENZE=g},n:()=>count||L.filter(e=>e.b).length,fixes:()=>fixN(),soll,hin:()=>hin,put,hole,liste,sichern,offen:()=>liste().filter(x=>x.n&&!x.ok).length,mark,markEv,wait:()=>chain,send,list:L};
recount();
ACT.camLog=()=>send();
ACT.testspiel=()=>{SET.testspiel=SET.testspiel===false;saveS();settingsModal()};
ACT.camLogGo=e=>{const i=e?.dataset?.i;out(i==='alle'?i:+(i||0))};
ACT.camLogDel=async()=>{V.length=0;await tx('readwrite',s=>s.clear()).catch(()=>{});store.set('camIdx',[]);store.set('camSoll',[]);E=[];store.set('camVerlauf',[]);await recount();closeModal();toast('Fotos gelöscht. Bereit für das nächste Spiel.')};
})();
