/* 180's – Pfeil steckt: Die Kamera meldet mit „pfeil-steckt“, dass etwas Neues steckt, gelesen ist es noch nicht. Das nächste Pfeilfeld leuchtet sofort, am Spielgerät und am Kamera-Handy.
   Nach HELL wird das Leuchten ruhig und bleibt, bis die Zahl da ist oder die Kamera den Pfeil verwirft („pfeil-verworfen“). Spätestens nach ENDE ist es aus, hängen bleibt nie etwas.
   Eine Zahl steht hier nie. Es zählt nichts und überspringt kein Feld. */
(()=>{
const HELL=2000,ENDE=8000,DEV=!!window.CamLink?.dev,D=()=>CamLink.devState;
let an=null,uhr=0,aus=0;   // an: {k: Aufnahme, n: Feld, ruhig}
const wo=()=>{if(DEV){const d=D();return d?.tu&&!d.tu.f?{k:d.tu.g,n:d.tu.l.length}:d?.mit&&d.gate==='play'?{k:d.auf,n:0}:null}
  return G&&view==='game'&&G.over===null&&human()&&!judge().done?{k:[G.t0,G.leg,G.log.length].join('|'),n:G.turn.length}:null};
const stop=()=>{clearTimeout(uhr);clearTimeout(aus);an=null};
// Welches Feld leuchtet gerade? Sobald der Pfeil zählt oder die Aufnahme wechselt, keins mehr
const feld=()=>{if(!an)return-1;const w=wo();if(w&&w.k===an.k&&w.n===an.n)return w.n;stop();return-1};
const art=i=>feld()!==i||i<0?'':an.ruhig?'steckt ruhig':'steckt';
function mal(){if(DEV)return CamLink.zeichne();document.querySelectorAll('#turn button').forEach((b,i)=>{const a=art(i);b.classList.toggle('steckt',!!a);b.classList.toggle('ruhig',a.length>6)})}
document.addEventListener('pfeil-steckt',()=>{const w=wo();if(!w||w.n>2)return;stop();an=w;mal();uhr=setTimeout(()=>{if(an)an.ruhig=true;mal()},HELL);aus=setTimeout(()=>{stop();mal()},ENDE)});
document.addEventListener('pfeil-verworfen',()=>{if(!an)return;stop();mal()});
if(!DEV){const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);if(an)mal();return r}}
window.Steckt={feld,art};
})();
