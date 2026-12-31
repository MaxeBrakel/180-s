/* 180's – Caller-Studio: eigene Stimme statt Computerstimme.
   Man nimmt kurze Clips auf (Ansagen + Zahl-Bausteine), die App setzt daraus jede Punktzahl zusammen:
   141 = hundert · ein · und · vierzig. Ganze Zahlen (z. B. 100, 140) kann man zusätzlich am Stück aufnehmen.
   Alles bleibt auf dem Gerät (IndexedDB), nichts wird hochgeladen. */
(()=>{
const ONES=['eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];
const TENS={20:'zwanzig',30:'dreißig',40:'vierzig',50:'fünfzig',60:'sechzig',70:'siebzig',80:'achtzig',90:'neunzig'};
const GROUPS=[
  ['Ansagen','Laut und mit Schwung, wie auf der großen Bühne.',[['gameon','Game on!'],['gameshot','Game shot!'],['bust','Überworfen!'],['noscore','No score!'],['s180','Hundertachtzig!'],['require','Du brauchst …'],['match','… und das Match!'],['set','Satz!']]],
  ['Zahl-Bausteine','Daraus wird jede Punktzahl zusammengesetzt. Kurz und deutlich sprechen.',[['hundert','hundert'],...ONES.map((w,i)=>['n'+(i+1),w]),['ein','ein (wie in einundvierzig)'],['und','und'],...Object.entries(TENS).map(([k,w])=>['t'+k,w])]],
  ['Ganze Zahlen','Freiwillig. Klingt natürlicher als zusammengesetzt.',[26,41,45,60,81,85,95,100,121,125,140,177].map(n=>['x'+n,String(n)])]];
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
// Ein neuer AudioContext (js/ton.js nach einem App-Wechsel) zählt seine Zeit wieder ab null: Gemerkte Zeiten des alten gelten dann nicht mehr
let uhr=null;
const neueUhr=u=>{if(uhr!==u){if(uhr){curEnd=sprEnd=sfxEnd=0;cur=[];played.length=0}uhr=u}};
const actx=()=>{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(!ersatz())neueUhr(AC);return AC};
// Ersatzweg auf dem iPhone und iPad (js/ton.js): Dieselben Klänge laufen über Audio-Elemente, die Zeit kommt dann von der Seite statt vom AudioContext
const ersatz=()=>window.TonWeg?.an?TonWeg:null;
const jetzt=()=>{if(ersatz()){neueUhr('ersatz');return performance.now()/1000}return actx().currentTime};
const wecken=()=>{if(ersatz())return;const a=actx();if(a.state==='suspended')a.resume().catch?.(()=>{})};
// Einen fertigen Klang zur Zeit t abspielen, auf dem Weg, der gerade gilt. Gibt zurück, womit er sich stoppen lässt
function spiele(b,t){const vol=SET.vol??1,e=ersatz();if(e)return e.spiel(b,vol,t-jetzt());
  const a=actx(),g=a.createGain(),s=a.createBufferSource();g.gain.value=vol;g.connect(a.destination);s.buffer=b;s.connect(g);s.start(t);return s}
const buf=c=>{const b=ersatz()?new AudioBuffer({length:c.data.length,numberOfChannels:1,sampleRate:c.sr}):actx().createBuffer(1,c.data.length,c.sr);b.copyToChannel?b.copyToChannel(c.data,0):b.getChannelData(0).set(c.data);return b};
// Stille vorn und hinten abschneiden, Lautstärke angleichen
// Lautheit: auf gleichen Effektivwert (RMS) bringen, damit zusammengesetzte Zahlen gleich laut klingen; Spitze nie über 0,95
function trim(x,sr){let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));if(!(pk>=.01))return null;const th=pk*.06,pad=Math.round(sr*.03);
  let a=0,b=x.length-1;while(a<b&&Math.abs(x[a])<th)a++;while(b>a&&Math.abs(x[b])<th)b--;a=Math.max(0,a-pad);b=Math.min(x.length-1,b+pad);
  let e=0,m=0;for(let i=a;i<=b;i++)if(Math.abs(x[i])>=th){e+=x[i]*x[i];m++}const rms=Math.sqrt(e/Math.max(1,m));
  const g=Math.min(.95/pk,.22/Math.max(rms,1e-4)),o=new Float32Array(b-a+1);for(let i=0;i<o.length;i++)o[i]=x[a+i]*g;
  const f=Math.min(o.length>>2,Math.round(sr*.008));for(let i=0;i<f;i++){o[i]*=i/f;o[o.length-1-i]*=i/f}return o}
let cur=[],curEnd=0;
function stop(){for(const s of cur)try{s.stop()}catch{}cur=[];curEnd=0}
const left=()=>(AC||ersatz())&&cur.length?Math.max(0,curEnd-jetzt()):0;
function playSeq(ids,queue){
  const parts=ids.map(i=>clips[i]).filter(Boolean);if(!parts.length)return false;
  let now;try{wecken();now=jetzt()}catch{return false}
  // Anschluss-Ansage (z. B. „du brauchst“ nach der Punktzahl) hinten anstellen – alles andere bricht die laufende ab
  let t=now+.02;if(queue&&cur.length&&curEnd>now&&curEnd-now<4)t=curEnd+.12;else stop();
  const srcs=[];for(const c of parts){const b=buf(c);srcs.push(spiele(b,t));t+=b.duration+.015}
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
const _cs=callScore;callScore=function(){inScore=true;try{_cs.apply(this,arguments)}finally{inScore=false}};
const _say=say,_hush=hush;
hush=function(){stop();_hush()};
// Fehlt ein Clip, spricht die Computerstimme – lieber gemischt als stumm. Läuft noch ein Clip, wartet sie bei Anschluss-Ansagen.
const tts=(t,rate,pitch,queue)=>{const w=queue?left():0;if(!queue)stop();if(w>0){const g=sayGen;setTimeout(()=>{if(g===sayGen)_say(t,rate,pitch)},w*1000+80)}else _say(t,rate,pitch,queue)};
say=function(t,rate,pitch,queue){
  if(thOn())return thSay(t,rate,pitch,queue);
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

/* ---------- Fertige Stimmen: Ansagen aus audio/caller/<stimme> ----------
   george: englischer Caller (Kokoro 82M, Apache 2.0), erzeugt mit tools/caller_george.py. Standard.
   thorsten: deutsch (Piper, Modell de_DE-thorsten-high, Datensatz CC0), erzeugt mit tools/caller_thorsten.py.
   Läuft über denselben AudioContext, dieselbe Anschluss-Regel (queue), dieselbe Lautstärke und hush() wie die eigenen Aufnahmen.
   Beim ersten Spielstart werden alle Dateien geladen und komprimiert im Speicher gehalten, dekodiert wird erst beim Abspielen. */
const PAKET=['george','thorsten'];
// Gleich „version“ in beiden Manifesten, bei neuen Aufnahmen erhöhen: Alte Dateien aus dem Browserspeicher passen nicht zu neuen Zeiten
const TH_V='?v=2';
// Wer noch die alte Vorgabe hat, bekommt einmalig den englischen Caller. „cvE“ merkt sich, dass umgestellt ist.
if(!SET.cvE){SET.cvE=1;if(SET.cv==='thorsten')delete SET.cv;saveS()}
const cv=()=>SET.cv||'george';
const TH={get base(){return`audio/caller/${this.id}/`},id:null,man:null,manP:null,ab:{},dec:new Map(),last:{},loaded:false,leg:-1};
function thWahl(){const v=PAKET.includes(cv())?cv():'george';if(TH.id!==v)Object.assign(TH,{id:v,man:null,manP:null,ab:{},dec:new Map(),last:{},loaded:false})}
thWahl();
const thOn=()=>!!SET.voice&&PAKET.includes(cv())&&!own();
const en=()=>TH.id==='george';
const p3=n=>String(n).padStart(3,'0');
function thManifest(){const v=TH.id;return TH.manP||(TH.manP=fetch(TH.base+'manifest.json'+TH_V).then(r=>r.ok?r.json():null).catch(()=>null).then(m=>{if(TH.id!==v)return null;if(m)TH.man=m;else TH.manP=null;return m}))}
function thName(key){const v=TH.man&&TH.man.clips[key];if(!v)return key+'.mp3';if(v.length<2)return v[0];
  let i=Math.floor(Math.random()*v.length);if(v[i]===TH.last[key])i=(i+1)%v.length;return TH.last[key]=v[i]}
function thFile(name){const ab=TH.ab;return ab[name]||(ab[name]=fetch(TH.base+name+TH_V).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null).then(b=>{if(!b||!b.byteLength){delete ab[name];return null}return b}))}
function thBuf(name){
  if(TH.dec.has(name)){const b=TH.dec.get(name);TH.dec.delete(name);TH.dec.set(name,b);return b}
  const b=thFile(name).then(ab=>ab&&new Promise(res=>{try{const p=(ersatz()?new OfflineAudioContext(1,1,44100):actx()).decodeAudioData(ab.slice(0),res,()=>res(null));p&&p.catch&&p.catch(()=>res(null))}catch(e){res(null)}}))
    .then(x=>{if(!x)TH.dec.delete(name);return x});
  TH.dec.set(name,b);if(TH.dec.size>40)TH.dec.delete(TH.dec.keys().next().value);return b}
// Vorladen: wichtigste Ansagen zuerst, dann Punktzahlen, dann Restwerte. Vier Downloads gleichzeitig.
async function thPreload(){
  if(TH.loaded)return;TH.loaded=true;const id=TH.id,m=await thManifest();if(TH.id!==id)return;if(!m){TH.loaded=false;return}
  const rank=k=>/^(leg\d*|set|match|bust|start|first|noscore|bull)$/.test(k)?0:/^s\d/.test(k)?1:k[0]==='n'?2:3;
  const files=[...new Set(Object.keys(m.clips).sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b)).flatMap(k=>m.clips[k]))];
  let i=0;const worker=async()=>{while(i<files.length&&TH.id===id)await thFile(files[i++])};
  await Promise.all([worker(),worker(),worker(),worker()])}

