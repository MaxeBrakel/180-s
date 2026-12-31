/* 180's – Online-Spiel: jeder an seiner eigenen Scheibe mit seinem Handy.
   Raum mit 6-stelligem Code und Link (?join=CODE), Warteraum mit Anwesenheit, bis zu 6 Spieler reihum.
   Übertragung über einen Supabase-Realtime-Kanal je Raum (Broadcast + Presence), keine eigenen Tabellen.
   Spielstand: Jeder zählt nur seine eigenen Aufnahmen. Eine Aufnahme wird erst gültig, wenn der Schiedsrichter
   (der Gastgeber, ohne ihn der erste anwesende Spieler der Sitzordnung) ihr eine fortlaufende Nummer gibt.
   Alle Geräte spielen dasselbe Protokoll mit denselben Regeln nach und kommen so zum selben Stand.
   Nach Neuladen oder Verbindungsabbruch wird das Protokoll neu abgeglichen und nachgespielt.
   Abgleich: Alle melden sich alle paar Sekunden kurz mit ihrem Stand (hello). Wer etwas Neueres hat, schickt es. Welcher Stand
   gilt, entscheidet eine feste Rangfolge (juenger, logRang), nie die Rolle: So kommen alle zum selben Ergebnis, egal wer zuerst da ist.
   Entscheiden darf nur, wer verbunden ist und sich seit dem Verbinden abgeglichen hat (darf). Und nur ihm wird geglaubt (leitet):
   Räume, Starts und Protokolle von anderen Mitspielern werden nicht übernommen. */
