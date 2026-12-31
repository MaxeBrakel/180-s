/* 180's – Siegfrage: Ist ein Pfeil der Siegaufnahme unsicher erkannt, wird trotzdem sofort gefeiert. Daneben steht „Stimmt nicht?“.
   Im Jubel steht der Knopf oben, danach unten anstelle von „Daneben“. Antippen beendet den Jubel und öffnet das Berichtigen.
   Gebucht wird erst, wenn der Knopf weg ist: Bis dahin gibt es den Sieg nur auf der Anzeige, es muss also nichts zurückgerechnet werden.
   Gezogen: Der Knopf bleibt noch drei Sekunden nach dem Jubel, dann bucht die App selbst (gemerkt in G.sf, auch über das Neuladen).
   „Weiter“ von Hand bucht sofort. Geprüft ist der Pfeil dadurch nicht, das ist er nur mit „D20 stimmt“ oder einem neu gewählten Feld.
   Nicht gehalten wird das Ziehen bei einem Leg auf einem Gerät, das das Match nicht entscheidet: Dort wirft gleich der Nächste, und „Rückgängig“ reicht.
   Ist dort aber gerade die Auswahl offen, wartet auch das, sonst zählte der Tipp auf das richtige Feld für den Nächsten.
   Der Gegner online feiert sofort mit und bekommt mit den Pfeilen ein Zeichen (js/online.js). Abgeschickt wird erst beim Buchen. */
