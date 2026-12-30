/* 180's – Pfeil fehlt? Hat die Kamera einen Pfeil nicht gesehen, trägt man ihn mit zwei Tipps ein: Knopf, dann das Feld.
   Der Knopf steht im Spiel, sobald eine Kamera mitzählt, und auch am gekoppelten Kamera-Handy. Ist die Scheibe schon zu sehen, wird sie hervorgehoben,
   sonst geht ein Fenster mit einer Scheibe auf. Zu jedem Pfeil, der bei laufender Kamera von Hand kommt, hält js/camlog.js das Bild fest, auch ohne den Knopf. */
(()=>{
const DEV=!!window.CamLink?.dev,D=()=>window.CamLink?.devState,M=()=>window.CamLink?.main;
const fern=()=>!Cam.stream&&!!(M()?.room&&M().peer&&M().conn==='on'&&M().st?.armed&&!M().st.lost&&!M().st.steht);
const kamera=()=>DEV?!!(Cam.on&&D()?.w&&D().conn==='on'&&D().main):(Cam.on||fern())&&window.CamLicht?.lage()?.f!=='rot';
const fremd=()=>!!(G?.online&&!window.Online?.state().mine),ew=()=>!!window.Einwerfen?.on();
// Darf gerade ein Pfeil eingetragen werden? Am Kamera-Handy: ein Mensch wirft und es fehlen noch Pfeile
const darf=()=>DEV?kamera()&&D().gate==='play'&&!D().ew&&!!D().mit&&(D().tu?.l.length||0)<3:view==='game'&&kamera()&&!!human()&&!fremd()&&!judge().done&&sel===null&&!ew();
const brett=()=>{const r=!DEV&&$('board')?.getBoundingClientRect();return r&&r.width>0?r:null};

/* ---------- Knopf ---------- */
function knopf(){
  const nt=window.Nachtrag?.wartet(),da=(!DEV||view==='camlink')&&darf();let b=$('fehltK');
  if(!da){if(nt){b?.remove();if(wahl)lege();return}b?.remove();document.querySelector('#play .mitfehlt')?.classList.remove('mitfehlt');ende();if(offen())closeModal();return}
  if(!b){b=document.createElement('button');b.id='fehltK';b.dataset.act='fehlt';b.innerHTML='<span>Pfeil <br>fehlt?</span>';b.setAttribute('aria-label','Pfeil fehlt? Von Hand eintragen')}
  if(DEV){const r=$('clRun');if(r&&b.parentNode!==r)r.append(b);b.className='dev'}else platz(b);
  b.classList.toggle('ruf',!!ruft);if(wahl)lege()}
// Hochkant in der freien Ecke links unten neben der runden Scheibe, auf Tablet und PC unter der Scheibe. Sonst, etwa beim Zahlenfeld, in der Kopfzeile
const quer=matchMedia('(orientation:landscape)'),gross=matchMedia('(min-width:700px) and (min-height:560px) and (orientation:landscape)');
function platz(b){const r=$('pRight'),s=$('board'),bar=document.querySelector('#play .pbar');if(!r||!bar)return;
  let ort='oben',gr=null;if(gross.matches)ort='unter';
  else if(!quer.matches){const q=r.getBoundingClientRect(),k=brett();
    // So groß, wie es mit etwas Abstand zur Scheibe geht. Wer den Knopf knapp verfehlt, soll kein Feld treffen
    if(k){const R=k.width/2,cx=k.left+R-q.left,cy=q.bottom-(k.top+R);gr=[[88,56],[80,56],[74,52],[68,50],[64,48],[60,46],[56,46]].find(([w,h])=>cx>w&&cy>h&&Math.hypot(cx-w,cy-h)>=R+3);if(gr)ort='ecke'}}
  b.className=ort;b.style.width=gr?gr[0]+'px':'';b.style.minHeight=gr?gr[1]+'px':'';bar.classList.toggle('mitfehlt',ort==='oben');
  if(ort==='oben'){const v=$('padTog')||$('vBtn');if(b.nextElementSibling!==v)v?.before(b)}
  else if(ort==='unter'){const v=$('pad')||s;if(v.nextElementSibling!==b)v.after(b)}
  else if(b.parentNode!==r)r.append(b)}
// Bewegung wie bei einem Wurf, aber kein Pfeil gemeldet: Der Knopf bekommt einen gelben Rand, bis ein Pfeil zählt. Am Anfang der Aufnahme nicht, da geht man oft noch zurück zur Linie
let ruft=0,hu=null;
function husch(){const n=DEV||Cam.stream?waechter()?.husch||0:M()?.st?.hu||0;if(hu!==null&&n>hu&&darf()&&(DEV||Date.now()-(Leer.t||0)>4000))ruft=Date.now();hu=n;if(ruft&&(!darf()||Date.now()-ruft>20000))ruft=0}
const waechter=()=>DEV?D()?.w:Cam.w;

/* ---------- Die Scheibe im Spiel hervorheben ---------- */
let wahl=false;
const knoepfe='<button data-act="fehltDaneben">Daneben</button><button data-act="fehltPrall">Abgeprallt</button>',art=t=>`<button data-act="fehltArt">${t}</button>`;
function ende(){window.Nachtrag?.ab();if(!wahl)return;wahl=false;for(const i of['fehltS','fehltR','fehltT'])$(i)?.remove()}
function waehle(w){wahl=true;const h=(id,x='')=>{const e=document.createElement('div');e.id=id;e.innerHTML=x;document.body.append(e);return e};
  h('fehltS').onclick=e=>{e.stopPropagation();ende()};h('fehltR');
  const t=h('fehltT',`<button class="fe-x" data-act="fehltZu" aria-label="Schließen">×</button><b>${w||'Wo steckt er?'}</b><p>Tippe das Feld an.</p><div class="fe-k">${knoepfe}${art('Zahlen')}</div>`);t.setAttribute('role','status');lege()}
function lege(){const k=brett(),s=$('fehltS'),r=$('fehltR'),t=$('fehltT');if(!k||!s)return ende();const R=k.width/2,x=k.left+R,y=k.top+R;
  s.style.clipPath=`path(evenodd,"M0 0H${innerWidth}V${innerHeight}H0ZM${x-R} ${y}a${R} ${R} 0 1 0 ${2*R} 0a${R} ${R} 0 1 0 ${-2*R} 0Z")`;
  r.style.cssText=`left:${k.left}px;top:${k.top}px;width:${k.width}px;height:${k.height}px`;
  if(quer.matches){const b=Math.min(380,k.left-24);t.style.cssText=`width:${b}px;left:${k.left-b-14}px;`;t.style.top=Math.max(8,Math.min(innerHeight-t.offsetHeight-8,y-t.offsetHeight/2))+'px'}
  else{t.style.cssText='left:8px;right:8px';t.style.top=Math.max(8,k.top-t.offsetHeight-8)+'px'}}

/* ---------- Fenster mit Scheibe: beim Zahlenfeld und am Kamera-Handy ---------- */
const offen=()=>!!$('fehltF');
// w: Frage beim Nachtragen für den vorigen Spieler (js/nachtrag.js), nr: der wievielte Pfeil es ist
function zeig(w,nr){if(!w&&!darf())return;ruft=0;if(wahl){ende();if(!w)return}auf=w?0:Date.now();zuletzt=[w,nr];const zahl=SET.feld==='zahl';if(!zahl&&brett())return waehle(w);const l=DEV?D().tu?.l||[]:G.turn;
  openModal(`<div id="fehltF"><h2>${w||'Wo steckt er?'}</h2><p class="soft">${zahl?'Wähle das Feld.':'Tippe das Feld an.'} Pfeil ${nr||Math.min(3,l.length+1)} zählt dann sofort.</p>
    ${zahl?`<div id="fehltZ"></div><div class="fe-k"><button data-act="fehltPrall">Abgeprallt</button>${art('Scheibe')}</div></div>`:`<svg id="fehltB" viewBox="-226 -226 452 452" role="img" aria-label="Dartscheibe, tippe das Feld an">${boardSvg(boardTheme())}</svg><div class="fe-k">${knoepfe}${art('Zahlen')}</div></div>`}`);
  if(zahl)return void Feldwahl.baue($('fehltZ'),d=>nimm(Feldwahl.mitte(d)));
  $('fehltB').addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();nimm(hitAt((e.clientX-r.left)/r.width*452-226,226-(e.clientY-r.top)/r.height*452))})}
