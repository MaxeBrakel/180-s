/* 180's – Caller-Studio: eigene Stimme statt Computerstimme.
   Man nimmt kurze Clips auf (Ansagen + Zahl-Bausteine), die App setzt daraus jede Punktzahl zusammen:
   141 = hundert · ein · und · vierzig. Ganze Zahlen (z. B. 100, 140) kann man zusätzlich am Stück aufnehmen.
   Alles bleibt auf dem Gerät (IndexedDB), nichts wird hochgeladen. */
(()=>{
const ONES=['eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];
const TENS={20:'zwanzig',30:'dreißig',40:'vierzig',50:'fünfzig',60:'sechzig',70:'siebzig',80:'achtzig',90:'neunzig'};
const GROUPS=[
  ['Ansagen','Laut und mit Schwung – wie auf der großen Bühne.',[['gameon','Game on!'],['gameshot','Game shot!'],['bust','Überworfen!'],['noscore','No score!'],['s180','Hundertachtzig!'],['require','Du brauchst …'],['match','… und das Match!'],['set','Satz!']]],
  ['Zahl-Bausteine','Daraus wird jede Punktzahl zusammengesetzt. Kurz und deutlich sprechen.',[['hundert','hundert'],...ONES.map((w,i)=>['n'+(i+1),w]),['ein','ein (wie in einundvierzig)'],['und','und'],...Object.entries(TENS).map(([k,w])=>['t'+k,w])]],
  ['Ganze Zahlen','Freiwillig – klingt natürlicher als zusammengesetzt.',[26,41,45,60,81,85,95,100,121,125,140,177].map(n=>['x'+n,String(n)])]];
const NEED=GROUPS[0][2].slice(0,6).map(x=>x[0]).concat(GROUPS[1][2].map(x=>x[0]));
const LABEL=Object.fromEntries(GROUPS.flatMap(g=>g[2]));

/* ---------- Speicher ---------- */
let db=null;const clips={};
const idb=()=>db||(db=new Promise((res,rej)=>{const r=indexedDB.open('180-caller',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
// onabort: bei vollem Speicher (QuotaExceeded) bricht die Transaktion ab, ohne onerror – sonst hinge das Speichern für immer
const tx=async(mode,fn)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('clips',mode),s=t.objectStore('clips'),q=fn(s);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('abort'))})};
async function loadAll(){try{const d=await idb();await new Promise(res=>{const s=d.transaction('clips').objectStore('clips').openCursor();s.onsuccess=()=>{const c=s.result;if(!c)return res();clips[c.key]=c.value;c.continue()};s.onerror=()=>res()})}catch(e){}}
const ready=loadAll();

/* ---------- Audio ---------- */
// Ein gemeinsamer AudioContext mit Geräuschen und Wurfuhr (iPhone erlaubt nur wenige; Entsperren beim ersten Tippen macht index.html)
const actx=()=>AC||(AC=new(window.AudioContext||window.webkitAudioContext)());
const buf=c=>{const a=actx(),b=a.createBuffer(1,c.data.length,c.sr);b.copyToChannel?b.copyToChannel(c.data,0):b.getChannelData(0).set(c.data);return b};
// Stille vorn und hinten abschneiden, Lautstärke angleichen
// Lautheit: auf gleichen Effektivwert (RMS) bringen, damit zusammengesetzte Zahlen gleich laut klingen; Spitze nie über 0,95
function trim(x,sr){let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));if(!(pk>=.01))return null;const th=pk*.06,pad=Math.round(sr*.03);
  let a=0,b=x.length-1;while(a<b&&Math.abs(x[a])<th)a++;while(b>a&&Math.abs(x[b])<th)b--;a=Math.max(0,a-pad);b=Math.min(x.length-1,b+pad);
  let e=0,m=0;for(let i=a;i<=b;i++)if(Math.abs(x[i])>=th){e+=x[i]*x[i];m++}const rms=Math.sqrt(e/Math.max(1,m));
  const g=Math.min(.95/pk,.22/Math.max(rms,1e-4)),o=new Float32Array(b-a+1);for(let i=0;i<o.length;i++)o[i]=x[a+i]*g;
  const f=Math.min(o.length>>2,Math.round(sr*.008));for(let i=0;i<f;i++){o[i]*=i/f;o[o.length-1-i]*=i/f}return o}
let cur=[],curEnd=0;
function stop(){for(const s of cur)try{s.stop()}catch{}cur=[];curEnd=0}
const left=()=>AC&&cur.length?Math.max(0,curEnd-AC.currentTime):0;
function playSeq(ids,queue){
  const parts=ids.map(i=>clips[i]).filter(Boolean);if(!parts.length)return false;
  let a;try{a=actx();if(a.state==='suspended')a.resume().catch?.(()=>{})}catch{return false}
  const now=a.currentTime;
  // Anschluss-Ansage (z. B. „du brauchst“ nach der Punktzahl) hinten anstellen – alles andere bricht die laufende ab
  let t=now+.02;if(queue&&cur.length&&curEnd>now&&curEnd-now<4)t=curEnd+.12;else stop();
  const g=a.createGain();g.gain.value=SET.vol??1;g.connect(a.destination);
  const srcs=[];for(const c of parts){const s=a.createBufferSource();s.buffer=buf(c);s.connect(g);s.start(t);srcs.push(s);t+=s.buffer.duration+.015}
  cur=cur.concat(srcs);curEnd=t;return true}
// Zahl in Bausteine zerlegen
// parts: Bausteine ohne Rücksicht auf vorhandene Clips (0–180); numIds: nur wenn alle Clips da sind, sonst null (→ Computerstimme)
function parts(n){n=+n;if(!Number.isInteger(n)||n<0||n>180)return null;if(n===0)return['noscore'];if(n===180)return['s180'];
  const p=[];const r=n%100;if(n>=100)p.push('hundert');
  if(r===0){}else if(r<20)p.push('n'+r);else if(r%10===0)p.push('t'+r);else{const u=r%10;p.push(u===1?'ein':'n'+u,'und','t'+(r-u))}
  return p}
function numIds(n){if(clips['x'+n]&&n>0&&n<180)return['x'+n];const p=parts(n);return p&&p.every(i=>clips[i])?p:null}
const own=()=>SET.own&&NEED.some(k=>clips[k]);

/* ---------- Ansagen übernehmen ---------- */
let inScore=false;
const _cs=callScore;callScore=function(s){inScore=true;try{_cs(s)}finally{inScore=false}};
const _say=say,_hush=hush;
hush=function(){stop();_hush()};
// Fehlt ein Clip, spricht die Computerstimme – lieber gemischt als stumm. Läuft noch ein Clip, wartet sie bei Anschluss-Ansagen.
const tts=(t,rate,pitch,queue)=>{const w=queue?left():0;if(!queue)stop();if(w>0){const g=sayGen;setTimeout(()=>{if(g===sayGen)_say(t,rate,pitch)},w*1000+80)}else _say(t,rate,pitch,queue)};
say=function(t,rate,pitch,queue){
  if(!own())return _say(t,rate,pitch,queue);
  if(!SET.voice)return;
  t=String(t??'');let ids=null,m;
  if(/^Hundert-achtzig/.test(t))ids=['s180'];
  else if(/^\d+$/.test(t)){if(!inScore)return;ids=numIds(+t)}   // einzelne Pfeile sagt ein Caller nicht an
  else if(/^(Triple|Double) \d+$|^Bull$|^Daneben$/.test(t))return;
  else if(/^No score/.test(t))ids=['noscore'];
  else if(/^Game on/.test(t))ids=['gameon'];
  else if(/^Game shot/.test(t))ids=['gameshot'];
  else if(/^Überworfen/.test(t))ids=['bust'];
  else if(m=t.match(/du brauchst (\d+)/)){const n=numIds(+m[1]);ids=n?['require',...n]:null}
  else if(/^Spiel gewonnen/.test(t))ids=clips.match?['gameshot','match']:['gameshot'];
  else if(/^Satz für/.test(t))ids=['set'];
  if(!(ids&&ids.every(i=>clips[i])&&playSeq(ids,queue)))tts(t,rate,pitch,queue)};

/* ---------- Aufnahme ---------- */
let rec=null,asking=false;
async function record(id){
  if(rec){if(rec.state==='recording')rec.stop();return}
  if(asking)return;
  if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia){toast('Aufnehmen geht in diesem Browser nicht. Bitte aktuelles Safari oder Chrome nutzen.');return}
  hush();
  let stream;asking=true;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}})}catch(e){toast('Kein Zugriff aufs Mikrofon. Erlaube es in den Browser-Einstellungen.');return}finally{asking=false}
  let mr;try{mr=new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());toast('Aufnehmen geht in diesem Browser nicht.');return}
  const ch=[];rec=mr;mr.ondataavailable=e=>e.data&&e.data.size&&ch.push(e.data);
  const stopT=setTimeout(()=>mr.state==='recording'&&mr.stop(),3500);
  mr.onstop=async()=>{clearTimeout(stopT);stream.getTracks().forEach(t=>t.stop());rec=null;
    try{const ab=await new Blob(ch).arrayBuffer(),b=await actx().decodeAudioData(ab),sr=b.sampleRate,x=trim(b.getChannelData(0),sr);
      if(!x){toast('Nichts gehört – bitte lauter sprechen.');return studio()}
      clips[id]={sr,data:x};playSeq([id]);
      try{await tx('readwrite',s=>s.put(clips[id],id))}catch(e){toast(/quota/i.test(e&&e.name||'')?'Speicher voll – die Aufnahme gilt nur bis zum Neuladen.':'Speichern fehlgeschlagen – die Aufnahme gilt nur bis zum Neuladen.')}}catch(e){toast('Aufnahme fehlgeschlagen.')}
    studio()};
  try{mr.start()}catch(e){clearTimeout(stopT);stream.getTracks().forEach(t=>t.stop());rec=null;toast('Aufnahme fehlgeschlagen.');return}
  studio(id)}
