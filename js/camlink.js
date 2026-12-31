/* 180's – Kamera-Handy koppeln: Ein zweites Handy steht als reine Kamera vor der Scheibe, das Spielgerät zeigt das Spiel.
   Gekoppelt wird über QR-Code oder Link. Verbindung, Verschlüsselung und Wiederfinden nach dem Neuladen: js/leitung.js.
   Kamera-Handy: Einrichtung wie gewohnt in der Ansicht 'camera', danach ruhiger Vollbild-Modus 'camlink' mit Sperre.
   Spielgerät: speist die Pfeile über dieselbe Stelle ein wie die eigene Kamera (Doppelzählungs-Schutz, Korrektur, Ziehen = Weiter).
   Zuverlässigkeit: jedes Ereignis trägt Kamera-Kennung (cid) und laufende Nummer (seq); das Spielgerät verarbeitet streng der Reihe
   nach, bestätigt kumulativ (ack) und merkt sich die letzte Nummer, das Kamera-Handy sendet Unbestätigtes erneut. */
(()=>{
const RESEND=1500,HB=3000,IMG=4000,STALE=15*60*1000;
const rid=()=>Math.random().toString(36).slice(2,10);
const ss={get(k){try{return JSON.parse(sessionStorage.getItem('180.'+k))}catch{return null}},set(k,v){try{sessionStorage.setItem('180.'+k,JSON.stringify(v))}catch{}}};
const svg=(d,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',share:'<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
  redo:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>',board:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>'};
const ico=(k,s)=>(window.ICON&&window.ICON(k,s))||svg(IC[k],s);

/* ---------- gemeinsame Zustände ---------- */
const DEV=Leitung.zahl.length===6;
const LBL={ready:'Kamera bereit',move:'Bild unruhig',pull:'Pfeile ziehen',voll:'Pfeile ziehen',blocked:'Sicht verdeckt',init:'Kamera sucht',shift:'Kamera verrutscht',setup:'Wird eingerichtet',off:'Kamera aus',lost:'Kamera verloren'};
const SHORT={ready:'bereit',move:'unruhig',pull:'ziehen',voll:'ziehen',blocked:'verdeckt',init:'erkennt',shift:'verrutscht'};
const neueFassung=()=>typeof updWait!=='undefined'&&!!updWait;
const CL=window.CamLink={dev:DEV,hold:()=>DEV||!!(M.room&&M.peer),bleib:()=>DEV&&!!(Cam.stream||D.gate==='play'),   // bleib: Eine neue Fassung wartet, solange dieses Handy filmt
  versatz:()=>DEV?D.sh:null};

/* ======================================================================
   SPIELGERÄT
   ====================================================================== */
const M={ids:[],room:null,link:null,peer:false,conn:'off',st:null,img:null,cid:null,last:0,buf:{},gate:null,hbT:0};
const saveM=()=>store.set('camlink',M.room?{room:M.room,cid:M.cid,last:M.last,ids:M.ids}:null);
/* room: Es gibt eine Kopplung oder einen offenen Link. Was dazugehört, liegt in js/leitung.js */
// Bis wohin die Pfeile angekommen sind, steht im Speicher. Ein anderer Tab kann inzwischen weiter sein. ids: die letzten Meldungen, keine zählt zweimal
function merk(){const s=store.get('camlink',null);if(s?.room!==true)return;M.cid=s.cid;M.last=s.last||0;M.ids=Array.isArray(s.ids)?s.ids:[];M.buf={}}
function leitung(){if(M.link)return;M.link=Leitung.haupt({msg:mainMsg,da:v=>{const war=M.peer;M.peer=v;if(v&&!war)hb(true);mainUi()},status:s=>{M.conn=s;mainUi()},
    // Ein neu gekoppeltes Kamera-Handy zählt seine Pfeile von vorn
    neu:()=>{M.altWeg?.();M.altWeg=null;M.room=true;M.peer=false;M.neuQR=M.alteApp=false;M.cid=null;M.last=0;M.ids=[];M.buf={};M.fix=M.fixJa=M.hand=M.gp=null;M.st=null;M.uhr=null;saveM();zeichneQR()},
    voll:()=>{if(!M.vollT){M.vollT=true;toast('Der Speicher ist voll. Die Kopplung hält nur, bis du die App schließt.',7000)}},tab:v=>{M.tab=!v;if(v)merk();mainUi()},altDa:v=>{if(v!==!!M.alteApp){M.alteApp=v;mainUi()}}})}
function mainOpen(){
  leitung();M.room=true;M.auf=Date.now();merk();saveM();
  // Eigene Kamera am Spielgerät abschalten, sonst zählen beide
  if(Cam.stream){Cam.stop();toast('Die Kamera dieses Handys ist aus. Jetzt zählt das Kamera-Handy.')}
  mainUi()}
function mainClose(){M.room=null;M.peer=false;M.link?.trennen();M.st=null;M.img=null;M.cid=null;M.last=0;M.ids=[];M.buf={};M.fix=M.fixJa=null;M.neuQR=M.alteApp=false;saveM();mainUi()}
// Das Kamera-Handy filmt noch mit der vorigen Fassung: einmal sagen, aber nie mitten im Spiel
function neuGut(p){if(!p.up)M.upGesagt=false;else if(!M.upGesagt&&gateNow()!=='play'){M.upGesagt=true;toast('Am Kamera-Handy ist eine neue Fassung da. Bitte dort neu laden.',7000)}}
// Darf die Kamera gerade zählen? Wie bei der eigenen Kamera: nur während ein Mensch am Zug ist
const gateNow=()=>window.Einwerfen?.on()?'play':!G||G.over!==null?'idle':human()?'play':'bot';
// Aufnahme, wie sie im Spiel zählt: Das Kamera-Handy zeigt genau das an, auch nach Änderungen. g: welche Aufnahme, l: ihre Pfeile
function tuNow(){try{return G&&G.over===null&&human()?{g:G.t0+'|'+G.leg+'|'+G.log.length,l:G.turn.map(d=>lab(d)),...(judge().done?{f:1}:{})}:null}catch{return null}}
// Von Hand eingetragene Pfeile: Das Kamera-Handy hält dazu das Bild fest. Wird mit jedem Lebenszeichen wiederholt, bis es bestätigt ist, höchstens zwei Minuten
let handNr=0;function handSchick(id,e){if(!M.room)return;(M.hand=M.hand||{})[id]={...e,r:++handNr,t:Date.now()};hb(true)}
const handL=()=>{const l=[];for(const[id,e]of Object.entries(M.hand)){const alter=Date.now()-e.t;if(alter>120000)delete M.hand[id];else{const{t,...q}=e;l.push({id,...q,alter})}}return l};
// KI trainieren: bestätigte Aufnahme. Die Bilder liegen am Kamera-Handy, dort heißen die Pfeile nach der Nummer ihrer Meldung. Wird wiederholt, bis es bestätigt ist
function geprueft(o){if(!M.room)return;const ev=l=>l.map(r=>recOf.get(r)).filter(e=>e?.cid===M.cid).map(e=>e.seq);(M.gp=M.gp||{})[o.id]={...o,cid:M.cid,l:ev(o.l),kein:ev(o.kein),dop:(o.dop||[]).map(([a,b,h])=>[ev([a])[0],ev([b])[0]??null,h]).filter(p=>p[0]!=null),t:Date.now()};hb(true)}
const gpL=()=>{const l=[];for(const[id,e]of Object.entries(M.gp)){const w=Date.now()-e.t;if(w>120000)delete M.gp[id];else{const{t,...q}=e;l.push({...q,alter:e.alter+w})}}return l};
function hb(force){if(!M.room||!M.link)return;const g=gateNow(),want=!!($('clModal')||view==='camera'),tu=tuNow(),tk=(tu?tu.g+tu.l.join()+(tu.f||''):'')+(window.KiTraining?.on()?'|kt'+KiTraining.dunkel():'');
  if(!force&&g===M.gate&&tk===M.tk&&Date.now()-M.hbT<HB)return;M.gate=g;M.tk=tk;M.hbT=Date.now();
  M.link.send({k:'hb',gate:g,tu,sh:window.CamLearn?.s||[0,0],ew:!!window.Einwerfen?.on(),...(window.KiTraining?.on()?{kt:KiTraining.dunkel()?2:1}:{}),img:want,ack:M.cid?{cid:M.cid,seq:M.last}:null,u:M.ids[M.ids.length-1]||null,...(M.fix&&Object.keys(M.fix).length?{fix:{cid:M.cid,l:M.fix,ja:M.fixJa}}:{}),...(M.hand&&Object.keys(M.hand).length?{hand:handL()}:{}),...(M.gp&&Object.keys(M.gp).length?{gp:gpL()}:{}),dienst:window.Dienst?.key()||null,sa:window.Sammel?.key()||null,sv:window.Sammel?.vor()||null,sw:window.Sammel?.wort()||0,soll:window.CamLog?.hin()||[]})}
// Was vom anderen Gerät kommt: nur echte Bilder und echte Felder annehmen
const bildOk=d=>typeof d==='string'&&d.length<3e6&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d);
const feldOk=(n,m)=>Number.isInteger(n)&&Number.isInteger(m)&&(m===0||m>=1&&m<=3&&(n>=1&&n<=20||n===25&&m<3));
// Uhr des Kamera-Handys: der kleinste Abstand der letzten Nachrichten ist der mit der kürzesten Laufzeit. So lässt sich vergleichen, was zuerst war, der Einschlag oder der Tipp
function uhr(jz){if(!Number.isFinite(jz))return;(M.uhr=M.uhr||[]).push(Date.now()-jz);if(M.uhr.length>20)M.uhr.shift()}
const hier=t=>Number.isFinite(t)&&M.uhr?.length?t+Math.min(...M.uhr):null;
const zeit=z=>{if(!z||typeof z!=='object')return null;const p=hier(z.p),on=hier(z.on);return p==null?null:{p,on,of:(Array.isArray(z.of)?z.of:[]).slice(0,9),r:hier(z.r),dick:!!z.dick,weg:Array.isArray(z.weg)&&hier(z.weg[1])!=null?[hier(z.weg[0]),hier(z.weg[1])]:null,vor:!!z.vor,wie:typeof z.wie==='string'?z.wie:null}};
// Leere Scheibe von hier aus übernehmen: Das Kamera-Handy sagt, was daraus wurde
const UEB={ok:'Leere Scheibe übernommen.',wartet:'Das Kamera-Handy wartet kurz, bis das Bild ruhig ist.',pfeile:'Es stecken noch Pfeile. Zieh sie, dann übernimmt das Kamera-Handy von selbst.',unruhig:'Nicht übernommen, das Bild wird nicht ruhig. Stell das Kamera-Handy fest hin.',
  schief:'Nicht übernommen. Das Netz liegt am Kamera-Handy noch falsch.',sucht:'Das Kamera-Handy sucht die Scheibe noch. Versuch es gleich noch einmal.',start:'Starte zuerst am Kamera-Handy die Kamera.',aus:'Die Kamera ist ausgefallen. Tippe auf „Kamera neu starten“.',ab:'Nicht übernommen. Schau kurz am Kamera-Handy nach.'};
// Hat das Kamera-Handy „wartet“ gesagt und dann nichts mehr, ist die Verbindung weg oder dort klemmt etwas: nach 12 Sekunden sagen, wo man nachsieht.
// Eine ältere Fassung am Kamera-Handy antwortet gar nicht. Dann entscheidet, ob es danach eingerichtet ist
function uebHor(u,ms){clearTimeout(u.t);u.t=setTimeout(()=>{if(M.ueb!==u||u.s&&u.s!=='wartet')return;if(!u.s&&M.peer&&M.st?.armed)return;toast(u.s?'Das Kamera-Handy antwortet nicht mehr. Schau dort nach, ob es übernommen hat.':'Keine Antwort vom Kamera-Handy. Tippe dort auf „Leere Scheibe übernehmen“.',6000)},ms)}
// Die Kamera sieht noch Pfeile, vielleicht irrt sie sich. „Wirklich leer“ sagt nur dieser eigene Knopf, nie ein zweiter Tipp auf „Leere Scheibe übernehmen“
const leerKnopf=()=>!!M.peer&&(M.ueb?.s==='pfeile'||M.st?.w==='voll');
function mainMsg(p){
  if(!p||typeof p!=='object')return;
  if(p.k==='gg')return window.Gegner?.vomKam?.(p);   // Scheibe live zeigen (js/gegner.js)
  if(p.k==='st'||p.k==='ev'){M.stT=Date.now();uhr(p.jz);if(p.k==='st')M.ruf=true}
  if(p.k==='ev'){M.peer=true;
    if(p.cid!==M.cid){M.cid=p.cid;M.last=p.ab|0;M.buf={};M.fix=M.fixJa=null;M.uhr=null;uhr(p.jz)}
    if(p.seq<=M.last){M.link.send({k:'ack',cid:M.cid,seq:M.last});return}
    M.buf[p.seq]=p;
    while(M.buf[M.last+1]){const{e,u}=M.buf[M.last+1];delete M.buf[M.last+1];M.last++;const schon=u&&M.ids.includes(u);if(u&&!schon)M.ids=[...M.ids,u].slice(-80);saveM();if(!schon)apply(e,M.last);hb(false)}
    for(const k in M.buf)if(+k<=M.last)delete M.buf[k];
    M.link.send({k:'ack',cid:M.cid,seq:M.last});mainUi();return}
  if(p.k==='st'){if(p.akku!=null)p.akku=Math.max(0,Math.min(100,Math.round(+p.akku)||0));if(p.w==='voll'&&M.st?.w!=='voll'&&!M.voll){M.voll=true;toast('Es stecken noch Pfeile. Zieh sie, dann geht es los.',5000)}if(p.w==='ready')M.voll=false;if(M.ueb?.s==='pfeile'&&(p.w==='ready'||p.armed&&M.st&&!M.st.armed))M.ueb=null;M.st=p;neuGut(p);Frei.pruef(p.w,null,!!p.frage);if(p.cid&&p.cid!==M.cid&&p.seq===(p.ab|0)){M.cid=p.cid;M.last=p.seq;M.buf={};M.fix=M.fixJa=null;saveM()}
    if(M.cid===p.cid&&p.seq>M.last&&!M.buf[M.last+1])M.link.send({k:'ack',cid:M.cid,seq:M.last});mainUi();return}
  if(p.k==='ueb'){if(p.r===M.ueb?.r&&Object.hasOwn(UEB,p.s)){if(p.s==='wartet')uebHor(M.ueb,12000);if(M.ueb.s!==p.s){M.ueb.s=p.s;toast(UEB[p.s],p.s==='ok'?3000:6000);mainUi()}}return}
  if(p.k==='brett'){window.Nah?.neu(p);return}
  if(p.k==='img'){if(!bildOk(p.d))return;M.img=p.d;const im=$('clImg');if(im){im.src=p.d;im.hidden=false}return}
  if(p.k==='fixok'){if(p.cid===M.cid&&M.fix)for(const[k,l]of Object.entries(p.l||{}))if(M.fix[k]===l){delete M.fix[k];delete M.fixJa?.[k]};return}
  if(p.k==='gpok'){for(const id of p.l||[])if(M.gp)delete M.gp[id];return}
  if(p.k==='handok'){for(const[id,r]of p.l||[])if(M.hand?.[id]?.r===r)delete M.hand[id];return}
  if(p.k==='steckt'||p.k==='verworfen'){if(human())document.dispatchEvent(new Event('pfeil-'+p.k));return}
  if(p.k==='hello'){hb(true);return}
  if(p.k==='los'){mainClose();toast('Das Kamera-Handy hat die Kopplung beendet.',5000)}}
// Änderungen am Spielgerät gehen zurück ans Kamera-Handy: dort liegen die Bilder für die Kamera-Datei. Wird mit jedem Lebenszeichen wiederholt, bis es bestätigt ist
const recOf=new Map();let blindEv=null;
// ja: die Lesung wurde bestätigt, undefined: unbekannt, weil die Aufnahme fehlt. Damit lernt das Kamera-Handy, wann es nachfragen soll
function fixBack(ev,l,ja){if(!M.room||!ev||ev.cid!==M.cid)return;(M.fix=M.fix||{})[ev.seq]=l;M.fixJa=M.fixJa||{};if(ja==null)delete M.fixJa[ev.seq];else M.fixJa[ev.seq]=!!ja;hb(true)}
const _rm=recMark;recMark=function(id,w){_rm.apply(this,arguments);if(id!=null){const r=REC.find(r=>r.id===id);fixBack(recOf.get(id),lab(w),r&&r.status==='bestaetigt')}};
// id: Nummer des Pfeils beim Üben und Einwerfen (js/kitraining.js, js/einwerfen.js). So trifft ein zweites Feld denselben, und l null nimmt es wieder weg
const blindOf=new Map;function blindDa(id){if(!blindEv)return;blindOf.set(id,blindEv);if(blindOf.size>40)blindOf.delete(blindOf.keys().next().value)}
function fixBlind(l,id){const b=id&&blindOf.get(id);if(b){if(blindEv===b)blindEv=null;return fixBack(b,l||'',l?false:null)}if(l==null)return;if(id)blindDa(id);
  if(blindEv&&Date.now()-blindEv.t<180000){fixBack(blindEv,l,false);blindEv=null}}
const _td=throwDart;throwDart=function(d,src){if(src==='tap'&&sel===null&&d&&!DEV)fixBlind(lab(d));return _td.apply(this,arguments)};
// Pfeile genau dort einspeisen, wo auch die eigene Kamera sie abliefert (vgl. Cam.arm)
function apply(e,seq){
  if(e.at&&Date.now()-e.at>STALE)return;
  if(e.t==='tipp')return window.Fehlt?.vomKameraHandy({...e,z:hier(e.z)});
  if(e.t==='prall'){blindEv=null;return Prall.zeig()}   // „Zählt 0“ gehört zum Abpraller, nicht zu einem früheren Pfeil, den die Kamera nicht lesen konnte
  const ew=window.Einwerfen?.on();
  if(e.t==='blind')blindEv={cid:M.cid,seq,t:Date.now()};else blindEv=null;
  if(ew&&e.t==='blind')return ew.blind();if(ew&&e.t==='pull')return e.i?.bild?undefined:ew.pull();
  if(e.t==='dart'){if(!ew&&!human())return;const xy=Number.isFinite(e.x)&&Number.isFinite(e.y),[sx,sy]=!e.ki&&window.CamLearn?.s||[0,0],h=xy?hitAt(e.x+sx,e.y+sy):{n:e.n,m:e.m};if(!feldOk(h.n,h.m))return;
    if(!ew&&Cam.dupe(h,zeit(e.zt))){window.Fehlt?.gelesen(l=>fixBack({cid:M.cid,seq},l),lab(h));return}const rec=recShot(e,h),d={...h,rec,conf:e.conf,edge:xy?edgeDist(e.x+sx,e.y+sy):undefined};
    if(rec!=null){recOf.set(rec,{cid:M.cid,seq});if(recOf.size>60)recOf.delete(recOf.keys().next().value)}
    if(ew)ew.dart({...d,plen:e.plen});else camDart(d,e.erst,e.lg);return}
  if(e.t==='blind'){if(human()){Cam.turnSync();Cam.blindN++}return}
  if(e.t==='hand')return ew?undefined:Leer.hand();
  if(e.t==='pull'){if(window.KiTraining?.rest())return;const i=e.i&&typeof e.i==='object'?{n:+e.i.n||0,hand:+e.i.hand||0,rest:!!e.i.rest,bild:!!e.i.bild}:undefined;if(G&&view==='game'&&G.over===null&&!i?.bild)sfx('frei');if(!human()||!G.turn.length&&!i)return;Cam.gezogen(i)}}
// Kamera steht: das Spielgerät sagt es deutlich und führt direkt zum Spiel
const ready4=()=>!!(M.peer&&M.st&&M.st.armed&&!M.st.lost);let was4=false;
const remoteOn=()=>!!(M.room&&M.peer&&M.st&&M.st.armed);
function stText(){if(!M.room)return'';if(M.tab)return'180\'s ist in einem anderen Tab offen';if(M.alteApp&&!M.peer)return'Bitte beide Geräte neu laden';if(M.conn!=='on')return'Keine Verbindung zum Server, versuche es weiter';if(!M.peer)return'Wartet auf das Kamera-Handy';
  const s=M.st;if(!s)return'Verbunden';if(s.lost)return LBL.lost;if(!s.armed)return'Verbunden, Einrichtung läuft';return LBL[s.w==='init'&&gateNow()!=='play'?'ready':s.w]||'Verbunden'}
function stCls(){if(!M.room||!M.peer)return'off';const s=M.st;if(!s||s.lost||!s.armed)return'wait';return s.w==='ready'||s.w==='init'&&gateNow()!=='play'?'on':'wait'}
function mainUi(){
  drawPill();
  const st=$('clStat');if(st){st.textContent=stText();st.dataset.s=stCls()}
  const r4=ready4(),go4=$('clGo');$('clModal')?.classList.toggle('steht',r4);if(go4){go4.textContent=r4?'Los geht es':'Fertig';go4.classList.toggle('btn-acc',r4)}
  if(r4!==was4){was4=r4;if(r4&&!go4)toast('Kamera bereit. Du kannst spielen.')}
  const c=$('clCard');if(c)c.outerHTML=cardHtml();
  if(M.room&&$('clModal')){const q=braucht();if(q!==!$('clQr').hidden)zeichneQR();const al=$('clAlt');al.hidden=!(M.alteApp&&!M.peer)}
  const b=$('clRemote');if(b)b.hidden=!M.peer;const le=$('clLeer');if(le)le.hidden=!leerKnopf();const so=$('clSolo');if(so)so.hidden=M.peer;
  const im=$('clImg');if(im&&M.img&&im.getAttribute('src')!==M.img){im.src=M.img;im.hidden=false}
  if(view==='game')updPlay()}
function cardHtml(){return`<section class="card cl-card" id="clCard"><div class="row" style="gap:12px;align-items:center"><span class="cl-ic">${ico('phone',24)}</span><div class="grow"><h3>Zweites Handy als Kamera</h3>
  <small class="soft">${M.room?`<span class="cl-st" data-s="${stCls()}">${esc(stText())}</span>`:'Ein Handy filmt die Scheibe, hier siehst du das Spiel. So musst du nie zur Kamera laufen.'}</small></div>
  <button class="btn-sm${M.room?'':' btn-acc'}" data-act="clPair">${M.room?'Öffnen':'Koppeln'}</button></div></section>`}
// Einen Code braucht es nur, solange kein Kamera-Handy verbunden ist oder ein anderes gekoppelt werden soll
const braucht=()=>!M.peer||!!M.neuQR;let qrW='';
function zeichneQR(){const e=$('clQr');if(!e||!M.room)return;const da=braucht();e.hidden=!da;$('clModal').classList.toggle('neu',!!M.neuQR);if(!da){M.link.schau(false);qrW='';return}
  const link=M.link.link();if(link!==qrW||!e.querySelector('.qr svg')){qrW=link;try{const r=qrcode(0,'M');r.addData(link);r.make();e.querySelector('.qr').innerHTML=r.createSvgTag({cellSize:6,margin:2,scalable:true})}catch(x){console.warn('qr')}}M.link.schau(true)}
// Solange das Fenster offen ist, steht dort immer ein Code, der noch mindestens zwei Minuten gilt
setInterval(()=>{if(DEV||!M.link)return;if($('clModal'))zeichneQR();else if(qrW){qrW='';M.neuQR=false;M.link.schau(false)}
  // Der Link ist abgelaufen und niemand hat sich gemeldet: Dann ist auch nichts gekoppelt
  if(M.room&&!M.link.offen&&M.link.fuehrt&&!$('clModal')){M.room=null;saveM();mainUi()}},1000);
function pairModal(){
  if(!M.room)mainOpen();else M.link.hol();
  openModal(`<div id="clModal" class="cl-pair${ready4()?' steht':''}"><h2>Zweites Handy als Kamera</h2>
    <p class="cl-ok">Die Kamera ist verbunden. Weiter geht es hier, an diesem Gerät.</p>
    <div id="clQr" hidden><p class="cl-wechsel">Deine Kamera läuft weiter, bis ein anderes Handy diesen Code scannt. Dann zählt das neue Handy, und das bisherige ist getrennt.</p><p class="soft">Scanne den Code mit dem Handy vor der Scheibe oder schick ihm den Link. Dort richtest du ein, hier spielst du.</p>
      <div class="qr" role="img" aria-label="QR-Code zum Koppeln"></div><p class="soft cl-gilt">Der Code gilt zehn Minuten und für ein Handy. Danach kommt von selbst ein neuer.</p>
      <div class="row cl-teil" style="gap:8px"><button class="btn-acc grow" data-act="clShare">${ico('share',18)} Link teilen</button><button class="grow" data-act="clCopy">Link kopieren</button></div></div>
    <p id="clAlt" class="cl-alt" role="alert" hidden><b>Bitte beide Geräte neu laden</b>Das Kamera-Handy hat noch eine alte Fassung der App. Scanne danach den Code noch einmal.</p>
    <div class="cl-live"><img id="clImg" alt="Standbild der Kamera" ${M.img?`src="${M.img}"`:'hidden'}><div class="grow"><span class="label">Status</span><b id="clStat" class="cl-st" data-s="${stCls()}" role="status">${esc(stText())}</b></div></div>
    <div class="col" id="clRemote" style="gap:8px" ${M.peer?'':'hidden'}><span class="label">Kamera-Handy fernsteuern</span>
      <div class="row" style="gap:8px"><button class="grow btn-sm" data-act="clCmd" data-c="rearm">Leere Scheibe übernehmen</button><button class="grow btn-sm" data-act="clCmd" data-c="restart">Kamera neu starten</button></div>
      <button class="btn-sm" id="clLeer" data-act="clCmd" data-c="leer" data-ja="1" ${leerKnopf()?'':'hidden'}>Scheibe ist wirklich leer</button>
      <button class="btn-sm" data-act="clNeu">Neuen Code zeigen</button></div>
    <button id="clSolo" data-act="clSolo" ${M.peer?'hidden':''}>Nur dieses Gerät nutzen</button>
    <div class="row mo-fuss" style="gap:8px"><button class="btn-ghost grow" data-act="clEnd">Trennen</button><button class="grow${ready4()?' btn-acc':''}" id="clGo" data-act="clGo">${ready4()?'Los geht es':'Fertig'}</button></div></div>`);
  zeichneQR();mainUi();hb(true)}
async function share(){const link=M.link.link();
  if(navigator.share){try{await navigator.share({title:"180's Kamera",text:"Öffne den Link auf dem Handy vor der Scheibe. Er gilt zehn Minuten.",url:link});return}catch(e){if(e&&e.name==='AbortError')return}}
  copy()}
async function copy(){const link=M.link.link();try{await navigator.clipboard.writeText(link);toast('Link kopiert. Schick ihn an das Kamera-Handy.');return}catch{}
  const t=document.createElement('textarea');t.value=link;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();toast(ok?'Link kopiert.':'Kopieren geht hier nicht. Scanne den Code mit dem Kamera-Handy.',5000)}

/* ======================================================================
   KAMERA-HANDY
   ====================================================================== */
const D={ab:0,lage:'',link:null,cid:null,seq:0,acked:0,out:[],gate:'idle',wantImg:false,imgT:0,main:false,conn:'off',w:null,wst:'init',darts:[],locked:true,lockT:0,stT:0,sent:'',fixed:{}};
function devSave(){ss.set('camlink.dev',{cid:D.cid,seq:D.seq,ab:D.ab,acked:D.acked,out:D.out.slice(-60),...(D.lage==='tab'?{tab:1}:{})})}
// Ein anderer Tab hat inzwischen gezählt: neue Kennung, die Nummern laufen weiter. ab sagt dem Spielgerät, wo sie anfängt. Offenes geht noch einmal hin, doppelt zählt nichts
function neueZahl(){D.cid=rid();D.ab=D.acked=D.out.length?D.out[0].seq-1:D.seq;D.fixed={};devSave()}
const rueck=n=>{if(n>D.seq||n<D.acked){neueZahl();resend(true);status(true);return true}return false};
function devInit(){
  const s=ss.get('camlink.dev');if(s?.cid){D.cid=s.cid;D.seq=s.seq||0;D.ab=s.ab|0;D.acked=s.acked||0;D.out=s.out||[];if(s.tab)neueZahl()}else{D.cid=rid();devSave()}
  document.body.classList.add('cl-dev');
  D.link=Leitung.kamera(Leitung.nimmLink(),{msg:devMsg,da:v=>{const war=D.main;D.main=v;if(v&&!war){D.hbT=Date.now();D.link.send({k:'hello'});resend(true);status(true)}devUi()},status:s=>{D.conn=s;devUi()},
    // Neu gekoppelt: Was für das vorige Spielgerät noch offen war, geht das neue nichts an
    neu:()=>{window.Gegner?.amKam?.({a:'an',frei:false});D.main=false;D.cid=rid();D.seq=D.ab=D.acked=0;D.out=[];D.fixed={};D.handR=null;D.gpR=null;devSave()},
    tab:(v,war)=>{if(!v){window.Gegner?.amKam?.({a:'an',frei:false});if(Cam.stream){Cam.lostStream();if(view==='camera')go('camlink')}return}if(war||D.lage==='tab'){D.lage='';neueZahl();wieder()}},
    lage:l=>{const seite=x=>x==='ohne'||x==='getrennt';if(l==='getrennt')getrennt();const neu=seite(l)!==seite(D.lage);D.lage=l;if(l==='tab')devSave();if(neu&&view==='camlink')go('camlink');else devUi()},
    voll:()=>{if(!D.vollT){D.vollT=true;toastDev('Der Speicher ist voll. Die Kopplung hält nur, bis du die App schließt.')}}});
  D.lage=D.link.lage;
  setInterval(()=>{resend(false);status(false);img()},500);
  go('camlink')}
// Kopplung vorbei: Kamera aus, nichts wird mehr geteilt oder gezeigt
function getrennt(){D.gate='idle';D.tu=null;D.out=[];devSave();if(Cam.stream)Cam.stop();window.Gegner?.amKam?.({a:'an',frei:false});window.Sammel?.link(null);if(D.di){D.di=false;window.Dienst?.set(null,0,true)}}
function devMsg(p){
  if(p.k==='gg')return window.Gegner?.amKam?.(p);
  if(p.k==='ack'){if(p.cid===D.cid&&!rueck(p.seq)){if(p.seq>D.acked){D.acked=p.seq;D.out=D.out.filter(e=>e.seq>D.acked);devSave()}else if(p.seq<D.seq)resend(true,p.seq)}return}
  if(p.k==='hb'){D.main=true;D.dort=p.u||null;D.hbT=Date.now();const g=p.gate||'idle';if(g!==D.gate){if(g==='play'&&D.wst!=='shift')D.wstT=Date.now();   /* Bis eben sah sie nicht hin, die Zeit zählt neu. Verrutscht bleibt verrutscht, das sagt auch das Spielgerät */D.gate=g;devUi()}D.wantImg=!!p.img;if(Array.isArray(p.sh))D.sh=p.sh;devTu(p);if(p.soll?.length)window.CamLog?.soll(p.soll);window.Sammel?.link(p.sa,p.sw,p.sv);D.ew=!!p.ew;D.kt=p.kt|0;D.w?.geuebt(!!D.kt);D.hbDa?.();if(p.dienst){D.di=true;window.Dienst?.set(p.dienst.k,p.dienst.bis,true)}else if(D.di){D.di=false;window.Dienst?.set(null,0,true)}
    if(p.fix&&p.fix.cid===D.cid){for(const[k,l]of Object.entries(p.fix.l||{}))if(D.fixed[k]!==l){D.fixed[k]=l;window.CamLog?.markEv(+k,String(l),p.fix.ja?.[k]===true);if(p.fix.ja&&k in p.fix.ja)window.CamFrage?.antwort(D.cid+':'+k,!!p.fix.ja[k])}D.link.send({k:'fixok',cid:D.cid,l:p.fix.l});devUi()}
    if(Array.isArray(p.hand)){for(const q of p.hand){if(D.handR?.[q.id]===q.r)continue;(D.handR=D.handR||{})[q.id]=q.r;try{window.Fehlt?.antwort(q);window.CamLog?.hand(q.id,q)}catch(e){console.warn(e)}}D.link.send({k:'handok',l:p.hand.map(q=>[q.id,q.r])})}
    if(Array.isArray(p.gp)){for(const q of p.gp){if((D.gpR=D.gpR||[]).includes(q.id))continue;D.gpR=[...D.gpR,q.id].slice(-40);if(q.cid===D.cid)try{window.CamLog?.geprueft(q)}catch(e){console.warn(e)}}D.link.send({k:'gpok',l:p.gp.map(q=>q.id)})}
    if(p.ack&&p.ack.cid===D.cid&&!rueck(p.ack.seq)&&p.ack.seq>D.acked){D.acked=p.ack.seq;D.out=D.out.filter(e=>e.seq>D.acked);devSave()}return}
  if(p.k==='cmd'){if(p.c==='rearm')fern(p.r);else if(p.c==='restart')restart(true);else if(p.c==='leer')p.r?fern(p.r,true):leer()}}
// Leer und dieselbe Aufnahme: zurückgenommen. Leer und schon die nächste: die alte bleibt stehen, bis die Pfeile gezogen sind
// Sieht die Kamera selbst eine leere Scheibe, kommt kein Ziehen mehr: Dann bleibt auch nichts stehen (zurück, geändert, weiter)
const frei=()=>{const w=D.w;return!w||!w.darts&&!w.voll&&!w.alt&&!w.ad.length};
function devTu(p){if('tu'in p)D.auf=p.tu?.g||null;if(!('tu'in p)||p.ew)D.tu=null;else if(p.tu?.l?.length)D.tu=p.tu.g===D.weg&&Date.now()-D.wegT<3000?null:p.tu;else if(D.tu&&(p.tu?.g===D.tu.g||frei()))D.tu=p.tu?{g:p.tu.g,l:[]}:null;
  D.mit='tu'in p&&!p.ew&&p.gate==='play';const k=devDarts().join()+(D.tu?.f?'!':'');if(k!==D.tk){D.tk=k;devUi()}}
function devDarts(){return D.main&&D.tu?D.tu.l.map(String):D.main&&D.mit?[]:D.darts.slice().reverse()}
function push(e){e.at=Date.now();D.seq++;const m={seq:D.seq,u:D.letzte=rid(),e,sent:0};D.out.push(m);devSave();send(m)}
function send(m){if(D.link.send({k:'ev',cid:D.cid,seq:m.seq,...(D.ab?{ab:D.ab}:{}),u:m.u,e:m.e,jz:Date.now()}))m.sent=Date.now()}
// Unbestätigtes erneut senden; nach Wiederverbinden oder Lücken-Meldung sofort ab der gemeldeten Nummer
function resend(now,from){if(D.link.state!=='on')return;const t=Date.now();for(const m of D.out){if(m.seq<=(from??D.acked))continue;if(now||t-m.sent>RESEND)send(m)}}
function devState(){return{k:'st',cid:D.cid,seq:D.seq,...(D.ab?{ab:D.ab}:{}),...(neueFassung()?{up:1}:{}),armed:!!(Cam.on&&D.w),lost:!!Cam.lost,w:Cam.stream?(Cam.on&&D.w?D.wst:'setup'):'off',darts:D.darts.slice(0,3),sk:+!!(D.darts.length||D.w?.darts),...(D.w?.husch?{hu:D.w.husch}:{}),...(steht()?{steht:1}:{}),...(Cam.dunkel()!=null?{dunkel:+Cam.dunkel(),licht:Cam.licht()}:{}),...(D.frage&&D.w?.voll?{frage:1}:{}),...(D.akku!=null&&D.akku<=.2?{akku:Math.round(D.akku*20)*5}:{})}}
// Bild eingefroren: Die Kamera liefert, aber es kommt seit 4 Sekunden kein neues Bild
let vt=-1,vtT=0;function steht(){if(!Cam.stream||document.hidden){vt=-1;vtT=Date.now();return false}if(video.currentTime!==vt){vt=video.currentTime;vtT=Date.now()}return Date.now()-vtT>4000}
if(DEV)navigator.getBattery?.().then(b=>{const f=()=>{D.akku=b.charging?null:b.level};f();b.onlevelchange=b.onchargingchange=f}).catch(()=>{})
function status(force){if(D.link.state!=='on')return;const s=devState(),k=JSON.stringify(s);if(!force&&k===D.sent&&Date.now()-D.stT<HB)return;D.sent=k;D.stT=Date.now();D.link.send({...s,jz:Date.now()})}
// Gelegentliches kleines Standbild: nur der Scheibenausschnitt, stark verkleinert, nur wenn das Spielgerät es gerade zeigt
function img(){if(!D.wantImg||!Cam.stream||!work.width||D.link.state!=='on'||Date.now()-D.imgT<IMG)return;D.imgT=Date.now();
  try{let x0=0,y0=0,x1=work.width,y1=work.height;if(Cam.pts){const xs=Cam.pts.map(p=>p[0]),ys=Cam.pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*.62;
      x0=Math.max(0,cx-r);y0=Math.max(0,cy-r);x1=Math.min(work.width,cx+r);y1=Math.min(work.height,cy+r)}
    const c=document.createElement('canvas'),k=160/Math.max(x1-x0,y1-y0);c.width=Math.round((x1-x0)*k);c.height=Math.round((y1-y0)*k);c.getContext('2d').drawImage(work,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);
    D.link.send({k:'img',d:c.toDataURL('image/jpeg',.5)})}catch{}}
// Eigener Wächter: dieselbe Erkennung wie im Spiel, nur meldet er an das Spielgerät statt ins Spiel
function watch(){D.w=new Watcher(Cam.cal,{state:s=>{if(s==='ready')D.voll=false;const f=!!D.w?.frag&&s==='voll';if(s!==D.wst||f!==D.frage){if(s!==D.wst)D.wstT=Date.now();D.wst=s;D.frage=f;devUi();status(true)}if(!D.locked||s==='ready')Frei.pruef(s,D.w)},
  dart:t=>{const h=hitAt(t.x,t.y),zt=window.CamLog?.zeiten(t);window.Fehlt?.selbst(h,zt);D.darts.unshift(lab(h));D.darts.length=Math.min(3,D.darts.length);push({t:'dart',...(t.erst?{erst:1,lg:window.CamLog?.lage()}:{}),...(zt?{zt}:{}),n:h.n,m:h.m,x:+t.x.toFixed(1),y:+t.y.toFixed(1),conf:t.field?(t.unsure?.5:Math.max(UNSURE,t.conf)):window.CamFrage?CamFrage.lesen(t,D.cid+':'+(D.seq+1)):t.conf,...(t.plen>0?{plen:t.plen}:{}),...(t.ki?.neu?{ki:1}:{})});
    // Anzeige, Lage und Nahbild erst, wenn der Pfeil raus ist: Er wartet sonst, bis hier alles gezeichnet ist
    (D.link?.fertig()||Promise.resolve()).then(()=>{devUi();status(true);window.Nah?.senden(p=>D.link?.send(p))})},
  steckt:()=>{document.dispatchEvent(new Event('pfeil-steckt'));D.link?.send({k:'steckt'})},verworfen:()=>{document.dispatchEvent(new Event('pfeil-verworfen'));D.link?.send({k:'verworfen'})},viel:()=>!!D.ew,blind:()=>push({t:'blind'}),hand:()=>push({t:'hand'}),prall:()=>push({t:'prall'}),
  farblos:()=>{if(!D.flW){D.flW=1;toast('Die Farben der Scheibe sind schlecht zu sehen. Die Kamera zählt trotzdem, schaut bei den ersten Pfeilen kurz hin.',6000)}},
  takeout:i=>{D.darts=[];D.weg=D.tu?.g;D.wegT=Date.now();D.tu=null;push({t:'pull',i});devUi();status(true)}});D.w.sure=!!Cam.sure;D.wst='init';D.wstT=Date.now();devUi()}
// Stecken noch Pfeile, wartet der Wächter, bis sie gezogen sind. Zweites Mal übernehmen heißt hier am Kamera-Handy: die Scheibe ist leer. Vom Spielgerät (remote) heißt das nur der eigene Knopf (ja)
// Kam der Hinweis eben erst durch einen Tipp vom Spielgerät, hat ihn hier noch niemand gelesen. Dann ist es ein Tipp zur selben Zeit und kein zweiter
let hinT=0;const eben=()=>Date.now()-hinT<1000;
// Liefert, was daraus wurde: ok, pfeile (stecken noch, geht danach von selbst), unruhig, sonst nichts
async function rearm(remote,ja){let gewartet=false;if(!Cam.stream||!Cam.pts||CamAuto.wartet()||!remote&&D.voll&&eben())return;
  // Beim Antippen wackelt das Handy: erst ein ruhiges Bild abwarten, bis dahin zählt der alte Stand weiter
  if(!CamAuto.sitzt()){toastDev('Lass das Handy ruhig stehen, ich übernehme die leere Scheibe gleich.');gewartet=true;const r=await CamAuto.ruhig();if(r==null)return;if(!r){toastDev('Die Scheibe ist nicht ruhig zu sehen. Stell das Handy fest hin oder tippe auf „Einrichtung“.');return'unruhig'}}
  // Nach dem Warten gilt „Scheibe ist leer“ nur, wenn seit dem Hinweis kein Pfeil dazugekommen ist
  Cam.sure=(!remote||!!ja)&&!!(D.voll||D.w?.voll)&&(!gewartet||!Cam.voll()||CamAuto.gleich());Cam.arm();D.voll=!Cam.sure&&Cam.voll();if(D.voll)CamAuto.merk();
  toastDev(D.voll?'Es stecken noch Pfeile. Zieh sie, dann übernehme ich die leere Scheibe von selbst.':remote?'Leere Scheibe wird neu übernommen. Scheibe frei lassen.':'Leere Scheibe übernommen. Scheibe frei lassen.');return D.voll?'pfeile':'ok'}
// Vom Spielgerät ausgelöst (r: Nummer des Tipps, ältere Fassungen schicken keine). Auch mitten in der Einrichtung, dann mit denselben Prüfungen wie der Knopf hier
// Wer ungeduldig noch einmal tippt, bekommt die Antwort auf den letzten Tipp
// Auf „wartet“ folgt immer, was daraus wurde, auch wenn am Kamera-Handy zur selben Zeit getippt oder die Einrichtung verlassen wurde (ortN zählt die Seitenwechsel)
let fernL=false,fernR=null,ortN=0;async function fern(r,ja){fernR=r;const sag=s=>{if(s==='pfeile')hinT=Date.now();if(fernR!=null)D.link.send({k:'ueb',r:fernR,s})};if(fernL)return sag('wartet');
  if(!Cam.stream||!Cam.pts||!work.width)return sag(Cam.lost?'aus':'start');const hier=CamAuto.wartet();if(!hier&&view==='camera'&&!CamAuto.da())return sag('sucht');
  const w=D.w,n=ortN,st=Cam.stream,neu=()=>Cam.on&&D.w&&D.w!==w,grund=()=>Cam.waitT?'pfeile':ortN!==n||Cam.stream!==st?'ab':Cam.netz==='schief'?'schief':'unruhig';fernL=true;
  try{if(hier||!CamAuto.sitzt())sag('wartet');
    if(hier){Cam.netz='';while(CamAuto.wartet())await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,100));return sag(neu()?D.voll?'pfeile':'ok':grund())}
    if(view!=='camera')return sag(await rearm(true,ja)||'ab');
    if(!ja)Cam.waitEnd();else if(!Cam.waitT)Cam.waitT=setTimeout(()=>{},0);
    Cam.netz='';sag(await ACT.camOk()?'ok':grund())}catch(e){console.warn(e);sag('ab')}finally{fernL=false}}
