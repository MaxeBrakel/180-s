/* ---------- Bedienung: gilt für alle Knöpfe und Ansichten ----------
   1. Umschalten zeichnet die Ansicht neu, die Seite bleibt dabei stehen. Zurück führt an die Stelle, an der man war.
   2. Fenster springen beim Umschalten nicht nach oben und haben immer ein sichtbares Schließen.
   3. Unterseiten haben oben links einen Zurück-Knopf (auf dem iPhone als App gibt es keine Browserleiste).
   4. Wird ein Knopf zwischen Antippen und Loslassen neu gezeichnet, verschluckt der Browser den Tipp. Er wird hier nachgeholt.
   5. Ein Doppeltipp auf ein Fenster oder eine Meldung fällt nicht auf das durch, was darunter liegt.
   Muss als letztes Skript geladen werden. */
(()=>{
try{history.scrollRestoration='manual'}catch{}
const key=e=>e.tagName+JSON.stringify(e.dataset),app=()=>$('app');
const kopf=()=>app().querySelector('h1,h2')?.textContent||'';
let tipp=null;const pos={};
document.addEventListener('click',e=>{const el=e.target.closest?.('[data-act]');tipp=el&&{k:key(el),top:el.getBoundingClientRect().top,y:scrollY,t:Date.now(),oben:!!el.closest('#nav,#top')};if(el)gezaehlt=Date.now()},true);

/* Waagerecht gescrollte Reihen (z. B. Kategorien im Shop) */
const reihen=()=>[...app().querySelectorAll('*')].filter(e=>e.scrollLeft>0).map(e=>[e.className,[...app().getElementsByClassName(e.className)].indexOf(e),e.scrollLeft]);
const reihenZu=l=>{for(const[c,i,x]of l){const e=typeof c==='string'&&c?app().getElementsByClassName(c)[i]:null;if(e)e.scrollLeft=x}};
const _go=go;
go=function(){
  const vor=view,h=kopf(),y=scrollY,x=reihen(),t=tipp&&Date.now()-tipp.t<700?tipp:null,r=_go.apply(this,arguments);
  if(view!==vor)pos[vor]=y;
  else if(!t?.oben&&(!['online','onboard','game'].includes(view)||kopf()===h)){
    reihenZu(x);if(scrollY!==y)scrollTo(0,y);
    // Ändert sich darüber etwas an der Höhe, bleibt trotzdem der angetippte Knopf unter dem Finger
    if(t&&t.y===y){const e=[...app().querySelectorAll('[data-act]')].find(e=>key(e)===t.k),d=e?e.getBoundingClientRect().top-t.top:0;if(Math.abs(d)>2)scrollBy(0,d)}}
  // Einlauf vom Spielstart nicht über eine andere Seite hängen lassen, dort würde er Tipps abfangen
  if(view!=='game'&&document.body.classList.contains('intro'))window.PlayerCard?.close?.();
  zeigZurueck();return r};

const UNTER=['online','tour','turniere','summary'],zk=document.createElement('button');
zk.id='zurueck';zk.dataset.act='zurueck';zk.hidden=true;zk.setAttribute('aria-label','Zurück');zk.innerHTML=ICON('chevron-right',24);$('top').prepend(zk);
const zeigZurueck=()=>{zk.hidden=!UNTER.includes(view)};
ACT.zurueck=()=>{if(window.Nav?.state().I>1)Nav.back();else go('home')};

const _open=openModal;
openModal=function(){
  const m=$('modal'),alt=m.hidden?null:m.firstElementChild,t=alt?.querySelector('h2')?.textContent,y=alt?.scrollTop||0,r=_open.apply(this,arguments),d=m.firstElementChild;
  if(!d.querySelector('.mo-x'))d.insertAdjacentHTML('afterbegin','<button class="mo-x" data-act="closeM" aria-label="Schließen">×</button>');
  const h=d.querySelector(':scope>h2,:scope>.cl-pair>h2'),x=d.querySelector(':scope>.mo-x');   // Titel und × bleiben beim Scrollen oben, sonst liegt das × auf dem Text
  if(h&&x&&(x.nextElementSibling===h||x.nextElementSibling===h.parentElement)){const f=document.createElement('div');f.className='fa-fest';x.before(f);f.append(h,x);const s=()=>f.classList.toggle('weg',d.scrollTop>6);d.addEventListener('scroll',s,{passive:true});queueMicrotask(s)}
  if(alt&&t===d.querySelector('h2')?.textContent){d.style.animation='none';d.scrollTop=y;queueMicrotask(()=>{if(d.isConnected&&!d.contains(document.activeElement?.closest?.('input')))d.scrollTop=y})}   // manche Zeilen kommen erst nach dem Öffnen dazu
  return r};

/* Doppeltipp: Der erste Tipp schließt das Fenster, der zweite träfe sonst „Daneben“ oder die Scheibe darunter. Es zählt die Zeit des Fingers, nicht die der Bearbeitung.
   Nur im Spiel und am Spielende: In Menüs und Werkstatt richtet ein zweiter Tipp nichts an, dort soll ein schneller Finger nie ins Leere gehen */
let oben=null;
window.addEventListener('click',e=>{if(!e.isTrusted)return;const f=e.target.closest?.('#modal,#toast,#nah,#cheer,#legBild,#pcStage,#siegFrage'),v=oben;
  if(v&&!f&&(view==='game'||view==='summary')&&e.timeStamp-v.t<400&&Math.hypot(e.clientX-v.x,e.clientY-v.y)<24){e.stopImmediatePropagation();e.preventDefault();return}
  oben=f?{t:e.timeStamp,x:e.clientX,y:e.clientY}:null},true);

/* Verschluckte Tipps nachholen */
let runter=null,gezaehlt=0;
function los(x,y){const a=runter;runter=null;if(!a||a.el.isConnected||Date.now()-a.t>900||Math.hypot(x-a.x,y-a.y)>14)return;
  setTimeout(()=>{if(gezaehlt>=a.t)return;   // der Browser hat den Tipp doch noch gemeldet
    const e=[...document.querySelectorAll('[data-act]')].find(e=>{if(e.disabled||key(e)!==a.k)return false;const q=e.getBoundingClientRect();return x>q.left-12&&x<q.right+12&&y>q.top-12&&y<q.bottom+12});
    e?.click()},80)}
document.addEventListener('pointerdown',e=>{runter=null;const el=e.target.closest?.('[data-act]');if(!e.isPrimary||!el||el.disabled)return;
  runter={el,k:key(el),x:e.clientX,y:e.clientY,t:Date.now()};
  // iPhone: das Loslassen geht an das alte, schon entfernte Element
  e.target.addEventListener('touchend',f=>{const q=f.changedTouches[0];if(q&&!el.isConnected)los(q.clientX,q.clientY)},{once:true,passive:true})},{capture:true,passive:true});
document.addEventListener('pointerup',e=>los(e.clientX,e.clientY),{capture:true,passive:true});
document.addEventListener('pointercancel',()=>{runter=null},{capture:true,passive:true});
document.addEventListener('touchstart',()=>{},{passive:true});   // iPhone zeigt gedrückte Knöpfe erst damit an

window.Bedienung={stelle:v=>{if(view===v)scrollTo(0,pos[v]||0)}};
zeigZurueck();
})();