function sag(d,prall){const l=lab(d),t=prall?'Abgeprallt, der Pfeil zählt 0.':d.m?`<b>${l}</b> zählt.`:'Daneben ist eingetragen.';toast(t+(!prall&&window.Sammel?.on?' Das Bild hilft beim Training.':''),2600)}
const wart=new Map;function antwort(q){const w=wart.get(q.id);if(!w||!('ok'in q))return;wart.delete(q.id);clearTimeout(w.t);if(q.ok)sag(w.d,w.prall);else toast('Nicht gezählt, die Aufnahme ist schon vorbei.',4000)}
let ausKnopf=false,auf=0,zuletzt=[];
// Zwischen Scheibe und Zahlen wechseln, die Frage und ihre Zeit bleiben dieselben
function wechsel(){const nt=!!window.Nachtrag?.wartet(),t=auf,z=zuletzt;Feldwahl.merk(SET.feld==='zahl'?'scheibe':'zahl');ende();if(offen())closeModal();if(nt)ACT.ntRein();else{zeig(...z);auf=t}}
function nimm(d,prall){if(window.Nachtrag?.wartet()){if(offen())closeModal();return Nachtrag.trage(d)}const ok=darf();ende();if(offen())closeModal();if(!ok)return;
  if(DEV){const id=uid();if(!prall)CamLog.hand(id,{l:lab(d),mit:D().tu?.l||[]});CamLink.tipp({id,z:auf,n:d.n,m:d.m,x:d.x,y:d.y,...(d.f?{f:1}:{}),...(prall?{prall:1}:{})});
    // Erst wenn das Spielgerät geantwortet hat, steht fest, ob er zählt
    wart.set(id,{d,prall,t:setTimeout(()=>toast('Das Spielgerät antwortet gerade nicht. Der Pfeil wird nachgereicht.',4000),4000)});return}
  abpr=!!prall;ausKnopf=true;tippT=auf;try{throwDart(d,'tap')}finally{abpr=ausKnopf=false;tippT=0}sag(d,prall);
  if(prall&&human()&&judge().done&&G.turn.every(q=>!q.m&&q.src!=='cam'&&!q.hb))weiter()}