if(DEV){const _ok=ACT.camOk;ACT.camOk=async function(){if(Cam.waitT&&!fernL&&eben())return false;return _ok.apply(this,arguments)}}
// Nach einem Ausfall mit dem alten Wächter weiterzählen (Cam.fort). Läuft die Kamera noch und jemand startet sie neu, fängt sie frisch an
// Vorher beim Spielgerät nachfragen, welche Aufnahme gerade läuft: Der letzte Stand kann vom vorigen Spieler sein. Ohne Antwort geht es nach einer Sekunde weiter
const frisch=()=>new Promise(r=>{const t=setTimeout(r,1000);D.hbDa=()=>{clearTimeout(t);D.hbDa=null;r()};if(!D.link?.send({k:'hello'}))D.hbDa()});
const fort=()=>{if(D.w)D.w=Cam.fort(D.w,D.alt,D.auf,D.tu&&D.tu.g===D.auf?D.tu.l.length:0)};
// Zurück aus einem anderen Tab: Er hat inzwischen vielleicht weitergezählt. Erst hören, was am Spielgerät steht, dann die Kamera starten.
// Hat seither ein anderer Tab etwas gemeldet (letzte Meldung dort ist nicht die eigene) stimmt die Zahl der Pfeile nicht oder schweigt das Spielgerät, wartet der alte Wächter,
// bis die Scheibe leer ist. So zählt keiner doppelt
let holt=false;async function wieder(){if(holt||!Cam.lost||Cam.stream)return;holt=true;try{const da=await new Promise(r=>{const fertig=v=>{clearTimeout(t);D.hbDa=null;r(v)},t=setTimeout(()=>fertig(false),8000);D.hbDa=()=>fertig(true)});if(D.lage==='tab'||!await Cam.revive())return;
    const n=D.tu&&D.tu.g===D.auf?D.tu.l.length:0,a=D.alt,gleich=da&&!!a&&a.k===D.auf&&a.w.darts===n&&D.dort===(D.letzte||null);if(D.w)D.w=Cam.fort(D.w,a&&{...a,k:gleich?a.k:NaN},D.auf,gleich?n:0)}finally{holt=false;devUi()}}
