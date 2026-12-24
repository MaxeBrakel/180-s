/* 180's – Online-Spiel: jeder an seiner eigenen Scheibe mit seinem Handy.
   Raum mit 6-stelligem Code und Link (?join=CODE), Warteraum mit Anwesenheit, bis zu 6 Spieler reihum.
   Übertragung über einen Supabase-Realtime-Kanal je Raum (Broadcast + Presence), keine eigenen Tabellen.
   Spielstand: Jeder zählt nur seine eigenen Aufnahmen. Eine Aufnahme wird erst gültig, wenn der Schiedsrichter
   (der Gastgeber, ohne ihn der erste anwesende Spieler der Sitzordnung) ihr eine fortlaufende Nummer gibt.
   Alle Geräte spielen dasselbe Protokoll mit denselben Regeln nach und kommen so zum selben Stand.
   Nach Neuladen oder Verbindungsabbruch wird das Protokoll neu abgeglichen und nachgespielt. */
(function(){
const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789',MAXP=6,CLOCKS=[0,30,45,60,90];
const myId=(()=>{let v=store.get('onId',null);if(typeof v!=='string'||!/^\w{8,24}$/.test(v)){v=uid()+uid();store.set('onId',v)}return v})();
const st0=store.get('online',null);
const ON=window.ON={me:myId,code:null,room:null,log:[],pid:null,tp:null,conn:'off',pres:{},gone:{},pend:null,applying:false,joining:0,turnKey:'',turnAt:Date.now(),expired:false,left:false,err:''};
const save=()=>store.set('online',ON.code?{code:ON.code,room:ON.room,log:ON.log,pid:ON.pid}:null);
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
  const order=(Array.isArray(r.order)?r.order:[]).map(cleanId).filter(Boolean).slice(0,MAXP*2);
  const seats=Array.isArray(r.seats)?r.seats.map(cleanId).filter(Boolean).slice(0,MAXP):null;
  const names={},meta={};for(const id of new Set([...order,...(seats||[])])){names[id]=cleanName(r.names?.[id]);const m=cleanMeta(r.meta?.[id]);if(m)meta[id]=m}
  const host=cleanId(r.host);if(!host)return null;
  const bull=r.status==='bull'?cleanBull(r.bull):null;
  return{code:ON.code,host,order,names,meta,o:cleanOpts(r.o),status:r.status==='game'&&seats&&seats.length>=2?'game':bull?'bull':'lobby',bull,gid:cleanId(r.gid),seats,ver:Math.max(0,r.ver|0),t0:+r.t0||0}}
function cleanEntry(e){
  if(!e||typeof e!=='object'||!['v','skip','r'].includes(e.k))return null;const by=cleanId(e.by),pid=cleanId(e.pid);if(!by||!pid)return null;
  const o={k:e.k,by,pid,s:e.s|0,a:cleanId(e.a)};if(e.k!=='r'){const d=(Array.isArray(e.d)?e.d:[]).slice(0,3).map(cleanDart);if(d.some(x=>!x))return null;o.d=e.k==='skip'?[]:d}
  if(e.k==='r'&&e.kick)o.kick=1;return o}

/* ---------- Wer ist da, wer entscheidet ---------- */
const here=id=>id===myId||!!ON.pres[id];
const nameOf=id=>R()?.names?.[id]||ON.pres[id]?.name||'Spieler';
function authority(){const r=R();if(!r)return myId;
  const ord=r.status==='game'&&r.seats?[...r.seats,...r.order.filter(i=>!r.seats.includes(i))]:[r.host,...r.order.filter(i=>i!==r.host)];
  return ord.find(here)||myId}
const isAuth=()=>authority()===myId;
const seated=()=>!!R()?.seats?.includes(myId);
const live=()=>!!(G&&G.online&&R()&&G.online.gid===R().gid);
const curId=()=>live()&&G.over===null?G.online.seats[G.cur]:null;
const isOut=id=>!!G?.online?.out?.includes(id);
const myTurn=()=>live()&&G.over===null&&curId()===myId&&!ON.pend&&!isOut(myId);
function meMeta(){const p=me();return{id:myId,name:cleanName(p?.name),av:p?.av?Trikot.ohne(p.av,['ts']):null,sh:p?.eq?.shirt||'sh_black',lv:p?lvl(p.xp).l:1}}

/* ---------- Verbindung ---------- */
let retryT=null,joinT=null;
function send(m){if(!ON.tp)return;m.from=myId;try{ON.tp.send(m)}catch{}}
function connect(){
  clearTimeout(retryT);if(ON.tp){try{ON.tp.close()}catch{}ON.tp=null}
  if(!ON.code)return;ON.conn='connecting';ON.left=false;paint();
  try{ON.tp=TP().open(ON.code,{msg:onMsg,pres:onPres,status:onStatus})}catch(e){ON.conn='off';ON.err=String(e.message||e);paint();retryT=setTimeout(connect,4000)}}
function onStatus(s){
  if(ON.left)return;
  if(s==='SUBSCRIBED'){ON.conn='on';ON.err='';ON.tp.track(meMeta());hello();paint();return}
  if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(s)){ON.conn='off';paint();clearTimeout(retryT);retryT=setTimeout(connect,2500+Math.random()*1500)}}