Object.assign(ACT,{fehltArt:()=>wechsel(),fehlt:()=>zeig(),fehltZu:()=>ende(),fehltDaneben:()=>nimm({n:0,m:0}),fehltPrall:()=>nimm({n:0,m:0},true)});

/* ---------- Jeder von Hand eingetragene Pfeil bekommt sein Bild ----------
   hb am Pfeil ist die Nummer des Bilds. Wird der Pfeil geändert oder zurückgenommen, geht die Beschriftung mit (abgleich) */
let abpr=false,vonFern=null,tauscht=false,tippT=0;const aktiv=new Map;
const _pj=Prall.ja;Prall.ja=function(){abpr=true;try{return _pj.apply(this,arguments)}finally{abpr=false}};
// Erst die Zahl auf den Bildschirm, dann das Bild. g: die Aufnahme, zu der der Pfeil gehört, auch wenn schon der Nächste dran ist
const schick=(id,o)=>{if(Cam.stream){const t=Date.now(),g=Leer.key();setTimeout(()=>CamLog.hand(id,{...o,g,alter:Date.now()-t}),40)}else CamLink.handSchick(id,{...o,g:G?G.t0+'|'+G.leg+'|'+G.log.length:''})};
const merk=(id,l)=>{aktiv.set(id,{k:Leer.key(),l});if(aktiv.size>40)aktiv.delete(aktiv.keys().next().value)};
const _td=throwDart;let kamL='',kamT=0;   // zuletzt von der Kamera gezählt
const zwei=l=>toast(`${l} zweimal gezählt? Dann Rückgängig.`,5000);
throwDart=function(d,src){
  const g=G,s=sel,n=g?.turn.length,alt=s!==null?g?.turn[s]:null,hand=src==='tap'||src==='key',kann=!DEV&&hand&&s===null&&g&&!window.__still&&!ew()&&!!human()&&!fremd(),akt=kann&&kamera(),
    weg=kann&&!akt&&src==='tap'&&window.CamLicht?.lage()?.f==='rot';   // die Kamera ist gerade ausgefallen
  const wann=tippT||(wahl?auf:0)||Date.now();
  let r;tauscht=s!==null;try{r=_td.apply(this,arguments)}finally{tauscht=false}if(G!==g||!g)return r;
  if(s!==null&&hand){if(alt?.hb&&g.turn[s]&&!g.turn[s].hb){g.turn[s].hb=alt.hb;saveG()}abgleich();return r}
  const q=g.turn[n];if(src==='cam'&&q){kamL=lab(q);kamT=Date.now()}
  // Die Kamera war schneller als der Finger: Es kann derselbe Pfeil sein oder ein zweiter, darum zählen und melden
  else if(src==='tap'&&akt&&q&&!abpr&&lab(q)===kamL&&Date.now()-kamT<2500)setTimeout(()=>zwei(lab(q)),60);
  // Kein Bild davon, aber merken, wann es war: Läuft die Kamera wieder, sieht sie genau diesen Pfeil
  if(weg&&g.turn.length===n+1&&!q.hb){Tz.set(q.hb=uid(),wann);saveG();return r}
  if(!akt||g.turn.length!==n+1||q.hb)return r;
  if(abpr){Tz.set(q.hb=vonFern||uid(),wann);saveG();return r}   // steckt nicht, braucht kein Bild
  if(src==='key'&&n)return r;   // eine Summe ist eine Eingabe: ein Bild für die ganze Aufnahme
  const id=q.hb=vonFern||uid();
  Tz.set(id,wann);if(Tz.size>40)Tz.delete(Tz.keys().next().value);
  if(src==='tap'){merk(id,lab(q));if(!vonFern)schick(id,{l:lab(q),mit:g.turn.slice(0,n).map(lab)});if(wahl){ende();if(!ausKnopf)sag(q)}}
  else{merk(id,null);queueMicrotask(()=>{if(G===g&&g.turn[0]?.hb===id)schick(id,{sum:g.turn.reduce((t,x)=>t+x.n*x.m,0)})})}
  ruft=0;saveG();return r};