async function restart(remote){const pts=Cam.pts,aus=Cam.lost||steht();if(remote)Cam.sure=false;try{Cam.stop();const f=aus&&frisch();await Cam.start();await f;if(pts&&pts.length)Cam.pts=pts;Cam.arm();if(aus)fort();if(remote)toastDev('Kamera neu gestartet.')}catch{toastDev('Kamera ließ sich nicht starten.')}devUi()}
// „Ja, sie ist leer“, hier oder am Spielgerät getippt
function leer(){if(!D.w?.voll)return;D.w.leer();if(!D.w.einmal)Cam.sure=true;if(Frei.offen())closeModal()}
const toastDev=t=>toast(t,3000);
async function wake(){try{D.lock=await navigator.wakeLock?.request('screen')}catch{}}
function full(){try{const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch{}}

// Ohne Kopplung geht hier nichts: sagen, was zu tun ist, statt endlos zu verbinden. So auch, wenn das Handy den Speicher geleert hat oder ein anderer Browser aufgegangen ist
const vOhne=()=>`<div class="cl-dev-start wrap col"><span class="label">Kamera-Handy</span><h1>${D.lage==='getrennt'?'Die Kopplung ist beendet':'Dieses Handy ist nicht gekoppelt'}</h1>
    <ol class="steps"><li>Lade die App an beiden Geräten neu.</li><li>Öffne am Spielgerät „Zweites Handy als Kamera“. Dort steht ein neuer Code.</li><li>Scanne ihn mit der Kamera dieses Handys.</li></ol>
    ${Leitung.kann()?'':'<p class="soft">Die Kamera läuft nur über eine https-Adresse.</p>'}<button class="btn-acc" data-act="clDLaden">Neu laden</button></div>`;
function vLink(){const armed=Cam.on&&D.w;if(['ohne','getrennt'].includes(D.lage))return vOhne();
  if(!Cam.stream&&!Cam.lost)return`<div class="cl-dev-start wrap col"><span class="label">Kamera-Handy</span><h1>Dieses Handy filmt die Scheibe</h1>
    <p class="soft cl-satz">Gespielt, gezählt und korrigiert wird am Spielgerät.</p>
    <div class="cl-conn" id="clDConn"></div>
    <button class="btn-acc" data-act="clDStart">${ico('cam',20)} Kamera starten</button><p class="soft" id="clDErr" role="status"></p><p class="cl-alt" id="clDStumm" role="status" hidden></p>
    <ol class="steps"><li>Handy fest hinstellen, gut 1 m weg, nicht zu schräg und außerhalb der Flugbahn.</li><li>Lampe nah ans Handy, etwas darüber. Dann Kamera starten und die Scheibe finden lassen.</li><li>Leere Scheibe übernehmen. Danach sperrt sich der Bildschirm gegen versehentliches Antippen.</li></ol>
    ${window.Licht?.bild||''}<button class="btn-ghost" data-act="clDEnd">Kopplung beenden</button></div>`;
  return`<div class="cl-run${D.locked&&armed?' locked':''}" id="clRun">
    <div class="cl-top"><span class="cl-dot" id="clDDot"></span><span id="clDConn"></span><span class="grow"></span><span id="clDTeil"></span></div>
    <div class="cl-big" role="status"><i id="clDZ"></i><b id="clDBig"></b><small id="clDSub"></small></div>
    <div class="cl-darts" id="clDDarts"></div>
    <div class="cl-ctl" id="clDCtl"><button data-act="clDSetup">Einrichtung</button><button data-act="clDRearm">Leere Scheibe übernehmen</button><button data-act="clDRestart">Kamera neu starten</button><button data-act="camLog" id="clDLog" hidden>Spiel verschicken</button><button class="btn-ghost" data-act="clDEnd">Kopplung beenden</button><button class="btn-acc" data-act="clDLock">${ico('lock',18)} Sperren</button></div>
    <div class="cl-lock" id="clLock" aria-label="Bildschirm gesperrt. Zum Entsperren 1,5 Sekunden gedrückt halten."><div class="cl-hold"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="p" cx="22" cy="22" r="19"/></svg>${ico('lock',18)}</div><span>Gesperrt. Zum Entsperren 1,5 s gedrückt halten.</span></div></div>`}
// Das andere Gerät meldet sich alle 3 Sekunden. Schweigt es 9 Sekunden, ist die Verbindung weg, auch wenn die Leitung noch offen aussieht
const netzDa=()=>D.conn==='on'&&D.main&&Date.now()-Math.max(D.hbT||0,D.wachT||0)<9000;
let nzOk=0;const steckt=()=>!!(D.darts.length||D.w?.darts||D.tu?.l?.length);
const devZ=()=>{if(D.lage==='tab')return['achtung','tab'];const netz=netzDa();if(netz)nzOk=Date.now();return KamZ.handy({lost:Cam.lost,steht:video.readyState>1&&steht(),armed:!!(Cam.on&&D.w),netz,netzMs:nzOk?Date.now()-nzOk:1e9,ab:D.conn==='on'&&D.main,steckt:steckt(),w:D.wst,ms:Date.now()-(D.wstT||Date.now()),gate:D.gate,fertig:!!D.tu?.f,dunkelOk:D.kt===2,licht:Cam.licht()?.[0]})};
// Wertet sie gerade nichts aus? Bei einer Hand vor der Scheibe bleibt das Schild, wie es ist, der Satz darunter darf aber nichts versprechen
const stockt=()=>D.gate==='play'&&['move','blocked','shift'].includes(D.wst)&&Date.now()-(D.wstT||0)>=2000;
let zWar='';if(DEV)setInterval(()=>{const zg=devZ(),k=[zg,neueFassung(),!!window.Dienst?.on,!!window.Sammel?.on,netzDa(),stockt(),Cam.licht()?.[0]>0].join('|');KamZ.merk(...zg);if(k!==zWar){zWar=k;devUi()}},400);
function devUi(){if(!DEV)return;drawPill();
  const cn=$('clDConn');if(cn)cn.textContent=D.lage==='tab'?'180\'s ist in einem anderen Tab offen':D.conn!=='on'?'Keine Verbindung, versuche es weiter':netzDa()?'Verbunden mit dem Spielgerät':D.main?'Das Spielgerät antwortet nicht':'Wartet auf das Spielgerät';
  if(view!=='camlink')return;
  const stu=$('clDStumm');if(stu){const t=D.lage==='stumm'?'Das Spielgerät antwortet nicht. Ist die App dort offen? Sonst zeig dort einen neuen Code und scanne ihn. Hilft das nicht, lade beide Geräte neu.':D.lage==='tab'?'180\'s ist in einem anderen Tab offen. Es zählt immer der Tab, den du gerade siehst.':'';stu.hidden=!t;if(stu.textContent!==t)stu.textContent=t}
  // Was dieses Handy gerade weitergibt, steht immer da
  const te=$('clDTeil');if(te){const t=[window.Dienst?.on&&'Schickt Bilder an die Entwicklung',window.Sammel?.on&&'Spendet Würfe',neueFassung()&&'Neue Fassung da, bitte neu laden'].filter(Boolean).map(x=>`<b>${x}</b>`).join('');if(te.innerHTML!==t)te.innerHTML=t}
  const run=$('clRun');if(!run)return;
  const armed=!!(Cam.on&&D.w);
  run.classList.toggle('locked',D.locked&&!!armed);
  const dot=$('clDDot');dot.dataset.s=D.conn==='on'&&D.main?'on':'off';
  const[z,g]=devZ(),netz=netzDa();dot.dataset.s=netz?'on':'off';
  const sub=Cam.lost?'Halte das Schloss gedrückt und tippe auf „Kamera neu starten“. Am Spielgerät geht es auch.':!armed?'Tippe auf „Einrichtung“ und übernimm die leere Scheibe.'
    :g==='steht'?'Halte das Schloss gedrückt und tippe auf „Kamera neu starten“.'
    :g==='tab'?'Es zählt immer der Tab, den du gerade siehst.':g==='netz'?D.conn!=='on'?'Prüfe hier das Internet.':D.lage==='stumm'?'Ist die App am Spielgerät offen? Sonst zeig dort einen neuen Code und scanne ihn.':'Ist die App am Spielgerät offen?'
    :z==='zieh'?D.frage?'Ist die Scheibe leer? Antworte am Spielgerät oder entsperre hier.':D.wst==='voll'&&!D.tu?.f?'Es stecken noch Pfeile. Zieh sie, dann geht es los.':'Danach geht es weiter.'
    :z==='sucht'||g==='init'?'Lass die Scheibe kurz frei.':g==='move'&&Cam.licht()?.[0]>0?'Mach mehr Licht an und stell das Handy fest hin.':z==='achtung'?'Steht jemand davor? Sonst schau nach, ob das Handy noch richtig steht.':z==='hilfe'?D.wst==='shift'?'Stell es fest hin und tippe auf „Einrichtung“.':D.wst==='blocked'?'Geh kurz aus dem Bild, dann geht es weiter.':'Stell das Handy fest hin.'
    :z==='dunkel'||z==='finster'?'Eine Lampe auf die Scheibe hilft.':stockt()?'Einen Moment, die Scheibe ist nicht ruhig zu sehen.':D.gate==='play'?'Deine Pfeile zählen.':D.gate==='bot'?'Der Gegner ist dran.':'Starte das Spiel am Spielgerät.';
  const lg=$('clDLog'),nl=window.CamLog?.liste().length||window.CamLog?.fixes()||0;if(lg){lg.hidden=!nl;lg.textContent=`Spiel verschicken (${nl})`}
  run.dataset.z=z;const ic=$('clDZ');if(ic.dataset.z!==z){ic.dataset.z=z;ic.innerHTML=KamZ.Z[z].i}$('clDBig').textContent=KamZ.wort(z,g);$('clDSub').textContent=sub;
  $('clDDarts').innerHTML=[0,1,2].map(i=>{const d=devDarts()[i];return`<span class="${d?'has':window.Steckt?.art(i)||''}">${d?esc(d):'·'}</span>`}).join('')}
// Sperre: alles Antippen wird geschluckt, nur langes Drücken (1,5 s) entsperrt; nach 20 s ohne Bedienung sperrt sie sich wieder
let holdT=0,holdA=0;
function bindLock(){const l=$('clLock');if(!l||l.dataset.b)return;l.dataset.b=1;const ring=l.querySelector('.p');
  const stop=()=>{clearTimeout(holdT);cancelAnimationFrame(holdA);l.classList.remove('hold');if(ring)ring.style.strokeDashoffset=''};
  l.addEventListener('pointerdown',e=>{e.preventDefault();stop();l.classList.add('hold');const t0=performance.now();
    const step=()=>{const k=Math.min(1,(performance.now()-t0)/1500);if(ring)ring.style.strokeDashoffset=String(120*(1-k));if(k<1)holdA=requestAnimationFrame(step)};step();
    holdT=setTimeout(()=>{stop();unlock()},1500)});
  ['pointerup','pointercancel','pointerleave'].forEach(k=>l.addEventListener(k,stop));
  l.addEventListener('contextmenu',e=>e.preventDefault());l.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()},true)}