(function(){
const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789',MAXP=6,CLOCKS=[0,30,45,60,90];
const myId=(()=>{let v=store.get('onId',null);if(typeof v!=='string'||!/^\w{8,24}$/.test(v)){v=uid()+uid();store.set('onId',v)}return v})();
const st0=store.get('online',null);
const ON=window.ON={me:myId,kam:{},code:null,room:null,log:[],pid:null,tp:null,conn:'off',pres:{},gone:{},pend:null,applying:false,sync:false,hoer:{},turnKey:'',turnAt:Date.now(),expired:false,left:false,err:''};
const save=()=>store.set('online',ON.code?{code:ON.code,room:ON.room,log:ON.log,pid:ON.pid,t:ON.t}:null);
/* Verwaister Raum: ohne laufendes Spiel und seit 12 Stunden war niemand sonst da. ON.t = zuletzt gebraucht */
const laeuft=()=>live()&&G.over===null,andere=()=>Object.keys(ON.pres).filter(id=>id!==myId),alt=()=>ON.code&&!laeuft()&&!andere().length&&!(Date.now()-ON.t<432e5);
const gebraucht=()=>{if(ON.code&&!(Date.now()-ON.t<6e4)){ON.t=Date.now();save()}};
const R=()=>ON.room;

/* ---------- Transport: ein Kanal je Raum. Austauschbar (window.OnlineTransport), z. B. für Tests. ---------- */
const Supa={open(code,h){
  const sb=window.CL?.sb;if(!sb)throw new Error('Keine Verbindung zum Server');
  const ch=sb.channel('d180:'+code,{config:{broadcast:{self:false,ack:true},presence:{key:myId}}});
  ch.on('broadcast',{event:'m'},({payload})=>h.msg(payload)).on('presence',{event:'sync'},()=>h.pres(ch.presenceState()));
  ch.subscribe(s=>h.status(s));
  return{send:m=>ch.send({type:'broadcast',event:'m',payload:m}).catch(()=>'error'),track:meta=>ch.track(meta).catch(()=>{}),close:()=>{try{sb.removeChannel(ch)}catch{}}}}};
const TP=()=>window.OnlineTransport||Supa;

/* ---------- Bereinigen, was aus dem Netz kommt ---------- */
const cleanCode=s=>{s=String(s||'').toUpperCase();const m=s.match(/JOIN=([A-Z0-9]{6})/);if(m)s=m[1];return[...s].filter(c=>ALPH.includes(c)).join('').slice(0,6)};
const cleanId=v=>typeof v==='string'&&/^\w{8,24}$/.test(v)?v:null;
const cleanName=v=>String(v??'').replace(/[<>"'&\u0000-\u001f]/g,'').trim().slice(0,16)||'Spieler';
const cleanMeta=m=>m&&typeof m==='object'?{name:cleanName(m.name),av:cleanAv(m.av)||{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},sh:item(m.sh)?.t==='shirt'?m.sh:'sh_black',lv:Math.max(1,Math.min(999,m.lv|0))}:null;
const SRC=['tap','cam','key','fix','auto'];
function cleanDart(d){if(!d||typeof d!=='object')return null;let n=d.n|0,m=d.m|0;
  if(!(n===0||n===25||(n>=1&&n<=20))||m<0||m>3)return null;if(n===0||m===0){n=0;m=0}if(n===25&&m>2)return null;
  const o={n,m,src:SRC.includes(d.src)?d.src:'tap'};if(isFinite(d.x)&&isFinite(d.y)&&d.x!=null&&d.y!=null){o.x=Math.max(-240,Math.min(240,+(+d.x).toFixed(1)));o.y=Math.max(-240,Math.min(240,+(+d.y).toFixed(1)))}return o}
function cleanOpts(o){o=o&&typeof o==='object'?o:{};const pick=(v,l,d)=>l.includes(v)?v:d;
  return{mode:pick(o.mode,['x01','cricket'],'x01'),start:pick(+o.start,[301,501,701],501),out:pick(+o.out,[1,2,3],2),legs:pick(+o.legs,[1,2,3,4,5,7],1),sets:pick(+o.sets,[0,2,3,4],0),
    rounds:pick(+o.rounds,[15,20,25],20),clock:pick(+o.clock,CLOCKS,60),first:pick(o.first,['rand','list','bull'],'rand')}}
// Stand des Ausbullens: wer wirft, wo die Pfeile stecken, Ergebnis der Runde
function cleanBull(b){if(!b||typeof b!=='object')return null;const L=a=>(Array.isArray(a)?a:[]).map(cleanId).filter(Boolean).slice(0,MAXP),id=cleanId(b.id),order=L(b.order),dran=L(b.dran).filter(i=>order.includes(i));
  if(!id||order.length<2||!dran.length)return null;const w={};for(const i of dran)if(b.w?.[i])w[i]=Bull.wurf(b.w[i]);
  const a=b.aus&&['stechen','ende'].includes(b.aus.art)?{art:b.aus.art,ids:L(b.aus.ids),order:L(b.aus.order)}:null;
  return{id,order,dran,w,runde:Math.max(1,b.runde|0),aus:a&&a.ids.length&&a.order.length>1?a:null}}
function cleanRoom(r){
  if(!r||typeof r!=='object'||r.code!==ON.code)return null;
  const order=[...new Set((Array.isArray(r.order)?r.order:[]).map(cleanId).filter(Boolean))].slice(0,MAXP*2);
  const seats=Array.isArray(r.seats)?r.seats.map(cleanId).filter(Boolean).slice(0,MAXP):null;
  const names={},meta={};for(const id of new Set([...order,...(seats||[])])){names[id]=cleanName(r.names?.[id]);const m=cleanMeta(r.meta?.[id]);if(m)meta[id]=m}
  const host=cleanId(r.host);if(!host)return null;
  const bull=r.status==='bull'?cleanBull(r.bull):null;
  return{code:ON.code,host,order,names,meta,o:cleanOpts(r.o),status:r.status==='game'&&seats&&seats.length>=2?'game':bull?'bull':'lobby',bull,gid:cleanId(r.gid),seats,ver:Math.max(0,r.ver|0),nr:Math.max(0,r.nr|0),von:cleanId(r.von),t0:+r.t0||0}}
function cleanEntry(e){
  if(!e||typeof e!=='object'||!['v','skip','r'].includes(e.k))return null;const by=cleanId(e.by),pid=cleanId(e.pid);if(!by||!pid)return null;
  const o={k:e.k,by,pid,s:e.s|0,a:cleanId(e.a)};if(e.k!=='r'){const d=(Array.isArray(e.d)?e.d:[]).slice(0,3).map(cleanDart);if(d.some(x=>!x))return null;o.d=e.k==='skip'?[]:d}
  if(e.k==='r'&&e.kick)o.kick=1;return o}

/* ---------- Wer ist da, wer entscheidet ---------- */
// Beim Verbinden kommt die Anwesenheit manchmal erst nach der ersten Nachricht: Wer gerade etwas geschickt hat, ist da
const here=id=>id===myId||!!ON.pres[id]||Date.now()-(ON.hoer[id]||0)<3000;
const nameOf=id=>R()?.names?.[id]||ON.pres[id]?.name||'Spieler';
const rang=()=>{const r=R();return[...new Set([...(r.status==='game'&&r.seats||[r.host]),...r.order])]};
function authority(ohne){const r=R();if(!r)return myId;const ord=rang().filter(i=>i!==ohne);return ord.find(wach)||ord.find(here)||myId}
// Ein schlafendes Handy steht noch eine Weile als verbunden da, meldet sich aber nicht mehr
const wach=id=>id===myId||here(id)&&Date.now()-(ON.hoer[id]||0)<25000;
const isAuth=()=>authority()===myId;
const darf=()=>isAuth()&&ON.conn==='on'&&ON.sync;
/* Wessen Raum, Start oder Protokoll gilt für mich? Nur das des Leiters. Bin ich es selbst, glaube ich meiner Vertretung nur dann,
   wenn ich wirklich weg war: nach dem Verbinden oder Aufwachen, bis ich mich abgeglichen habe. */
const leitet=id=>{const l=authority();return l===myId?(!ON.sync||ON.taub)&&authority(myId)===id&&id!==myId:l===id};
/* Rangfolge der Stände: mehr gestartete Spiele, dann höhere Version, bei Gleichstand entscheidet, von wem sie ist */
const juenger=(a,b)=>!b||((a.nr-b.nr)||(a.ver-b.ver)||((a.von||'')>(b.von||'')?1:(a.von||'')<(b.von||'')?-1:0))>0;
const neuer=()=>{const r=R();r.ver++;r.von=myId;save()};
/* Protokolle desselben Spiels: das längere gilt, bei gleicher Länge das mit mehr geworfenen Aufnahmen, dann der Fingerabdruck */
const abdruck=L=>{let h=7;for(const e of L)for(const c of e.pid)h=(h*31+c.charCodeAt(0))>>>0;return h};
const logRang=(a,b)=>(a.length-b.length)||(a.filter(e=>e.k==='v').length-b.filter(e=>e.k==='v').length)||(abdruck(a)-abdruck(b));
const seated=()=>!!R()?.seats?.includes(myId);
const live=()=>!!(G&&G.online&&R()&&G.online.gid===R().gid);
const curId=()=>live()&&G.over===null?G.online.seats[G.cur]:null;
const isOut=id=>!!G?.online?.out?.includes(id);
const myTurn=()=>live()&&G.over===null&&curId()===myId&&!ON.pend&&!isOut(myId);
function meMeta(){const p=me();return{id:myId,name:cleanName(p?.name),av:p?.av?Trikot.ohne(p.av,['ts']):null,sh:p?.eq?.shirt||'sh_black',lv:p?lvl(p.xp).l:1}}

/* ---------- Verbindung ---------- */
let retryT=null,syncT=null;
function send(m){if(!ON.tp)return;m.from=myId;try{ON.tp.send(m)}catch{}try{tabs?.postMessage({code:ON.code,m})}catch{}}
// Dieselbe Person mit zweitem Tab: läuft nur im eigenen Browser. Aus dem Netz gilt eine Nachricht unter der eigenen Kennung nie
const tabs=window.BroadcastChannel?new BroadcastChannel('180-online'):null;
if(tabs)tabs.onmessage=({data:d})=>{if(d?.code&&d.code===ON.code&&!ON.left&&['hello','state','need','commit','bye'].includes(d.m?.t))onMsg(d.m,true)};
function connect(){
  // Erst abhängen, dann schließen: supabase.js meldet beim Schließen sofort CLOSED, das darf keinen neuen Versuch auslösen
  const nr=ON.kanal=(ON.kanal||0)+1,alt=[ON.tp,ON.alt];ON.tp=ON.alt=null;for(const t of alt)try{t?.close()}catch{}
  clearTimeout(retryT);clearTimeout(syncT);ON.sync=false;
  if(!ON.code)return;ON.conn='connecting';ON.left=false;paint();const nur=f=>x=>{if(nr===ON.kanal&&!ON.left)f(x)};
  try{ON.tp=TP().open(ON.code,{msg:nur(onMsg),pres:nur(onPres),status:nur(onStatus)})}catch(e){ON.conn='off';ON.err=String(e.message||e);paint();retryT=setTimeout(connect,4000)}}
function onStatus(s){
  if(s==='SUBSCRIBED'){clearTimeout(retryT);ON.conn='on';ON.err='';ON.tp.track(meMeta());if(ON.frisch){ON.frisch=false;synchron();hello()}else abgleich();paint();return}
  if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(s)){ON.conn='off';ON.sync=false;paint();clearTimeout(retryT);retryT=setTimeout(connect,2500+Math.random()*1500)}}
window.OnBild={ich:myId,gid:()=>R()?.gid||null,hallo:()=>ON.conn==='on'&&hello(),
  // Mitspieler am Tisch, die gerade verbunden sind. zeigt: Hat der Mitspieler sein Kamerabild freigegeben?
  andere:()=>(R()?.seats||[]).filter(i=>i!==myId),mit:id=>id!==myId&&!!R()?.seats?.includes(id)&&seated()&&here(id)&&!isOut(id),zeigt:(id,v)=>v===undefined?!!ON.kam[id]:(ON.kam[id]=v),
  // Alle anderen, die im Raum gerade verbunden sind, auch Zuschauer. am: sitzt am Tisch und ist nicht ausgeschieden, auch wenn das Netz kurz weg ist
  raum:()=>[...new Set([...Object.keys(ON.pres),...(R()?.order||[]),...(R()?.seats||[])])].filter(i=>i!==myId&&here(i)),am:id=>!!R()?.seats?.includes(id)&&!isOut(id),
  berichtigt:()=>prueft()&&!!ON.frage.b,live:()=>{if(live())sendLive()},fraglich:()=>prueft(),
  // Das Berichtigen hat Zeit gekostet: Danach bleiben zum Ziehen oder für die übrigen Pfeile noch 15 Sekunden
  frist:()=>{if(myTurn())luft()},
  senden:m=>send({...m,gid:R()?.gid}),dran:()=>myTurn(),wer:()=>curId(),name:id=>nameOf(id),stand:()=>ON.log.length,
  // Figur eines Mitspielers von einem anderen Gerät
  look:pt=>{if(pt?.kind!=='net')return null;if(!G?.online)return pt.bild||null;const i=G.ps.findIndex(p=>p===pt||p.name===pt.name),id=G.online.seats?.[i],m=id&&(ON.pres[id]||R()?.meta?.[id]);return m?.av?{av:m.av,eq:{shirt:m.sh}}:pt.bild||null}};
// Das Aussehen der anderen am Spiel merken: Nach dem Verlassen des Raums zeigt das Ergebnis weiter ihre eigene Figur
const merkBild=()=>G.ps.forEach(p=>{const b=window.OnBild.look(p);if(b)p.bild=b});
function hello(){const r=R();send({t:'hello',gid:r?.gid||null,have:ON.log.length,h:abdruck(ON.log),ver:r?r.ver:-1,nr:r?.nr||0,von:r?.von||null,kam:window.Gegner?.bereit()?1:0,neu:!ON.sync||!r,meta:meMeta()})}
/* Nach Verbinden oder Aufwachen: erst den Stand der anderen holen. Antwortet niemand, gilt der eigene. */
function abgleich(){ON.sync=false;clearTimeout(syncT);const t0=Date.now();
  (function frag(){if(ON.sync||ON.conn!=='on')return;if(R()&&Date.now()-t0>4000)return synchron();hello();syncT=setTimeout(frag,1300)})()}
function synchron(){clearTimeout(syncT);if(ON.sync||ON.conn!=='on')return;ON.sync=true;pendPruefen();paint();
  const w=ON.will;ON.will=null;if(w&&Date.now()-w.at<8000&&!(live()&&G.over===null))w.f()}
function onPres(state){
  const p={};for(const k in state){const id=cleanId(k);if(!id||id===myId)continue;const m=cleanMeta(state[k]?.[0]);if(m)p[id]=m}
  const now=Date.now();for(const id in p)if(!ON.pres[id])ON.hoer[id]=now;for(const id in ON.pres)if(!p[id])delete ON.hoer[id];ON.pres=p;if(andere().length)gebraucht();fort();paint()}
function fort(){const now=Date.now();
  for(const id of new Set([...(R()?.host?[R().host]:[]),...(R()?.order||[]),...(R()?.seats||[])])){if(here(id))delete ON.gone[id];else ON.gone[id]=ON.gone[id]||now}}
function onMsg(m,tab){
  if(!m||typeof m!=='object'||!ON.code)return;const from=cleanId(m.from);if(!from||(from===myId)!==!!tab)return;
  if(!tab)ON.hoer[from]=Date.now();
  if(['state','full'].includes(m.t)&&R()&&rang().includes(from))antwortWeg(m.to);   // jemand hat schon geantwortet
  if(m.to&&m.to!==myId)return;
  try{switch(m.t){
    case'hello':ON.kam[from]=m.kam===1;return onHello(m,from);
    case'state':return onState(m,from);
    case'need':return R()&&send({t:'state',room:R(),log:ON.log,to:from});
    case'prop':return darf()&&onProp(m,from);
    case'commit':return onCommit(m,from);
    case'live':return onLive(m,from);
    case'bild':if(live()&&from===curId())window.Nah?.fremd(m,from);return;
    case'gg':return window.Gegner?.netz(m,from);
    case'bull':if(darf())bullWurf(from,m);return;
    case'bye':return onBye(from);
    case'full':if(!R()||!R().order.includes(myId)){leave(true);ON.err='Der Raum ist voll.';go('online')}return;
  }}catch(e){console.warn('online',e)}}

/* Jemand meldet sich mit seinem Stand. Wer sich meldet, kann sich nicht selbst antworten, auch wenn er der Gastgeber ist:
   Der Erste der übrigen antwortet sofort, die anderen springen ein, wenn keine Antwort kommt. */
const antwT={};
function antwortWeg(id){for(const k of id?[id]:Object.keys(antwT)){clearTimeout(antwT[k]);delete antwT[k]}}
function onHello(m,from){
  const r=R();if(!r)return;
  if(from===myId)return antworte(m,from);
  const l=rang().filter(i=>i!==from&&here(i)),i=Math.max(0,l.filter(wach).concat(l.filter(x=>!wach(x))).indexOf(myId));
  antwortWeg(from);if(!i)return antworte(m,from);antwT[from]=setTimeout(()=>{delete antwT[from];if(R())antworte(m,from)},700*i)}
function antworte(m,from){
  const r=R(),meta=cleanMeta(m.meta),sein={nr:m.nr|0,ver:'ver'in m?m.ver|0:-1,von:cleanId(m.von)};let changed=false;
  if(sein.ver>=0&&juenger(sein,r)){send({t:'need',to:from});return}
  if(from!==myId){
    if(!r.order.includes(from)){
      if(r.order.length>=MAXP&&r.status==='lobby')return send({t:'full',to:from});
      r.order.push(from);changed=true}
    if(meta&&(r.status==='lobby'||!r.seats?.includes(from))){if(r.names[from]!==meta.name||!r.meta[from]){r.names[from]=meta.name;r.meta[from]=meta;changed=true}}}
  if(changed){neuer();send({t:'state',room:r,log:ON.log});return paint()}
  const spiel=r.status==='game'&&m.gid===r.gid,anders=spiel&&((m.have|0)!==ON.log.length||'h'in m&&m.h!==abdruck(ON.log));
  if(m.neu||juenger(r,sein)||anders)send({t:'state',room:r,log:ON.log,to:from});
  if(anders&&(m.have|0)>=ON.log.length)send({t:'need',to:from})}
function onBye(from){const r=R();if(!r)return;
  if(from===myId){leave(true,true);return void(['online','game','bull'].includes(view)&&go('online'))}   // im anderen Tab verlassen
  const spielt=live()&&G.over===null&&r.seats?.includes(from);delete ON.pres[from];delete ON.hoer[from];antwortWeg(from);
  if(!darf())return paint();
  // Wer den Raum mitten im Spiel verlässt, gibt auf. Der Platz bleibt, damit die Reihenfolge stimmt.
  if(spielt){if(!isOut(from))commit({k:'r',by:from,pid:uid()+uid()});return paint()}
  if(r.order.includes(from)||r.host===from){r.order=r.order.filter(i=>i!==from);if(r.host===from)r.host=myId;neuer();send({t:'state',room:r,log:ON.log})}
  paint()}

function onState(m,from){
  const r=R(),tab=from===myId;
  // Wer dem Raum erst beitritt, kennt noch niemanden und nimmt die erste Antwort
  if(r&&!tab&&!leitet(from)){
    if(darf()&&m.room?.code===r.code&&(m.room.nr|0)<=r.nr&&(m.room.ver|0)>=r.ver&&(m.room.ver|0)<r.ver+1000){r.ver=m.room.ver|0;neuer();send({t:'state',room:r,log:ON.log})}   // der Leiter setzt sich durch
    else if((m.room?.nr|0)>r.nr||(m.room?.ver|0)>r.ver||m.log?.length>ON.log.length)nachfragen();   // Leitung wechselt vielleicht gerade
    return}
  const v=r&&[r.ver,r.nr,ON.log.length].join();adopt(m.room,m.log,!r||tab);if(!R())return;
  const n=v&&v!==[R().ver,R().nr,ON.log.length].join();if(!tab)synchron();if(n&&darf())send({t:'state',room:R(),log:ON.log})}
/* Raumstand übernehmen, wenn er in der Rangfolge weiter vorn liegt */
function adopt(room,log,alles){
  room=cleanRoom(room);if(!room)return;const r=R();
  if(juenger(room,r)){
    const newGame=room.status==='game'&&room.gid&&room.gid!==r?.gid;
    ON.room=room;
    if(!room.order.includes(myId))setTimeout(()=>ON.conn==='on'&&hello(),50);   // hier, aber nicht auf der Liste: neu melden
    if(newGame){const L=(Array.isArray(log)?log:[]).map(cleanEntry);ON.log=L.some(e=>!e)?[]:L;ON.pend=null;save();begin();return}}
  if(R().status==='game'&&Array.isArray(log)&&R().gid===room.gid)adoptLog(log,alles);
  save();paint();bullSicht()}
/* Eine Aufnahme unter meinem Namen, die ich nie geworfen habe? Eigene Vorschläge merkt sich das Gerät. */
const meine=()=>store.get('onPids',[]);
function fremd(e){if(e.k!=='v'||e.by!==myId||ON.log.some(x=>x.pid===e.pid)||meine().includes(e.pid))return false;
  if(!ON.warn){ON.warn=true;toast('Für dich wurde eine Aufnahme eingetragen, die nicht von dir ist. Sie zählt hier nicht.',5000)}return true}
function adoptLog(log,alles){
  const L=log.map(cleanEntry);if(L.some(e=>!e)||logRang(L,ON.log)<=0||!alles&&L.some(e=>fremd(e)))return;
  const alt=ON.log,n=alt.length,weiter=alt.every((e,i)=>e.pid===L[i].pid);
  if(weiter&&L.length===n+1&&live()){if(!passt(L[n]))return;ON.log=L;save();return applyEntry(L[n],true)}
  const g=G;ON.log=L;if(!rebuild(true)){ON.log=alt;G=g;saveG()}save()}

/* ---------- Schiedsrichter: Vorschläge prüfen und nummerieren ---------- */
function onProp(m,from){
  const r=R();if(!r||r.status!=='game'||m.gid!==r.gid)return;const e=cleanEntry(m.e);if(!e)return;
  const dup=ON.log.find(x=>x.pid===e.pid);if(dup)return send({t:'commit',gid:r.gid,e:dup});
  if((m.base|0)!==ON.log.length||!valid(e,from))return send({t:'state',room:r,log:ON.log,to:from});
  commit(e)}
// Siegpfeil unsicher: Seit wann steht „Stimmt nicht?“ beim Werfer (t), seit wann ist das Berichtigen offen (b), wann war es das zum ersten Mal (e)? Beim Schiedsrichter kann es der eigene Pfeil sein
const frage=id=>id===myId?window.SiegFrage?.eigen()?{t:ON.eigenT||Date.now(),b:SiegFrage.offen()?ON.eigenB||Date.now():0,e:ON.eigenE}:null:prueft()?{t:ON.frage.t,b:ON.frage.b?ON.frage.bt:0,e:ON.frage.e}:null;
// Zu lange? Mit Wurfuhr erst, wenn sie abgelaufen ist, gezählt ab dem ersten Öffnen, sonst ließe sie sich mit Auf und Zu anhalten. Ohne Uhr nur, wenn das Berichtigen liegen bleibt: Wer einfach feiert, dem nimmt keiner den Sieg weg
const zuLang=(id,uhr,warten)=>{const f=frage(id),l=clockLeft(),alt=t=>!!t&&Date.now()-t>warten;return l!=null?l<-uhr&&(!f||alt(f.e||f.t)):!!f&&alt(f.b)};
function valid(e,from){
  if(!passt(e))return false;if(from===e.by)return e.k!=='skip'&&!e.kick;
  // Über andere bestimmen nur Mitspieler, und nur wenn der Betroffene wirklich fehlt oder weit über der Zeit ist
  if(e.k==='v'||!G.online.seats.includes(from)||isOut(from))return false;const weg=here(e.by)?0:Date.now()-(ON.gone[e.by]||Date.now());
  return e.k==='skip'?weg>15000||zuLang(e.by,10,40000):!!e.kick&&weg>50000}
// Passt der Eintrag zum Spielstand? Werfen und überspringen geht nur bei dem, der dran ist
function passt(e){return live()&&G.over===null&&G.online.seats.includes(e.by)&&!isOut(e.by)&&(e.k==='r'||curId()===e.by)}
function commit(e){e.s=ON.log.length;e.a=myId;ON.log.push(e);save();send({t:'commit',gid:R().gid,e});applyEntry(e,true)}
function propose(e){
  e.pid=uid()+uid();store.set('onPids',[...meine(),e.pid].slice(-400));
  if(darf()){if(valid(e,myId))commit(e);return}
  ON.pend={e,base:ON.log.length,at:0};sendProp();if(view==='game')updPlay()}
/* Eigener offener Vorschlag nach jeder Änderung am Protokoll: erledigt, überholt oder an neuer Stelle noch einmal schicken */
function pendPruefen(){const p=ON.pend;if(!p||!live())return;const neu=ON.log.slice(p.base);
  if(neu.some(x=>x.pid===p.e.pid||x.by===p.e.by)||!valid(p.e,myId)){ON.pend=null;
    if(p.e.k==='v'&&!neu.some(x=>x.pid===p.e.pid)&&neu.some(x=>x.by===myId&&x.k==='skip'))toast('Du wurdest übersprungen. Deine Aufnahme kam zu spät und zählt nicht.',4000);return}
  p.base=ON.log.length;if(darf()){ON.pend=null;commit(p.e)}else sendProp()}
function sendProp(){const p=ON.pend;if(!p||ON.conn!=='on')return;p.at=Date.now();send({t:'prop',gid:R().gid,base:p.base,e:p.e})}
let nachT=0;
function nachfragen(){nachT=nachT||setTimeout(()=>{nachT=0;if(ON.conn==='on')hello()},1500)}
function onCommit(m,from){
  const r=R();if(!r||m.gid!==r.gid)return;const e=cleanEntry(m.e);if(!e)return;
  // Nur der Schiedsrichter vergibt Nummern. Wechselt die Rolle gerade, klärt es der nächste Abgleich
  if(from!==myId&&!leitet(from))return nachfragen();
  if(e.s===ON.log.length){if(from!==myId&&fremd(e))return;if(!passt(e))return hello();ON.log.push(e);save();applyEntry(e,true);return}
  if(e.s<ON.log.length){if(ON.log[e.s].pid!==e.pid)hello();return}
  hello()}

/* ---------- Live-Pfeile der anderen ---------- */
let liveT=null;
function sendLive(){clearTimeout(liveT);liveT=setTimeout(()=>{if(!live()||curId()!==myId)return;send({t:'live',gid:R().gid,s:ON.log.length,d:G.turn.filter(d=>d.src!=='auto').map(cleanDart).filter(Boolean),...(window.SiegFrage?.eigen()?{f:1,...(SiegFrage.offen()?{b:1}:{})}:{})})},40)}
// Beim Werfer steht gerade „Stimmt nicht?“ (js/siegfrage.js, f). Gefeiert wird hier trotzdem sofort. Tippt er darauf (b), endet der Jubel auch hier
const runde=()=>live()?R().gid+'|'+ON.log.length:'';
const prueft=()=>!!ON.frage&&ON.frage.k===runde()&&curId()!==myId;
// Nach der Antwort gilt auf allen Geräten dieselbe Frist, sonst könnte der Gegner einen bestätigten Sieg überspringen
const luft=()=>{const l=clockLeft();if(l!=null&&l<15){ON.turnAt=Date.now()-(R().o.clock-15)*1000;ON.expired=false}};
function onLive(m,from){
  if(!live()||m.gid!==R().gid||(m.s|0)!==ON.log.length||curId()!==from)return;
  const d=(Array.isArray(m.d)?m.d:[]).slice(0,3).map(cleanDart);if(d.some(x=>!x))return;
  const v=window.Nah?.stand(),war=prueft();if(m.f===1){const b=war&&ON.frage.b;if(!war)ON.frage={k:runde(),t:Date.now()};ON.frage.b=m.b===1;ON.frage.bt=ON.frage.b?ON.frage.bt||Date.now():0;ON.frage.e=ON.frage.e||ON.frage.bt;if(ON.frage.b&&!b)window.SiegFrage?.still()}else{ON.frage=null;if(war)luft()}
  ON.lastLive=Date.now();showDarts(d,v);if(view==='game')updPlay()}
function showDarts(d,v=window.Nah?.stand()){
  sel=null;const same=G.turn.length<=d.length&&G.turn.every((x,i)=>x.n===d[i].n&&x.m===d[i].m);
  // Gegner hat korrigiert: Pfeile tauschen, gefeiert wird nur, was dadurch besser geworden ist
  if(!same&&d.length<=G.turn.length){G.turn=d.map(x=>({...x}));saveG();if(v?.win&&!judge().win)window.SiegFrage?.still();window.Nah?.nach(v);return}
  const was=ON.applying;ON.applying=true;try{if(!same)G.turn=[];for(let i=G.turn.length;i<d.length;i++)throwDart({...d[i]},'net')}finally{ON.applying=was}
  G.turn=d.map(x=>({...x}));saveG()}

/* ---------- Protokoll anwenden ---------- */
function quiet(fn){const s=[say,sayLater,flash,confetti,toast,sfx];say=sayLater=flash=confetti=toast=sfx=()=>{};window.__still=true;try{return fn()}finally{window.__still=false;[say,sayLater,flash,confetti,toast,sfx]=s}}
function step(darts){
  G.turn=darts.map(d=>({...d}));while(!judge().done)G.turn.push({n:0,m:0,src:'auto'});
  const j=judge(),p=cur();G.turn.slice(0,j.used).forEach(d=>G.log.push({p:G.cur,n:d.n,m:d.m,x:d.x,y:d.y,src:d.src,leg:G.leg}));
  const nv=G.visits.length;MODES[G.mode].apply(G,p,j);G.turn=[];if(G.visits.length>nv)G.visits[G.visits.length-1].u=j.used}  // u wie in next(): eingetragene Pfeile
function settle(){
  // Wer aufgegeben hat, wird übersprungen; bleibt nur einer übrig, hat er gewonnen.
  const act=G.online.seats.map((id,i)=>isOut(id)?-1:i).filter(i=>i>=0);
  if(G.over===null&&act.length===1)G.over=act[0];
  let guard=0;while(G.over===null&&isOut(G.online.seats[G.cur])&&guard++<20)step([])}
function applyEntry(e,loud){
  if(!live())return;const frag=!!window.SiegFrage?.eigen();ON.applying=true;
  try{
    if(e.k==='r'){G.online.out=[...new Set([...(G.online.out||[]),e.by])];if(loud)toast(`<b>${esc(nameOf(e.by))}</b> ${e.kick?'ist nicht mehr dabei.':'hat aufgegeben.'}`)}
    else if(loud&&G.over===null){if(e.by!==myId){ON.frage=null;showDarts(e.d)}else G.turn=e.d.map(x=>({...x}));if(e.k==='skip'&&e.by===myId&&frag)toast('Du wurdest übersprungen. Deine Aufnahme zählt nicht.',4000);sel=null;next()}
    else if(G.over===null)step(e.d);
    G.online.n=(G.online.n||0)+1;const o0=G.over;settle();
    if(loud&&G.over!==null&&o0===null&&!G.rec)finishGame();
  }finally{ON.applying=false}
  saveG();if(ON.pend&&ON.pend.base<ON.log.length)pendPruefen();if(loud&&view==='game')updPlay();paint()}
function partsOf(r){return r.seats.map(id=>id===myId&&prof(ON.pid)?{kind:'p',pid:ON.pid,name:r.names[id]}:{kind:'net',name:r.names[id]})}
function optsOf(o){return o.mode==='cricket'?{rounds:o.rounds}:{start:o.start,out:o.out,legs:o.legs,sets:o.sets||0,bo:0}}
const recd=()=>store.get('onRec',[]);
function rebuild(keepTurn){
  const r=R();if(!r||r.status!=='game')return false;let gut=true;
  const old=G&&G.online&&G.online.gid===r.gid?{turn:G.turn,n:G.online.n,dbl:G.dbl,co:G.co,sf:G.sf}:null;
  quiet(()=>{
    G=newGame(r.o.mode,optsOf(r.o),partsOf(r));G.t0=r.t0||Date.now();MODES[G.mode].init(G);
    G.online={code:r.code,gid:r.gid,seats:[...r.seats],me:myId,out:[],n:0};G.ps.forEach((p,i)=>p.net=r.seats[i]);
    HIST=[];sel=null;
    for(const e of ON.log){if(G.over===null&&e.k!=='r'&&r.seats[G.cur]!==e.by){gut=false;break}if(e.k==='r')G.online.out=[...new Set([...G.online.out,e.by])];else if(G.over===null)step(e.d);settle();G.online.n++}
  });
  if(!gut){if(keepTurn)return false;ON.log=ON.log.slice(0,G.online.n);save()}   // passt nicht zum Spiel: nur bis zur Bruchstelle
  merkBild();
  if(old){if(old.dbl)G.dbl=old.dbl;if(old.co)G.co=old.co}  // Doppelquote und Coach-Daten stehen nicht im Protokoll
  if(G.over!==null)G.rec=recd().includes(r.gid)||!seated();
  if(keepTurn&&old&&old.n===ON.log.length&&G.over===null&&Array.isArray(old.turn)){G.turn=old.turn;if(old.sf)G.sf=old.sf}
  saveG();
  if(G.over!==null&&!G.rec)finishGame();
  if(ON.pend&&ON.pend.base<ON.log.length)pendPruefen();
  if(view==='game')updPlay();paint();return true}
function begin(){
  const r=R();if(!r||r.status!=='game')return;
  if(seated()&&!prof(ON.pid))ON.pid=me()?.id||null;
  const vomBull=view==='bull';rebuild(false);if(!vomBull)Cam.rearm?.();
  if(G.over===null&&!ON.log.length){go('game');say(`Game on! ${cur().name} beginnt`);toast(seated()?'Online-Spiel läuft. Jeder zählt an seiner Scheibe.':'Du schaust zu.')}
  else if(view==='online'||view==='bull')go('game');
  if(vomBull&&seated())Bull.starte(()=>{})}

/* ---------- Eingriffe in die App ---------- */
const _throw=throwDart;
throwDart=function(d,src){
  if(G?.online&&!ON.applying){if(!myTurn())return}
  const r=_throw.apply(this,arguments);
  if(G?.online&&!ON.applying&&live())sendLive();
  return r};
const _next=next;
next=function(){
  if(G?.online&&!ON.applying){
    if(G.over!==null)return go('summary');
    if(!live()||!myTurn())return;
    sel=null;return propose({k:'v',by:myId,d:G.turn.filter(d=>d.src!=='auto').map(cleanDart).filter(Boolean)})}
  return _next.apply(this,arguments)};
const _undo=undo;
/* Letzten Schritt der eigenen Aufnahme zurücknehmen, samt Doppelquote (G.dbl) und Coach-Daten (G.co), die throwDart mitgezählt hat */
function undoDart(){let s=null;try{s=JSON.parse(HIST.pop())}catch{}
  if(s?.online?.gid===G.online.gid&&s.online.n===G.online.n&&s.cur===G.cur){G.turn=s.turn;G.dbl=s.dbl;G.co=s.co}else G.turn.pop()}
undo=function(){
  if(G?.online){if(myTurn()&&G.turn.length){if(sel!==null)sel=null;else undoDart();saveG();updPlay();sendLive()}
    else if(G.over===null)toast('Abgeschickte Aufnahmen lassen sich online nicht zurücknehmen.');return}
  return _undo.apply(this,arguments)};
const _finish=finishGame;
finishGame=function(){if(G?.online&&!G.rec){const l=recd().filter(x=>x!==G.online.gid);l.push(G.online.gid);store.set('onRec',l.slice(-30))}return _finish.apply(this,arguments)};
/* Online-Ergebnisse gelten nicht als kamerabestätigt: Kamera-Pfeile gehen mit Quelle „online“ statt „cam“ an den Server */
const _rec=recordGame;
recordGame=function(g){if(!g?.online)return _rec.apply(this,arguments);
  const keep=g.log.map(d=>d.src);g.log.forEach(d=>{if(d.src==='cam')d.src='online'});
  try{return _rec.apply(this,arguments)}finally{g.log.forEach((d,i)=>{d.src=keep[i]})}};
const _again=again;
again=function(){if(G?.online)return go('online');return _again.apply(this,arguments)};

/* Spielanzeige: Leiste mit Verbindung, Wurfuhr, Abwesenden */
const _vGame=vGame;
vGame=function(){const h=_vGame.apply(this,arguments);return G?.online?h.replace('<div id="scores">','<div id="onBar" class="onbar"></div><div id="scores">'):h};
const _upd=updPlay;
updPlay=function(){_upd.apply(this,arguments);if(!G?.online||view!=='game')return;
  const mine=myTurn(),over=G.over!==null;
  document.querySelectorAll('#scores .ps').forEach((el,i)=>{const id=G.online.seats[i],m=id===myId?null:(ON.pres[id]||R()?.meta?.[id]);
    if(m){const pl=el.querySelector('.pl');const old=pl&&pl.firstElementChild;if(old&&/^(svg|img)$/i.test(old.tagName)&&!old.dataset.on){const t=document.createElement('span');t.innerHTML=avatarSvg(m.av,{shirt:m.sh});const s=t.firstElementChild;if(s){s.dataset.on=1;old.replaceWith(s)}}}
    el.classList.toggle('on-out',isOut(id));el.classList.toggle('on-gone',!isOut(id)&&!here(id));
    const b=el.querySelector('.pl b');if(b&&!b.querySelector('.on-tag')){const tag=isOut(id)?'Raus':!here(id)?'Getrennt':id===myId?'Du':'';if(tag)b.insertAdjacentHTML('beforeend',` <span class="on-tag">${tag}</span>`)}});
  if(!over&&!mine){
    ['bMiss','bNext','bUndo'].forEach(k=>{const b=$(k);if(b)b.disabled=true});
    document.querySelectorAll('#turn button,#pad button').forEach(b=>b.disabled=true);
    const who=curId();$('hint').className='';
    $('hint').innerHTML=ON.pend?'Aufnahme wird übertragen …':isOut(myId)&&who!==myId?`Du bist raus. ${esc(nameOf(who))} wirft.`:`<span><b>${esc(nameOf(who))}</b> wirft an der eigenen Scheibe.</span>`;
    if(prueft()&&ON.frage.b)$('hint').innerHTML=`<span><b>${esc(nameOf(who))}</b> berichtigt den letzten Pfeil</span>`}
  else if(!over){const u=$('bUndo');if(u)u.disabled=!G.turn.length}
  paintBar()};
function clockLeft(){const c=R()?.o?.clock||0;if(!c||!live()||G.over!==null)return null;return c-(Date.now()-ON.turnAt)/1000}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
function paintBar(){
  const el=$('onBar');if(!el||!G?.online)return;const who=curId(),left=clockLeft(),gone=who&&!here(who)?Math.floor((Date.now()-(ON.gone[who]||Date.now()))/1000):0;
  const late=who!==myId&&zuLang(who,15,45000);
  const canSkip=who&&who!==myId&&seated()&&!isOut(myId)&&(gone>=20||late);
  const canKick=who&&who!==myId&&seated()&&!isOut(myId)&&gone>=60;
  const dot=ON.conn==='on'?'ok':ON.conn==='connecting'?'wait':'';
  el.innerHTML=`<div class="row on-row"><span class="cdot ${dot}"></span><span class="grow on-st">${ON.conn==='on'?`Online · Raum ${ON.code}`:ON.conn==='connecting'?'Verbinde …':'Keine Verbindung. Neuer Versuch läuft.'}</span>
    ${left!=null?`<span class="on-clock ${left<=10?'warn':''}" aria-label="Wurfuhr">${mmss(left)}</span>`:''}</div>
    ${who&&who!==myId&&!here(who)?`<div class="on-away"><span class="grow">${esc(nameOf(who))} ist nicht verbunden${gone?` · ${mmss(gone)}`:''}</span>${canSkip?'<button class="btn-sm" data-act="onSkip">Aufnahme überspringen</button>':''}${canKick?'<button class="btn-sm btn-ghost" data-act="onKick">Aus dem Spiel nehmen</button>':''}</div>`
      :late&&canSkip?`<div class="on-away"><span class="grow">${esc(nameOf(who))} ${prueft()&&ON.frage.b?'antwortet nicht':'ist über der Zeit'}.</span><button class="btn-sm" data-act="onSkip">Aufnahme überspringen</button></div>`:''}`}

/* Takt: Abgleich, Wurfuhr, erneutes Senden, Gastgeberwechsel */
let takt=Date.now(),leitK='';
setInterval(()=>{
  const jetzt=Date.now(),schlief=jetzt-takt>6000;takt=jetzt;
  if(!ON.code)return;
  // Das Gerät hat geschlafen: Der eigene Stand kann alt sein
  // Länger niemanden gehört, obwohl andere da sein sollen: Dann war ich selbst abgeschnitten
  const da=Object.keys(ON.pres),taub=da.length&&da.every(i=>jetzt-(ON.hoer[i]||0)>18000);if(!!taub!==!!ON.taub&&ON.conn==='on')abgleich();ON.taub=!!taub;
  suchen(jetzt,schlief);if(!ON.code)return;fort();
  if(ON.conn==='on'){if(schlief)abgleich();else if(ON.sync&&jetzt-(ON.hallo||0)>7000){ON.hallo=jetzt;hello()}}
  const lk=authority()+ON.sync;if(lk!==leitK){leitK=lk;paint()}
  const k=live()?R().gid+'|'+ON.log.length:'';if(k!==ON.turnKey){ON.turnKey=k;ON.turnAt=Date.now();ON.expired=false}
  if(ON.pend&&Date.now()-ON.pend.at>2500){if(darf()){const e=ON.pend.e;ON.pend=null;if(valid(e,myId))commit(e)}else sendProp()}
  const left=clockLeft();
  // Siegpfeil unsicher: Läuft die Uhr ab, zählt der Sieg, solange niemand widerspricht. Wird gerade berichtigt, trägt sie nichts ein. Der Gegner bekommt das Zeichen noch einmal, falls es verloren ging
  const eigen=!!window.SiegFrage?.eigen();if(eigen){ON.eigenT=ON.eigenT||Date.now();ON.eigenB=SiegFrage.offen()?ON.eigenB||Date.now():0;ON.eigenE=ON.eigenE||ON.eigenB;ON.eigenN=3}else ON.eigenT=ON.eigenB=ON.eigenE=0;
  if(myTurn()&&ON.eigenN>0&&jetzt-(ON.eigenS||0)>2500){ON.eigenS=jetzt;if(!eigen)ON.eigenN--;sendLive()}
  if(left!=null&&left<=0&&!ON.expired&&eigen){if(!SiegFrage.offen()&&!SiegFrage.jubel()){ON.expired=true;SiegFrage.buche()}}
  else if(left!=null&&left<=0&&!ON.expired&&myTurn()){ON.expired=true;toast('Zeit abgelaufen. Die restlichen Pfeile zählen als Daneben.');next()}
  const r=R();
  bullTakt();
  if(r&&!(live()&&G.over===null)&&r.host!==myId&&!here(r.host)&&ON.gone[r.host]&&Date.now()-ON.gone[r.host]>8000&&darf()){r.host=myId;neuer();send({t:'state',room:r,log:ON.log});paint()}
  if(view==='game'&&G?.online)paintBar();
},1000);
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('on-qr'))ON.qrOpen=e.target.open},true);

