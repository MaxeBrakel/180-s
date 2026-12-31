/* 180's KI trainieren: Aufnahmen für die Erkennung, ganz außerhalb vom Spiel. Fünf Aufnahmen je Serie, jederzeit Schluss.
   Zählt für nichts: throwDart und startGame werden hier nie aufgerufen, Spiel, Turnier und Profil nie angefasst (test/kitraining.js vergleicht alle Speicherstände).
   Kamera-Pfeile kommen über denselben Weg wie beim Einwerfen (Einwerfen.on). Sie gehen weder in REC noch in CamLearn oder CamFrage: Auch das Lesen im Spiel ändert sich durch das Training nicht. Berichtigt wird nur an der Aufnahme selbst (marke).
   An jeder Aufnahme steht ueb (das gewählte Ziel). Hat der Spieler sie bestätigt, dazu gepr und an jedem Pfeil ok, sonst fehlt beides: So bleibt geprüfte Wahrheit unterscheidbar (js/camlog.js, geprueft). */
(()=>{
if(window.CamLink?.dev)return;
// Was der KI gerade fehlt, das Wichtigste zuerst. Nach jeder Auswertung hier anpassen. w steht beim Werfen da
const ZIELE=[
  {id:'dunkel',t:'Schwarze Pfeile, wenig Licht',s:'Davon haben wir bisher am wenigsten Bilder.',w:'Wirf ganz normal.'},
  {id:'eng',t:'Eng zusammen',s:'Alle drei auf dasselbe Feld.',w:'Alle drei auf dasselbe Feld.'},
  {id:'draht',t:'Dicht am Draht',s:'Ziel genau zwischen zwei Felder.',w:'Ziel genau zwischen zwei Felder.'},
  {id:'doppel',t:'Doppel',s:'Ziel auf den äußeren Ring.',w:'Ziel auf den äußeren Ring.'},
  {id:'frei',t:'Einfach werfen',s:'Jede geprüfte Aufnahme hilft.',w:'Wirf ganz normal.'}];
const N=5,name=d=>d.m?lab(d):'Daneben',same=(a,b)=>a.m===b.m&&(!a.m||a.n===b.n);
const spoken=d=>d.m===3?`Triple ${d.n}`:d.m===2?(d.n===25?'Bull':`Double ${d.n}`):d.m?String(d.n):'Daneben';
const M=()=>window.CamLink?.main,fern=()=>!Cam.stream&&!!M()?.room,camOn=()=>Cam.on||!!(M()?.room&&M().peer&&M().st?.armed);
/* S: phase start|wurf|ende, ziel, will (Ziel, das nach dem Einrichten startet), nr, schritt werfen|pruefen|ziehen, t0 Beginn der Aufnahme, gezogen,
   D Pfeile {r gelesen, w von dir, hid Nummer des Bilds, t}, K zu viel Gelesenes (dop: der Pfeil, der dabei zweimal gezählt wurde, sonst steckte dort keiner), Z alles Herausgenommene in der Reihenfolge, auch nie Erkanntes, für „Zurückholen“, alt die gerade bestätigten, foc gewählter Pfeil oder 'neu', sum {n, neu, offen, viel} */
let S={phase:'start'};
const ziel=()=>ZIELE.find(z=>z.id===S.ziel)||ZIELE[0],da=()=>view==='kitraining',on=()=>da()&&S.phase==='wurf';
const runde=()=>Object.assign(S,{schritt:'werfen',t0:Date.now(),gezogen:false,D:[],K:[],Z:[],foc:null});
function los(z){S={phase:'wurf',ziel:z,nr:1,sum:{n:0,neu:[],offen:0,viel:0}};runde();Cam.ready();_go('kitraining')}

/* ---------- Aufnahme abschließen ---------- */
function fertig(ja){const D=S.D,K=S.K;if(!D.length&&!K.length)return;
  const o={id:uid(),ziel:S.ziel,ja:!!ja,alter:Date.now()-S.t0,l:D.filter(q=>q.r).map(q=>q.r.rec),kein:K.map(q=>q.r.rec),dop:K.filter(q=>q.dop).map(q=>{const e=echt(q);return[q.r.rec,e?.r?.rec??null,e?.hid??null]}),hand:D.filter(q=>q.hid).map(q=>q.hid)};
  if(fern())CamLink.geprueft(o);else CamLog.geprueft(o);
  if(ja){S.sum.n+=D.length;S.sum.viel+=K.length;for(const q of D)if(q.w)S.sum.neu.push([q.r?name(q.r):'',name(q.w)]);for(const q of K)S.sum.neu.push([name(q.r),q.dop?'doppelt':'kein Pfeil'])}else S.sum.offen+=D.length;
  S.alt=D;S.D=[];S.K=[];S.Z=[]}
function weiter(){if(S.nr>=N)return schluss();S.nr++;runde()}
function schluss(){S.phase=S.sum.n||S.sum.offen||S.sum.viel?'ende':'start';_go('kitraining')}
// Mehr Einträge, als Pfeile stecken können, und einer davon wurde nie erkannt und hat kein Feld: Den gibt es wohl nicht. Er steht zuerst zum Wegnehmen da, sonst nimmt man leicht einen echten.
// Stecken zwei andere im selben Feld oder gleich daneben, kann genauso gut einer davon zweimal gelesen sein. Dann schlägt die Seite keinen vor und fragt, welchen es nicht gibt
const nie=q=>!!q&&!q.r&&!q.w,zweifel=()=>S.D.some((q,i)=>wie(i)?.nah),leer=()=>S.D.length>3&&!zweifel()?S.D.findIndex(nie):-1;
const pruefen=()=>{if(S.schritt==='werfen'&&S.D.length>2)S.schritt='pruefen';if(S.D.length<4)return;const i=leer();if(S.foc==null?i>=0:nie(S.D[S.foc]))S.foc=i<0?null:i};

/* ---------- Von der Kamera ---------- */
let neu=null;   // der zuletzt gelesene Pfeil, für js/camlog.js
const _cd=camDart;camDart=function(){steckt=0;return _cd.apply(this,arguments)};
const _arm=Cam.arm;Cam.arm=function(){steckt=0;return _arm.apply(this,arguments)};
const nah=(d,w)=>{if(same(d,w))return true;if(!d.m||!w.m||d.x==null)return false;const[x,y]=aimPoint(w);return Math.hypot(d.x-x,d.y-y)<40};
/* Solange die Seite offen ist, auch auf Start und Abschluss, gehört alles von der Kamera hierher: Läuft nebenbei ein Spiel, darf dort weder ein Pfeil noch das Ziehen ankommen.
   steckt: Pfeile vom Training, die noch in der Scheibe sein können. Geht jemand damit zurück ins Spiel, zählt das nächste Ziehen dort nicht (rest) */
let steckt=0;
const API={bild:true,
  dart(d){steckt++;if(S.phase!=='wurf')return;const alt=S.D[S.D.length-1];
    // Gerade von Hand eingetragen, und die Kamera liest ihn doch noch: derselbe Pfeil, wenn er in der Nähe des Felds steckt. Sonst ist es schon der nächste
    if(S.schritt!=='ziehen'&&!S.gezogen&&alt?.hid&&!alt.r&&Date.now()-alt.t<5000&&nah(d,alt.w)){hand(alt.hid,{weg:1});alt.hid=null;alt.r=d;const w=alt.w;setTimeout(()=>marke(d.rec,w),60);if(same(d,alt.w))alt.w=null;return draw(1)}
    if(S.schritt==='ziehen')weiter();else if(S.gezogen){fertig(false);weiter()}   // schon gezogen und weitergeworfen: Die Frage blieb offen, also nicht bestätigt
    // Mehr als drei: Einer ist doppelt oder erfunden. Alle bleiben stehen, sonst fehlte am Ende der echte dritte
    if(!on()||S.D.length>5)return;
    sfx('hit');say(spoken(d));S.D.push({r:d,t:Date.now()});pruefen();draw(1)},
  blind(){steckt++;if(S.phase!=='wurf'||S.schritt!=='werfen'||S.D.length>2)return;const bid=uid();CamLog.blindDa(bid);S.D.push({r:null,bid,t:Date.now()});S.foc=S.D.length-1;pruefen();draw(1)},
  pull(){steckt=0;if(S.phase!=='wurf')return draw(1);if(S.schritt==='ziehen'){say('Bereit');weiter()}else if(S.D.length){S.gezogen=true;S.schritt='pruefen'}draw(1)}};

/* ---------- Berichtigen ---------- */
// Die Aufnahme liegt im Speicher, sobald die Kamera den Pfeil gemeldet hat
const marke=(rec,w)=>{if(rec!=null)fern()?CamLink.fixRec(rec,lab(w)):CamLog.mark(rec,lab(w))};
const hand=(id,o)=>fern()?CamLink.handSchick(id,{...o,g:''}):CamLog.hand(id,o);
// Feld für einen nie Erkannten. null: doch herausgenommen, dann darf es nicht an der Aufnahme bleiben
const unerkannt=(q,l)=>{CamLog.blind(q.bid,l);CamLink.fixBlind?.(l,q.bid)};
function feld(w){const i=S.foc;if(i==null)return;S.foc=null;w={n:w.n,m:w.m};
  if(i==='neu'){const q={r:null,w,hid:uid(),t:Date.now()};if(S.D.length<3){const mit=S.D.map(q=>name(q.w||q.r));S.D.push(q);hand(q.hid,{l:lab(w),mit})}pruefen();return draw()}
  const q=S.D[i];if(!q)return draw();
  if(q.r){marke(q.r.rec,w);q.w=same(q.r,w)?null:w}
  else if(q.hid){q.w=w;hand(q.hid,{l:lab(w)})}
  else{q.w=w;unerkannt(q,lab(w))}
  draw()}
// Welcher andere Pfeil steckt am nächsten? nah: selbes Feld oder gleich daneben, dann ist er wohl zweimal gezählt
const RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],ort=q=>{const d=q.w||q.r;return!d?.m?null:!q.w&&q.r.x!=null?[q.r.x,q.r.y]:aimPoint(d)};
function wie(i){const q=S.D[i],a=q?.r&&ort(q);if(!a)return null;const n=(q.w||q.r).n;
  return S.D.map((z,j)=>{const b=z!==q&&ort(z);if(!b)return null;const w=Math.hypot(a[0]-b[0],a[1]-b[1]),m=(z.w||z.r).n,k=Math.abs(RING.indexOf(n)-RING.indexOf(m));return{j,z,w,nah:w<40||n===m||n!==25&&m!==25&&(k===1||k===19)&&w<80}}).filter(Boolean).sort((x,y)=>x.w-y.w)[0]||null}
// Der echte Pfeil zu einem doppelten. Wurde er selbst herausgenommen, führt der Weg über ihn weiter
const echt=q=>{let e=q.dop;for(let i=0;e&&S.K.includes(e)&&i<6;i++)e=e.dop;return e&&!S.K.includes(e)?e:null};
function doppelt(){const v=wie(S.foc);let q=S.D[S.foc];if(!v)return kein();let e=v.z;
  // Gleiches Feld: Zu viel ist immer der später gelesene, egal welchen von beiden jemand antippt
  if(e.r&&!e.hid&&!q.w&&!e.w&&same(q.r,e.r)&&e.t>q.t)[q,e]=[e,q];
  S.foc=S.D.indexOf(q);q.dop=e;kein()}
function zurueck(){const q=S.Z.pop();if(!q)return;S.K=S.K.filter(z=>z!==q);delete q.dop;if(q.hid)hand(q.hid,{l:lab(q.w)});else if(!q.r&&q.w)unerkannt(q,lab(q.w));S.foc=null;S.D.splice(Math.min(q.platz,S.D.length),0,q);S.schritt=S.gezogen?'pruefen':'werfen';pruefen();draw()}
function kein(){const q=S.D[S.foc];S.foc=null;if(!q)return draw();q.platz=S.D.indexOf(q);S.D.splice(q.platz,1);S.Z.push(q);
  if(q.r)S.K.push(q);
  else if(q.hid)hand(q.hid,{weg:1});
  else if(q.w)unerkannt(q,null);
  if(!S.gezogen)S.schritt='werfen';pruefen();draw()}
function stimmt(){if(S.D.length>3)return;const o=S.D.findIndex(q=>!q.r&&!q.w);if(o>=0){S.foc=o;return draw()}fertig(true);if(S.gezogen)weiter();else S.schritt='ziehen';draw()}

/* ---------- Ansicht ---------- */
const karte=(z,k='')=>`<button class="kt-z ${k}" data-act="ktLos" data-id="${z.id}"><b>${z.t}</b><small>${z.s}</small></button>`;
const spende=()=>window.Sammel?.on;
function start(){const[a,...r]=ZIELE;
  return`<div class="wrap col kt kt-st"><h1>KI trainieren</h1>
    <p class="kt-frei">Fünf Aufnahmen mit je drei Pfeilen. Zählt für nichts: kein Schnitt, keine Münzen, keine Aufgaben.</p>
    ${spende()?'':`<section class="kt-aus"><b>Würfe spenden ist aus</b><p>So bleiben die Bilder auf deinem Handy und die KI bekommt sie nicht.</p><button data-act="sammel">Einschalten</button></section>`}
    <div class="kt-a1"><h2 class="fa-h">Das hilft am meisten</h2>${karte(a,'gross')}${camOn()?'':'<p class="soft">Zuerst richtest du kurz die Kamera ein.</p>'}</div>
    <div class="kt-a2"><h2 class="fa-h">Oder</h2><div class="kt-l">${r.map(q=>karte(q)).join('')}</div></div></div>`}
// Punkte auf der Scheibe. Stecken zwei fast an derselben Stelle, rücken sie auseinander, bis beide Zahlen zu lesen sind
const AB=35;function stellen(D){const P=D.map(ort);for(let k=0;k<12;k++)for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];if(!a||!b)continue;let x=b[0]-a[0],y=b[1]-a[1],w=Math.hypot(x,y);if(w>=AB-.5)continue;if(w<4){x=1;y=0;w=1}const s=(AB-Math.hypot(b[0]-a[0],b[1]-a[1]))/2;P[i]=[a[0]-x/w*s,a[1]-y/w*s];P[j]=[b[0]+x/w*s,b[1]+y/w*s]}return P}
const punkt=(o,i)=>{if(!o)return'';const[x,y]=o;
  return`<g class="kt-p${S.foc===i?' on':''}" transform="translate(${x.toFixed(1)} ${(-y).toFixed(1)})"><circle r="17"/><text y="7">${i+1}</text></g>`};