window.OnBild={senden:m=>send({...m,gid:R()?.gid}),dran:()=>myTurn(),wer:()=>curId(),name:id=>nameOf(id),stand:()=>ON.log.length,
  // Figur eines Mitspielers von einem anderen Gerät
  look:pt=>{if(pt?.kind!=='net'||!G?.online)return null;const i=G.ps.findIndex(p=>p===pt||p.name===pt.name),id=G.online.seats?.[i],m=id&&(ON.pres[id]||R()?.meta?.[id]);return m?.av?{av:m.av,eq:{shirt:m.sh}}:null}};
function hello(){send({t:'hello',gid:R()?.gid||null,have:ON.log.length,meta:meMeta()})}
function onPres(state){
  const p={};for(const k in state){const id=cleanId(k);if(!id||id===myId)continue;const m=cleanMeta(state[k]?.[0]);if(m)p[id]=m}
  ON.pres=p;const now=Date.now();
  for(const id of new Set([...(R()?.order||[]),...(R()?.seats||[])])){if(here(id))delete ON.gone[id];else ON.gone[id]=ON.gone[id]||now}
  paint()}
function onMsg(m){
  if(!m||typeof m!=='object'||!ON.code)return;const from=cleanId(m.from);if(!from||from===myId)return;if(m.to&&m.to!==myId)return;
  try{switch(m.t){
    case'hello':return onHello(m,from);
    case'state':return adopt(m.room,m.log,from);
    case'need':return send({t:'state',room:R(),log:ON.log});
    case'prop':return isAuth()&&onProp(m,from);
    case'commit':return onCommit(m,from);
    case'live':return onLive(m,from);
    case'bild':if(live()&&from===curId())window.Nah?.fremd(m,from);return;
    case'bull':if(isAuth())bullWurf(from,m);return;
    case'bye':return onBye(from);
    case'full':if(!R()||!R().order.includes(myId)){leave(true);ON.err='Der Raum ist voll.';go('online')}return;
  }}catch(e){console.warn('online',e)}}

/* Neuer oder zurückgekehrter Teilnehmer meldet sich */
function onHello(m,from){
  const r=R();if(!r||!isAuth())return;const meta=cleanMeta(m.meta);let changed=false;
  if(!r.order.includes(from)){
    if(r.order.length>=MAXP&&r.status==='lobby')return send({t:'full',to:from});
    r.order.push(from);changed=true}
  if(meta&&(r.status==='lobby'||!r.seats?.includes(from))){if(r.names[from]!==meta.name||!r.meta[from]){r.names[from]=meta.name;r.meta[from]=meta;changed=true}}
  if(changed){r.ver++;save()}
  if(changed||r.status!=='game'||m.gid!==r.gid||(m.have|0)!==ON.log.length)send({t:'state',room:r,log:ON.log});
  if(m.gid===r.gid&&(m.have|0)>ON.log.length)send({t:'need',to:from});
  paint()}
function onBye(from){const r=R();if(!r)return;delete ON.pres[from];
  if(isAuth()&&r.order.includes(from)&&!(r.status==='game'&&r.seats?.includes(from)&&live()&&G.over===null)){r.order=r.order.filter(i=>i!==from);r.ver++;save();send({t:'state',room:r,log:ON.log})}
  paint()}