// Abspielen in fester Reihenfolge: eine neue Ansage bricht die laufende ab, eine Anschluss-Ansage (queue) stellt sich hinten an.
const played=[];   // für Tests und Fehlersuche
let thTok=0,thChain=Promise.resolve();
const _stop=stop;
stop=function(){const n=AC||ersatz()?jetzt():0;for(const r of played)if(r.ctx&&r.end>n){r.end=Math.max(r.start,n);r.sp=Math.min(r.sp,r.end)}_stop()};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Der Hall läuft nach dem letzten Wort noch aus. Der nächste Satz beginnt kurz nach der Sprache (enden im Manifest) und darf in den Hall hinein,
// Sprache liegt nie über Sprache. Dateien ohne Eintrag, etwa die 180 mit Publikum, laufen ganz aus.
const LUFT=.12;let sprEnd=0,sfxEnd=0;   // Ende der Sprache und des letzten Geräuschs
function thSchedule(b,it){wecken();
  const now=jetzt();let t=Math.max(now+.02,sfxEnd>now?sfxEnd+.02:0);if(cur.length&&curEnd>now)t=Math.max(t,sprEnd+LUFT);
  const sp=Math.min(b.duration,TH.man?.enden?.[it.file]??b.duration);
  cur.push(spiele(b,t));curEnd=Math.max(cur.length>1?curEnd:0,t+b.duration);sprEnd=t+sp;
  played.push({ctx:true,key:it.key,file:it.file,start:t,sp:t+sp,end:t+b.duration});if(played.length>300)played.shift()}