function hilfe(){const z=$('camPill')?.dataset.z;if(z!=='hilfe'&&z!=='achtung')return null;const l=window.CamLicht?.rat();if(z==='achtung')return l?.t&&l.z===z?l:null;return l?.t?l:{t:'Die Kamera läuft nicht',u:'Starte sie neu, dann geht es weiter.',akt:['ktKam','Zur Kamera']}}
function satz(){const st=Cam.on?Cam.st:M()?.st?.w,n=S.D.length;
  if(S.foc==='neu')return'Wo steckt er?';if(S.D.length>3&&nie(S.D[S.foc]))return`${S.D.length} Einträge, drei Pfeile. Pfeil ${S.foc+1} wurde nie erkannt`;if(S.foc!=null)return S.D[S.foc].r?`Pfeil ${S.foc+1}: Was war es?`:`Pfeil ${S.foc+1}: Wo steckt er?`;
  if(S.schritt==='ziehen')return'Jetzt Pfeile ziehen';if(S.schritt==='pruefen')return S.D.length>3?S.D.some(nie)?`${S.D.length} Einträge, drei Pfeile. Welchen gibt es nicht?`:`${S.D.length} gelesen, ${S.D.length-3===1?'einer':S.D.length-3} zu viel`:'Stimmt alles?';
  if(!n&&st==='voll')return'Erst die Pfeile ziehen';if(!n&&st==='init')return'Scheibe kurz freilassen';return`Wirf Pfeil ${n+1}`}
