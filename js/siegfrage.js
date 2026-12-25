/* 180's – Siegfrage: Ist ein Pfeil der Siegaufnahme unsicher erkannt, fragt die App nach, bevor etwas zählt.
   Gilt, wenn es danach kein Zurück mehr gibt: beim letzten Leg und online bei jedem Leg.
   Bis zur Antwort gibt es keine Ansage, keine Wiederholung, keinen Jubel, keine Münzen, und der Legstand bleibt.
   Ziehen ohne Antwort zählt nicht, es wird nur gemerkt (G.sf). „Weiter“ von Hand gilt als Ja.
   Der Gegner online bekommt mit den Pfeilen ein Zeichen (js/online.js) und feiert erst nach der Antwort. */
(()=>{
let el=null,seit=0,uhr=0;
// Welcher Pfeil ist gefragt? -1: keiner. Nur für den, der selbst wirft
function idx(){
  if(!G||G.over!==null||G.mode!=='x01'||!G.turn.length||!G.turn.some(unsure)||G.online&&!window.OnBild?.dran())return-1;
  const j=judge();if(!j.win||!G.online&&!canWinMatch(G,cur()))return-1;
  return G.turn.findIndex((d,i)=>i<j.used&&unsure(d))}
const offen=()=>idx()>=0||!!window.OnBild?.prueft();
const sf=()=>G?.sf?.k===Leer.key()?G.sf:null;
const weg=()=>{if(!el)return;el.remove();el=null;for(const i of['app','top','nav']){const e=$(i);if(e)e.inert=false}};
function zeig(){
  const i=view==='game'&&sel===null?idx():-1;if(i<0)return weg();
  const t=`<div class="sf-t"><strong>${esc(lab(G.turn[i]))}?</strong><p>Damit ist das ${canWinMatch(G,cur())?'Match':'Leg'} gewonnen.</p></div><div class="sf-k"><button class="ja" data-act="sfJa">Ja, getroffen</button><button data-act="sfNein">Nein, ändern</button></div>`;
  if(el?.dataset.i===String(i)&&el.t===t)return;
  weg();el=document.createElement('div');el.id='siegFrage';el.dataset.i=i;el.t=t;el.tabIndex=-1;el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Letzten Pfeil prüfen');el.innerHTML=t;
  for(const k of['app','top','nav']){const e=$(k);if(e)e.inert=true}
  document.body.append(el);seit=Date.now();el.focus({preventScroll:true})}
function ja(){
  const i=idx();if(i<0)return;const v=window.Nah?.stand(),d=G.turn[i];sel=null;d.conf=1;recMark(d.rec,d);saveG();
  if(idx()<0){window.OnBild?.frist();window.Nah?.nach(v);fertig()}
  window.OnBild?.live();updPlay()}
// Die Pfeile sind schon gezogen: Ein zweites Ziehen kommt nicht, also geht es nach Ansage und Jubel von selbst weiter
function fertig(){
  clearInterval(uhr);if(!sf()?.z)return;
  if(!judge().done){Cam.turnSync();Cam.offen=Cam.tk;return toast('Trag die übrigen Pfeile ein, dann „Weiter“.',5000)}
  const g=G,k=Leer.key(),t0=Date.now();let ruhe=t0;
  uhr=setInterval(()=>{if(G!==g&&G?.t0!==g.t0||!G||G.over!==null||Leer.key()!==k||!judge().done||view!=='game'||offen())return clearInterval(uhr);
    if(sel!==null||$('cheer')||$('nah')||window.Nah?.laeuft())ruhe=Date.now();
    if(Date.now()-t0>1200&&(Date.now()-ruhe>=700||sel===null&&Date.now()-t0>16000)){clearInterval(uhr);next()}},100)}
const _next=next;next=function(){
  if(idx()>=0){G.sf={k:Leer.key(),z:1};saveG();if(view==='game')updPlay();return}
  clearInterval(uhr);return _next.apply(this,arguments)};
const _weiter=weiter;weiter=function(){if(el&&!reif())return;for(let n=0;n<3&&idx()>=0;n++)ja();return _weiter.apply(this,arguments)};
const _ok=ACT.okDart;ACT.okDart=function(){return sel!==null&&sel===idx()?ja():_ok.apply(this,arguments)};
const _throw=throwDart;throwDart=function(){
  const g=G,war=sel!==null&&idx()>=0,r=_throw.apply(this,arguments);
  if(war&&G===g&&sel===null&&idx()<0){window.OnBild?.frist();fertig()}
  return r};
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);zeig();return r};
const _go=go;go=function(v){if(v!=='game')weg();return _go.apply(this,arguments)};
const _undo=undo;undo=function(){clearInterval(uhr);const war=idx()>=0;if(G?.sf)delete G.sf;const r=_undo.apply(this,arguments);if(war)window.OnBild?.frist();if(G?.sf){delete G.sf;saveG()}return r};
// Die Frage kommt von selbst: Ein Finger, der gerade woanders hin wollte, darf sie nicht beantworten
const reif=()=>Date.now()-seit>400;
ACT.sfJa=()=>{if(reif())ja()};
ACT.sfNein=()=>{const i=idx();if(i>=0&&reif()){sel=i;updPlay()}};
// Tastatur: Eine Taste darf nichts, was ein Tipp nicht darf. Enter gilt wie „Weiter“, auf einem Knopf drückt es diesen, das Zahlenfeld dahinter bekommt nichts
addEventListener('keydown',e=>{if(!el)return;
  if(e.key==='Enter'){e.stopPropagation();if(e.target.tagName!=='BUTTON'){e.preventDefault();weiter()}}
  else if(/^\d$/.test(e.key)||SET.pad&&e.key==='Backspace')e.stopPropagation()},true);
window.SiegFrage={offen,ja,eigen:()=>idx()>=0,ton:()=>{if(idx()>=0)sfx('frage')}};
})();