function unlock(){D.locked=false;D.lockT=Date.now();devUi()}
function lock(){D.locked=true;devUi();full();wake()}
setInterval(()=>{if(DEV&&!D.locked&&view==='camlink'&&Cam.on&&Date.now()-D.lockT>20000)lock()},1000);
addEventListener('pointerdown',()=>{if(DEV&&!D.locked)D.lockT=Date.now()},true);

/* ---------- Einhängen in die App ---------- */
const _go=go;
go=function(v,arg){ortN++;
  if(DEV&&v!=='camera'){view='camlink';clearTimeout(botTimer);closeModal();document.body.classList.add('playing');$('nav').innerHTML='';$('app').innerHTML=vLink();scrollTo(0,0);drawPill();bindLock();devUi();return}
  return _go.apply(this,arguments)};
const _arm=Cam.arm.bind(Cam);
Cam.arm=function(){const r=_arm.apply(this,arguments);if(DEV){watch();D.darts=[];D.voll=false;D.locked=true;queueMicrotask(()=>status(true))}return r};   // erst melden, wenn auch auf Pfeile geschaut ist, sonst blitzt am Spielgerät „Kamera bereit“ auf
const _stop=Cam.stop.bind(Cam);
Cam.stop=function(){const r=_stop.apply(this,arguments);if(DEV){if(D.w)D.alt={w:D.w,t:Date.now(),k:D.auf};D.w=null;status(true);if(view==='camlink')devUi()}return r};
const _loop=Cam.loop;
Cam.loop=function(g){const r=_loop.apply(this,arguments);
  // Kamera-Handy: in der ruhigen Ansicht auswerten, solange auf dem Spielgerät ein Mensch am Zug ist
  if(DEV&&view==='camlink'&&this.on&&D.w&&this.stream&&D.gate==='play'&&video.readyState>1&&(g===undefined||g===this.gen)){try{D.w.feed(wx.getImageData(...D.w.stab.box()).data,()=>wx.getImageData(0,0,work.width,work.height).data)}catch{}}
  return r};