// Zu viel gelesen: zweimal derselbe oder gar keiner. Steckt ein anderer im selben Feld oder gleich daneben, steht „Zweimal gezählt“ vorn
function weg(d){if(!d.r)return S.D.length>3&&nie(d)?'<button data-act="ktKein" class="vorn">Den gibt es nicht</button>':'<button data-act="ktKein">Weiß ich nicht</button>';
  const v=wie(S.foc),k='<button data-act="ktKein">Da steckt kein Pfeil</button>';if(!v)return k;const z=`<button data-act="ktDop"${v.nah?' class="vorn"':''}>Zweimal gezählt<small>wie Pfeil ${v.j+1}</small></button>`;return v.nah?z+k:k+z}
function unten(){const f=S.foc,d=f!=null&&f!=='neu'?S.D[f]:null;
  if(f!=null)return`${d?.r?`<div class="kt-a">${Einwerfen.alts(d.r).map(q=>`<button data-act="ktFeld" data-n="${q.n}" data-m="${q.m}">${name(q)}</button>`).join('')}</div>`:''}${d?`<div class="kt-2">${weg(d)}</div>`:''}`;
  if(S.schritt==='ziehen')return`<button class="btn-acc kt-ok" data-act="ktZogen">Gezogen, weiter</button><p class="soft">Die Kamera merkt es auch selbst.</p>`;
  const mehr=S.D.length<3?'<button data-act="ktFehlt">Pfeil fehlt?</button>':'';
  if(S.D.length>3){const i=leer();return i<0?'':`<div class="kt-2"><button data-act="ktWahl" data-i="${i}" class="vorn">Pfeil ${i+1} wurde nie erkannt</button></div>`}
  return S.schritt==='pruefen'?`<button class="btn-acc kt-ok" data-act="ktOk">Stimmt alles</button>${mehr}`:`<p class="soft">${S.K.length&&S.D.length<3?'Steckt er schon? Dann „Pfeil fehlt?“':hilfe()?'Warte mit dem nächsten Pfeil.':ziel().w}</p>${S.D.length||S.K.length?`<div class="kt-2">${mehr}<button data-act="ktDurch">Fertig geworfen</button></div>`:mehr}`}
