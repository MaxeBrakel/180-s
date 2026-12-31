/* 180's Ton auf iPhone und iPad: Web-Apps schweigen dort, sobald der Stumm-Modus an ist.
   Als „Wiedergabe" angemeldet (ab iOS 16.4) spielt der Ton trotzdem. Dazu: nach Anruf, Sperre oder
   Kamerastart wieder aufwecken und ein Testknopf in den Einstellungen. */
(function(){
const S=()=>navigator.audioSession;
window.tonArt=function(art){try{const s=S();if(!s)return;const t=art||((SET.voice||SET.sfx)&&SET.laut!==false?'playback':'auto');if(s.type!==t)s.type=t}catch{}};
tonArt();
/* ---------- Zurück aus einer anderen App ----------
   Auf dem iPhone und iPad kann der AudioContext danach „läuft" melden, seine Uhr geht sogar weiter, und trotzdem kommt nichts aus dem Lautsprecher
   (WebKit 291892, 276687, 243727). Von hier aus ist das nicht zu messen, nur zu hören. Deshalb:
   1. Nach jeder Rückkehr ins laufende Spiel bittet ein Streifen um einen Tipp. Er bleibt stehen, bis getippt wurde (höchstens zwei vergebliche Tipps), das Spiel läuft weiter.
   2. Der Tipp meldet den Ton neu an und spielt eine Probe über Audio-Elemente (Ersatzweg). Die hängen nicht am AudioContext.
   3. Wer nichts hört, sagt es und bekommt den anderen Weg: einen ganz neuen AudioContext. Danach bleibt nur Neuladen. Was geholfen hat, wird gemerkt. */
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
const apple=()=>iOS||!!S(),an=()=>SET.voice||SET.sfx,spielt=()=>view==='game'&&!!G&&G.over===null;
const buch=[],notiz=t=>{buch.push(new Date().toLocaleTimeString('de-DE')+' '+t);if(buch.length>9)buch.shift()};

/* Ersatzweg: fertige Klänge als WAV über wenige Audio-Elemente. Einmal bei einem Tipp angespielt, dürfen sie danach jederzeit spielen */
const pool=[],klaenge=new Map();let dran=0,fehler='',lief=0;
function wav(b,vol){const n=b.length,k=b.numberOfChannels,d=new DataView(new ArrayBuffer(44+n*k*2)),w=(o,t)=>{for(let i=0;i<t.length;i++)d.setUint8(o+i,t.charCodeAt(i))};
  w(0,'RIFF');d.setUint32(4,36+n*k*2,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,k,true);d.setUint32(24,b.sampleRate,true);d.setUint32(28,b.sampleRate*k*2,true);d.setUint16(32,k*2,true);d.setUint16(34,16,true);w(36,'data');d.setUint32(40,n*k*2,true);
  const c=[...Array(k)].map((_,i)=>b.getChannelData(i));let o=44;for(let i=0;i<n;i++)for(let j=0;j<k;j++,o+=2)d.setInt16(o,Math.max(-1,Math.min(1,c[j][i]*vol))*32767,true);
  return URL.createObjectURL(new Blob([d.buffer],{type:'audio/wav'}))}
const leiser=e=>{if(e._u){URL.revokeObjectURL(e._u);e._u=null}};
const TonWeg=window.TonWeg={an:false,
  spiel(b,vol,in_){let e=null,aus=false;const u=wav(b,vol),t=setTimeout(()=>{if(aus)return;e=pool.find(x=>x.paused||x.ended)||pool[dran++%pool.length];leiser(e);e._u=u;e.src=u;
      e.play().then(()=>{lief=Date.now();fehler=''},x=>{if(aus||x?.name==='AbortError')return;fehler=x?.name||'Fehler';notiz('Audio-Element: '+fehler);if(fehler==='NotAllowedError'&&!ruhe&&stand!=='offen'){if(stand==='gut')abgelehnt();else{alt=true;karte()}}})},Math.max(0,in_*1000));
    return{stop(){aus=true;clearTimeout(t);if(!e)URL.revokeObjectURL(u);else if(e._u===u)e.pause()}}},
  // Geräusche rechnet ein OfflineAudioContext aus, einmal je Geräusch
  klang(k,len,f,in_=0){const t0=performance.now();let p=klaenge.get(k);if(!p){const o=new OfflineAudioContext(1,Math.ceil((len+.12)*44100),44100);f(o,0);p=o.startRendering();klaenge.set(k,p);p.catch?.(()=>klaenge.delete(k))}
    p.then(b=>{if(TonWeg.an)TonWeg.spiel(b,1,in_-(performance.now()-t0)/1000)}).catch(()=>{})}};
const STILL=()=>wav({length:2205,numberOfChannels:1,sampleRate:22050,getChannelData:()=>new Float32Array(2205)},1);
// Muss bei einer Berührung laufen, sonst lehnt Safari ab
function aufbau(ziel){const n=++nr;stand='';
  alt=false;hush();const a=AC;AC=null;
  try{const s=S();if(s&&s.type==='playback')s.type='auto'}catch{}
  try{a?.close?.()?.catch?.(()=>{})}catch{}
  tonArt();TonWeg.an=ziel==='element';window.Caller?.frisch?.();
  if(TonWeg.an){while(pool.length<4){const e=new Audio;e.preload='auto';e.setAttribute('playsinline','');e.onended=()=>leiser(e);pool.push(e)}
    for(const e of pool){leiser(e);e._u=e.src=STILL();e.play().then(()=>klappt(n),x=>{if(x?.name==='NotAllowedError'&&n===nr&&stand!=='gut'){fehler=x.name;alt=!ruhe}})}}
  else{for(const e of pool)e.pause();if(typeof unlockAudio==='function')unlockAudio();lauscht()}
  bauT=Date.now();notiz('neu aufgebaut, Weg '+wegName())}
let bauT=0;const wegName=()=>TonWeg.an?'2 (Audio-Element)':'1 (AudioContext)';

let alt=false,horcht=null,wegT=0,offenT=0,probiert=new Set();
/* Ein Versuch gilt erst, wenn das Gerät ihn bestätigt: Ein Audio-Element spielt oder der Kanal läuft. Kommt binnen einer Sekunde nichts, auch keine Absage,
   nimmt der nächste Tipp den anderen Weg. Nach zwei vergeblichen Tipps geht der Streifen zu und kommt erst nach der nächsten Rückkehr wieder */
let nr=0,stand='',bestaetigt=0,vers=0,ruhe=false,seitTipp=0;
function versuch(ziel){aufbau(ziel);const n=nr;stand='offen';clearTimeout(wegT);seit=seitTipp=jetzt();
  const schau=()=>{if(n!==nr||stand!=='offen')return;if(bestaetigt===n||!TonWeg.an&&AC?.state==='running')return gut();if(jetzt()-seitTipp>1000)return abgelehnt();setTimeout(schau,100)};setTimeout(schau,120)}
function klappt(n){if(n!==nr)return;bestaetigt=n;fehler='';if(stand==='schlecht')gut()}
function gut(){stand='gut';alt=false;if(el)frage();
  // Spricht der Caller nach dem Tipp ohnehin (Punktzahl nach „Weiter“), ist das schon die Probe
  setTimeout(()=>{if(stand==='gut'&&!alt&&!document.hidden&&!window.Caller?.thorsten.busy())window.Caller?.probe?.()},Math.max(0,450-(jetzt()-seitTipp)))}
function abgelehnt(){stand='schlecht';probiert.add(TonWeg.an);notiz('keine Bestätigung auf Weg '+wegName());if(++vers<2){alt=true;return karte()}ruhe=true;alt=false;zu()}
const weck=()=>{try{if(!TonWeg.an&&AC&&AC.state!=='running'&&AC.state!=='closed')AC.resume().catch?.(()=>{})}catch{}};
const lauscht=()=>{if(AC&&AC!==horcht){horcht=AC;const a=AC;a.addEventListener?.('statechange',()=>{if(a!==AC)return;notiz('Kanal: '+a.state);if(a.state==='running'&&stand==='schlecht'&&!TonWeg.an)gut();
  // Unterbrochen, während die App zu sehen ist (Anruf, geteilter Bildschirm): kurz warten, ob er von selbst wiederkommt
  if(a.state==='interrupted'&&!ruhe){alt=true;clearTimeout(offenT);offenT=setTimeout(()=>{if(a===AC&&a.state!=='running'&&!document.hidden)karte()},2500)}})}};
addEventListener('pointerdown',()=>{tonArt();weck();lauscht()},{capture:true,passive:true});

/* Der Streifen liegt auf der Zeile mit „Menü“ und Spielart, sonst auf nichts: Punktestand, Pfeile, Nachfragen, Korrektur, Zahlenfeld und Scheibe bleiben frei.
   Er sperrt das Spiel nicht: Jeder Tipp irgendwo schaltet den Ton ein und tut trotzdem, was er sonst täte. Die Kamera zählt weiter */
let el=null,seit=0,letzt=null;
const jetzt=()=>performance.now(),zu=()=>{clearTimeout(wegT);el?.remove();el=null};
function zeig(text,knoepfe,ms){clearTimeout(wegT);if(!el?.isConnected){el=document.createElement('div');el.id='tonStreif';el.setAttribute('role','alert');document.body.append(el)}
  el.innerHTML=(text?`<span>${text}</span>`:'')+knoepfe.map(([t,a,k])=>`<button class="${k||''}" data-act="${a}">${t}</button>`).join('');seit=jetzt();platz();if(ms)wegT=setTimeout(zu,ms)}
function platz(){if(!el)return;const r=document.querySelector('#play .pbar')?.getBoundingClientRect(),s=$('scores')?.getBoundingClientRect();if(!r?.width)return;
  const c=$('camPill')?.getBoundingClientRect(),o=Math.max(2,r.top-2,c?.height&&c.bottom<r.top+r.height/2?c.bottom+1:0),u=Math.max(o+40,Math.min(s?.height?s.top-2:1e4,r.bottom+4));el.style.left=r.left+'px';el.style.width=(c?.height&&c.top<u&&c.bottom>o&&c.left>r.left+200?Math.min(r.right,c.left-6):r.right)-r.left+'px';el.style.top=o+'px';el.style.height=u-o+'px';
  // So groß, wie es in den Streifen passt, eine oder zwei Zeilen
  for(let g=38;g>=15;g--){el.style.fontSize=g+'px';if([el,...el.children].every(e=>e.scrollWidth<=e.clientWidth+1&&(e.tagName==='SPAN'?e.offsetHeight<=el.clientHeight:e.scrollHeight<=e.clientHeight+1)))break}}
addEventListener('resize',()=>platz());addEventListener('scroll',()=>platz(),{passive:true});
function karte(){if(ruhe||window.CamLink?.dev||!an()||!spielt()||document.hidden)return;zeig('',[['Einmal tippen, dann ist der Ton wieder da','tonAn','ganz']])}
// Gefragt wird, bis einmal „Ja“ kam. Ohne Antwort gilt nichts als gehört
const frage=()=>SET.tonWeg?zeig('',[['Nichts gehört? Hier tippen','tonNein','ganz leise']],6000):zeig('Hörst du den Ton?',[['Ja','tonJa','ja'],['Nein','tonNein']],10000);
// Ein Doppeltipp beantwortet nichts und fällt auch nicht auf „Menü“ durch, wenn der Streifen gerade verschwunden ist
const reif=()=>jetzt()-seit>800;
addEventListener('click',e=>{const t=e.target.closest?.('#tonStreif'),r=letzt;if(t){const q=t.getBoundingClientRect();letzt={t:jetzt(),q}}
  else if(r&&e.isTrusted&&jetzt()-r.t<600&&e.clientX>=r.q.left&&e.clientX<=r.q.right&&e.clientY>=r.q.top&&e.clientY<=r.q.bottom){e.stopImmediatePropagation();e.preventDefault()}},true);
const neu=()=>{lauscht();if(!alt||ruhe||stand==='offen')return;const hier=!!el&&spielt(),z=vers?TonWeg.an?'kanal':'element':apple()&&SET.tonWeg!=='kanal'?'element':'kanal';if(!vers)probiert=new Set();(hier?versuch:aufbau)(z)};
// Losgelassen, nicht aufgesetzt: Erst dann erlaubt Safari neuen Ton. Bloßes Wischen zählt nicht. „click“ ist der zweite Versuch, falls der erste abgelehnt wurde
for(const e of['pointerup','keydown'])addEventListener(e,neu,{capture:true,passive:true});
addEventListener('click',()=>{neu();if(TonWeg.an&&Date.now()-bauT<1000)for(const e of pool)if(e.paused&&!e.ended&&!e.currentTime){const n=nr;e.play().then(()=>{if(n===nr){if(stand!=='offen')alt=false;klappt(n)}},()=>{})}},{capture:true,passive:true});
Object.assign(ACT,{tonAn:()=>{},
  tonJa:()=>{if(!reif()||stand==='offen')return;vers=0;SET.tonWeg=TonWeg.an?'element':'kanal';saveS();notiz('gehört auf Weg '+wegName());zu()},
  tonNein:()=>{if(!reif()||stand==='offen')return;notiz('nicht gehört auf Weg '+wegName());delete SET.tonWeg;saveS();probiert.add(TonWeg.an);
    if(probiert.size<2)return versuch(TonWeg.an?'kanal':'element');
    if(geladen)zeig('App ganz schließen und neu öffnen. Das Spiel bleibt.',[['Gut','tonZu','ja']]);
    else zeig('Neu laden? Das Spiel geht hier weiter.',[['Ja','tonLaden','ja'],['Nein','tonZu']])},
  tonZu:()=>{if(reif())zu()},tonLaden:()=>{if(!reif())return;try{sessionStorage.setItem('180.tonNeu',Date.now())}catch{}saveG();location.reload()}});

function zurueck(warum){notiz('zurück ('+warum+')');lauscht();ruhe=false;vers=0;if(!an())return;
  // Neu anmelden, auch wenn die Art gleich geblieben ist: Eine andere App hatte den Ton inzwischen
  try{const s=S();if(s&&s.type==='playback')s.type='auto'}catch{}tonArt();weck();
  if(apple()){if(AC||TonWeg.an){alt=true;karte()}return}
  const a=AC,t=a?.currentTime;if(a)setTimeout(()=>{if(a===AC&&!document.hidden&&(a.state!=='running'||a.currentTime===t)){alt=true;karte()}},1500)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){notiz('im Hintergrund');puls=0;if(stand==='offen')zu();nr++;stand='';if(AC||TonWeg.an)alt=true;return}zurueck('sichtbar')});