const _pill=drawPill;
drawPill=function(){_pill();const b=$('camPill');if(!b)return;
  if(DEV){b.hidden=false;b.textContent=D.conn==='on'&&D.main?'Gekoppelt':D.lage==='tab'?'Anderer Tab offen':'Nicht verbunden';b.className=D.conn==='on'&&D.main?'on':'wait';return}
  if(M.room&&!Cam.stream){b.hidden=false;b.textContent='Handy: '+(M.peer?(M.st?.lost?'Kamera verloren':M.st?.armed?SHORT[M.st.w]||'verbunden':'Einrichtung'):M.tab?'anderer Tab':'getrennt');b.className=stCls()==='off'?'':stCls()}};
const _upd=updPlay;
updPlay=function(){_upd();if(!G||view!=='game'||Cam.on||!remoteOn())return;const over=G.over!==null,bot=!over&&cur().kind==='bot',h=$('hint');if(!h||over||bot||sel!==null)return;
  if(judge().done)h.innerHTML=h.innerHTML.replace('<span class="soft">Weiter drücken.</span>','<span class="soft">Pfeile ziehen, dann geht es weiter.</span>');
  else if(!G.turn.length&&!h.classList.contains('fin'))h.insertAdjacentHTML('beforeend',' <span class="soft">Kamera zählt mit.</span>')};