function werfen(){const D=S.schritt==='ziehen'?S.alt:S.D,h=hilfe();
  return`<div class="wrap col kt kt-w" data-s="${S.foc!=null?'wahl':S.schritt}"><header><div><small>${ziel().t}</small><b>Aufnahme ${S.nr} von ${N}</b></div>${S.foc!=null?'<button class="btn-sm" data-act="ktZu">Abbrechen</button>':'<button class="btn-sm" data-act="ktEnde">Aufhören</button>'}</header>
    <div class="kt-n" aria-hidden="true">${[...Array(N)].map((_,i)=>`<i class="${i<S.nr-1?'ja':i===S.nr-1?'da':''}"></i>`).join('')}</div>
    <div class="kt-s${D.length>3?' viel':''}" style="--n:${Math.max(3,D.length)}">${[...Array(Math.max(3,D.length)).keys()].map(i=>{const q=D[i],v=q&&(q.w||q.r);return`<button data-act="ktWahl" data-i="${i}" class="${S.foc===i?'on ':''}${q?.w?'neu ':''}${v&&!v.m?'dn':''}" ${q&&S.schritt!=='ziehen'?'':'disabled'} aria-label="Pfeil ${i+1}${q?`: ${v?name(v):'nicht erkannt'}, antippen zum Ändern`:''}"><b>${v?name(v):q?'?':'·'}</b><small>${q?q.w?q.r?'war '+name(q.r):'von dir':q.r?'gelesen':'nicht erkannt':'Pfeil '+(i+1)}</small></button>`}).join('')}</div>
    ${h?`<section class="kt-hilfe${h.z==='achtung'?' gelb':''}" role="alert"><div><b>${esc(h.t)}</b><span>${esc(h.u)}</span></div>${h.akt?`<button data-act="${h.akt[0]}"${h.akt[2]?` data-c="${h.akt[2]}"`:''}>${esc(h.akt[1])}</button>`:''}</section>`:`<p class="kt-f" role="status">${satz()}</p>`}
    <div class="kt-tipp">${h||S.schritt==='ziehen'?'':S.foc!=null?D.length>3&&nie(D[S.foc])?'<p>Steckt er doch? Dann tippe das Feld an.</p>':`<p>${S.D[S.foc]?.r?'Oder tippe':'Tippe'} das Feld auf der Scheibe an.</p>`:D.length>3?`<p>Tippe oben den an, der zu viel ist.</p>${S.Z.length?'<button data-act="ktZurueck">Zurückholen</button>':''}`:S.Z.length?`<p>${nie(S.Z.at(-1))?'Der nicht erkannte ist weg.':`${name(S.Z.at(-1).r||S.Z.at(-1).w)} zählt nicht.`}</p><button data-act="ktZurueck">Zurückholen</button>`:S.schritt==='pruefen'?'<p>Falsch gelesen? Tippe oben den Pfeil an.</p>':''}</div>
    <div class="kt-b${S.foc!=null?' wahl':''}"><svg id="ktB" viewBox="-226 -226 452 452" role="img" aria-label="Dartscheibe${S.foc!=null?', tippe das Feld an':''}">${boardSvg(boardTheme())}${stellen(D).map(punkt).join('')}</svg></div>
    <div class="kt-u">${unten()}</div></div>`}
