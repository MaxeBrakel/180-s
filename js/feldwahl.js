/* 180's – Feld wählen ohne Scheibe: Einfach, Doppel oder Triple, dann die Zahl. Einfach ist immer vorgewählt.
   Beim Korrigieren liegt die Auswahl dort, wo sonst die Scheibe ist (unter den Vorschlägen aus js/einwerfen.js), bei „Pfeil fehlt?“ und beim Nachtragen im Fenster (js/fehlt.js).
   Ein Knopf wechselt zur Scheibe und zurück. SET.feld merkt sich die letzte Wahl: 'zahl' oder 'scheibe'. Eingetragen wird immer über throwDart wie auf der Scheibe. */
(()=>{
const RING=['','Einfach','Doppel','Triple'];
const art=()=>SET.feld==='scheibe'?'scheibe':'zahl',merk=v=>{SET.feld=v;saveS()};
// baue(el, f): zeichnet die Tasten in el, f({n,m}) bei der Wahl
function baue(el,f){let m=1;el.classList.add('fw');el.setAttribute('role','group');el.setAttribute('aria-label','Feld wählen');
  const t=(n,x,v,cls='')=>`<button type="button" data-fw="${n}" class="${cls}" ${v?'':'disabled'} aria-label="${n===0?'Daneben':n===50?'Bull, 50 Punkte':n===25&&m===1?'25':RING[m]+' '+n}">${x}</button>`;
  const mal=()=>{el.innerHTML=[1,2,3].map(k=>`<button type="button" class="fw-r r${k}" data-fwr="${k}" aria-pressed="${m===k}">${RING[k]}</button>`).join('')+
    [...Array(20)].map((_,i)=>t(i+1,(m===1?'':'DT'[m-2])+(i+1),true,'r'+m)).join('')+t(25,'25',m===1)+t(50,'Bull',m<3)+t(0,'Daneben',true,'fw-0')};mal();
  el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();
    if(b.dataset.fwr){m=+b.dataset.fwr;mal();el.querySelector(`[data-fwr="${m}"]`).focus({preventScroll:true});return}
    if(!b.dataset.fw)return;const n=+b.dataset.fw;f(n===50?{n:25,m:2}:n?{n,m}:{n:0,m:0})};return el}

/* ---------- Korrigieren im Spiel ---------- */
let zuT=0,okT=0;
function zeig(){const R=$('pRight'),p=$('play');if(!R||!p||view!=='game')return;
  const d=sel!==null&&human()&&!$('pad')?G.turn[sel]:null,an=!!d&&art()==='zahl',k=an?[G.t0,G.log.length,sel].join('|'):'';let el=$('feldwahl');p.classList.toggle('fw-an',an);
  if(!an){el?.remove();return}if(el?.dataset.k===k)return;el?.remove();el=document.createElement('div');el.id='feldwahl';el.dataset.k=k;
  baue(el,q=>{if(sel===null)return;zuT=okT=Date.now();throwDart(q,'tap')});R.append(el)}
ACT.fwArt=()=>{merk(art()==='zahl'?'scheibe':'zahl');updPlay()};
// Unter der Auswahl liegt die Scheibe. Der zweite Tipp eines Doppeltipps darf dort keinen Pfeil eintragen
for(const n of['pointerdown','click'])addEventListener(n,e=>{if(Date.now()-zuT<450&&e.target.closest?.('#board,#fehltK')){e.stopImmediatePropagation();e.preventDefault()}},true);
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);zeig();return r};

window.Feldwahl={baue,art,merk,
  // Für einen Pfeil, der fehlt, ohne getippte Stelle: die Mitte des Felds. f sagt, dass die Stelle nur angenommen ist (js/coach.js)
  mitte:d=>{if(!d.m)return d;const[x,y]=aimPoint(d);return{...d,x,y,f:1}},
  // Gerade etwas geändert: Oft stimmt noch ein zweiter Pfeil nicht, darum wartet das Weiterschalten kurz
  eben:()=>Date.now()-okT<2000}
})();
