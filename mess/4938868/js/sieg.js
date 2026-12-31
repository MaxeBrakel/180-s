/* 180's Siegerkarte im Ergebnis: Der Sieger jubelt auf der roten Kachel, zu zweit steht der Gegner daneben auf dem dunklen Feld, dazwischen groß der Endstand.
   Baut nur die vorhandene Karte um (vSummary). Texte, Name, Stand und der Knopf zum Teilen bleiben dieselben. Übungen allein behalten ihre schlichte Karte.
   Bewegt wird erst, wenn Wiederholung und Jubel vorbei sind, und nur einmal je Spiel. Ohne Bewegung ist die Karte von Anfang an vollständig. */
(function(){
const look=p=>{if(p.kind==='bot'){const b=BOTS[p.bot];return{av:b.av,eq:{shirt:b.sh}}}const q=p.kind==='p'?prof(p.pid):null;return q?{av:q.av,eq:q.eq}:window.OnBild?.look(p)||(p.kind==='g'?window.Gaeste?.figur(p):null)||null};
const figur=(p,pose)=>{const l=look(p);return l&&window.avatarFull?avatarFull(l.av,l.eq,'',pose):partAv(p)};
// Wer sich selbst einen Jubel ausgesucht hat, zeigt ihn
const jubel=p=>{const c=look(p)?.eq?.cel;return c&&window.A3D?.POSE?.[c]?c:'cel_fist'};
const _vs=vSummary;
vSummary=function(){const h=_vs.apply(this,arguments),w=G?.over!=null&&G.ps[G.over];if(!w||!MODES[G.mode]?.multi||G.ps.length<2)return h;
  try{const t=document.createElement('template');t.innerHTML=h;const k=t.content.querySelector('.hero'),f=k?.firstElementChild,n=k?.querySelector('h1');if(!f||!n)return h;
    const zwei=G.ps.length===2,g=zwei&&G.ps[1-G.over];k.classList.add('si',zwei?'si-zwei':'si-viele');k.removeAttribute('style');n.removeAttribute('style');n.style.setProperty('--len',Math.max(5,w.name.length));
    f.removeAttribute('style');f.className='si-f';f.innerHTML=figur(w,jubel(w));
    let m=k.querySelector('.mscore');
    if(!m&&g&&G.mode==='cricket'){m=document.createElement('div');m.className='mscore num';m.textContent=`${w.sc} : ${g.sc}`;n.after(m)}   // Cricket: die Punkte
    if(m&&g){const[a,b]=m.textContent.split(' : ');m.innerHTML=`<b>${esc(a)}</b><i> : </i><span>${esc(b)}</span>`;m.style.setProperty('--zl',a.length+b.length)}
    if(g){const e=document.createElement('div');e.className='si-g';e.innerHTML=`<div class="si-gf">${figur(g,'idle')}</div><p>${esc(g.name)}</p>`;e.lastChild.style.setProperty('--wl',Math.max(...g.name.split(/[\s-]+/).map(x=>x.length)));k.append(e)}
    const d=document.createElement('div');d.append(t.content);return d.innerHTML}catch(e){console.warn('Siegerkarte',e);return h}};
/* ---------- Auftritt ---------- */
let fuer=null,uhr=0,ab=0;const DAUER=1500;
const an=()=>{const k=document.querySelector('.si');if(!k)return;k.style.setProperty('--sv',ab-Date.now()+'ms');k.classList.add('si-los')};   // Neu gezeichnet mitten im Auftritt: Er läuft an derselben Stelle weiter
function auftritt(){if(!G||fuer===G.t0){if(Date.now()-ab<DAUER)an();return}clearInterval(uhr);const g=G,t0=Date.now();let ruhe=t0;
  uhr=setInterval(()=>{if(view!=='summary'||G!==g||Date.now()-t0>30000)return clearInterval(uhr);
    if(document.getElementById('cheer')||document.getElementById('nah')||window.Nah?.laeuft())ruhe=Date.now();else if(Date.now()-ruhe>=250&&(Date.now()-t0>2500||!document.querySelector('.si [data-a3p]'))){clearInterval(uhr);fuer=g.t0;ab=Date.now();an()}},60)}
const _go=go;go=function(v){const r=_go.apply(this,arguments);if(view==='summary')try{auftritt()}catch(e){console.warn('Siegerkarte',e)}return r};
if(view==='summary')go('summary');
})();