function abgleich(){if(DEV||!G||tauscht)return;const k=Leer.key();for(const[id,a]of aktiv)if(a.k===k){const q=G.turn.find(q=>q.hb===id);
    if(!q){aktiv.delete(id);schick(id,{weg:1});Kd.get(id)?.(null)}else if(a.l!==null&&a.l!==lab(q)){a.l=lab(q);schick(id,{l:a.l});Kd.get(id)?.(a.l)}}}
/* ---------- Die Kamera liest einen Pfeil: ist er schon eingetragen? ----------
   Verglichen werden Zeiten, nicht Orte allein: z.p ist der letzte ruhige Blick davor (js/camlog.js), z.on die erste Bewegung danach. Tz merkt, wann von Hand eingetragen wurde.
   Steckte beim Eintragen schon alles, was die Kamera kannte, oder begann die Bewegung erst danach, ist es ein neuer Pfeil, auch im selben Feld.
   Nur wenn es bloß einen Wurf gab und er dicht beim eingetragenen Feld gelesen wird, ist es derselbe. Im Zweifel wird gezählt und kurz gemeldet, nie still geschluckt */
// z.weg: Von da bis da sah die Kamera nichts und hat seitdem noch nicht in Ruhe hingeschaut. Wer in dieser Zeit eingetragen hat, meint den Pfeil, der jetzt steckt. z.dick: so viel Neues auf einmal, dass zwei dicht beisammen stecken können
const Tz=new Map,blind=(z,t)=>!!z.weg&&t>=z.weg[0]&&t<=z.weg[1],flug=(z,t)=>blind(z,t)||!(z.p>=t)&&!(z.on!=null&&z.on>t);
Cam.dupe=function(h,z){this.turnSync();const tap=G.turn.filter(d=>d.src==='tap'&&!d.cc),mitX=tap.filter(d=>d.x!=null);if(!tap.length){selbst(h,z);return false}z=z||{p:0,on:null,of:[],r:null};
  const weit=d=>d.x==null?1e9:d.n===h.n&&d.m===h.m?0:h.x==null?1e9:Math.hypot(d.x-h.x,d.y-h.y);
  const da=tap.filter(d=>Tz.has(d.hb)&&flug(z,Tz.get(d.hb))),b=da.filter(d=>weit(d)<30).sort((a,b)=>weit(a)-weit(b))[0];
  // Bewegungen ohne Meldung, zu denen kein eingetragener Pfeil gehört: jeder andere, der im Feld steckt und danach eingetragen wurde, erklärt eine davon
  const rest=b=>{const of=[...z.of].sort((a,b)=>a-b),T=mitX.filter(d=>d!==b&&d.m>0&&Tz.has(d.hb)).map(d=>Tz.get(d.hb)).sort((a,b)=>a-b);for(const t of T.slice(0,Math.max(0,T.length-this.blindN)))if(of[0]<=t)of.shift();return of.length};
  const eins=b=>{b.cc=1;saveG();doppelt(b);return true};
  // Genau hier steckte schon vor der Bewegung etwas, und kein anderer gezählter Pfeil erklärt es: Dann ist der eingetragene wohl der alte, und dieser kam dazu
  const alt=z.vor&&!G.turn.some(d=>d!==b&&d.m>0&&d.x!=null&&h.x!=null&&Math.hypot(d.x-h.x,d.y-h.y)<45);
  if(b&&(z.on!=null||blind(z,Tz.get(b.hb)))&&!z.dick&&mitX.length>this.blindN&&!rest(b)&&!alt)return eins(b);
  // Erst später gelesen: Seit dem Eintragen hat sich gar nichts geregt, und er steckte schon genau so auf dem Bild vom Eintragen. Das kann nur derselbe sein
  const s=z.wie&&z.r!=null&&z.on==null&&tap.find(d=>d.hb===z.wie&&weit(d)<30);if(s&&z.r<Tz.get(s.hb)&&rest(s)<2)return eins(s);
  // Eingetragen, während noch etwas in Bewegung war, oder dicht bei einem eingetragenen: zählen und immer melden
  const nah=da.length||tap.some(d=>weit(d)<30);if(nah){const l=lab(h),n=G.turn.length;setTimeout(()=>{const zw=tap.find(d=>lab(d)===l),q=G?.turn[G.turn.length-1];if(zw&&G?.turn.length>n&&q.src==='cam'&&q.rec!=null)frag={rec:q.rec,hid:zw.hb,k:Leer.key(),t:Date.now()};
    if(G?.turn.length>n||judge().done)zw?zwei(l):toast(`${l} kam von der Kamera dazu. Zu viel? Dann Rückgängig.`,5000)},60)}
  selbst(h,z,nah);return false};