async function thSpeak(it,gen){   // Rückfall: Computerstimme, wenn die Datei fehlt
  const w=left();if(w>0)await wait(w*1000+80);if(gen!==sayGen)return;
  played.push({text:it.text,at:Date.now()});_say(it.text,it.rate,it.pitch);
  const ss=window.speechSynthesis,t0=Date.now();if(!ss)return;
  while(Date.now()-t0<6000&&(Date.now()-t0<250||ss.speaking||ss.pending))await wait(120)}
function thPlay(items,queue){
  const gen=sayGen;if(!queue){thTok++;stop()}const tok=thTok;
  const list=items.map(it=>it.key?{...it,file:thName(it.key)}:it);
  const bufs=list.map(it=>it.file?thBuf(it.file):Promise.resolve(null));
  thChain=thChain.then(async()=>{for(let i=0;i<list.length;i++){
    const b=await Promise.race([bufs[i],wait(2500).then(()=>null)]);
    if(gen!==sayGen||tok!==thTok)return;
    if(b)thSchedule(b,list[i]);else if(list[i].text)await thSpeak(list[i],gen)}}).catch(()=>{})}

// Game Shot: Leg, Satz oder Match? Wird angesagt, bevor das Leg verbucht ist.
function shotKey(){if(!G)return'leg';const p=cur_();if(!p)return'leg';if(G.mode!=='x01')return'match';
  const lg=G.o.legs||1;if(G.o.sets){if(p.legs+1<lg)return'leg';return(p.sets||0)+1>=G.o.sets?'match':'set'}
  return p.legs+1>=lg?'match':'leg'}
