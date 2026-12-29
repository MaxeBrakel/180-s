/* 180's – Kamera-Gerät koppeln: Ein zweites Handy steht als reine Kamera vor der Scheibe, das Hauptgerät zeigt das Spiel.
   Gekoppelt wird über einen 6-stelligen Code (QR-Code oder Link ?cam=CODE). Übertragung über Supabase Realtime:
   ein Kanal je Raum (camlink:CODE), Broadcast für Nachrichten, Presence für den Verbindungsstatus.
   Kamera-Gerät: Einrichtung wie gewohnt in der Ansicht 'camera', danach ruhiger Vollbild-Modus 'camlink' mit Sperre.
   Hauptgerät: speist die Pfeile über dieselbe Stelle ein wie die eigene Kamera (Doppelzählungs-Schutz, Korrektur, Ziehen = Weiter).
   Zuverlässigkeit: jedes Ereignis trägt Kamera-Kennung (cid) und laufende Nummer (seq); das Hauptgerät verarbeitet streng der Reihe
   nach, bestätigt kumulativ (ack) und merkt sich die letzte Nummer, das Kamera-Gerät sendet Unbestätigtes erneut. */
(()=>{
const URL_='https://asubokxviovyxrfuygil.supabase.co',KEY='sb_publishable_Rb2fb7kOATJi9rNjgiiWCA_uH3wh2-s';
const PFX='camlink:',RESEND=1500,HB=3000,IMG=4000,STALE=15*60*1000;
const rid=()=>Math.random().toString(36).slice(2,10);
const fmt=c=>String(c).replace(/(\d{3})(\d{3})/,'$1 $2');
const ss={get(k){try{return JSON.parse(sessionStorage.getItem('180.'+k))}catch{return null}},set(k,v){try{sessionStorage.setItem('180.'+k,JSON.stringify(v))}catch{}}};
const svg=(d,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',share:'<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
  redo:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>',board:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>'};
const ico=(k,s)=>(window.ICON&&window.ICON(k,s))||svg(IC[k],s);

/* ---------- Transport-Kapsel: ein Realtime-Kanal mit Broadcast und Presence, baut sich selbst wieder auf ---------- */
function Link(code,role,me,on){
  let sb=null,ch=null,alive=true,state='off',retry=0,timer=0;
  const client=()=>sb||(sb=window.supabase?.createClient?window.supabase.createClient(URL_,KEY,{auth:{persistSession:false,autoRefreshToken:false,storageKey:'180.camlink',detectSessionInUrl:false},realtime:{params:{eventsPerSecond:20}}}):null);
  const set=s=>{if(s!==state){state=s;on.status?.(s)}};
  function open(){
    clearTimeout(timer);if(!alive)return;const c=client();if(!c){set('error');return}
    if(ch){const o=ch;ch=null;try{c.removeChannel(o)}catch{}}
    const mine=c.channel(PFX+code,{config:{broadcast:{self:false,ack:false},presence:{key:me}}});ch=mine;
    mine.on('broadcast',{event:'m'},({payload:p})=>{if(mine!==ch||!p||p.from===me||(p.to&&p.to!==me))return;try{on.msg(p)}catch(e){console.warn('camlink',e)}})
      .on('presence',{event:'sync'},()=>{if(mine!==ch)return;const l=[];for(const v of Object.values(mine.presenceState()))for(const x of v)l.push(x);on.peers?.(l)});
    mine.subscribe(async s=>{if(mine!==ch)return;
      if(s==='SUBSCRIBED'){retry=0;set('on');try{await mine.track({role,id:me,t:Date.now()})}catch{}}
      else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED'){set('off');on.peers?.([]);if(alive){clearTimeout(timer);timer=setTimeout(open,Math.min(8000,700*2**retry++))}}})}
  const L={
    get state(){return state},
    send(p){if(state!=='on'||!ch)return false;try{ch.send({type:'broadcast',event:'m',payload:{...p,from:me}})}catch{return false}return true},
    // Für Tests und echte Netzabbrüche: Verbindung fallen lassen bzw. neu aufbauen
    drop(v){if(v){alive=false;clearTimeout(timer);if(ch){const o=ch;ch=null;try{client().removeChannel(o)}catch{}}set('off');on.peers?.([])}else{alive=true;open()}},
    wake(){if(alive&&state!=='on')open()},
    close(){L.drop(true)}};
  open();return L}

/* ---------- gemeinsame Zustände ---------- */
const qs=new URLSearchParams(location.search),devCode=(qs.get('cam')||'').replace(/\D/g,'').slice(0,6);
const DEV=devCode.length===6;
const LBL={ready:'Kamera bereit',move:'Bild unruhig',pull:'Pfeile ziehen',voll:'Pfeile ziehen',blocked:'Sicht verdeckt',init:'Kamera sucht',shift:'Kamera verrutscht',setup:'Wird eingerichtet',off:'Kamera aus',lost:'Kamera verloren'};
const SHORT={ready:'bereit',move:'unruhig',pull:'ziehen',voll:'ziehen',blocked:'verdeckt',init:'erkennt',shift:'verrutscht'};
const CL=window.CamLink={dev:DEV,hold:()=>DEV||!!(M.room&&M.peer),versatz:()=>DEV?D.sh:null};

/* ======================================================================
   HAUPTGERÄT
   ====================================================================== */
const M={room:null,link:null,me:rid(),peer:false,conn:'off',st:null,img:null,cid:null,last:0,buf:{},gate:null,hbT:0};
const saveM=()=>store.set('camlink',M.room?{room:M.room,cid:M.cid,last:M.last}:null);
function mainOpen(code){
  if(M.link)M.link.close();M.room=code;M.peer=false;M.st=null;M.stT=0;M.auf=Date.now();M.img=null;
  const s=store.get('camlink',null);if(s&&s.room===code){M.cid=s.cid;M.last=s.last||0}else{M.cid=null;M.last=0}
  saveM();
  M.link=Link(code,'main',M.me,{msg:mainMsg,peers:l=>{const was=M.peer;M.peer=l.some(x=>x.role==='cam');if(M.peer&&!was)hb(true);mainUi()},status:s=>{M.conn=s;if(s==='on')hb(true);mainUi()}});
  // Eigene Kamera am Hauptgerät abschalten, sonst zählen beide
  if(Cam.stream){Cam.stop();toast('Die Kamera dieses Handys ist aus. Jetzt zählt das zweite Handy.')}
  mainUi()}
function mainClose(){if(M.link){M.link.send({k:'bye'});const l=M.link;setTimeout(()=>l.close(),300)}M.link=null;M.room=null;M.peer=false;M.st=null;M.img=null;M.cid=null;M.last=0;M.buf={};M.fix=M.fixJa=null;saveM();mainUi()}
function newCode(){let c;do{c=String(Math.floor(Math.random()*1e6)).padStart(6,'0')}while(/^(\d)\1{5}$/.test(c));return c}
const linkFor=c=>location.origin+location.pathname+'?cam='+c;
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
function hb(force){if(!M.link)return;const g=gateNow(),want=!!($('clModal')||view==='camera'),tu=tuNow(),tk=(tu?tu.g+tu.l.join()+(tu.f||''):'')+(window.KiTraining?.on()?'|kt'+KiTraining.dunkel():'');
  if(!force&&g===M.gate&&tk===M.tk&&Date.now()-M.hbT<HB)return;M.gate=g;M.tk=tk;M.hbT=Date.now();
  M.link.send({k:'hb',gate:g,tu,sh:window.CamLearn?.s||[0,0],ew:!!window.Einwerfen?.on(),...(window.KiTraining?.on()?{kt:KiTraining.dunkel()?2:1}:{}),img:want,ack:M.cid?{cid:M.cid,seq:M.last}:null,...(M.fix&&Object.keys(M.fix).length?{fix:{cid:M.cid,l:M.fix,ja:M.fixJa}}:{}),...(M.hand&&Object.keys(M.hand).length?{hand:handL()}:{}),...(M.gp&&Object.keys(M.gp).length?{gp:gpL()}:{}),dienst:window.Dienst?.key()||null,sa:window.Sammel?.key()||null,sw:window.Sammel?.wort()||0,soll:window.CamLog?.hin()||[]})}
// Was über die Leitung kommt, kann jeder schicken, der den Code kennt: nur echte Bilder und echte Felder annehmen
const bildOk=d=>typeof d==='string'&&d.length<3e6&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d);
const feldOk=(n,m)=>Number.isInteger(n)&&Number.isInteger(m)&&(m===0||m>=1&&m<=3&&(n>=1&&n<=20||n===25&&m<3));
// Uhr des Kamera-Handys: der kleinste Abstand der letzten Nachrichten ist der mit der kürzesten Laufzeit. So lässt sich vergleichen, was zuerst war, der Einschlag oder der Tipp
function uhr(jz){if(!Number.isFinite(jz))return;(M.uhr=M.uhr||[]).push(Date.now()-jz);if(M.uhr.length>20)M.uhr.shift()}
const hier=t=>Number.isFinite(t)&&M.uhr?.length?t+Math.min(...M.uhr):null;
const zeit=z=>{if(!z||typeof z!=='object')return null;const p=hier(z.p),on=hier(z.on);return p==null?null:{p,on,of:(Array.isArray(z.of)?z.of:[]).slice(0,9),r:hier(z.r),dick:!!z.dick,weg:Array.isArray(z.weg)&&hier(z.weg[1])!=null?[hier(z.weg[0]),hier(z.weg[1])]:null,vor:!!z.vor,wie:typeof z.wie==='string'?z.wie:null}};
function mainMsg(p){
  if(!p||typeof p!=='object')return;
  if(p.k==='gg')return window.Gegner?.vomKam?.(p);   // Scheibe live zeigen (js/gegner.js)
  if(p.k==='st'||p.k==='ev'){M.stT=Date.now();uhr(p.jz);if(p.k==='st')M.ruf=true}
  if(p.k==='ev'){M.peer=true;
    if(p.cid!==M.cid){M.cid=p.cid;M.last=0;M.buf={};M.fix=M.fixJa=null;M.uhr=null;uhr(p.jz)}
    if(p.seq<=M.last){M.link.send({k:'ack',cid:M.cid,seq:M.last});return}
    M.buf[p.seq]=p.e;
    while(M.buf[M.last+1]){const e=M.buf[M.last+1];delete M.buf[M.last+1];M.last++;saveM();apply(e,M.last);hb(false)}
    for(const k in M.buf)if(+k<=M.last)delete M.buf[k];
    M.link.send({k:'ack',cid:M.cid,seq:M.last});mainUi();return}
  if(p.k==='st'){if(p.akku!=null)p.akku=Math.max(0,Math.min(100,Math.round(+p.akku)||0));if(p.w==='voll'&&M.st?.w!=='voll'&&!M.voll){M.voll=true;toast('Es stecken noch Pfeile. Zieh sie, dann geht es los.',5000)}if(p.w==='ready')M.voll=false;M.st=p;Frei.pruef(p.w,null,!!p.frage);if(p.cid&&p.cid!==M.cid&&p.seq===0){M.cid=p.cid;M.last=0;M.buf={};M.fix=M.fixJa=null;saveM()}
    if(M.cid===p.cid&&p.seq>M.last&&!M.buf[M.last+1])M.link.send({k:'ack',cid:M.cid,seq:M.last});mainUi();return}
  if(p.k==='brett'){window.Nah?.neu(p);return}
  if(p.k==='img'){if(!bildOk(p.d))return;M.img=p.d;const im=$('clImg');if(im){im.src=p.d;im.hidden=false}return}
  if(p.k==='fixok'){if(p.cid===M.cid&&M.fix)for(const[k,l]of Object.entries(p.l||{}))if(M.fix[k]===l){delete M.fix[k];delete M.fixJa?.[k]};return}
  if(p.k==='gpok'){for(const id of p.l||[])if(M.gp)delete M.gp[id];return}
  if(p.k==='handok'){for(const[id,r]of p.l||[])if(M.hand?.[id]?.r===r)delete M.hand[id];return}
  if(p.k==='steckt'||p.k==='verworfen'){if(human())document.dispatchEvent(new Event('pfeil-'+p.k));return}
  if(p.k==='hello'){hb(true);return}}
// Änderungen am Hauptgerät gehen zurück ans Kamera-Handy: dort liegen die Bilder für die Kamera-Datei. Wird mit jedem Lebenszeichen wiederholt, bis es bestätigt ist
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
// Kamera steht: das Spielhandy sagt es deutlich und führt direkt zum Spiel
const ready4=()=>!!(M.peer&&M.st&&M.st.armed&&!M.st.lost);let was4=false;
const remoteOn=()=>!!(M.room&&M.peer&&M.st&&M.st.armed);
function stText(){if(!M.room)return'';if(M.conn!=='on')return'Keine Verbindung zum Server, versuche es weiter';if(!M.peer)return'Wartet auf das Kamera-Gerät';
  const s=M.st;if(!s)return'Verbunden';if(s.lost)return LBL.lost;if(!s.armed)return'Verbunden, Einrichtung läuft';return LBL[s.w==='init'&&gateNow()!=='play'?'ready':s.w]||'Verbunden'}
function stCls(){if(!M.room||!M.peer)return'off';const s=M.st;if(!s||s.lost||!s.armed)return'wait';return s.w==='ready'||s.w==='init'&&gateNow()!=='play'?'on':'wait'}
function mainUi(){
  drawPill();
  const st=$('clStat');if(st){st.textContent=stText();st.dataset.s=stCls()}
  const r4=ready4(),go4=$('clGo');$('clModal')?.classList.toggle('steht',r4);if(go4){go4.textContent=r4?'Los geht es':'Fertig';go4.classList.toggle('btn-acc',r4)}
  if(r4!==was4){was4=r4;if(r4&&!go4)toast('Kamera bereit. Du kannst spielen.')}
  const c=$('clCard');if(c)c.outerHTML=cardHtml();
  const b=$('clRemote');if(b)b.hidden=!M.peer;const so=$('clSolo');if(so)so.hidden=M.peer;
  const im=$('clImg');if(im&&M.img&&im.getAttribute('src')!==M.img){im.src=M.img;im.hidden=false}
  if(view==='game')updPlay()}
function cardHtml(){return`<section class="card cl-card" id="clCard"><div class="row" style="gap:12px;align-items:center"><span class="cl-ic">${ico('phone',24)}</span><div class="grow"><h3>Zweites Handy als Kamera</h3>
  <small class="soft">${M.room?`Code ${fmt(M.room)} · <span class="cl-st" data-s="${stCls()}">${esc(stText())}</span>`:'Ein Handy filmt die Scheibe, hier siehst du das Spiel. So musst du nie zur Kamera laufen.'}</small></div>
  <button class="btn-sm${M.room?'':' btn-acc'}" data-act="clPair">${M.room?'Öffnen':'Koppeln'}</button></div></section>`}
function pairModal(){
  if(!M.room)mainOpen(newCode());
  const link=linkFor(M.room);let q='';try{const r=qrcode(0,'M');r.addData(link);r.make();q=r.createSvgTag({cellSize:6,margin:2,scalable:true})}catch{}
  openModal(`<div id="clModal" class="cl-pair${ready4()?' steht':''}"><h2>Zweites Handy als Kamera</h2>
    <p class="soft">Scanne den Code mit dem Handy vor der Scheibe oder schick ihm den Link. Dort richtest du ein, hier spielst du.</p><p class="cl-ok">Die Kamera ist verbunden. Weiter geht es hier, an diesem Gerät.</p>
    <div class="qr">${q}</div>
    <div class="cl-code num" aria-label="Code ${M.room.split('').join(' ')}">${fmt(M.room)}</div>
    <div class="cl-live"><img id="clImg" alt="Standbild der Kamera" ${M.img?`src="${M.img}"`:'hidden'}><div class="grow"><span class="label">Status</span><b id="clStat" class="cl-st" data-s="${stCls()}" role="status">${esc(stText())}</b></div></div>
    <div class="row cl-teil mo-fuss" style="gap:8px"><button class="btn-acc grow" data-act="clShare">${ico('share',18)} Link teilen</button><button class="grow" data-act="clCopy">Link kopieren</button></div>
    <div class="col" id="clRemote" style="gap:8px" ${M.peer?'':'hidden'}><span class="label">Kamera-Gerät fernsteuern</span>
      <div class="row" style="gap:8px"><button class="grow btn-sm" data-act="clCmd" data-c="rearm">Leere Scheibe neu übernehmen</button><button class="grow btn-sm" data-act="clCmd" data-c="restart">Kamera neu starten</button></div></div>
    <button id="clSolo" data-act="clSolo" ${M.peer?'hidden':''}>Nur dieses Gerät nutzen</button>
    <div class="row" style="gap:8px"><button class="btn-ghost grow" data-act="clEnd">Trennen</button><button class="grow${ready4()?' btn-acc':''}" id="clGo" data-act="clGo">${ready4()?'Los geht es':'Fertig'}</button></div></div>`);
  hb(true)}
async function share(){const link=linkFor(M.room);
  if(navigator.share){try{await navigator.share({title:"180's Kamera",text:`Kamera für 180's. Code ${fmt(M.room)}`,url:link});return}catch(e){if(e&&e.name==='AbortError')return}}
  copy()}
async function copy(){const link=linkFor(M.room);try{await navigator.clipboard.writeText(link);toast('Link kopiert. Schick ihn an das Kamera-Handy.');return}catch{}
  const t=document.createElement('textarea');t.value=link;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();toast(ok?'Link kopiert.':esc(link),ok?3200:8000)}

/* ======================================================================
   KAMERA-GERÄT
   ====================================================================== */
const D={code:devCode,me:rid(),link:null,cid:null,seq:0,acked:0,out:[],gate:'idle',wantImg:false,imgT:0,main:false,conn:'off',w:null,wst:'init',darts:[],locked:true,lockT:0,stT:0,sent:'',bye:false,fixed:{}};
function devSave(){ss.set('camlink.dev',{code:D.code,cid:D.cid,seq:D.seq,acked:D.acked,out:D.out.slice(-60)})}
function devInit(){
  const s=ss.get('camlink.dev');if(s&&s.code===D.code){D.cid=s.cid;D.seq=s.seq||0;D.acked=s.acked||0;D.out=s.out||[]}else{D.cid=rid();devSave()}
  document.body.classList.add('cl-dev');
  D.link=Link(D.code,'cam',D.me,{msg:devMsg,peers:l=>{const was=D.main;D.main=l.some(x=>x.role==='main');if(D.main&&!was){resend(true);status(true)}devUi()},status:s=>{D.conn=s;if(s==='on'){D.link.send({k:'hello'});status(true);resend(true)}devUi()}});
  setInterval(()=>{resend(false);status(false);img()},500);
  go('camlink')}
function devMsg(p){
  if(p.k==='gg')return window.Gegner?.amKam?.(p);
  if(p.k==='ack'){if(p.cid===D.cid){if(p.seq>D.acked){D.acked=p.seq;D.out=D.out.filter(e=>e.seq>D.acked);devSave()}else if(p.seq<D.seq)resend(true,p.seq)}return}
  if(p.k==='hb'){D.main=true;D.hbT=Date.now();const g=p.gate||'idle';if(g!==D.gate){if(g==='play'&&D.wst!=='shift')D.wstT=Date.now();   /* Bis eben sah sie nicht hin, die Zeit zählt neu. Verrutscht bleibt verrutscht, das sagt auch das Spielgerät */D.gate=g;devUi()}D.wantImg=!!p.img;if(Array.isArray(p.sh))D.sh=p.sh;devTu(p);if(p.soll?.length)window.CamLog?.soll(p.soll);window.Sammel?.link(p.sa,p.sw);D.ew=!!p.ew;D.kt=p.kt|0;D.w?.geuebt(!!D.kt);D.hbDa?.();if(p.dienst){D.di=true;window.Dienst?.set(p.dienst.k,p.dienst.bis,true)}else if(D.di){D.di=false;window.Dienst?.set(null,0,true)}
    if(p.fix&&p.fix.cid===D.cid){for(const[k,l]of Object.entries(p.fix.l||{}))if(D.fixed[k]!==l){D.fixed[k]=l;window.CamLog?.markEv(+k,String(l));if(p.fix.ja&&k in p.fix.ja)window.CamFrage?.antwort(D.cid+':'+k,!!p.fix.ja[k])}D.link.send({k:'fixok',cid:D.cid,l:p.fix.l});devUi()}
    if(Array.isArray(p.hand)){for(const q of p.hand){if(D.handR?.[q.id]===q.r)continue;(D.handR=D.handR||{})[q.id]=q.r;try{window.Fehlt?.antwort(q);window.CamLog?.hand(q.id,q)}catch(e){console.warn(e)}}D.link.send({k:'handok',l:p.hand.map(q=>[q.id,q.r])})}
    if(Array.isArray(p.gp)){for(const q of p.gp){if((D.gpR=D.gpR||[]).includes(q.id))continue;D.gpR=[...D.gpR,q.id].slice(-40);if(q.cid===D.cid)try{window.CamLog?.geprueft(q)}catch(e){console.warn(e)}}D.link.send({k:'gpok',l:p.gp.map(q=>q.id)})}
    if(p.ack&&p.ack.cid===D.cid&&p.ack.seq>D.acked){D.acked=p.ack.seq;D.out=D.out.filter(e=>e.seq>D.acked);devSave()}return}
  if(p.k==='cmd'){if(p.c==='rearm')rearm(true);else if(p.c==='restart')restart(true);else if(p.c==='leer')leer();return}
  if(p.k==='bye'){D.bye=true;devUi()}}
// Leer und dieselbe Aufnahme: zurückgenommen. Leer und schon die nächste: die alte bleibt stehen, bis die Pfeile gezogen sind
// Sieht die Kamera selbst eine leere Scheibe, kommt kein Ziehen mehr: Dann bleibt auch nichts stehen (zurück, geändert, weiter)
const frei=()=>{const w=D.w;return!w||!w.darts&&!w.voll&&!w.alt&&!w.ad.length};
function devTu(p){if('tu'in p)D.auf=p.tu?.g||null;if(!('tu'in p)||p.ew)D.tu=null;else if(p.tu?.l?.length)D.tu=p.tu.g===D.weg&&Date.now()-D.wegT<3000?null:p.tu;else if(D.tu&&(p.tu?.g===D.tu.g||frei()))D.tu=p.tu?{g:p.tu.g,l:[]}:null;
  D.mit='tu'in p&&!p.ew&&p.gate==='play';const k=devDarts().join()+(D.tu?.f?'!':'');if(k!==D.tk){D.tk=k;devUi()}}
function devDarts(){return D.main&&D.tu?D.tu.l.map(String):D.main&&D.mit?[]:D.darts.slice().reverse()}
function push(e){e.at=Date.now();D.seq++;const m={seq:D.seq,e,sent:0};D.out.push(m);devSave();send(m)}
function send(m){if(D.link.send({k:'ev',cid:D.cid,seq:m.seq,e:m.e,jz:Date.now()}))m.sent=Date.now()}
// Unbestätigtes erneut senden; nach Wiederverbinden oder Lücken-Meldung sofort ab der gemeldeten Nummer
function resend(now,from){if(D.link.state!=='on')return;const t=Date.now();for(const m of D.out){if(m.seq<=(from??D.acked))continue;if(now||t-m.sent>RESEND)send(m)}}
function devState(){return{k:'st',cid:D.cid,seq:D.seq,armed:!!(Cam.on&&D.w),lost:!!Cam.lost,w:Cam.stream?(Cam.on&&D.w?D.wst:'setup'):'off',darts:D.darts.slice(0,3),sk:+!!(D.darts.length||D.w?.darts),...(D.w?.husch?{hu:D.w.husch}:{}),...(steht()?{steht:1}:{}),...(Cam.dunkel()!=null?{dunkel:+Cam.dunkel(),licht:Cam.licht()}:{}),...(D.frage&&D.w?.voll?{frage:1}:{}),...(D.akku!=null&&D.akku<=.2?{akku:Math.round(D.akku*20)*5}:{})}}
// Bild eingefroren: Die Kamera liefert, aber es kommt seit 4 Sekunden kein neues Bild
let vt=-1,vtT=0;function steht(){if(!Cam.stream||document.hidden){vt=-1;vtT=Date.now();return false}if(video.currentTime!==vt){vt=video.currentTime;vtT=Date.now()}return Date.now()-vtT>4000}
if(DEV)navigator.getBattery?.().then(b=>{const f=()=>{D.akku=b.charging?null:b.level};f();b.onlevelchange=b.onchargingchange=f}).catch(()=>{})
function status(force){if(D.link.state!=='on')return;const s=devState(),k=JSON.stringify(s);if(!force&&k===D.sent&&Date.now()-D.stT<HB)return;D.sent=k;D.stT=Date.now();D.link.send({...s,jz:Date.now()})}
// Gelegentliches kleines Standbild: nur der Scheibenausschnitt, stark verkleinert, nur wenn das Hauptgerät es gerade zeigt
function img(){if(!D.wantImg||!Cam.stream||!work.width||D.link.state!=='on'||Date.now()-D.imgT<IMG)return;D.imgT=Date.now();
  try{let x0=0,y0=0,x1=work.width,y1=work.height;if(Cam.pts){const xs=Cam.pts.map(p=>p[0]),ys=Cam.pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*.62;
      x0=Math.max(0,cx-r);y0=Math.max(0,cy-r);x1=Math.min(work.width,cx+r);y1=Math.min(work.height,cy+r)}
    const c=document.createElement('canvas'),k=160/Math.max(x1-x0,y1-y0);c.width=Math.round((x1-x0)*k);c.height=Math.round((y1-y0)*k);c.getContext('2d').drawImage(work,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);
    D.link.send({k:'img',d:c.toDataURL('image/jpeg',.5)})}catch{}}
// Eigener Wächter: dieselbe Erkennung wie im Spiel, nur meldet er an das Hauptgerät statt ins Spiel
function watch(){D.w=new Watcher(Cam.cal,{state:s=>{if(s==='ready')D.voll=false;const f=!!D.w?.frag&&s==='voll';if(s!==D.wst||f!==D.frage){if(s!==D.wst)D.wstT=Date.now();D.wst=s;D.frage=f;devUi();status(true)}if(!D.locked||s==='ready')Frei.pruef(s,D.w)},
  dart:t=>{const h=hitAt(t.x,t.y),zt=window.CamLog?.zeiten(t);window.Fehlt?.selbst(h,zt);D.darts.unshift(lab(h));D.darts.length=Math.min(3,D.darts.length);push({t:'dart',...(t.erst?{erst:1,lg:window.CamLog?.lage()}:{}),...(zt?{zt}:{}),n:h.n,m:h.m,x:+t.x.toFixed(1),y:+t.y.toFixed(1),conf:t.field?(t.unsure?.5:Math.max(UNSURE,t.conf)):window.CamFrage?CamFrage.lesen(t,D.cid+':'+(D.seq+1)):t.conf,...(t.plen>0?{plen:t.plen}:{}),...(t.ki?.neu?{ki:1}:{})});devUi();status(true);window.Nah?.senden(p=>D.link.send(p))},
  steckt:()=>{document.dispatchEvent(new Event('pfeil-steckt'));D.link?.send({k:'steckt'})},verworfen:()=>{document.dispatchEvent(new Event('pfeil-verworfen'));D.link?.send({k:'verworfen'})},viel:()=>!!D.ew,blind:()=>push({t:'blind'}),hand:()=>push({t:'hand'}),prall:()=>push({t:'prall'}),
  farblos:()=>{if(!D.flW){D.flW=1;toast('Die Farben der Scheibe sind schlecht zu sehen. Die Kamera zählt trotzdem, schaut bei den ersten Pfeilen kurz hin.',6000)}},
  takeout:i=>{D.darts=[];D.weg=D.tu?.g;D.wegT=Date.now();D.tu=null;push({t:'pull',i});devUi();status(true)}});D.w.sure=!!Cam.sure;D.wst='init';D.wstT=Date.now();devUi()}
// Stecken noch Pfeile, wartet der Wächter, bis sie gezogen sind. Zweites Mal übernehmen heißt: die Scheibe ist leer
function rearm(remote){if(!Cam.stream||!Cam.pts)return;Cam.sure=!!(D.voll||D.w?.voll);Cam.arm();D.voll=!Cam.sure&&Cam.voll();
  toastDev(D.voll?'Es stecken noch Pfeile. Zieh sie, dann übernehme ich die leere Scheibe von selbst.':remote?'Leere Scheibe wird neu übernommen. Scheibe frei lassen.':'Leere Scheibe übernommen. Scheibe frei lassen.')}
// Nach einem Ausfall mit dem alten Wächter weiterzählen (Cam.fort). Läuft die Kamera noch und jemand startet sie neu, fängt sie frisch an
// Vorher beim Spielhandy nachfragen, welche Aufnahme gerade läuft: Der letzte Stand kann vom vorigen Spieler sein. Ohne Antwort geht es nach einer Sekunde weiter
const frisch=()=>new Promise(r=>{const t=setTimeout(r,1000);D.hbDa=()=>{clearTimeout(t);D.hbDa=null;r()};if(!D.link?.send({k:'hello'}))D.hbDa()});
const fort=()=>{if(D.w)D.w=Cam.fort(D.w,D.alt,D.auf,D.tu&&D.tu.g===D.auf?D.tu.l.length:0)};
async function restart(remote){const pts=Cam.pts,aus=Cam.lost||steht();try{Cam.stop();const f=aus&&frisch();await Cam.start();await f;if(pts&&pts.length)Cam.pts=pts;Cam.arm();if(aus)fort();if(remote)toastDev('Kamera neu gestartet.')}catch{toastDev('Kamera ließ sich nicht starten.')}devUi()}
// „Ja, sie ist leer“, hier oder am Hauptgerät getippt
function leer(){if(!D.w?.voll)return;D.w.leer();if(!D.w.einmal)Cam.sure=true;if(Frei.offen())closeModal()}
const toastDev=t=>toast(t,3000);
async function wake(){try{D.lock=await navigator.wakeLock?.request('screen')}catch{}}
function full(){try{const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch{}}

function vLink(){const armed=Cam.on&&D.w;
  if(!Cam.stream&&!Cam.lost)return`<div class="cl-dev-start wrap col"><span class="label">Kamera-Gerät</span><h1>Dieses Handy filmt die Scheibe</h1>
    <p class="soft">Gekoppelt mit Code <b class="num">${fmt(D.code)}</b>. Gespielt, gezählt und korrigiert wird auf dem anderen Handy.</p>
    <div class="cl-conn" id="clDConn"></div>
    <ol class="steps"><li>Handy fest hinstellen, etwa 1 bis 1,5 m vor der Scheibe und seitlich außerhalb der Flugbahn.</li><li>Kamera starten und die Scheibe finden lassen.</li><li>Leere Scheibe übernehmen. Danach sperrt sich der Bildschirm gegen versehentliches Antippen.</li></ol>
    <button class="btn-acc" data-act="clDStart">${ico('cam',20)} Kamera starten</button><p class="soft" id="clDErr" role="status"></p></div>`;
  return`<div class="cl-run${D.locked&&armed?' locked':''}" id="clRun">
    <div class="cl-top"><span class="cl-dot" id="clDDot"></span><span id="clDConn"></span><span class="grow"></span><span class="num soft">${fmt(D.code)}</span></div>
    <div class="cl-big" role="status"><i id="clDZ"></i><b id="clDBig"></b><small id="clDSub"></small></div>
    <div class="cl-darts" id="clDDarts"></div>
    <div class="cl-ctl" id="clDCtl"><button data-act="clDSetup">Einrichtung</button><button data-act="clDRearm">Leere Scheibe übernehmen</button><button data-act="clDRestart">Kamera neu starten</button><button data-act="camLog" id="clDLog" hidden>Spiel verschicken</button><button class="btn-acc" data-act="clDLock">${ico('lock',18)} Sperren</button></div>
    <div class="cl-lock" id="clLock" aria-label="Bildschirm gesperrt. Zum Entsperren 1,5 Sekunden gedrückt halten."><div class="cl-hold"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="p" cx="22" cy="22" r="19"/></svg>${ico('lock',18)}</div><span>Gesperrt. Zum Entsperren 1,5 s gedrückt halten.</span></div></div>`}
// Das andere Gerät meldet sich alle 3 Sekunden. Schweigt es 9 Sekunden, ist die Verbindung weg, auch wenn die Leitung noch offen aussieht
const netzDa=()=>D.conn==='on'&&D.main&&!D.bye&&Date.now()-Math.max(D.hbT||0,D.wachT||0)<9000;
let nzOk=0;const steckt=()=>!!(D.darts.length||D.w?.darts||D.tu?.l?.length);
const devZ=()=>{const netz=netzDa();if(netz)nzOk=Date.now();return KamZ.handy({lost:Cam.lost,steht:video.readyState>1&&steht(),armed:!!(Cam.on&&D.w),netz,netzMs:nzOk?Date.now()-nzOk:1e9,ab:!!D.bye||D.conn==='on'&&D.main,steckt:steckt(),w:D.wst,ms:Date.now()-(D.wstT||Date.now()),gate:D.gate,fertig:!!D.tu?.f,dunkelOk:D.kt===2,licht:Cam.licht()?.[0]})};
// Wertet sie gerade nichts aus? Bei einer Hand vor der Scheibe bleibt das Schild, wie es ist, der Satz darunter darf aber nichts versprechen
const stockt=()=>D.gate==='play'&&['move','blocked','shift'].includes(D.wst)&&Date.now()-(D.wstT||0)>=2000;
let zWar='';if(DEV)setInterval(()=>{const zg=devZ(),k=[zg,netzDa(),stockt(),Cam.licht()?.[0]>0].join('|');KamZ.merk(...zg);if(k!==zWar){zWar=k;devUi()}},400);
function devUi(){if(!DEV)return;drawPill();
  const cn=$('clDConn');if(cn)cn.textContent=D.bye?'Das Hauptgerät hat die Kopplung beendet':D.conn!=='on'?'Keine Verbindung, versuche es weiter':netzDa()?'Verbunden mit dem Hauptgerät':D.main?'Das Hauptgerät antwortet nicht':'Wartet auf das Hauptgerät';
  if(view!=='camlink')return;
  const run=$('clRun');if(!run)return;
  const armed=!!(Cam.on&&D.w);
  run.classList.toggle('locked',D.locked&&!!armed);
  const dot=$('clDDot');dot.dataset.s=D.conn==='on'&&D.main?'on':'off';
  const[z,g]=devZ(),netz=netzDa();dot.dataset.s=netz?'on':'off';
  const sub=Cam.lost?'Halte das Schloss gedrückt und tippe auf „Kamera neu starten“. Am anderen Gerät geht es auch.':!armed?'Tippe auf „Einrichtung“ und übernimm die leere Scheibe.'
    :g==='steht'?'Halte das Schloss gedrückt und tippe auf „Kamera neu starten“.'
    :g==='netz'?D.conn!=='on'?'Prüfe hier das Internet.':'Ist die App am Spielgerät offen?'
    :z==='zieh'?D.frage?'Ist die Scheibe leer? Antworte am anderen Gerät oder entsperre hier.':D.wst==='voll'&&!D.tu?.f?'Es stecken noch Pfeile. Zieh sie, dann geht es los.':'Danach geht es weiter.'
    :z==='sucht'||g==='init'?'Lass die Scheibe kurz frei.':g==='move'&&Cam.licht()?.[0]>0?'Mach mehr Licht an und stell das Handy fest hin.':z==='achtung'?'Steht jemand davor? Sonst schau nach, ob das Handy noch richtig steht.':z==='hilfe'?D.wst==='shift'?'Stell es fest hin und tippe auf „Einrichtung“.':D.wst==='blocked'?'Geh kurz aus dem Bild, dann geht es weiter.':'Stell das Handy fest hin.'
    :z==='dunkel'||z==='finster'?'Eine Lampe auf die Scheibe hilft.':stockt()?'Einen Moment, die Scheibe ist nicht ruhig zu sehen.':D.gate==='play'?'Deine Pfeile zählen.':D.gate==='bot'?'Der Gegner ist dran.':'Starte das Spiel am anderen Gerät.';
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
go=function(v,arg){
  if(DEV&&v!=='camera'){view='camlink';clearTimeout(botTimer);closeModal();document.body.classList.add('playing');$('nav').innerHTML='';$('app').innerHTML=vLink();scrollTo(0,0);drawPill();bindLock();devUi();return}
  return _go.apply(this,arguments)};
const _arm=Cam.arm.bind(Cam);
Cam.arm=function(){const r=_arm.apply(this,arguments);if(DEV){watch();D.darts=[];D.locked=true;status(true)}return r};
const _stop=Cam.stop.bind(Cam);
Cam.stop=function(){const r=_stop.apply(this,arguments);if(DEV){if(D.w)D.alt={w:D.w,t:Date.now(),k:D.auf};D.w=null;status(true);if(view==='camlink')devUi()}return r};
const _loop=Cam.loop;
Cam.loop=function(g){const r=_loop.apply(this,arguments);
  // Kamera-Gerät: in der ruhigen Ansicht auswerten, solange auf dem Hauptgerät ein Mensch am Zug ist
  if(DEV&&view==='camlink'&&this.on&&D.w&&this.stream&&D.gate==='play'&&video.readyState>1&&(g===undefined||g===this.gen)){try{D.w.feed(wx.getImageData(...D.w.stab.box()).data,()=>wx.getImageData(0,0,work.width,work.height).data)}catch{}}
  return r};
const _pill=drawPill;
drawPill=function(){_pill();const b=$('camPill');if(!b)return;
  if(DEV){b.hidden=false;b.textContent=D.conn==='on'&&D.main?'Gekoppelt':'Nicht verbunden';b.className=D.conn==='on'&&D.main?'on':'wait';return}
  if(M.room&&!Cam.stream){b.hidden=false;b.textContent='Handy: '+(M.peer?(M.st?.lost?'Kamera verloren':M.st?.armed?SHORT[M.st.w]||'verbunden':'Einrichtung'):'getrennt');b.className=stCls()==='off'?'':stCls()}};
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
  clPair:()=>{closeModal();pairModal()},clGo:()=>{closeModal();if(ready4()&&view!=='einwerfen'&&view!=='game')go(G&&G.over===null?'game':'play')},clShare:()=>share(),clCopy:()=>copy(),
  clEnd:()=>{mainClose();closeModal();toast('Kamera-Handy getrennt.')},
  // Gemerkte Kopplung, aber das zweite Handy ist nicht da: ohne Umweg zur eigenen Kamera
  clSolo:()=>{mainClose();closeModal();ACT.camera()},
  clCmd:el=>{if(!M.link||!M.peer)return toast('Das Kamera-Handy ist nicht verbunden.');M.link.send({k:'cmd',c:el.dataset.c});if(el.dataset.c==='leer')return closeModal();toast(el.dataset.c==='rearm'?'Kamera übernimmt die leere Scheibe neu. Scheibe frei lassen.':'Kamera wird neu gestartet.')},
  clDStart:async()=>{full();wake();camFrom='camlink';try{await Cam.start();go('camera')}catch(e){Cam.stream=null;const el=$('clDErr');if(el)el.textContent=!isSecureContext||!navigator.mediaDevices?'Die Kamera läuft nur über eine https-Adresse.':e?.name==='NotAllowedError'?'Kein Zugriff auf die Kamera. Erlaube sie in den Browser-Einstellungen und versuch es erneut.':'Es wurde keine nutzbare Kamera gefunden.'}},
  clDSetup:async()=>{camFrom='camlink';if(!Cam.stream){try{await Cam.start()}catch{return toastDev('Kamera ließ sich nicht starten.')}}go('camera')},clDRearm:()=>rearm(false),clDRestart:()=>restart(false),clDLock:()=>lock()});
// Kamera-Gerät: Bild nach Rückkehr in den Vordergrund wieder anstoßen, verlorene Kamera neu starten, Verbindung prüfen
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(DEV){D.wachT=Date.now();D.link?.wake();if(Cam.lost&&!Cam.stream)Promise.all([Cam.revive(),frisch()]).then(([ok])=>{if(ok)fort();devUi()});wake()}else M.link?.wake()});
setInterval(()=>{if(!DEV&&M.link)hb(false)},300);

CL.zeichne=devUi;CL.empfange=devMsg;CL.handSchick=handSchick;CL.tipp=e=>push({t:'tipp',g:D.auf,...e});CL.fixBlind=fixBlind;CL.blindDa=blindDa;CL.zumKam=p=>M.link?.send(p);CL.zumHaupt=p=>D.link?.send(p);CL.geprueft=geprueft;CL.fixRec=(id,l)=>fixBack(recOf.get(id),l);CL.inject=e=>apply(e,0);CL.main=M;CL.devState=D;CL.open=c=>mainOpen(c||newCode());CL.close=mainClose;CL.pair=pairModal;
if(DEV)devInit();
else{const s=store.get('camlink',null);if(s&&s.room)mainOpen(s.room)}
})();