const _draw=drawCam;
drawCam=function(m){_draw(m);if(DEV){const b=document.querySelector('[data-act=camBack]');if(b)b.textContent='Zurück';return}
  if(!$('clCard')){const t=document.querySelector('#app .wrap > section.card');if(t)t.insertAdjacentHTML('beforebegin',cardHtml())}};
const _qg=ACT.quitGame;
ACT.quitGame=function(){_qg.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;const b=`<button data-act="clPair">${M.room?'Kamera-Handy: '+esc(stText()):'Zweites Handy als Kamera'}</button>`,x=l.querySelector('.btn-hot');x?x.insertAdjacentHTML('beforebegin',b):l.insertAdjacentHTML('beforeend',b)};
const _back=ACT.camBack;
ACT.camBack=function(){if(DEV){if(!Cam.on)Cam.stop();go('camlink');return}return _back.apply(this,arguments)};
const _cam=ACT.camera;
ACT.camera=function(){if(DEV){if(view==='camlink'&&!Cam.on)go('camera');return}if(M.room&&!Cam.stream){closeModal();pairModal();return}return _cam.apply(this,arguments)};
Object.assign(ACT,{
  clPair:()=>{closeModal();pairModal()},clHol:()=>M.link?.hol(),clGo:()=>{closeModal();if(ready4()&&view!=='einwerfen'&&view!=='game')go(G&&G.over===null?'game':'play')},clShare:()=>share(),clCopy:()=>copy(),
  clEnd:()=>{mainClose();closeModal();toast('Kamera-Handy getrennt.')},
  // Gemerkte Kopplung, aber das zweite Handy ist nicht da: ohne Umweg zur eigenen Kamera
  clSolo:()=>{mainClose();closeModal();ACT.camera()},
  clCmd:el=>{if(!M.link||!M.peer)return toast('Das Kamera-Handy ist nicht verbunden.');const ja=!!el.dataset.ja,r=el.dataset.c==='rearm'||ja?Date.now():undefined;M.link.send({k:'cmd',c:el.dataset.c,...(r?{r}:{})});
    if(r)uebHor(M.ueb={r},4000);if(el.dataset.c==='leer'&&!ja)return closeModal();toast(r?'Das Kamera-Handy übernimmt die leere Scheibe. Scheibe frei lassen.':'Kamera wird neu gestartet.')},
  clDStart:async()=>{full();wake();camFrom='camlink';try{await Cam.start();go('camera')}catch(e){Cam.stream=null;const el=$('clDErr');if(el)el.textContent=!isSecureContext||!navigator.mediaDevices?'Die Kamera läuft nur über eine https-Adresse.':e?.name==='NotAllowedError'?'Kein Zugriff auf die Kamera. Erlaube sie in den Browser-Einstellungen und versuch es erneut.':'Es wurde keine nutzbare Kamera gefunden.'}},
  clDSetup:async()=>{camFrom='camlink';if(!Cam.stream){try{await Cam.start()}catch{return toastDev('Kamera ließ sich nicht starten.')}}go('camera')},clDRearm:()=>rearm(false),clDRestart:()=>restart(false),clDLock:()=>lock(),clDLaden:()=>location.reload(),clNeu:()=>{M.neuQR=true;zeichneQR();$('clQr')?.scrollIntoView({block:'start'})},
  clDEnd:()=>openModal('<h2>Kopplung beenden?</h2><p class="soft" style="margin:6px 0 14px">Dieses Handy ist dann keine Kamera mehr, bis du wieder einen Code scannst.</p><div class="row" style="gap:8px"><button class="btn-ghost grow" data-act="closeM">Abbrechen</button><button class="btn-acc grow" data-act="clDEndJa">Beenden</button></div>'),
  clDEndJa:()=>{closeModal();D.link.trennen()}});