const cur_=()=>G&&G.ps[G.cur];
const FIN_BOGEY=[159,162,163,165,166,168,169];
function restKey(n){const c=TH.man&&TH.man.clips;if(c){if(c['n'+p3(n)])return'n'+p3(n);if(c['r'+p3(n)])return'r'+p3(n);return null}
  return(n>=2&&n<=170&&!FIN_BOGEY.includes(n)?'n':'r')+p3(n)}
const EN={Daneben:'miss',Zeit:'zeit',Bereit:'ready',Geschafft:'done','Training beendet':'ende','Ton an':'ton','Zieh erst die Pfeile':'zieh','Nichts erkannt':'nix','Zu knapp, nochmal':'knapp'};
// Texte der App in Ansagen übersetzen. Unbekannte Texte: im X01 still, sonst Computerstimme.
function thSay(t,rate,pitch,queue){
  t=String(t??'').trim();if(!t)return;const x01=!!G&&G.mode==='x01';let m;
  const one=(key,text)=>thPlay([{key,text:text||t,rate,pitch}],queue);
  if(/^Hundert-achtzig/.test(t))return one('s180',en()?'One hundred and eighty':'Hundertachtzig');
  if(/^No score/.test(t))return one('noscore',en()?'No score':'Keine Punkte');
  if(/^\d+$/.test(t)){const n=+t;if(inScore&&n>=0&&n<=180)return one(n?'s'+p3(n):'noscore');if(!x01){if(n>0&&TH.man?.clips['s'+p3(n)])return one('s'+p3(n));thPlay([{text:t,rate,pitch}],queue)}return}
  if(t==='Bull')return one('bull');
  if(/^Game on/.test(t)||G&&t===MODES[G.mode]?.name){TH.leg=G?G.leg:0;return one('start',en()?'Game on':'Spielbeginn')}
  if(/^Game shot/.test(t)||(!x01&&/ gewinnt$/.test(t))){const k=shotKey();try{sfx('leg')}catch(e){}
    const nr=k==='leg'&&en()&&x01?'leg'+(G.ps.reduce((a,p)=>a+(p.legs||0),0)+1):k;   // „and the second leg“
    return thPlay([{key:TH.man?.clips[nr]?nr:k,text:(en()?{leg:'Game shot and the leg',set:'Game shot and the set',match:'Game shot and the match'}:{leg:'Game Shot und das Leg',set:'Game Shot und der Satz',match:'Game Shot und das Match'})[k]}],false)}
  if(/^Überworfen/.test(t))return one('bust',en()?'Bust':'Überworfen');
  if(/^(Spiel gewonnen|Satz für)/.test(t))return;   // schon mit Game Shot angesagt
  if(x01&&G.ps.some(p=>t===p.name||t.startsWith(p.name+', du brauchst'))){
    const items=[];if(G.leg!==TH.leg){TH.leg=G.leg;items.push({key:'first',text:en()?'Game on':'Erster Pfeil'})}
    if(m=t.match(/du brauchst (\d+)$/)){const k=restKey(+m[1]);if(k)items.push({key:k,text:en()?(k[0]==='n'?'You require '+m[1]:m[1]+' remaining'):(k[0]==='n'?'Du brauchst ':'Noch ')+m[1]})}
    return items.length&&thPlay(items,queue)}
  if(x01&&/^(Triple|Double|Daneben)/.test(t))return;   // einzelne Pfeile sagt ein Caller nicht an
  if(en()){const k=(m=t.match(/^(Triple|Double) (\d+)$/))?(m[1]==='Triple'?'t':'d')+p3(+m[2]):EN[t.replace(/[.!]$/,'')];if(k&&(!TH.man||TH.man.clips[k]))return one(k)}
  if(TH.man&&G&&G.ps.some(p=>t===p.name))return;   // Namen hat kein Caller aufgenommen: lieber still als eine zweite, fremde Stimme
  thPlay([{text:t,rate,pitch}],queue)}