(()=>{
const FRIST=3000,N='Stimmt nicht?';let seit=0,wach=null,uhr=0,durch=false,ende=0,oben=null,wegT=0;
// Welcher Pfeil ist fraglich? -1: keiner. Nur für den, der selbst wirft
function idx(){
  if(!G||G.over!==null||G.mode!=='x01'||!G.turn.length||!G.turn.some(unsure)||G.online&&!window.OnBild?.dran())return-1;
  const j=judge();return j.win?G.turn.findIndex((d,i)=>i<j.used&&unsure(d)):-1}
// Wird gerade berichtigt, hier oder beim Gegner online, gilt der Sieg auf der Anzeige nicht mehr
const offen=()=>sel!==null&&idx()>=0||!!window.OnBild?.berichtigt();
const sf=()=>G?.sf?.k===Leer.key()?G.sf:null;
const jubel=()=>!!($('cheer')||$('nah')||window.jubelKommt?.()||window.Nah?.laeuft());
// Der Knopf und das Buchen kommen von selbst: Ein Finger, der gerade woanders hin wollte, darf nichts auslösen
const reif=()=>Date.now()-seit>400;
const knopf=id=>{const b=document.createElement('button');b.id=id;b.type='button';b.dataset.act='sgNein';b.textContent=N;return b};
function zeig(){
  const an=view==='game'&&idx()>=0,da=an&&sel===null,k=an?Leer.key():null;
  if(k!==wach){wach=k;if(an)seit=Date.now()}
  const m=$('bMiss');let b=$('sgN');
  if(m){if(da&&!b)m.after(b=knopf('sgN'));if(!da)b?.remove();m.hidden=da;if(G?.over!=null)m.disabled=true}
  const w=$('bNext');if(w&&offen())w.disabled=true;
  // Zwischen Wiederholung und Jubel ist kurz nichts offen: Der Knopf bleibt so lange oben stehen
  if(da&&($('cheer')||$('nah'))){clearTimeout(wegT);wegT=0;if(!oben)document.body.append(oben=knopf('sgJ'))}
  else if(!da){clearTimeout(wegT);wegT=0;oben?.remove();oben=null}
  else if(oben&&!wegT)wegT=setTimeout(()=>{wegT=0;oben?.remove();oben=null},350);
  if(!uhr&&view==='game'&&sf()?.z&&judge().done)plane();
  const w45=an&&sel!==null&&!G.online?k+'|'+sel:'';if(w45!==liegt){clearInterval(liegtT);if(liegt=w45)grenze()}}
// Berichtigen bleibt liegen: Mit einem Gerät wartet das Spiel höchstens 45 Sekunden und sagt so lange, was sonst zählt. Danach steht „Stimmt nicht?“ wieder da. Online darf stattdessen der Gegner überspringen (js/online.js)
let liegt='',liegtT=0;
function grenze(){
  const t0=Date.now(),tick=()=>{if(!G||sel===null||idx()<0)return zeig();
    const r=Math.ceil(45-(Date.now()-t0)/1000),l=lab(G.turn[sel]);if(r>0){const e=$('fixSheet')?.querySelector('p');if(e)e.textContent=`Ohne Antwort zählt ${l} in ${r} s.`;return}
    sel=null;window.tippZu?.();updPlay();toast(`Es bleibt bei ${l}.`,4000)};
  liegtT=setInterval(tick,300)}
let war=false;new MutationObserver(()=>{const j=!!($('cheer')||$('nah'));if(j===war)return;war=j;if(!j)ende=Date.now();zeig()}).observe(document.body,{childList:true});
const buche=()=>{halt();durch=true;try{return next()}finally{durch=false}};
const halt=()=>{clearInterval(uhr);uhr=0};
// Die Pfeile sind schon gezogen: Ein zweites Ziehen kommt nicht, also geht es nach Ansage und Jubel von selbst weiter
function plane(){
  halt();const g=G,k=Leer.key();let t0=Date.now(),ruhe=t0;
  // ende: Hängt die Seite kurz, während der Jubel verschwindet, hat die Uhr das noch nicht gesehen. Die Zeit zum Antworten beginnt trotzdem erst danach
  uhr=setInterval(()=>{if(G!==g||G.over!==null||Leer.key()!==k||!sf()?.z||!judge().done||view!=='game')return halt();
    const jetzt=Date.now();if(sel!==null)t0=jetzt;if(sel!==null||jubel())ruhe=jetzt;
    if(sel===null&&(jetzt-t0>1200&&jetzt-Math.max(ruhe,ende)>=(idx()>=0?FRIST:700)||jetzt-t0>25000))buche()},100)}
// Ein Pfeil ist bestätigt oder geändert, der Sieg nicht mehr fraglich
function geklaert(){
  window.OnBild?.frist();if(!sf()?.z)return;
  if(judge().done)return plane();
  Cam.turnSync();Cam.offen=Cam.tk;toast('Trag die übrigen Pfeile ein, dann „Weiter“.',5000)}
const _next=next;next=function(){
  if(!durch&&idx()>=0&&(sel!==null||G.online||canWinMatch(G,cur()))){if(!sf()?.z){G.sf={k:Leer.key(),z:1};saveG();halt()}if(!uhr)plane();return}
  halt();const r=_next.apply(this,arguments);zeig();return r};
// Unter dem Jubel liegt „Weiter“: Wer ihn wegtippt, überspringt nur den Jubel
const _weiter=weiter;weiter=function(){
  if(idx()<0)return _weiter.apply(this,arguments);
  if(!reif()||jubel()||Date.now()-ende<400||sel!==null)return;   // Wird gerade berichtigt, erst wählen, was es war
  halt();durch=true;try{return _weiter.apply(this,arguments)}finally{durch=false}};
// Der erste Pfeil auf leerer Scheibe gehört schon zum nächsten Leg: Dann hat niemand widersprochen, und der Pfeil darf nicht verloren gehen
const _cam=camDart;camDart=function(d,erst){
  if(erst&&sel!==null&&idx()>=0&&!G.online&&!canWinMatch(G,cur())&&Date.now()-wurfT>2500){sel=null;window.tippZu?.()}   // auch wenn das Berichtigen noch offen liegt
  if(!erst||sel!==null||idx()<0||canWinMatch(G,cur()))return _cam.apply(this,arguments);
  durch=true;try{return _cam.apply(this,arguments)}finally{durch=false}};
const _ok=ACT.okDart;ACT.okDart=function(){
  const w=sel!==null&&idx()>=0,r=_ok.apply(this,arguments);if(w){if(idx()<0)geklaert();window.OnBild?.live()}return r};
const _throw=throwDart;throwDart=function(){
  const g=G,w=sel!==null&&idx()>=0,r=_throw.apply(this,arguments);
  if(w&&G===g&&sel===null&&idx()<0)geklaert();return r};
const _sel=ACT.sel;ACT.sel=function(){const r=_sel.apply(this,arguments);if(idx()>=0){if(sel!==null)still();window.OnBild?.live()}return r};
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);zeig();return r};
const _go=go;go=function(v){const r=_go.apply(this,arguments);if(v!=='game')halt();zeig();return r};
const _undo=undo;undo=function(){halt();const w=idx()>=0;if(G?.sf)delete G.sf;const r=_undo.apply(this,arguments);if(w)window.OnBild?.frist();if(G?.sf){delete G.sf;saveG()}zeig();return r};
// Alles, was gerade feiert, hört sofort auf
function still(){window.Nah?.aus();window.jubelAus?.();hush();fxP.length=0;window.LegBild?.weg(true)}
ACT.sgNein=()=>{const i=idx();if(i<0||!reif())return;still();sel=i;updPlay();window.OnBild?.live()};
// Tastatur: Im Jubel und kurz danach beendet eine Taste nur den Jubel, gebucht wird davon nichts
addEventListener('keydown',e=>{if(view!=='game'||idx()<0||sel!==null||e.target.id==='sgJ'||e.target.id==='sgN')return;
  if((jubel()||!reif()||Date.now()-ende<400)&&(e.key==='Enter'||/^\d$/.test(e.key)||SET.pad&&e.key==='Backspace')){e.preventDefault();e.stopPropagation()}},true);
window.SiegFrage={offen,buche,still,eigen:()=>idx()>=0,jubel};
})();