/* Raumstand übernehmen: höhere Version gewinnt, bei gleicher Version der Schiedsrichter */
function adopt(room,log,from){
  room=cleanRoom(room);if(!room)return;const r=R();
  const fresh=!r||room.ver>r.ver||(room.ver===r.ver&&from===authority()&&r.host!==myId);
  if(fresh){
    const newGame=room.status==='game'&&room.gid&&room.gid!==r?.gid;
    ON.room=room;clearTimeout(joinT);ON.joining=0;
    if(newGame){ON.log=[];adoptLog(log,from,true);save();begin();return}}
  if(R().status==='game'&&Array.isArray(log)&&R().gid===room.gid)adoptLog(log,from);
  save();paint();bullSicht()}
function adoptLog(log,from,force){
  if(!Array.isArray(log))return;const L=log.map(cleanEntry);if(L.some(e=>!e))return;
  let k=0;while(k<L.length&&k<ON.log.length&&L[k].pid===ON.log[k].pid)k++;
  const longer=L.length>ON.log.length&&k===ON.log.length;
  if(force||longer){ON.log=L;save();if(!force){if(L.length-k===1&&live())applyEntry(L[k],true);else rebuild(true)}return}
  if(k<ON.log.length&&k<L.length&&from===authority()){ON.log=L;save();rebuild(true)}}

/* ---------- Schiedsrichter: Vorschläge prüfen und nummerieren ---------- */
function onProp(m,from){
  const r=R();if(!r||r.status!=='game'||m.gid!==r.gid)return;const e=cleanEntry(m.e);if(!e)return;
  const dup=ON.log.find(x=>x.pid===e.pid);if(dup)return send({t:'commit',gid:r.gid,e:dup});
  if((m.base|0)!==ON.log.length||!valid(e,from))return send({t:'state',room:r,log:ON.log,to:from});
  commit(e)}
function valid(e,from){
  if(!live()||G.over!==null||!G.online.seats.includes(e.by)||isOut(e.by))return false;
  if(e.k==='v')return from===e.by&&curId()===e.by;
  if(e.k==='skip')return curId()===e.by&&from!==e.by;
  if(e.k==='r')return from===e.by||!here(e.by);
  return false}
function commit(e){e.s=ON.log.length;e.a=myId;ON.log.push(e);save();send({t:'commit',gid:R().gid,e});if(ON.pend?.e.pid===e.pid)ON.pend=null;applyEntry(e,true)}
function propose(e){
  e.pid=uid()+uid();
  if(isAuth()){if(valid(e,myId))commit(e);return}
  ON.pend={e,base:ON.log.length,at:0};sendProp();if(view==='game')updPlay()}
function sendProp(){const p=ON.pend;if(!p||ON.conn!=='on')return;p.at=Date.now();send({t:'prop',gid:R().gid,base:p.base,e:p.e})}
function onCommit(m,from){
  const r=R();if(!r||m.gid!==r.gid)return;const e=cleanEntry(m.e);if(!e)return;
  if(e.s===ON.log.length){if(!live()||!G.online.seats.includes(e.by))return hello();ON.log.push(e);save();if(ON.pend&&(ON.pend.e.pid===e.pid||ON.pend.base<=e.s))ON.pend=null;applyEntry(e,true);return}
  if(e.s<ON.log.length){if(ON.log[e.s].pid!==e.pid)hello();return}
  hello()}

/* ---------- Live-Pfeile der anderen ---------- */
let liveT=null;
function sendLive(){clearTimeout(liveT);liveT=setTimeout(()=>{if(!live()||curId()!==myId)return;send({t:'live',gid:R().gid,s:ON.log.length,d:G.turn.filter(d=>d.src!=='auto').map(cleanDart).filter(Boolean)})},40)}
function onLive(m,from){
  if(!live()||m.gid!==R().gid||(m.s|0)!==ON.log.length||curId()!==from)return;
  const d=(Array.isArray(m.d)?m.d:[]).slice(0,3).map(cleanDart);if(d.some(x=>!x))return;
  ON.lastLive=Date.now();showDarts(d);if(view==='game')updPlay()}