/* ---------- Raum erstellen, beitreten, verlassen ---------- */
const genCode=()=>{const a=new Uint32Array(6);crypto.getRandomValues(a);return[...a].map(x=>ALPH[x%ALPH.length]).join('')};
function localGameGuard(){return!(G&&!G.online&&G.over===null)||confirm('Dein laufendes Spiel wird dabei ersetzt. Weiter?')}
function create(){
  if(!window.CL?.sb){ON.err='Ohne Verbindung zum Server geht online nichts.';return go('online')}
  if(!me())return;if(!localGameGuard())return;leave(true);
  ON.t=Date.now();ON.code=genCode();ON.pid=me().id;ON.log=[];ON.err='';
  ON.room={code:ON.code,host:myId,order:[myId],names:{[myId]:cleanName(me().name)},meta:{[myId]:cleanMeta(meMeta())},o:cleanOpts(store.get('onO',{})),status:'lobby',gid:null,seats:null,ver:1,nr:0,von:myId,t0:0};
  save();ON.frisch=true;connect();go('online')}   // frisch: in einem neuen Raum gibt es nichts abzugleichen
function join(code){
  code=cleanCode(code);if(code.length!==6){ON.err='Der Code hat 6 Zeichen.';return go('online')}
  if(!window.CL?.sb){ON.err='Ohne Verbindung zum Server geht online nichts.';return go('online')}
  if(ON.code===code)return go(live()&&G.over===null?'game':'online');
  if(!me()||window.Start?.zu())return store.set('onJoin',code);
  if(!localGameGuard())return;
  if(ON.code&&live()&&G.over===null&&seated()&&!confirm('Du bist noch in einem anderen Online-Spiel. Verlassen?'))return;
  leave(true);ON.t=Date.now();ON.code=code;ON.pid=me().id;ON.room=null;ON.log=[];ON.err='';save();connect();go('online')}