// Was mit den Bildern passiert, in einem Satz und ohne Versprechen: Besser wird die Erkennung erst nach dem nächsten Training
function bilder(){const wo=fern()?'Kamera-Handy':'Handy';
  if(!spende())return`Würfe spenden ist aus, die Bilder bleiben auf dem ${wo}.`;
  if(!navigator.onLine)return`Gerade ist kein Netz da, die Bilder warten auf dem ${wo}.`;
  if(window.Sammel?.stand().voll)return`Der Speicher ist gerade voll, die Bilder warten auf dem ${wo}.`;
  return'Die KI lernt daraus beim nächsten Training, noch nicht sofort.'}
function ende(){const g=S.sum,x=g.neu.length,z=(n,t)=>`<div><b>${n}</b><span>${t}</span></div>`;
  return`<div class="wrap col kt kt-e"><section class="kt-dank"><small>${ziel().t}</small><h1>${mz(g.n+g.offen,'Pfeil','Pfeile')}</h1>
      <div class="kt-z2${g.viel&&g.offen?' vier':''}">${z(g.n-x+g.viel,'richtig gelesen')}${z(x-g.viel,'berichtigt')}${g.viel?z(g.viel,'zu viel gezählt'):''}${g.offen?z(g.offen,'nicht bestätigt'):''}</div></section>
    ${steckt?'<p class="kt-zieh">Zieh noch die Pfeile.</p>':''}
    <p class="kt-wie">${bilder()}</p>
    ${x?`<section><h2 class="fa-h">Berichtigt</h2><div class="kt-neu">${g.neu.map(([a,b])=>`<span><b>${b}</b><small>${b==='doppelt'?a:a?'war '+a:'nicht gesehen'}</small></span>`).join('')}</div></section>`:''}
    <div class="kt-k"><button class="btn-acc" data-act="ktLos" data-id="${ziel().id}">Noch fünf Aufnahmen</button><button data-act="ktFertig">Fertig</button></div></div>`}
