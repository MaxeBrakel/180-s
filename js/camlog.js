/* 180's – Kamera-Datei: Ändert jemand einen gelesenen Pfeil, merkt sich die App die ganze Aufnahme: leere Scheibe, Bild nach jedem Pfeil, gelesen und richtig.
   Damit lässt sich der Fehler später genau nachspielen (test/korrektur.js). Die Aufnahmen bleiben auf diesem Gerät (IndexedDB) und gehen erst raus, wenn man die Datei selbst teilt.
   Dazu die letzten Entscheidungen der Kamera, nur im Arbeitsspeicher. */
(()=>{
const L=[],MAX=40;let no=0,t0=0;
const lab2=i=>i.x==null?'':lab(hitAt(i.x,i.y));
Watcher.note=(i,w)=>{try{
  if(i.k==='leer'&&!L.length||i.k==='leer'&&L[L.length-1]?.k==='leer')return;
  if(i.k==='neu')return; // wird gleich mit „pfeil“ oder „unklar“ festgehalten
  if((i.k==='gross'||i.k==='weg')&&L[L.length-1]?.k===i.k&&Date.now()-L[L.length-1].t<4000)return;
  const now=Date.now();t0=t0||now;const e={...i,no:++no,t:now,feld:lab2(i),st:Cam.st};L.push(e);if(L.length>MAX)L.shift();
  const[x0,y0,x1,y1]=w.cal.roi,c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const x=c.getContext('2d');x.drawImage(work,x0,y0,c.width,c.height,0,0,c.width,c.height);
  e.roi=[x0,y0,x1,y1];e.pts=(Cam.pts||[]).map(p=>p.map(v=>Math.round(v)));c.toBlob(b=>{e.b=b},'image/jpeg',.85);if(i.k==='pfeil'||i.k==='unklar')shot(i,w)}catch{}};
const NM={leer:'leer',pfeil:'pfeil',unklar:'unklar',weg:'ziehen',gross:'verdeckt'};
/* ---------- Aufnahmen mit Änderung ---------- */
const V=[],KEEP=10,MAXV=12;let sent=0;// V: letzte Aufnahmen im Speicher, gesichert wird nur, was geändert wurde
const jpg=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.9));
function shot(i,w){let v=V[V.length-1];
  if(!v||v.e!==w.empty){const[a,b,c,d]=w.cal.roi,x0=Math.max(0,a-40),y0=Math.max(0,b-40),x1=Math.min(w.cal.w,c+40),y1=Math.min(w.cal.h,d+40);
    v={id:uid(),t:Date.now(),e:w.empty,box:[x0,y0,x1,y1],w:w.cal.w,h:w.cal.h,pts:Vision.ref.map(([x,y])=>Vision.map(w.cal.H,x,y).map(q=>+q.toFixed(2))),zoom:window.CamZoom?.cur?.()||1,shift:window.CamLearn?.s||[0,0],d:[]};
    const k=document.createElement('canvas');k.width=x1-x0;k.height=y1-y0;k.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(w.empty),w.cal.w,w.cal.h),-x0,-y0);v.leer=jpg(k);V.push(v);if(V.length>KEEP)V.shift()}
  const[x0,y0,x1,y1]=v.box,k=document.createElement('canvas');k.width=x1-x0;k.height=y1-y0;k.getContext('2d').drawImage(work,x0,y0,k.width,k.height,0,0,k.width,k.height);
  const r=i.k==='pfeil'?REC[REC.length-1]:null,mine=r&&Date.now()-r.t<1500&&!v.d.some(q=>q.rec===r.id);
  v.d.push({ev:window.CamLink?.dev?CamLink.devState.seq:null,rec:mine?r.id:null,k:i.k,x:i.x,y:i.y,conf:i.conf,read:i.k==='pfeil'?(mine?r.read:lab2(i)):null,true:null,b:jpg(k)});window.Dienst?.wurf(v,v.d[v.d.length-1])}