/* Kein Raum zum Code: nicht ewig verbinden, auch nicht nach dem Neuladen. Zurück zur Eingabe, mit dem Grund */
function suchen(jetzt,schlief){
  if(R())return;if(!ON.suche||schlief)ON.suche={seit:jetzt,an:0};const s=ON.suche;if(ON.conn==='on')s.an=s.an||jetzt;
  const leer=s.an&&jetzt-s.an>6000;if(!leer&&jetzt-s.seit<15000)return;const code=ON.code;leave(true);
  ON.err=leer?`Kein Raum mit dem Code ${code} gefunden. Prüf den Code. Stimmt er, muss dein Mitspieler die App offen haben.`:'Keine Verbindung zum Server. Prüf dein Internet und versuch es noch einmal.';
  if(view==='online')go('online');else toast(ON.err,5000)}
function leave(silent,stumm){
  if(G?.online)merkBild();
  if(ON.code&&ON.tp&&!stumm)send({t:'bye'});ON.left=true;clearTimeout(retryT);clearTimeout(syncT);antwortWeg();ON.suche=null;
  if(ON.tp){const tp=ON.alt=ON.tp;setTimeout(()=>{if(ON.alt===tp)ON.alt=null;try{tp.close()}catch{}},300)}
  ON.tp=null;ON.code=null;ON.room=null;ON.log=[];ON.pend=null;ON.pres={};ON.kam={};ON.gone={};ON.hoer={};ON.sync=ON.frisch=false;ON.will=null;ON.conn='off';save();
  if(G?.online){if(G.over===null)G=null;else delete G.online;saveG()}
  if(!silent)go('play')}