/* ---------- Aufnahme ---------- */
let rec=null,asking=false;
async function record(id){
  if(rec){if(rec.state==='recording')rec.stop();return}
  if(asking)return;
  if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia){toast('Aufnehmen geht in diesem Browser nicht. Bitte aktuelles Safari oder Chrome nutzen.');return}
  hush();
  let stream;asking=true;window.tonArt?.('play-and-record');try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}})}catch(e){window.tonArt?.();toast('Kein Zugriff aufs Mikrofon. Erlaube es in den Browser-Einstellungen.');return}finally{asking=false}
  let mr;try{mr=new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());window.tonArt?.();toast('Aufnehmen geht in diesem Browser nicht.');return}
  const ch=[];rec=mr;mr.ondataavailable=e=>e.data&&e.data.size&&ch.push(e.data);
  const stopT=setTimeout(()=>mr.state==='recording'&&mr.stop(),3500);
  mr.onstop=async()=>{clearTimeout(stopT);stream.getTracks().forEach(t=>t.stop());rec=null;window.tonArt?.();
    try{const ab=await new Blob(ch).arrayBuffer(),b=await actx().decodeAudioData(ab),sr=b.sampleRate,x=trim(b.getChannelData(0),sr);
      if(!x){toast('Nichts gehört. Sprich bitte lauter.');return studio()}
      clips[id]={sr,data:x};playSeq([id]);
      try{await tx('readwrite',s=>s.put(clips[id],id))}catch(e){toast(/quota/i.test(e&&e.name||'')?'Speicher voll. Die Aufnahme gilt nur bis zum Neuladen.':'Speichern fehlgeschlagen. Die Aufnahme gilt nur bis zum Neuladen.')}}catch(e){toast('Aufnahme fehlgeschlagen.')}
    studio()};
  try{mr.start()}catch(e){clearTimeout(stopT);stream.getTracks().forEach(t=>t.stop());rec=null;window.tonArt?.();toast('Aufnahme fehlgeschlagen.');return}
  studio(id)}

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
  cOwn:()=>{SET.own=!SET.own;saveS();if(SET.own&&done()<NEED.length)toast('Fehlende Clips spricht die Computerstimme. Nimm sie nach und nach auf.');studio()},
  cTry:el=>{const v=el.dataset.n;const ids=v[0]==='r'?['require',...(numIds(+v.slice(1))||[])]:numIds(+v);if(!ids||!playSeq(ids))toast('Dafür fehlen noch Clips.')},
  cWipe:async()=>{if(!confirm('Alle Aufnahmen löschen?'))return;for(const k of Object.keys(clips))delete clips[k];try{await tx('readwrite',s=>s.clear())}catch{}studio()}});
const done=()=>NEED.filter(k=>clips[k]).length;
/* ---------- Stimme wählen ---------- */
const VOICES=[['george','George, Englisch','Ruft wie auf der großen Bühne: „Game shot, and the first leg!“ Lädt beim ersten Spiel einmal rund 4 MB.'],
  ['thorsten','Thorsten, Deutsch','Klare deutsche Ansagen. Lädt beim ersten Spiel einmal rund 3 MB.'],
  ['system','Systemstimme','Die Stimme deines Handys. Braucht keinen Download.'],
  ['own','Eigene Stimme','Deine Aufnahmen aus dem Caller-Studio.']];