function showDarts(d){
  const v=window.Nah?.stand();sel=null;const same=G.turn.length<=d.length&&G.turn.every((x,i)=>x.n===d[i].n&&x.m===d[i].m);
  // Gegner hat korrigiert: Pfeile tauschen, gefeiert wird nur, was dadurch besser geworden ist
  if(!same&&d.length<=G.turn.length){G.turn=d.map(x=>({...x}));saveG();window.Nah?.nach(v);return}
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
  if(!live())return;ON.applying=true;
  try{
    if(e.k==='r'){G.online.out=[...new Set([...(G.online.out||[]),e.by])];if(loud)toast(`<b>${esc(nameOf(e.by))}</b> ${e.kick?'ist nicht mehr dabei.':'hat aufgegeben.'}`)}
    else if(loud&&G.over===null){if(e.by!==myId)showDarts(e.d);else G.turn=e.d.map(x=>({...x}));sel=null;next()}
    else if(G.over===null)step(e.d);
    G.online.n=(G.online.n||0)+1;const o0=G.over;settle();
    if(loud&&G.over!==null&&o0===null&&!G.rec)finishGame();
  }finally{ON.applying=false}
  ON.pend=ON.pend&&ON.pend.base>=ON.log.length?ON.pend:null;
  saveG();if(loud&&view==='game')updPlay();paint()}
function partsOf(r){return r.seats.map(id=>id===myId&&prof(ON.pid)?{kind:'p',pid:ON.pid,name:r.names[id]}:{kind:'net',name:r.names[id]})}
function optsOf(o){return o.mode==='cricket'?{rounds:o.rounds}:{start:o.start,out:o.out,legs:o.legs,sets:o.sets||0,bo:0}}
const recd=()=>store.get('onRec',[]);
function rebuild(keepTurn){
  const r=R();if(!r||r.status!=='game')return;
  const old=G&&G.online&&G.online.gid===r.gid?{turn:G.turn,n:G.online.n,dbl:G.dbl,co:G.co}:null;
  quiet(()=>{
    G=newGame(r.o.mode,optsOf(r.o),partsOf(r));G.t0=r.t0||Date.now();MODES[G.mode].init(G);
    G.online={code:r.code,gid:r.gid,seats:[...r.seats],me:myId,out:[],n:0};G.ps.forEach((p,i)=>p.net=r.seats[i]);
    HIST=[];sel=null;
    for(const e of ON.log){if(e.k==='r')G.online.out=[...new Set([...G.online.out,e.by])];else if(G.over===null)step(e.d);settle();G.online.n++}
  });
  if(old){if(old.dbl)G.dbl=old.dbl;if(old.co)G.co=old.co}  // Doppelquote und Coach-Daten stehen nicht im Protokoll
  if(G.over!==null)G.rec=recd().includes(r.gid)||!seated();
  if(keepTurn&&old&&old.n===ON.log.length&&G.over===null&&Array.isArray(old.turn))G.turn=old.turn;
  saveG();
  if(G.over!==null&&!G.rec)finishGame();
  if(view==='game')updPlay();paint()}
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
    $('hint').innerHTML=ON.pend?'Aufnahme wird übertragen …':isOut(myId)&&who!==myId?`Du bist raus. ${esc(nameOf(who))} wirft.`:`<span><b>${esc(nameOf(who))}</b> wirft an der eigenen Scheibe.</span>`}
  else if(!over){const u=$('bUndo');if(u)u.disabled=!G.turn.length}
  paintBar()};
function clockLeft(){const c=R()?.o?.clock||0;if(!c||!live()||G.over!==null)return null;return c-(Date.now()-ON.turnAt)/1000}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
function paintBar(){
  const el=$('onBar');if(!el||!G?.online)return;const who=curId(),left=clockLeft(),gone=who&&!here(who)?Math.floor((Date.now()-(ON.gone[who]||Date.now()))/1000):0;
  const late=left!=null&&left<-15&&who!==myId;
  const canSkip=who&&who!==myId&&seated()&&!isOut(myId)&&(gone>=20||late);
  const canKick=who&&who!==myId&&seated()&&!isOut(myId)&&gone>=60;
  const dot=ON.conn==='on'?'ok':ON.conn==='connecting'?'wait':'';
  el.innerHTML=`<div class="row on-row"><span class="cdot ${dot}"></span><span class="grow on-st">${ON.conn==='on'?`Online · Raum ${ON.code}`:ON.conn==='connecting'?'Verbinde …':'Keine Verbindung. Neuer Versuch läuft.'}</span>
    ${left!=null?`<span class="on-clock ${left<=10?'warn':''}" aria-label="Wurfuhr">${mmss(left)}</span>`:''}</div>
    ${who&&who!==myId&&!here(who)?`<div class="on-away"><span class="grow">${esc(nameOf(who))} ist nicht verbunden${gone?` · ${mmss(gone)}`:''}</span>${canSkip?'<button class="btn-sm" data-act="onSkip">Aufnahme überspringen</button>':''}${canKick?'<button class="btn-sm btn-ghost" data-act="onKick">Aus dem Spiel nehmen</button>':''}</div>`
      :late&&canSkip?`<div class="on-away"><span class="grow">${esc(nameOf(who))} ist über der Zeit.</span><button class="btn-sm" data-act="onSkip">Aufnahme überspringen</button></div>`:''}`}