function share(){
  const url=location.origin+location.pathname+'?join='+ON.code,text=`Spiel mit mir Darts in 180's. Raum ${ON.code}`;
  if(navigator.share)navigator.share({title:"180's",text,url}).catch(()=>{});
  else copy(url,'Link kopiert. Schick ihn per Nachricht.')}
function copy(t,ok){const fb=()=>{openModal(`<h2>Zum Kopieren</h2><p class="soft" style="margin:6px 0 12px">Text antippen, markieren und kopieren.</p><input readonly value="${esc(t)}" style="width:100%" data-alles><div class="list" style="margin-top:12px"><button data-act="closeM">Fertig</button></div>`);const e=document.querySelector('#modal [data-alles]');if(e)e.onfocus=()=>e.select()};
  try{navigator.clipboard.writeText(t).then(()=>toast(ok),fb)}catch{fb()}}
/* ---------- Ausbullen: Der Schiedsrichter sammelt die Würfe und führt Buch, js/bull.js zeigt es ---------- */
let bT=0,bK='',bFort={},bMein=null;
const bull=()=>R()?.status==='bull'?R().bull:null;
function bullSende(){const r=R();neuer();send({t:'state',room:r,log:ON.log});paint();bullSicht()}
function bullStart(ids){const r=R();for(const id of ids){const m=id===myId?cleanMeta(meMeta()):ON.pres[id];if(m){r.names[id]=m.name;r.meta[id]=m}}
  r.bull=Bull.neu(ids.slice(0,MAXP));r.status='bull';bFort={};bullSende()}