const cvName=()=>own()?'Eigene Stimme':(VOICES.find(v=>v[0]===cv())||VOICES[0])[1];
function callerModal(){
  const act=own()?'own':cv();
  openModal(`<h2>Ansagestimme</h2><p class="soft cv-lead">Wer deine Würfe ausruft.</p>
   <div class="list cv-list" role="radiogroup" aria-label="Ansagestimme">${VOICES.map(([v,n,d])=>`<button class="li ${act===v?'on':''}" role="radio" aria-checked="${act===v}" data-act="cVoice" data-v="${v}"><div class="grow"><b>${n}</b><small>${d}</small></div><span class="cv-dot" aria-hidden="true"></span></button>`).join('')}</div>
   <h3 class="cv-h">Probe hören</h3>
   <div class="cv-try">${[['60','s060'],['100','s100'],['140','s140'],['180','s180'],[en()?'You require 32':'Du brauchst 32','n032'],[en()?'Bust':'Überworfen','bust'],['Game Shot',en()?'leg1':'leg']].map(([l,k])=>`<button class="btn-sm" data-act="cHear" data-k="${k}" data-t="${l}">${l}</button>`).join('')}</div>
   <div class="list cv-list"><button class="li" data-act="callerStudio"><div class="grow"><b>Caller-Studio</b><small>Nimm deine eigene Stimme auf</small></div><span class="chev">${ICON('chevron-right',20)}</span></button></div>`)}
Object.assign(ACT,{
  callerPick:()=>callerModal(),
  cVoice:el=>{const v=el.dataset.v;sfx('tap');SET.cv=v;SET.own=v==='own';saveS();stop();thWahl();
    if(v==='own'&&done()<NEED.length){toast('Fehlende Clips spricht die Computerstimme. Nimm sie im Caller-Studio auf.')}
    if(PAKET.includes(v))thPreload();callerModal()},
  cHear:el=>{const k=el.dataset.k,t=el.dataset.t;
    if(own()){const n=+t;const ids=k==='n032'?['require',...(numIds(32)||[])]:k==='bust'?['bust']:/^leg/.test(k)?['gameshot']:numIds(n);if(!ids||!playSeq(ids))toast('Dafür fehlen noch Clips.');return}
    if(PAKET.includes(cv())){thPlay([{key:k,text:t}],false);return}
    _say(k==='s180'?'Hundert-achtzig!':t)}});
const _set=settingsModal;
settingsModal=function(){_set();const l=document.querySelector('#modal .list');if(l)l.insertAdjacentHTML('afterbegin',`<button class="li" data-act="callerPick"><div class="grow"><b>Ansagestimme</b><small>${esc(cvName())}</small></div><span class="chev">${ICON('chevron-right',20)}</span></button>`)};
// Ansagen laden, sobald das erste Spiel startet
const _sg=startGame;
startGame=function(...a){if(thOn())thPreload();return _sg.apply(this,a)};
const _go=go;go=function(v,...a){if(v==='game'&&thOn())thPreload();return _go.call(this,v,...a)};

/* ---------- Geräusche der Oberfläche ----------
   Trocken und hölzern wie ein Pfeil, der im Sisal landet. Alles synthetisch, keine Dateien.
   tap: kurzer Holzklick. hit: Pfeil sitzt. miss: dumpf daneben. leg: drei Pfeile hintereinander, der letzte höher. */
function knock(a,t,{f=1800,q=1.2,len=.05,body=140,drop=.45,gain=.5,bodyGain=.35}){
  const n=Math.max(1,Math.round(a.sampleRate*len)),b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,6);
  const s=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;g.gain.value=gain;
  s.connect(bp).connect(g).connect(a.destination);s.start(t);
  if(body){const o=a.createOscillator(),og=a.createGain();o.type='sine';o.frequency.setValueAtTime(body,t);o.frequency.exponentialRampToValueAtTime(body*drop,t+.07);
    og.gain.setValueAtTime(bodyGain,t);og.gain.exponentialRampToValueAtTime(.0008,t+.09);o.connect(og).connect(a.destination);o.start(t);o.stop(t+.1)}}