/* Takt: Wurfuhr, erneutes Senden, Gastgeberwechsel */
setInterval(()=>{
  if(!ON.code)return;
  const k=live()?R().gid+'|'+ON.log.length:'';if(k!==ON.turnKey){ON.turnKey=k;ON.turnAt=Date.now();ON.expired=false}
  if(ON.pend&&Date.now()-ON.pend.at>2500){if(isAuth()){const e=ON.pend.e;ON.pend=null;if(valid(e,myId))commit(e)}else sendProp()}
  const left=clockLeft();
  if(left!=null&&left<=0&&!ON.expired&&myTurn()){ON.expired=true;toast('Zeit abgelaufen. Die restlichen Pfeile zählen als Daneben.');next()}
  const r=R();
  bullTakt();
  if(r&&r.status!=='game'&&r.host!==myId&&!here(r.host)&&ON.gone[r.host]&&Date.now()-ON.gone[r.host]>8000&&isAuth()&&ON.conn==='on'){r.host=myId;r.ver++;save();send({t:'state',room:r,log:ON.log});paint()}
  if(view==='game'&&G?.online)paintBar();
},1000);
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('on-qr'))ON.qrOpen=e.target.open},true);

/* ---------- Raum erstellen, beitreten, verlassen ---------- */
const genCode=()=>{const a=new Uint32Array(6);crypto.getRandomValues(a);return[...a].map(x=>ALPH[x%ALPH.length]).join('')};
function localGameGuard(){return!(G&&!G.online&&G.over===null)||confirm('Dein laufendes Spiel wird dabei ersetzt. Weiter?')}
function create(){
  if(!window.CL?.sb){ON.err='Ohne Verbindung zum Server geht online nichts.';return go('online')}
  if(!me())return;if(!localGameGuard())return;leave(true);
  ON.code=genCode();ON.pid=me().id;ON.log=[];ON.err='';
  ON.room={code:ON.code,host:myId,order:[myId],names:{[myId]:cleanName(me().name)},meta:{[myId]:cleanMeta(meMeta())},o:cleanOpts(store.get('onO',{})),status:'lobby',gid:null,seats:null,ver:1,t0:0};
  save();connect();go('online')}
function join(code){
  code=cleanCode(code);if(code.length!==6){ON.err='Der Code hat 6 Zeichen.';return go('online')}
  if(!window.CL?.sb){ON.err='Ohne Verbindung zum Server geht online nichts.';return go('online')}
  if(ON.code===code)return go(live()&&G.over===null?'game':'online');
  if(!me()||window.Start?.zu())return store.set('onJoin',code);
  if(!localGameGuard())return;
  if(ON.code&&live()&&G.over===null&&seated()&&!confirm('Du bist noch in einem anderen Online-Spiel. Verlassen?'))return;
  leave(true);ON.code=code;ON.pid=me().id;ON.room=null;ON.log=[];ON.err='';ON.joining=Date.now();save();connect();go('online');
  clearTimeout(joinT);joinT=setTimeout(()=>{if(ON.code===code&&!R()){leave(true);ON.err=`Kein Raum mit dem Code ${code} gefunden. Prüf den Code oder lass dir einen neuen Link schicken.`;go('online')}},9000)}
function leave(silent){
  if(ON.code&&ON.tp)send({t:'bye'});ON.left=true;clearTimeout(retryT);clearTimeout(joinT);
  if(ON.tp){const tp=ON.tp;setTimeout(()=>{try{tp.close()}catch{}},300)}
  ON.tp=null;ON.code=null;ON.room=null;ON.log=[];ON.pend=null;ON.pres={};ON.gone={};ON.conn='off';ON.joining=0;save();
  if(G?.online){if(G.over===null)G=null;else delete G.online;saveG()}
  if(!silent)go('play')}