// Änderung eintragen. Ohne Nummer: der letzte Pfeil, den die Kamera gesehen, aber nicht gelesen hat
function mark(id,l){for(let a=V.length-1;a>=0;a--)for(let b=V[a].d.length-1;b>=0;b--){const q=V[a].d[b];if(id!=null?q.rec===id:q.k==='unklar'&&q.true==null&&Date.now()-V[a].t<180000){if(q.read===l){if(q.true!=null){q.true=null;keep(V[a]);window.Dienst?.richtig(V[a],q)}return}q.true=l;keep(V[a]);window.Dienst?.richtig(V[a],q);return}}}
// Vom Hauptgerät geändert: Pfeil über die laufende Nummer der Meldung finden
function markEv(ev,l){for(let a=V.length-1;a>=0;a--)for(const q of V[a].d)if(q.ev===ev){const t=q.read===l?null:l;if(q.true!==t){q.true=t;keep(V[a]);window.Dienst?.richtig(V[a],q)}return true}return false}
const dbo=()=>new Promise((ok,no)=>{const r=indexedDB.open('180kamera',1);r.onupgradeneeded=()=>r.result.createObjectStore('v',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,f){const d=await dbo();try{return await new Promise((ok,no)=>{const t=d.transaction('v',mode),r=f(t.objectStore('v'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
let count=0,chain=Promise.resolve();const recount=()=>tx('readonly',s=>s.count()).then(n=>{count=n}).catch(()=>{});
function keep(v){chain=chain.then(async()=>{const{e,...o}=v,bad=o.d.some(q=>q.true!=null);
    if(!bad){await tx('readwrite',s=>s.delete(v.id));return recount()}
    const url=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)});
    o.leer=await url(await v.leer);o.d=[];for(const q of v.d)o.d.push({...q,b:await url(await q.b)});await tx('readwrite',s=>s.put(o));
    const all=(await tx('readonly',s=>s.getAll())).sort((a,b)=>a.t-b.t);for(const x of all.slice(0,Math.max(0,all.length-MAXV)))await tx('readwrite',s=>s.delete(x.id));
    return recount()}).catch(()=>{});return chain}
const _mk=recMark;recMark=function(id,w){_mk.apply(this,arguments);try{if(id!=null)mark(id,lab(w))}catch{}};
// Im Spiel von Hand nachgetragen, was die Kamera gesehen, aber nicht gelesen hat
const _td=throwDart;throwDart=function(d,src){const v=V[V.length-1],q=v&&v.d[v.d.length-1];if(src==='tap'&&sel===null&&d&&q&&q.k==='unklar'&&q.true==null&&Date.now()-v.t<180000)try{mark(null,lab(d))}catch{}return _td.apply(this,arguments)};
async function send(){
  await chain;let v=[];try{v=(await tx('readonly',s=>s.getAll())).sort((a,b)=>a.t-b.t)}catch{}
  const rd=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)}),l=L.slice();
  if(!v.length&&!l.length)return toast('Noch keine Kamerabilder vorhanden.');
  const o={art:'180s-kamera',build:BUILD,video:[video.videoWidth,video.videoHeight],bild:[work.width,work.height],aufnahmen:v,frage:window.CamFrage?{...CamFrage.d,grenze:CamFrage.grenze()}:null,
    verlauf:l.map(e=>({...e,b:undefined,t:+((e.t-t0)/1000).toFixed(1)})),wuerfe:G?[...G.log,...G.turn].map(d=>lab(d)+'('+d.src+')'):[]};
  if(!v.length)o.bilder=await Promise.all(l.filter(e=>e.b).slice(-12).map(async e=>({no:e.no,k:e.k,feld:e.feld,url:await rd(e.b)})));
  const n=new Date,nm=`180s-kamera-${n.getMonth()+1}-${n.getDate()}-${n.getHours()}${String(n.getMinutes()).padStart(2,'0')}.json`,f=new File([JSON.stringify(o)],nm,{type:'application/json'});ready=f;sent=v.length;view2()}
// Erst bauen, dann teilen: Teilen erlaubt der Browser nur direkt nach einem Tipp
let ready=null;
const mb=b=>(b/1048576).toFixed(1).replace('.',',')+' MB';
function view2(){openModal(`<h2>Datei ist fertig</h2><p class="soft" style="margin:6px 0 14px">${sent?`${sent} ${sent===1?'Aufnahme':'Aufnahmen'} mit Änderungen`:'Die letzten Kamerabilder'}, ${mb(ready.size)}. Sichere die Datei auf deinem Handy und lade sie dann hoch.</p>
  <div class="col" style="gap:8px"><button class="btn-acc" data-act="camLogGo">Datei sichern</button>${sent?'<button class="btn-ghost" data-act="camLogDel">Aufnahmen vom Handy löschen</button>':''}</div>`)}
async function out(){if(!ready)return;
  try{if(navigator.canShare?.({files:[ready]})){await navigator.share({files:[ready]});return}}catch(e){if(e?.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(ready);a.download=ready.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
window.CamLog={n:()=>count||L.filter(e=>e.b).length,fixes:()=>count,mark,markEv,wait:()=>chain,send,list:L};
recount();
ACT.camLog=()=>send();
ACT.camLogGo=()=>out();
ACT.camLogDel=async()=>{V.length=0;await tx('readwrite',s=>s.clear()).catch(()=>{});await recount();closeModal();toast('Aufnahmen gelöscht')};
})();