const SFX={
  tap:(a,t)=>knock(a,t,{f:2400,q:2.2,len:.018,body:620,drop:.7,gain:.28,bodyGain:.08}),
  hit:(a,t)=>knock(a,t,{f:1900,q:1.4,len:.04,body:150,drop:.45,gain:.55,bodyGain:.38}),
  miss:(a,t)=>knock(a,t,{f:420,q:.8,len:.09,body:85,drop:.6,gain:.4,bodyGain:.3}),
  leg:(a,t)=>{[0,.085,.17].forEach((dt,i)=>knock(a,t+dt,{f:1700+i*350,q:1.6,len:.035,body:140+i*40,drop:.5,gain:.42+i*.08,bodyGain:.3}))},
  // Zauberschule: Schwung, Funken, Puff. Leise, damit die Ansage vorn bleibt
  zwind:(a,t)=>wind(a,t,{von:380,bis:1900,len:.42,gain:.16*unter()}),
  zfunken:(a,t)=>{const v=.075*unter();[1175,1397,1760,2093,2349,2794,3520].forEach((f,i)=>ton(a,t+i*.05,f,.20,v*(1-i*.08)));wind(a,t,{von:2600,bis:6200,len:.5,gain:.07*unter()})},
  zpuff:(a,t)=>{const v=unter();knock(a,t,{f:300,q:.7,len:.22,body:120,drop:.4,gain:.34*v,bodyGain:.30*v});wind(a,t+.02,{von:1500,bis:260,len:.38,gain:.15*v})},
  camweg:(a,t)=>[[0,660],[.2,440],[.55,660],[.75,440]].forEach(([d,f])=>ton(a,t+d,f,.17)),
  frage:(a,t)=>[[0,587],[.16,880]].forEach(([d,f])=>ton(a,t+d,f,.14)),
  camda:(a,t)=>[[0,523],[.13,784]].forEach(([d,f])=>ton(a,t+d,f,.14))};
const unter=()=>cur.length&&sprEnd>jetzt()?.5:1;   // spricht gerade jemand, nur halb so laut
function wind(a,t,{von,bis,len,gain}){const n=Math.round(a.sampleRate*len),b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(i/n*Math.PI)**1.5;
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(von,t);f.frequency.exponentialRampToValueAtTime(bis,t+len);g.gain.value=gain;s.connect(f).connect(g).connect(a.destination);s.start(t)}
function ton(a,t,f,len,v=.4){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len+.02)}
// Geräusch und Ansage treten sich nicht auf die Füße: Die Ansage wartet das Klopfen ab. Die Töne (Kamera, Frage) warten bis 1,5 s auf das Ende der Sprache.
// Die Geräusche der Zauberschule stehen getrennt: Auf sie wartet die Ansage nicht.
const ZLANG={zwind:.42,zfunken:.52,zpuff:.42};
const DAUER={tap:.02,hit:.1,miss:.1,leg:.27,camweg:.92,frage:.3,camda:.27};
sfx=function(k){if(!SET.sfx)return;const f=SFX[k];if(!f)return;try{wecken();const n=jetzt();let t=n+.005;
  if(/^(cam|frage)/.test(k)&&cur.length&&sprEnd>n&&sprEnd-n<1.5)t=sprEnd+.05;
  const len=DAUER[k]||ZLANG[k];
  if(ersatz())TonWeg.klang(ZLANG[k]&&unter()<1?k+' leise':k,len,f,t-n);else f(AC,t);if(DAUER[k])sfxEnd=t+DAUER[k]}catch(e){}};

// Neuer Weg oder neuer Kanal: Was der alte noch entschlüsseln wollte, kommt vielleicht nie an
const frisch=()=>{TH.dec=new Map()};
// Kurze Probe nach einem App-Wechsel: „Sound on“ vom Caller, sonst ein Geräusch
function probe(){
  if(SET.voice&&own()){const i=['gameon','s180','noscore'].find(k=>clips[k]);if(i&&playSeq([i],true))return}
  if(thOn())return thPlay([{key:!TH.man||TH.man.clips.ton?'ton':'start'}],true);
  sfx('camda');if(!SET.sfx&&SET.voice)_say('180')}

window.Caller={frisch,probe,numIds,parts,clips,NEED,LABEL,playSeq,stop:()=>stop(),trim,ready,thorsten:{preload:thPreload,play:thPlay,played,state:TH,on:thOn,busy:()=>left()>0}};
})();