function bullSicht(){const b=bull();
  if(b){if(b.order.includes(myId)&&view!=='bull'&&view!=='camera'&&bK!==b.id){closeModal();go('bull')}bK=b.id;Bull.mal()}
  else if(view==='bull'&&!Bull.state().lokal&&R()?.status!=='game')go('online')}
function bullWurf(id,m){const b=bull();if(!b||m.id!==b.id||m.runde!==b.runde||b.aus||!b.dran.includes(id)||b.w[id])return;b.w[id]=Bull.wurf(m.d);bullFertig(b);bullSende()}
const bWeg=id=>{if(here(id)){delete bFort[id];return false}bFort[id]=bFort[id]||Date.now();return Date.now()-bFort[id]>15000};
function bullFertig(b){if(!b.aus&&b.dran.every(i=>b.w[i])){b.aus=Bull.werte(b);bT=Date.now()}}
function bullTakt(){const b=bull();if(!b)return;
  if(bMein&&bMein.id===b.id&&bMein.runde===b.runde&&!b.w[myId]&&Date.now()-bMein.at>2000)bullSenden();
  if(darf()){
    if(!b.aus){const f=b.dran.filter(i=>!b.w[i]&&bWeg(i));if(f.length){for(const i of f)b.w[i]={weg:1};bullFertig(b);bullSende()}}
    else{bT=bT||Date.now();if(Date.now()-bT>4200){bT=0;
      const da=b.aus.order.filter(here);
      if(b.aus.art==='ende'||da.length<2)startMatch(false,da);else{Bull.weiter(b);bullSende()}}}}
  Bull.mal()}