const html=()=>S.phase==='start'?start():S.phase==='ende'?ende():werfen();
// Die Scheibe bekommt allen Platz, der unter der Kopfzeile bleibt
const mass=()=>{const e=document.querySelector('.kt-w');if(e)e.style.setProperty('--kt-oben',Math.round(e.getBoundingClientRect().top+scrollY)+'px')};
// Ändert die Kamera die Auswahl oder die Knöpfe unten und oben rechts, während der Finger schon unterwegs ist, träfe er etwas anderes als gemeint. Darum gelten Tipps dort erst 0,6 Sekunden danach. Wer selbst umschaltet, wartet nicht.
// Es zählt die Zeit des Fingers, nicht die der Bearbeitung
let gez='',unt='',zu=0;const gleich=e=>e.timeStamp<zu;
function draw(kam){if(!da())return;const h=html(),u=S.phase==='wurf'?S.foc+S.schritt+unten():S.phase;if(u!==unt){unt=u;zu=kam===1?performance.now()+600:0}gez=h;$('app').innerHTML=h;mass();drawPill()}
addEventListener('resize',()=>requestAnimationFrame(mass));
// Kamera-Zustand, Netz und Spende ändern sich von außen: nur neu zeichnen, wenn sich etwas geändert hat, und nie, während ein Finger drückt
let druck=false;addEventListener('pointerdown',()=>{druck=true},true);for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>{druck=false},60),true);
setInterval(()=>{Cam.w?.geuebt?.(da());if(da()&&!druck&&$('modal').hidden){mass();if(html()!==gez)draw()}},500);

/* ---------- Wege hinein und hinaus ---------- */
const raus=v=>S.phase!=='start'||S.will?!['kitraining','camera'].includes(v):false;
const _go=go;go=function(v){
  if(raus(v)){if(S.phase==='wurf')fertig(false);S={phase:'start'}}
  if(v==='kitraining'&&S.will&&camOn())return los(S.will);
  const r=_go.apply(this,arguments);Cam.w?.geuebt?.(da());if(da()){gez='';mass()}return r};