function share(){
  const url=location.origin+location.pathname+'?join='+ON.code,text=`Spiel mit mir Darts in 180's. Raum ${ON.code}`;
  if(navigator.share)navigator.share({title:"180's",text,url}).catch(()=>{});
  else copy(url,'Link kopiert. Schick ihn per Nachricht.')}
function copy(t,ok){const fb=()=>{openModal(`<h2>Zum Kopieren</h2><p class="soft" style="margin:6px 0 12px">Text antippen, markieren und kopieren.</p><input readonly value="${esc(t)}" style="width:100%" onfocus="this.select()"><div class="list" style="margin-top:12px"><button data-act="closeM">Fertig</button></div>`)};
  try{navigator.clipboard.writeText(t).then(()=>toast(ok),fb)}catch{fb()}}
/* ---------- Ausbullen: Der Schiedsrichter sammelt die Würfe und führt Buch, js/bull.js zeigt es ---------- */
let bT=0,bK='',bFort={},bMein=null;
const bull=()=>R()?.status==='bull'?R().bull:null;
function bullSende(){const r=R();r.ver++;save();send({t:'state',room:r,log:ON.log});paint();bullSicht()}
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
  if(isAuth()&&ON.conn==='on'){
    if(!b.aus){const f=b.dran.filter(i=>!b.w[i]&&bWeg(i));if(f.length){for(const i of f)b.w[i]={weg:1};bullFertig(b);bullSende()}}
    else{bT=bT||Date.now();if(Date.now()-bT>4200){bT=0;
      const da=b.aus.order.filter(here);
      if(b.aus.art==='ende'||da.length<2)startMatch(false,da);else{Bull.weiter(b);bullSende()}}}}
  Bull.mal()}
function bullSenden(){if(!bMein)return;bMein.at=Date.now();if(isAuth())bullWurf(myId,bMein);else send({t:'bull',id:bMein.id,runde:bMein.runde,d:bMein.d})}
window.OnBull={stand:bull,ich:myId,name:nameOf,leiter:()=>isAuth(),fehlt:b=>b.dran.filter(i=>!here(i)).length,
  warte:b=>bMein?.id===b.id&&bMein.runde===b.runde,wurf:d=>{const b=bull();if(b){bMein={id:b.id,runde:b.runde,d,at:0};bullSenden()}},
  auslosen:()=>{const b=bull();if(b&&isAuth())startMatch(false,shuffled(b.order.filter(here)))},
  abbruch:()=>{const r=R();if(r?.status!=='bull'||!isAuth())return;r.status='lobby';r.bull=null;bullSende()}};
function startMatch(rematch,fest){
  const r=R();if(!r||!isAuth())return;
  let ids=fest||r.order.filter(here);
  if(!fest&&r.o.first==='bull'&&ids.length>1)return bullStart(ids);
  if(fest){if(ids.length<2&&r.status==='bull'){r.status='lobby';r.bull=null;bullSende()}}
  else if(rematch&&r.seats){const prev=r.seats.filter(here),rot=prev.length?[...prev.slice(1),prev[0]]:[];ids=[...rot,...ids.filter(i=>!rot.includes(i))]}
  else if(r.o.first==='rand')ids=shuffled(ids);
  ids=ids.slice(0,MAXP);if(ids.length<2)return toast('Es müssen mindestens zwei Spieler im Raum sein.');
  const names={},meta={},used=new Set();
  for(const id of ids){let n=id===myId?cleanName(me()?.name):(ON.pres[id]?.name||r.names[id]||'Spieler'),k=2;const b=n;while(used.has(n.toLowerCase()))n=`${b.slice(0,13)} ${k++}`;used.add(n.toLowerCase());names[id]=n;meta[id]=id===myId?cleanMeta(meMeta()):(ON.pres[id]||r.meta[id]||null)}
  Object.assign(r.names,names);Object.assign(r.meta,meta);
  Object.assign(r,{status:'game',bull:null,gid:uid()+uid(),seats:ids,t0:Date.now()});r.ver++;ON.log=[];ON.pend=null;ON.pid=me()?.id||ON.pid;save();
  send({t:'state',room:r,log:[]});begin()}