function bullSenden(){if(!bMein)return;bMein.at=Date.now();if(darf())bullWurf(myId,bMein);else send({t:'bull',id:bMein.id,runde:bMein.runde,d:bMein.d})}
window.OnBull={stand:bull,ich:myId,name:nameOf,leiter:()=>isAuth(),fehlt:b=>b.dran.filter(i=>!here(i)).length,
  warte:b=>bMein?.id===b.id&&bMein.runde===b.runde,wurf:d=>{const b=bull();if(b){bMein={id:b.id,runde:b.runde,d,at:0};bullSenden()}},
  auslosen:()=>{const b=bull();if(b&&isAuth())startMatch(false,shuffled(b.order.filter(here)))},
  abbruch:()=>{const r=R();if(r?.status!=='bull'||!isAuth())return;r.status='lobby';r.bull=null;bullSende()}};
function startMatch(rematch,fest){
  const r=R();if(!r||!isAuth())return;
  if(!darf()){ON.will={at:Date.now(),f:()=>startMatch(rematch,fest)};return toast('Die Verbindung wird noch aufgebaut, gleich geht es los.')}
  let ids=fest||r.order.filter(here);
  if(!fest&&r.o.first==='bull'&&ids.length>1)return bullStart(ids);
  if(fest){if(ids.length<2&&r.status==='bull'){r.status='lobby';r.bull=null;bullSende()}}
  else if(rematch&&r.seats){const prev=r.seats.filter(here),rot=prev.length?[...prev.slice(1),prev[0]]:[];ids=[...rot,...ids.filter(i=>!rot.includes(i))]}
  else if(r.o.first==='rand')ids=shuffled(ids);
  ids=ids.slice(0,MAXP);if(ids.length<2)return toast('Es müssen mindestens zwei Spieler im Raum sein.');
  const names={},meta={},used=new Set();
  for(const id of ids){let n=id===myId?cleanName(me()?.name):(ON.pres[id]?.name||r.names[id]||'Spieler'),k=2;const b=n;while(used.has(n.toLowerCase()))n=`${b.slice(0,13)} ${k++}`;used.add(n.toLowerCase());names[id]=n;meta[id]=id===myId?cleanMeta(meMeta()):(ON.pres[id]||r.meta[id]||null)}
  Object.assign(r.names,names);Object.assign(r.meta,meta);
  Object.assign(r,{status:'game',bull:null,gid:uid()+uid(),seats:ids,t0:Date.now()});r.nr++;neuer();ON.log=[];ON.pend=null;ON.pid=me()?.id||ON.pid;save();
  send({t:'state',room:r,log:[]});begin()}