// Kamera-Handy: Bild nach Rückkehr in den Vordergrund wieder anstoßen, verlorene Kamera neu starten, Verbindung prüfen
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(DEV){D.wachT=Date.now();D.link?.wake();if(Cam.lost&&!Cam.stream&&D.lage!=='tab'&&!holt)Promise.all([Cam.revive(),frisch()]).then(([ok])=>{if(ok)fort();devUi()});wake()}else M.link?.wake()});
setInterval(()=>{if(!DEV&&M.link)hb(false)},300);

CL.zeichne=devUi;CL.empfange=devMsg;CL.vomKam=mainMsg;CL.handSchick=handSchick;CL.tipp=e=>push({t:'tipp',g:D.auf,...e});CL.fixBlind=fixBlind;CL.blindDa=blindDa;CL.zumKam=p=>M.link?.send(p);CL.zumHaupt=p=>D.link?.send(p);CL.geprueft=geprueft;CL.fixRec=(id,l)=>fixBack(recOf.get(id),l);CL.inject=e=>apply(e,0);CL.main=M;CL.devState=D;CL.open=()=>mainOpen();CL.link=()=>{if(!M.room)mainOpen();return M.link.link()};CL.close=mainClose;CL.pair=pairModal;
if(DEV)devInit();
else{leitung();const s=store.get('camlink',null);if(M.link.offen)mainOpen();else if(s?.room===true)saveM();
  // Von einer früheren Fassung gekoppelt: beim Öffnen daran erinnern, bis neu gekoppelt ist, höchstens fünfmal
  else if(s?.room){store.set('camlink',(s.n||0)<4?{room:s.room,n:(s.n||0)+1}:null);const t=setTimeout(()=>toast('Kopple dein Kamera-Handy einmal neu: „Zweites Handy als Kamera“ öffnen und den Code scannen.',9000),1500);
    M.altWeg=Leitung.altEnde(String(s.room),()=>{clearTimeout(t);toast('Dein Kamera-Handy hat noch die alte Fassung offen. Bitte beide Geräte neu laden, dann hier „Zweites Handy als Kamera“ öffnen und den Code scannen.',12000)})}}
})();