addEventListener('pageshow',e=>{weck();if(e.persisted)zurueck('Seite geholt')});
// Kam kein Zeichen vom Gerät, verrät die Pause es: Im Hintergrund stehen alle Uhren
let puls=0;setInterval(()=>{const n=Date.now();if(puls&&n-puls>12000&&!document.hidden&&!el)zurueck('nach Pause');puls=document.hidden?0:n;if(el&&!spielt())zu();platz()},2000);
// Nach dem Neuladen braucht Safari wieder einen Tipp
let geladen=false;try{const t=+sessionStorage.getItem('180.tonNeu');sessionStorage.removeItem('180.tonNeu');geladen=Date.now()-t<60000}catch{}
if(geladen)addEventListener('load',()=>setTimeout(()=>{if(G&&G.over===null&&view!=='game')go('game');alt=true;karte()},400));
const _say=say;say=function(){weck();lauscht();return _say.apply(this,arguments)};
const _sfx=sfx;sfx=function(){weck();return _sfx.apply(this,arguments)};
/* ---------- Einstellungen ---------- */
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;
  l.insertAdjacentHTML('afterbegin',`<button class="li" data-act="tonTest"><div class="grow"><b>Ton testen</b><small id="tonS" role="status">Tippen, dann ruft der Caller die 180</small></div><span class="chip acc">Abspielen</span></button>`+
    (S()?`<button class="li ${SET.laut!==false?'on':''}" data-act="tonLaut"><div class="grow"><b>Ton trotz Stumm-Modus</b><small>Spielt Ansagen auch, wenn das Gerät stumm ist. Musik aus anderen Apps kann dadurch pausieren.</small></div><span class="chip ${SET.laut!==false?'acc':''}">${SET.laut!==false?'An':'Aus'}</span></button>`:''))};