const _ok=ACT.camOk;ACT.camOk=async function(){const w=S.phase==='wurf',neu=await _ok.apply(this,arguments);if(neu&&w&&S.phase==='wurf'&&da()){fertig(false);runde();draw()}return neu};   // mitten in der Serie neu eingerichtet: Die Scheibe ist leer
const _cg=ACT.clGo;if(_cg)ACT.clGo=function(){if(S.will&&camOn()){closeModal();return los(S.will)}return _cg.apply(this,arguments)};
const _t=vTrain;vTrain=function(){return _t.apply(this,arguments).replace('<div class="grid2">',()=>`<button class="kt-ein" data-act="kiTraining"><b>KI trainieren</b><small>Hilf der Kamera, deine Pfeile besser zu lesen. Zählt für nichts.</small></button><div class="grid2">`)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on()&&Cam.lost&&!Cam.stream)Cam.revive()});
document.addEventListener('click',e=>{const s=e.target.closest?.('#ktB');if(!s||!on()||S.foc==null||gleich(e))return;const r=s.getBoundingClientRect(),h=hitAt((e.clientX-r.left)/r.width*452-226,226-(e.clientY-r.top)/r.height*452);feld(h)});
// Nach jedem Tipp tauschen die Knöpfe den Platz: Der zweite Tipp eines Doppeltipps darf nicht „Aufhören“, „Stimmt alles“ oder „Gezogen, weiter“ treffen. Nur an derselben Stelle: Wer schnell woanders hintippt, meint es so
let tippZeit=0,tippX=0,tippY=0;document.addEventListener('click',e=>{const b=e.target.closest?.('.kt-w [data-act]');if(!b)return;if(gleich(e)&&b.closest('.kt-u,.kt-tipp,header')){e.stopImmediatePropagation();e.preventDefault();return}const n=Date.now(),d=n-tippZeit,weit=Math.hypot(e.clientX-tippX,e.clientY-tippY);tippZeit=n;tippX=e.clientX;tippY=e.clientY;if(d<400&&weit<48&&/^kt(Ende|Ok|Zogen|Durch|Dop|Kein)$/.test(b.dataset.act)){e.stopImmediatePropagation();e.preventDefault()}},true);
Object.assign(ACT,{
  kiTraining:()=>{S={phase:'start'};go('kitraining')},
  ktLos:el=>{const z=el.dataset.id;if(camOn())return los(z);S={phase:'start',will:z};ACT.camera()},
  ktKam:()=>ACT.camera(),
  ktWahl:el=>{if(!on()||S.schritt==='ziehen')return;const i=+el.dataset.i;S.foc=S.foc===i?null:S.D[i]?i:null;draw()},
  ktFeld:el=>{if(on())feld({n:+el.dataset.n,m:+el.dataset.m})},
  ktKein:()=>{if(on())kein()},ktDop:()=>{if(on()&&S.foc!=null&&S.foc!=='neu')doppelt()},ktZurueck:()=>{if(on()&&S.schritt!=='ziehen')zurueck()},ktZu:()=>{if(on()){S.foc=null;draw()}},
  ktFehlt:()=>{if(on()&&S.D.length<3){S.foc='neu';draw()}},
  ktDurch:()=>{if(on()&&S.schritt==='werfen'&&(S.D.length||S.K.length)){S.schritt='pruefen';draw()}},   // weniger als drei: einer ging daneben oder ist herausgefallen
  ktOk:()=>{if(on()&&S.schritt==='pruefen')stimmt()},
  ktZogen:()=>{if(on()&&S.schritt==='ziehen'){steckt=0;weiter();draw()}},
  ktEnde:()=>{if(on()){if(S.D?.length||S.K?.length)fertig(false);schluss()}},
  ktFertig:()=>go('train')});
window.KiTraining={html,on:()=>da()?API:null,laeuft:on,gelesen:r=>{neu=r;return r.id},letzt:()=>neu,rest:()=>{if(da()||!steckt)return false;steckt=0;return true},lage:()=>on()?S.schritt:null,dunkel:()=>on()&&S.ziel==='dunkel',state:()=>S};
})();