async function del(id){delete clips[id];try{await tx('readwrite',s=>s.delete(id))}catch{}studio()}

/* ---------- Studio ---------- */
function studio(recId){
  const done=NEED.filter(k=>clips[k]).length,pct=Math.round(done/NEED.length*100);
  const row=([id,l])=>`<div class="li" style="padding:8px 12px"><div class="grow"><b style="font-size:15px">${esc(l)}</b>${NEED.includes(id)?'':'<small>optional</small>'}</div>
    ${clips[id]?`<button class="btn-sm btn-ghost" data-act="cPlay" data-id="${id}" aria-label="Anhören" style="width:40px;padding:0">${ICON('play',20)}</button>`:''}
    <button class="btn-sm ${recId===id?'btn-acc':'btn-ghost'}" data-act="cRec" data-id="${id}" style="min-width:92px">${recId===id?ICON('stop',20)+'Stopp':clips[id]?'Neu':ICON('record',20)+'Aufnehmen'}</button></div>`;
  openModal(`<h2>Caller-Studio</h2><p class="soft" style="margin:6px 0 12px">Deine eigene Stimme als Caller. Die Aufnahmen bleiben auf diesem Handy.</p>
   <div class="card" style="padding:12px 14px;margin-bottom:12px"><div class="row" style="align-items:center;gap:10px"><div class="grow"><b>${done} von ${NEED.length} Pflicht-Clips</b><div style="height:6px;border-radius:3px;background:#ffffff1a;margin-top:6px"><div style="height:100%;width:${pct}%;border-radius:3px;background:var(--acc)"></div></div></div>
     <button class="btn-sm ${SET.own?'btn-acc':''}" data-act="cOwn">${SET.own?'Eigene Stimme an':'Eigene Stimme aus'}</button></div>
     <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${[141,100,60,26].map(n=>`<button class="btn-sm btn-ghost" data-act="cTry" data-n="${n}">Probe ${n}</button>`).join('')}<button class="btn-sm btn-ghost" data-act="cTry" data-n="r32">„Du brauchst 32“</button></div></div>
   ${GROUPS.map(([t,d,list])=>`<h3 style="margin:16px 0 4px">${t}</h3><p class="soft" style="margin:0 0 8px;font-size:13px">${d}</p><div class="list">${list.map(row).join('')}</div>`).join('')}
   <p class="soft" style="margin-top:14px;font-size:13px">Tipp: Tippe auf Aufnehmen, sprich, tippe auf Stopp (nach 3,5 s stoppt es selbst). Stille vorn und hinten schneidet die App ab.${Object.keys(clips).length?' <button class="btn-sm btn-ghost" data-act="cWipe" style="margin-left:6px">Alle löschen</button>':''}</p>`)}