/* ---------- Ansicht: Online-Raum ---------- */
const _go=go;
go=function(v,a){if(v!=='online'||window.Start?.zu()){const r=_go.apply(this,arguments);
    // Mit Einladungslink gekommen und jetzt angemeldet: weiter in den Raum
    if(view==='home'&&me()&&!window.Start?.zu()){const j=store.get('onJoin',null);if(j){store.set('onJoin',null);setTimeout(()=>join(j),300)}}return r}
  _go('play');view='online';$('app').innerHTML=vOnline();
  document.querySelectorAll('#nav button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.v==='play'))};
let paintT=null;
function paint(){clearTimeout(paintT);paintT=setTimeout(()=>{if(view==='online'&&$('app')&&!document.activeElement?.matches?.('#onCode'))$('app').innerHTML=vOnline();if(view==='home')startZeile();if(view==='game'&&G?.online)updPlay()},60)}
const step3=(n,t)=>`<div class="on-step"><span class="on-n num">${n}</span><span>${t}</span></div>`;
function vOnline(){
  const r=R();gebraucht();
  if(!ON.code)return`<div class="wrap col on-wrap">
    <h1 class="on-h1">Online spielen</h1>
    <p class="soft">Jeder wirft an seiner eigenen Scheibe und zählt mit seinem Handy. Die Aufnahmen der anderen siehst du live.</p>
    ${ON.err?`<p class="hot" role="status">${esc(ON.err)}</p>`:''}
    <section class="card col on-card"><h3>Raum erstellen</h3><p class="soft">Du bekommst einen Code und einen Link zum Teilen. Bis zu ${MAXP} Spieler, reihum wie am Board.</p>
      <button class="btn-acc" data-act="onCreate">Raum erstellen</button></section>
    <section class="card col on-card"><h3>Mit Code beitreten</h3>
      <form class="row on-join" data-form="onJoin"><input id="onCode" class="grow on-codein num" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Einladungscode"><button>Beitreten</button></form></section>
    <section class="card col on-card"><h3>So läuft es</h3>${step3(1,'Raum erstellen und den Link oder Code an deine Mitspieler schicken.')}${step3(2,'Die anderen öffnen den Link oder tippen den Code ein und landen im Warteraum.')}${step3(3,'Du legst Spiel und Länge fest und startest. Jeder zählt seine Aufnahmen per Kamera oder Eingabe.')}</section>
  </div>`;
  if(!r)return`<div class="wrap col on-wrap"><h1 class="on-h1">Raum ${esc(ON.code)}</h1><section class="card row on-card"><span class="cdot wait"></span><span class="grow">Verbinde mit dem Raum …</span></section><button class="btn-ghost" data-act="onLeave">Abbrechen</button></div>`;
  const host=r.host===myId,auth=isAuth(),ids=r.order,inGame=r.status==='game'&&live(),running=inGame&&G.over===null,o=r.o;
  const pres=ids.filter(here).length;
  const opt=(k,vals,lbl)=>`<div class="col on-opt"><span class="label">${lbl}</span><div class="opts">${vals.map(([v,n])=>`<button data-act="onOpt" data-k="${k}" data-v="${v}" aria-pressed="${o[k]==v}" ${host&&!running?'':'disabled'}>${n}</button>`).join('')}</div></div>`;
  const row=id=>{const m=id===myId?cleanMeta(meMeta()):(ON.pres[id]||r.meta[id]);const on=here(id);
    return`<div class="li on-p ${on?'':'off'}"><span class="on-av">${m?avatarSvg(m.av,{shirt:m.sh}):''}</span><div class="grow"><b>${esc(id===myId?cleanName(me()?.name):nameOf(id))}${id===myId?' <span class="on-tag">Du</span>':''}</b><small>${id===r.host?'Gastgeber · ':''}${m?'Level '+m.lv+' · ':''}${on?'verbunden':'getrennt'}</small></div></div>`};
  const link=location.origin+location.pathname+'?join='+r.code;
  let qr='';try{const q=qrcode(0,'M');q.addData(link);q.make();qr=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch{}
  const startBtn=r.status==='bull'?`<button class="btn-acc" data-act="onBull">${r.bull?.order.includes(myId)?'Zum Ausbullen':'Beim Ausbullen zuschauen'}</button>`:running?`<button class="btn-acc" data-act="onToGame">${seated()?'Zum Spiel':'Zuschauen'}</button>`
    :auth?`<button class="btn-acc" data-act="onStart" ${pres>=2?'':'disabled'}>${inGame?'Revanche':'Anwerfen'}</button>`
    :'';
  // Was gespielt wird, wie viele da sind und worauf gewartet wird, klebt wie auf der Seite Spielen unten
  const art=o.mode==='x01'?`${o.start} · ${{1:'Single',2:'Double',3:'Master'}[o.out]||'Double'} Out`:'Cricket',warte=r.status==='bull'||running?'':!auth?`Warte, bis ${esc(nameOf(authority()))} ${inGame?'die Revanche':'das Spiel'} startet`:pres<2?'Warte auf einen Mitspieler':`${pres} Spieler dabei`;
  return`<div class="wrap col on-wrap">
  <div class="row"><h1 class="on-h1 grow">Warteraum</h1><span class="cdot ${ON.conn==='on'?'ok':'wait'}" title="${ON.conn==='on'?'verbunden':'verbindet'}"></span></div>
  <section class="card col on-card on-invite"><span class="label">Einladungscode</span>
    <div class="on-code num" aria-label="Code ${[...r.code].join(' ')}">${esc(r.code)}</div>
    <div class="row on-share"><button class="btn-acc grow" data-act="onShare">Einladen</button><button class="grow" data-act="onCopy">Code kopieren</button></div>
    <details class="on-qr" ${ON.qrOpen?'open':''}><summary>QR-Code zeigen</summary>${qr}</details>
    <small class="soft">Der Link öffnet 180's direkt in diesem Raum. Wer die App nicht hat, spielt im Browser.</small></section>
  <section class="card col on-card"><div class="row"><h3 class="grow">Spieler</h3><span class="soft">${ids.length} von ${MAXP}</span></div><div class="list">${ids.map(row).join('')}</div>${window.Gegner?.tipp(ids.length)||''}</section>
  <section class="card col on-card"><h3>Spiel</h3>${host?'':`<small class="soft">Legt ${esc(nameOf(r.host))} fest.</small>`}
    ${opt('mode',[['x01','X01'],['cricket','Cricket']],'Spielart')}
    ${o.mode==='x01'?opt('start',[[301,'301'],[501,'501'],[701,'701']],'Punkte')+opt('out',[[2,'Double Out'],[1,'Single Out'],[3,'Master Out']],'Checkout')+opt('legs',[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']],o.sets?'Legs je Satz':'Legs zum Sieg')+opt('sets',[[0,'Aus'],[2,'2'],[3,'3'],[4,'4']],'Sätze zum Sieg'):opt('rounds',[[15,'15'],[20,'20'],[25,'25']],'Runden')}
    ${opt('clock',CLOCKS.map(c=>[c,c?c+' s':'Aus']),'Wurfuhr je Aufnahme')}
    ${opt('first',[['rand','Zufall'],['list','Liste'],['bull','Ausbullen']],'Wer fängt an')}</section>
  <button id="onBildS" class="li ${SET.onBild?'on':''}" data-act="nahAn" data-k="onBild"><div class="grow"><b>Meine Scheibe zeigen</b><small>${window.Gegner?.text()||''}</small></div><span class="chip ${SET.onBild?'acc':''}">${window.Gegner?.stand()||'Aus'}</span></button>
  <button class="btn-ghost" data-act="onLeave">Raum verlassen</button>
  <div class="sp-los"><p class="sp-was"><b>${art}</b><small class="on-wait" role="status">${warte||(running?'Das Spiel läuft':'Ausbullen')}</small></p>${startBtn}</div></div>`}

Object.assign(ACT,{
  onOpen:()=>go('online'),
  onCreate:()=>create(),
  onLeave:()=>{if(live()&&G.over===null&&seated()&&!isOut(myId)){if(!confirm('Das Spiel läuft noch. Wenn du gehst, gibst du auf. Trotzdem gehen?'))return;propose({k:'r',by:myId});setTimeout(()=>leave(),600);return}leave()},
  onShare:()=>share(),
  onCopy:()=>copy(ON.code,'Code kopiert.'),
  onOpt:el=>{const r=R();if(!r||r.host!==myId)return;const k=el.dataset.k,v=el.dataset.v;r.o[k]=isNaN(+v)?v:+v;r.o=cleanOpts(r.o);store.set('onO',r.o);neuer();send({t:'state',room:r,log:ON.log});go('online')},
  onStart:()=>startMatch(R()?.status==='game'),
  onToGame:()=>go('game'),
  onBull:()=>go('bull'),
  onSkip:()=>{const who=curId();if(who&&who!==myId)propose({k:'skip',by:who,d:[]})},
  onKick:()=>{const who=curId();if(who&&who!==myId&&confirm(`${nameOf(who)} aus dem Spiel nehmen?`))propose({k:'r',by:who,kick:1})},
  onResign:()=>{closeModal();if(!confirm('Wirklich aufgeben?'))return;propose({k:'r',by:myId})}});
const _quit=ACT.quitGame;
ACT.quitGame=function(){if(!G?.online)return _quit.apply(this,arguments);
  openModal(`<h2>Online-Spiel</h2><p class="soft" style="margin:6px 0 16px">Raum ${esc(ON.code||'')}. Du kannst die App schließen und später weiterspielen. Die anderen sehen dich so lange als getrennt.</p><div class="list"><button class="btn-acc" data-act="closeM">Weiterspielen</button><button data-act="onLobbyM">Zum Warteraum</button>${seated()&&!isOut(myId)&&G.over===null?'<button class="btn-hot" data-act="onResign">Aufgeben</button>':''}</div>`)};
ACT.onLobbyM=()=>{closeModal();go('online')};
document.addEventListener('submit',e=>{if(e.target.dataset?.form!=='onJoin')return;e.preventDefault();join($('onCode')?.value)});
document.addEventListener('input',e=>{if(e.target.id==='onCode'){const v=cleanCode(e.target.value);if(v!==e.target.value)e.target.value=v}});

/* Einstieg auf der Spielen-Seite und auf der Startseite */
const _vPlay=vPlay;
vPlay=function(){const h=_vPlay.apply(this,arguments),W='<div class="sp-wege">',oben=ON.code&&(laeuft()||andere().length),i=oben?h.indexOf('</h1>')+5:h.indexOf(W)+W.length;if(i<W.length&&!oben)return h;   // Mit Mitspielern steht der Raum oben, sonst bei den anderen Wegen unten
  const box=`<section class="card row on-entry"><div class="grow"><b>Online spielen</b><small class="soft">${ON.code?`Du bist im Raum ${esc(ON.code)}.`:'Gegen Freunde an ihrer eigenen Scheibe, auch zu dritt oder mehr.'}</small></div><button class="btn-sm" data-act="onOpen">${ON.code?'Zum Raum':'Öffnen'}</button></section>`;
  return h.slice(0,i)+box+h.slice(i)};
/* Startseite: Oben steht der Raum nur, wenn ein Spiel läuft oder jemand wartet. Ein leerer Raum steht auf der Kachel „Online“ */
const _vHome=vHome;
function eintrag(){if(!ON.code)return'';const l=laeuft(),a=andere();if(!l&&!a.length)return'';
  return`<section class="card row on-entry"><span class="cdot ${ON.conn==='on'?'ok':'wait'}"></span><div class="grow"><b>${l?'Online-Spiel läuft':a.length>1?`${a.length} Mitspieler warten`:`${esc(nameOf(a[0])||'Mitspieler')} wartet`}</b><small class="soft">Raum ${esc(ON.code)}</small></div><button class="btn-sm" data-act="${l?'onToGame':'onOpen'}">Öffnen</button></section>`}
const kachel=()=>ON.code?`Raum ${esc(ON.code)} ist offen`:'Jeder an seiner eigenen Scheibe';
vHome=function(){const h=_vHome.apply(this,arguments),i=h.indexOf('</header>');return(i<0?h:h.slice(0,i+9)+eintrag()+h.slice(i+9)).replace('<small>Jeder an seiner eigenen Scheibe</small>',()=>`<small>${kachel()}</small>`)};
function startZeile(){const k=$('app')?.querySelector('.hub-head');if(!k)return;const d=document.createElement('div');d.innerHTML=eintrag();const n=d.firstElementChild,v=$('app').querySelector('.on-entry');
  if(v?.outerHTML!==n?.outerHTML){v?.remove();if(n)k.after(n)}
  const t=$('app').querySelector('.hub-row[data-act=onOpen] small');if(t&&t.textContent!==kachel())t.innerHTML=kachel()}

/* Neu laden, Aufwachen, Netz zurück */
document.addEventListener('visibilitychange',()=>{if(document.hidden||!ON.code)return;if(alt()){leave(true);if(['home','online','play'].includes(view))go(view);return}if(ON.conn!=='on')connect();else abgleich()});
addEventListener('online',()=>{if(ON.code&&ON.conn!=='on')connect()});
const _save=saveEditor;
saveEditor=function(){const r=_save.apply(this,arguments);const j=store.get('onJoin',null);if(j&&me()&&!window.Start?.zu()){store.set('onJoin',null);setTimeout(()=>join(j),300)}return r};

if(st0&&cleanCode(st0.code).length===6){
  ON.t=+st0.t||0;ON.code=cleanCode(st0.code);ON.pid=st0.pid||null;ON.room=cleanRoom(st0.room);ON.log=(Array.isArray(st0.log)?st0.log:[]).map(cleanEntry).filter(Boolean);
  if(ON.room?.status==='game'&&!rebuild(true))rebuild(false);if(alt())leave(true,true);else connect()}
else if(G?.online){G=null;saveG()}
const qs=new URLSearchParams(location.search),jc=qs.get('join');
if(jc){history.replaceState(null,'',location.pathname);const c=cleanCode(jc);if(me()&&!window.Start?.zu())setTimeout(()=>join(c),400);else store.set('onJoin',c)}
else if(ON.code&&view==='home'&&G?.online&&G.over===null)setTimeout(()=>go('game'),0);
window.Online={join,create,leave,state:()=>({code:ON.code,conn:ON.conn,auth:darf(),log:ON.log.length,room:R(),pend:!!ON.pend,mine:myTurn()})};
})();