ACT.tonLaut=()=>{SET.laut=SET.laut===false;saveS();tonArt();settingsModal()};
/* Prüfwerte zum Abfotografieren: keine Namen, nur Gerät und Ton */
async function werte(){
  const a=AC,t=a?.currentTime,p0=performance.now();await new Promise(r=>setTimeout(r,1000));const s=S(),e=pool.find(x=>x.currentTime>0)||pool[0],v=navigator.userAgent.match(/Version\/([\d.]+)/)?.[1];
  return[`Gerät: ${iOS?(/iPhone/.test(navigator.userAgent)?'iPhone':'iPad'):'anderes'}${v?', Safari '+v:''}, ${navigator.standalone||matchMedia('(display-mode:standalone)').matches?'als App vom Home-Bildschirm':'im Browser'}, Fassung ${BUILD||'?'}`,
    `Weg: ${wegName()}, gemerkt: ${SET.tonWeg||'nichts'}`,
    a?`Kanal: ${a.state}, Uhr ${a===AC?`lief ${(a.currentTime-t).toFixed(2)} s in ${((performance.now()-p0)/1000).toFixed(2)} s`:'gewechselt'}, ${a.sampleRate} Hz`:'Kanal: keiner',
    `Sitzung: ${s?s.type+(s.state?', '+s.state:''):'kennt das Gerät nicht'}`,
    pool.length?`Element: ${fehler||(lief?'zuletzt gespielt vor '+Math.round((Date.now()-lief)/1000)+' s':'noch nichts gespielt')}, Stelle ${(e.currentTime||0).toFixed(2)} s`:'Element: nicht benutzt',
    'Verlauf:',...(buch.length?buch:['nichts'])].join('\n')}
