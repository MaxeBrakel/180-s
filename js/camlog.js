/* 180's – Kamera-Protokoll: die letzten Entscheidungen der Kamera mit Bildausschnitt der Scheibe. Bleibt nur im Arbeitsspeicher dieses Geräts und geht erst raus, wenn man es selbst teilt */
(()=>{
const L=[],MAX=40;let no=0,t0=0;
const lab2=i=>i.x==null?'':lab(hitAt(i.x,i.y));
Watcher.note=(i,w)=>{try{
  if(i.k==='leer'&&!L.length||i.k==='leer'&&L[L.length-1]?.k==='leer')return;
  if(i.k==='neu')return; // wird gleich mit „pfeil“ oder „unklar“ festgehalten
  if((i.k==='gross'||i.k==='weg')&&L[L.length-1]?.k===i.k&&Date.now()-L[L.length-1].t<4000)return;
  const now=Date.now();t0=t0||now;const e={...i,no:++no,t:now,feld:lab2(i),st:Cam.st};L.push(e);if(L.length>MAX)L.shift();
  const[x0,y0,x1,y1]=w.cal.roi,c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const x=c.getContext('2d');x.drawImage(work,x0,y0,c.width,c.height,0,0,c.width,c.height);
  e.roi=[x0,y0,x1,y1];e.pts=(Cam.pts||[]).map(p=>p.map(v=>Math.round(v)));c.toBlob(b=>{e.b=b},'image/jpeg',.85)}catch{}};
const NM={leer:'leer',pfeil:'pfeil',unklar:'unklar',weg:'ziehen',gross:'verdeckt'};
async function send(){
  const l=L.filter(e=>e.b);if(!l.length)return toast('Noch keine Kamerabilder vorhanden.');
  const p2=n=>String(n).padStart(3,'0'),name=e=>`180s-${p2(e.no)}-${NM[e.k]||e.k}${e.feld?'-'+e.feld:''}.jpg`;
  const txt=[`180's Kamera-Protokoll ${BUILD}`,`Bild ${work.width}x${work.height}, Video ${video.videoWidth}x${video.videoHeight}`,...l.map(e=>`${((e.t-t0)/1000).toFixed(1)}s ${name(e)} ${JSON.stringify({...e,b:undefined,t:undefined})}`),
    'Wuerfe: '+(G?[...G.log,...G.turn].map(d=>lab(d)+'('+d.src+')').join(' '):'')].join('\n');
  const fs=[new File([txt],'180s-protokoll.txt',{type:'text/plain'}),...l.map(e=>new File([e.b],name(e),{type:'image/jpeg'}))];
  closeModal();
  try{if(navigator.canShare?.({files:fs})){await navigator.share({files:fs});return}}catch(e){if(e?.name==='AbortError')return}
  // Kein Teilen möglich: als eine Datei speichern
  const rd=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)}),o={txt,bilder:[]};for(const e of l)o.bilder.push({name:name(e),url:await rd(e.b)});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='180s-protokoll.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
window.CamLog={n:()=>L.filter(e=>e.b).length,send,list:L};
ACT.camLog=()=>{openModal(`<h2>Kamera-Protokoll</h2><p class="soft" style="margin:6px 0 14px">Die letzten ${CamLog.n()} Kamerabilder deiner Scheibe mit dem erkannten Feld. Sie liegen nur auf diesem Handy und gehen erst raus, wenn du sie teilst.</p><button class="btn-acc" style="width:100%" data-act="camLogGo">Teilen</button>`)};
ACT.camLogGo=()=>send();
})();