Object.assign(ACT,{
  callerStudio:async()=>{await ready;studio()},
  cRec:el=>record(el.dataset.id),
  cPlay:el=>playSeq([el.dataset.id]),
  cOwn:()=>{SET.own=!SET.own;saveS();if(SET.own&&done()<NEED.length)toast('Fehlende Clips bleiben stumm – nimm sie nach und nach auf.');studio()},
  cTry:el=>{const v=el.dataset.n;const ids=v[0]==='r'?['require',...(numIds(+v.slice(1))||[])]:numIds(+v);if(!ids||!playSeq(ids))toast('Dafür fehlen noch Clips.')},
  cWipe:async()=>{if(!confirm('Alle Aufnahmen löschen?'))return;for(const k of Object.keys(clips))delete clips[k];try{await tx('readwrite',s=>s.clear())}catch{}studio()}});
const done=()=>NEED.filter(k=>clips[k]).length;
const _set=settingsModal;
settingsModal=function(){_set();const l=document.querySelector('#modal .list');if(l)l.insertAdjacentHTML('afterbegin',`<button class="li" data-act="callerStudio"><div class="grow"><b>Caller-Studio</b><small>Eigene Stimme statt Computerstimme${SET.own?' · aktiv':''}</small></div><span class="chev">${ICON('chevron-right',20)}</span></button>`)};
window.Caller={numIds,parts,clips,NEED,LABEL,playSeq,stop,trim,ready};
})();