/* ---------- Ansicht: Online-Raum ---------- */
const _go=go;
go=function(v,a){if(v!=='online'||window.Start?.zu()){const r=_go.apply(this,arguments);
    // Mit Einladungslink gekommen und jetzt angemeldet: weiter in den Raum
    if(view==='home'&&me()&&!window.Start?.zu()){const j=store.get('onJoin',null);if(j){store.set('onJoin',null);setTimeout(()=>join(j),300)}}return r}
  _go('play');view='online';$('app').innerHTML=vOnline();
  document.querySelectorAll('#nav button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.v==='play'))};
let paintT=null;
function paint(){clearTimeout(paintT);paintT=setTimeout(()=>{if(view==='online'&&$('app')&&!document.activeElement?.matches?.('#onCode'))$('app').innerHTML=vOnline();if(view==='game'&&G?.online)updPlay()},60)}
const step3=(n,t)=>`<div class="on-step"><span class="on-n num">${n}</span><span>${t}</span></div>`;
function vOnline(){
  const r=R();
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
    return`<div class="li on-p ${on?'':'off'}"><span class="on-av">${m?avatarSvg(m.av,{shirt:m.sh}):''}</span><div class="grow"><b>${esc(id===myId?cleanName(me()?.name):nameOf(id))}${id===myId?' <span class="on-tag">Du</span>':''}</b><small>${id===r.host?'Gastgeber · ':''}${m?'LV '+m.lv+' · ':''}${on?'verbunden':'getrennt'}</small></div></div>`};
  const link=location.origin+location.pathname+'?join='+r.code;
  let qr='';try{const q=qrcode(0,'M');q.addData(link);q.make();qr=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch{}
  const startBtn=r.status==='bull'?`<button class="btn-acc" data-act="onBull">${r.bull?.order.includes(myId)?'Zum Ausbullen':'Beim Ausbullen zuschauen'}</button>`:running?`<button class="btn-acc" data-act="onToGame">${seated()?'Zum Spiel':'Zuschauen'}</button>`
    :auth?`<button class="btn-acc" data-act="onStart" ${pres>=2?'':'disabled'}>${inGame?'Revanche':'Anwurf'}</button>${pres<2?'<p class="soft on-wait">Warte auf mindestens einen Mitspieler.</p>':''}`
    :`<p class="soft on-wait">Warte, bis ${esc(nameOf(authority()))} ${inGame?'die Revanche':'das Spiel'} startet.</p>`;
  return`<div class="wrap col on-wrap">
  <div class="row"><h1 class="on-h1 grow">Warteraum</h1><span class="cdot ${ON.conn==='on'?'ok':'wait'}" title="${ON.conn==='on'?'verbunden':'verbindet'}"></span></div>
  <section class="card col on-card on-invite"><span class="label">Einladungscode</span>
    <div class="on-code num" aria-label="Code ${[...r.code].join(' ')}">${esc(r.code)}</div>
    <div class="row on-share"><button class="btn-acc grow" data-act="onShare">Einladen</button><button class="grow" data-act="onCopy">Code kopieren</button></div>
    <details class="on-qr" ${ON.qrOpen?'open':''}><summary>QR-Code zeigen</summary>${qr}</details>
    <small class="soft">Der Link öffnet 180's direkt in diesem Raum. Wer die App nicht hat, spielt im Browser.</small></section>
  <section class="card col on-card"><div class="row"><h3 class="grow">Spieler</h3><span class="soft">${ids.length} von ${MAXP}</span></div><div class="list">${ids.map(row).join('')}</div></section>
  <section class="card col on-card"><h3>Spiel</h3>${host?'':`<small class="soft">Legt ${esc(nameOf(r.host))} fest.</small>`}
    ${opt('mode',[['x01','X01'],['cricket','Cricket']],'Spielart')}
    ${o.mode==='x01'?opt('start',[[301,'301'],[501,'501'],[701,'701']],'Punkte')+opt('out',[[2,'Double Out'],[1,'Single Out'],[3,'Master Out']],'Checkout')+opt('legs',[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']],o.sets?'Legs je Satz':'Legs zum Sieg')+opt('sets',[[0,'Aus'],[2,'2'],[3,'3'],[4,'4']],'Sätze zum Sieg'):opt('rounds',[[15,'15'],[20,'20'],[25,'25']],'Runden')}
    ${opt('clock',CLOCKS.map(c=>[c,c?c+' s':'Aus']),'Wurfuhr je Aufnahme')}
    ${opt('first',[['rand','Zufall'],['list','Liste'],['bull','Ausbullen']],'Wer fängt an')}</section>
  <button id="onBildS" class="li ${SET.onBild?'on':''}" data-act="nahAn" data-k="onBild"><div class="grow"><b>Meine Scheibe zeigen</b><small>Mit Kamera: Die anderen sehen nach jedem Pfeil ein Foto deiner Scheibe. Nichts wird gespeichert.</small></div><span class="chip ${SET.onBild?'acc':''}">${SET.onBild?'An':'Aus'}</span></button>
  ${startBtn}
  <button class="btn-ghost" data-act="onLeave">Raum verlassen</button></div>`}

Object.assign(ACT,{
  onOpen:()=>go('online'),
  onCreate:()=>create(),
  onLeave:()=>{if(live()&&G.over===null&&seated()&&!isOut(myId)){if(!confirm('Das Spiel läuft noch. Wenn du gehst, gibst du auf. Trotzdem gehen?'))return;propose({k:'r',by:myId});setTimeout(()=>leave(),600);return}leave()},
  onShare:()=>share(),
  onCopy:()=>copy(ON.code,'Code kopiert.'),
  onOpt:el=>{const r=R();if(!r||r.host!==myId)return;const k=el.dataset.k,v=el.dataset.v;r.o[k]=isNaN(+v)?v:+v;r.o=cleanOpts(r.o);store.set('onO',r.o);r.ver++;save();send({t:'state',room:r,log:ON.log});go('online')},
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
vPlay=function(){const h=_vPlay.apply(this,arguments),i=h.indexOf('</h1>');if(i<0)return h;
  const box=`<section class="card row on-entry"><div class="grow"><b>Online spielen</b><small class="soft">${ON.code?`Du bist im Raum ${esc(ON.code)}.`:'Gegen Freunde an ihrer eigenen Scheibe, auch zu dritt oder mehr.'}</small></div><button class="btn-sm" data-act="onOpen">${ON.code?'Zum Raum':'Öffnen'}</button></section>`;
  return h.slice(0,i+5)+box+h.slice(i+5)};
const _vHome=vHome;
vHome=function(){const h=_vHome.apply(this,arguments);if(!ON.code)return h;const i=h.indexOf('</h1>');if(i<0)return h;
  return h.slice(0,i+5)+`<section class="card row on-entry"><span class="cdot ${ON.conn==='on'?'ok':'wait'}"></span><div class="grow"><b>Online-Raum ${esc(ON.code)}</b><small class="soft">${live()&&G.over===null?'Das Spiel läuft.':'Warteraum'}</small></div><button class="btn-sm" data-act="${live()&&G.over===null?'onToGame':'onOpen'}">Öffnen</button></section>`+h.slice(i+5)};

/* Neu laden, Aufwachen, Netz zurück */
document.addEventListener('visibilitychange',()=>{if(document.hidden||!ON.code)return;if(ON.conn!=='on')connect();else hello()});
addEventListener('online',()=>{if(ON.code&&ON.conn!=='on')connect()});
const _save=saveEditor;
saveEditor=function(){const r=_save.apply(this,arguments);const j=store.get('onJoin',null);if(j&&me()&&!window.Start?.zu()){store.set('onJoin',null);setTimeout(()=>join(j),300)}return r};

if(st0&&cleanCode(st0.code).length===6){
  ON.code=cleanCode(st0.code);ON.pid=st0.pid||null;ON.room=cleanRoom(st0.room);ON.log=(Array.isArray(st0.log)?st0.log:[]).map(cleanEntry).filter(Boolean);
  if(ON.room?.status==='game')rebuild(true);connect()}
else if(G?.online){G=null;saveG()}
const qs=new URLSearchParams(location.search),jc=qs.get('join');
if(jc){history.replaceState(null,'',location.pathname);const c=cleanCode(jc);if(me()&&!window.Start?.zu())setTimeout(()=>join(c),400);else store.set('onJoin',c)}
else if(ON.code&&view==='home'&&G?.online&&G.over===null)setTimeout(()=>go('game'),0);
window.Online={join,create,leave,state:()=>({code:ON.code,conn:ON.conn,auth:isAuth(),log:ON.log.length,room:R(),pend:!!ON.pend,mine:myTurn()})};
})();