ACT.tonAnders=()=>{aufbau(TonWeg.an?'kanal':'element');ACT.tonTest()};
let lauf=0;
ACT.tonTest=async()=>{const z=t=>{const e=document.getElementById('tonS');if(e)e.textContent=t};
  if(!SET.voice){SET.voice=true;saveS();if(view==='game')updPlay();settingsModal()}
  const nr=++lauf;tonArt();if(typeof unlockAudio==='function')unlockAudio();lauscht();z('Einen Moment');hush();say('Hundert-achtzig!',.95,1.15);
  await new Promise(r=>setTimeout(r,3500));
  z(!TonWeg.an&&(!AC||AC.state!=='running')?'Das Gerät hat den Ton gesperrt. App ganz schließen, neu öffnen und nochmal tippen.':iOS&&!S()?'Nichts gehört? Stumm-Modus ausschalten und lauter stellen.':'Nichts gehört? Lauter stellen und prüfen, ob Kopfhörer oder eine Box verbunden sind.');
  const w=await werte();if(nr!==lauf)return;const li=document.querySelector('#modal [data-act=tonTest]');if(!li)return;document.getElementById('tonD')?.remove();
  li.insertAdjacentHTML('afterend',`<div class="li" id="tonD"><b>Prüfwerte</b><small>${esc(w)}</small><button class="btn-sm" data-act="tonAnders">Nichts gehört? Anderen Weg probieren</button></div>`)};
})();
