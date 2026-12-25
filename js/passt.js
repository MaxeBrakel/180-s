/* 180's – Lange Namen passen immer: erst wird die Schrift etwas kleiner, dann wird der Nachname abgekürzt (Maximilian L.),
   zuletzt steht nur der Vorname da. Auslassungspunkte gibt es nur noch, wenn selbst das nicht reicht.
   Zwei Spieler sehen dabei nie gleich aus. Nur Darstellung, der volle Name bleibt in aria-label. */
(()=>{
// [Elemente, kleinste Schrift für den vollen Namen, kleinste Schrift überhaupt, darf kürzen]
const ZIELE=[['#scores .who>b',19,15,1],['#extra .crk .who',15,14,1],['#legBild strong',30,26,1],['#legBild .lb-n',16,15,1],
  ['.hub-name',24,20,1],['.kit-plate b',20,16,1],['.pname',15,14,1]];
// Auch ein halber Pixel zu viel bringt schon Auslassungspunkte, darum zusätzlich die genaue Textbreite. Im schrägen Balken (#legBild) gilt sie nicht
const R=document.createRange();
const w=e=>{if(e.scrollWidth>e.clientWidth)return true;if(e.closest('#legBild'))return false;R.selectNodeContents(e);const s=getComputedStyle(e),p=parseFloat(s.paddingLeft)+parseFloat(s.paddingRight);
  return R.getBoundingClientRect().width>e.getBoundingClientRect().width-p+.005};   // clientWidth ist gerundet, das reichte für Auslassungspunkte
const formen=n=>{const t=n.trim().split(/\s+/);if(t.length<2)return[];return[`${t.slice(0,-1).join(' ')} ${t.at(-1)[0]}.`,t[0]]};
function setze(e,min){e.style.fontSize='';const cs=parseFloat(getComputedStyle(e).fontSize);if(!w(e))return true;if(cs<=min)return false;
  let g=Math.max(min,Math.floor(cs*e.clientWidth/e.scrollWidth*2)/2);
  for(;g>=min;g-=.5){e.style.setProperty('font-size',g+'px','important');if(!w(e))return true}   // important: Cricket setzt die Größe selbst mit !important
  return false}
const mitZusatz=new WeakMap();   // Textstück mit Zusatz: was gerade dasteht und der volle Name
function eins(e,l,voll,ganz,min,kurz){
  if(!e.clientWidth)return;if(e.firstElementChild){   // Name mit Zusatz („Du“ im Online-Spiel): erst die Schrift, dann der Name, der Zusatz bleibt
    const x=e.firstChild,z=e.firstElementChild;if(x.nodeType!==3)return void setze(e,min);
    const g=mitZusatz.get(x);if(g&&g.zeigt===x.data)x.data=g.voll;z.style.display='';if(setze(e,min)||!kurz)return;   // erst wieder der volle Name, falls jetzt mehr Platz ist
    const ganzer=x.data,andere=l.filter(o=>o!==e).map(voll),frei=formen(ganzer).filter(f=>!andere.some(o=>o.trim()===f||formen(o).includes(f)));
    const passt=f=>{x.data=f+' ';if(!setze(e,min))return false;mitZusatz.set(x,{zeigt:x.data,voll:ganzer});e.setAttribute('aria-label',ganzer.trim()+' '+z.textContent);return true};
    for(const f of frei)if(passt(f))return;
    // Schmale Karte des Wartenden: „Du“ weicht dem Namen. „Raus“ und „Getrennt“ sind wichtiger, dort bleibt vom Namen der erste Buchstabe
    if(z.textContent==='Du'){z.style.display='none';for(const f of[ganzer.trim(),...frei])if(passt(f))return;z.style.display=''}
    else if(passt(ganzer.trim()[0]+'.'))return;
    x.data=ganzer;return void setze(e,min)}
  const n=voll(e);if(e.textContent!==n)e.textContent=n;
  if(setze(e,kurz?ganz:min)||!kurz)return;
  const andere=l.map(voll).filter(x=>x!==n);
  for(const f of formen(n)){if(andere.some(x=>x===f||formen(x).includes(f)))continue;e.textContent=f;if(setze(e,min)){e.setAttribute('aria-label',n);return}}
  e.textContent=n;setze(e,min)}
const fertig=new WeakMap();
function lauf(neu){for(const[s,ganz,min,kurz]of ZIELE){const l=[...document.querySelectorAll(s)];if(!l.length)continue;
  // Steht der Text noch so da, wie er zuletzt gesetzt wurde, gilt der gemerkte volle Name. Sonst ist es ein neuer.
  const voll=e=>{const f=fertig.get(e);return f&&f.zeigt===e.textContent?f.voll:e.textContent};
  const namen=new Map(l.map(e=>[e,voll(e)]));
  for(const e of l){const f=fertig.get(e);if(!neu&&f&&f.zeigt===e.textContent&&f.b===e.clientWidth)continue;
    eins(e,l,x=>namen.get(x),ganz,min,kurz);fertig.set(e,{voll:namen.get(e),zeigt:e.textContent,b:e.clientWidth})}}}
new MutationObserver(()=>lauf()).observe(document.body,{childList:true,subtree:true,characterData:true});
let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>lauf(true),60)});
// Zu zweit wird die Karte des Werfers mit einer Bewegung breiter: erst an deren Ende steht die Breite fest
document.addEventListener('transitionend',e=>{if(e.target.id==='scores')lauf()});
document.fonts?.ready.then(()=>lauf(true));lauf(true);
window.Passt={lauf};
})();