// Die Kamera meldet genau den Wurf, für den gerade jemand den Knopf gedrückt hat: nicht noch einmal eintragen lassen
function selbst(h,z,still){if(!auf||!wahl&&!offen()||!z||!flug(z,auf)||z.on==null||z.of.length)return;ende();if(offen())closeModal();if(!still)setTimeout(()=>toast(`Die Kamera hat ${lab(h)} gerade selbst gezählt.`,4000),80)}
// Derselbe Pfeil: Das Bild der Kamera bekommt das eingetragene Feld
// Wird der Pfeil später geändert oder zurückgenommen, geht auch das wieder mit (Kd: am Kamera-Handy)
let zul=null;const Kd=new Map;function doppelt(q){zul=q;if(Cam.stream)CamLog.gleicher(lab(q),q.hb)}
function gelesen(f,read){if(!zul)return;f(lab(zul));Kd.set(zul.hb,l=>f(l??read));zul=null}
// Am Kamera-Handy eingetragen
function vomKameraHandy(e){const id=/^\w{4,40}$/.test(e.id||'')?e.id:null,ok=Number.isInteger(e.n)&&Number.isInteger(e.m)&&(e.m===0||e.m>0&&e.m<4&&(e.n>0&&e.n<21||e.n===25&&e.m<3));
  const g=G?G.t0+'|'+G.leg+'|'+G.log.length:'';if(!id||!ok||!human()||fremd()||ew()||e.g!==g||judge().done){if(id)CamLink.handSchick(id,{weg:1,ok:0});return}
  const s=sel;sel=null;vonFern=id;tippT=Number.isFinite(e.z)?e.z:Date.now();abpr=!!e.prall;const xy=Number.isFinite(e.x)&&Number.isFinite(e.y);
  try{throwDart({n:e.m?e.n:0,m:e.m,...(xy?{x:e.x,y:e.y,...(e.f?{f:1}:{})}:{})},'tap')}finally{vonFern=null;abpr=false;tippT=0}
  CamLink.handSchick(id,e.prall?{weg:1,ok:1}:{l:lab({n:e.m?e.n:0,m:e.m}),g,ok:1});
  if(s!==null&&G?.turn[s]){sel=s;updPlay()}}

