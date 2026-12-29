/* 180's – Pfeil steckt: Die Kamera meldet mit „pfeil-steckt“, dass etwas Neues steckt, gelesen ist es noch nicht. Das nächste Pfeilfeld leuchtet sofort, am Spielgerät und am Kamera-Handy.
   Eine Zahl steht hier nie. Kommt innerhalb von zwei Sekunden keine, geht das Feld von selbst wieder aus. Es zählt nichts und überspringt kein Feld. */
(()=>{
const DAUER=2000,DEV=!!window.CamLink?.dev,D=()=>CamLink.devState;
let an=null,uhr=0;   // {k: Aufnahme, n: Feld}
const wo=()=>{if(DEV){const d=D();return d?.tu&&!d.tu.f?{k:d.tu.g,n:d.tu.l.length}:d?.mit&&d.gate==='play'?{k:d.auf,n:0}:null}
  return G&&view==='game'&&G.over===null&&human()&&!judge().done?{k:[G.t0,G.leg,G.log.length].join('|'),n:G.turn.length}:null};
// Welches Feld leuchtet gerade? Sobald der Pfeil zählt oder die Aufnahme wechselt, keins mehr
const feld=()=>{const w=an&&wo();return w&&w.k===an.k&&w.n===an.n&&w.n<3?w.n:-1};
function mal(){if(DEV)return CamLink.zeichne();const f=feld();document.querySelectorAll('#turn button').forEach((b,i)=>b.classList.toggle('steckt',i===f))}
document.addEventListener('pfeil-steckt',()=>{const w=wo();if(!w||w.n>2)return;clearTimeout(uhr);an=w;mal();uhr=setTimeout(()=>{an=null;mal()},DAUER)});
if(!DEV){const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);if(an)mal();return r}}
window.Steckt={feld};
})();