// „Zweimal gezählt?“ gefragt und der Spieler nimmt genau diesen Pfeil zurück: Dann war es derselbe, und die Aufnahme bekommt die Art „doppelt“ (js/camlog.js). Am Spiel ändert das nichts
let frag=null;
function zweimal(){const f=frag;if(DEV||!f||!G||tauscht||Leer.key()!==f.k)return;if(Date.now()-f.t>180000){frag=null;return}
  if(G.turn.some(q=>q.rec===f.rec))return;frag=null;if(!G.turn.some(q=>q.hb===f.hid))return;
  const o={id:uid(),nur:1,alter:0,l:[],hand:[],kein:[f.rec],dop:[[f.rec,null,f.hid]]};try{Cam.stream?CamLog.geprueft(o):CamLink.geprueft(o)}catch(e){console.warn(e)}}
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);abgleich();zweimal();knopf();return r};
const _go=go;go=function(){ende();return _go.apply(this,arguments)};
addEventListener('resize',()=>requestAnimationFrame(knopf));addEventListener('scroll',()=>wahl&&lege(),true);
addEventListener('keydown',e=>{if(wahl&&e.key==='Escape'){e.stopPropagation();ende()}},true);
setInterval(()=>{husch();knopf()},400);
window.Fehlt={darf,knopf,zeig,vomKameraHandy,selbst,frage:zeig,ende,
  // Nachgetragen für eine Aufnahme, die schon gebucht ist (k): Das Bild von damals kommt trotzdem mit
  bild:(id,d,k,mit)=>{if(!kamera())return;const o={l:lab(d),mit};aktiv.set(id,{k,l:o.l});if(Cam.stream)setTimeout(()=>CamLog.hand(id,{...o,g:k,alter:0}),40);else CamLink.handSchick(id,{...o,g:k.split('|').slice(0,3).join('|')})},
  antwort,sucht:()=>wahl||offen()||!!window.Feldwahl?.eben(),get wahl(){return wahl},gelesen};
})();
