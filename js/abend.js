/* 180's Der Abend: Die App zählt still mit, wer heute an diesem Gerät wie oft gewonnen hat. Ab dem zweiten Spiel steht es im Ergebnis,
   „Abend beenden“ zeigt die Siegerehrung. Eigener kleiner Speicher (180.abend), nur auf diesem Gerät, auch für Gäste.
   Zählt: X01 und Cricket vor Ort mit mindestens zwei Menschen, auch im Turnier. Zählt nicht: Online, Training, allein gegen Bots, abgebrochene Spiele.
   Gewinnt ein Bot in einer größeren Runde, zählt das Spiel, aber niemand bekommt den Sieg. Geht hier etwas schief, läuft das Spiel ungestört weiter. */
(function(){
const KEY='180.abend',PAUSE=6*36e5,MAX=120;   // Nach sechs Stunden ohne Spiel beginnt ein neuer Abend, Mitternacht spielt keine Rolle
const ja=(f,d)=>{try{return f()}catch(e){console.warn('Abend',e);return d}};

/* ---------- Speicher ---------- */
let nurHier=null;   // Lässt sich nicht speichern, lebt der Abend bis zum Neuladen hier
const zahl=(v,m)=>Number.isFinite(v)&&v>0?Math.min(v,m):0,obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const mensch=q=>obj(q)&&typeof q.k==='string'&&/^[pg]:/.test(q.k)&&typeof q.n==='string'?{k:q.k,n:q.n.slice(0,60),f:zahl(q.f,170),h:zahl(q.h,180),l:zahl(q.l,999),m:zahl(q.m,9999),r:zahl(q.r,9999)}:null;
// Aussehen eines Gastes, wie es js/gaeste.js vergibt. Alles andere fällt weg, dann bekommt er seine Figur neu aus dem Namen
const gast=f=>obj(f)&&obj(f.av)&&obj(f.eq)&&/^[a-z]{1,12}$/.test(f.av.hair)&&/^#[0-9a-f]{6}$/i.test(f.av.hc)&&Number.isInteger(f.av.skin)&&f.av.skin>=0&&f.av.skin<6&&/^sh_[a-z]{1,12}$/.test(f.eq.shirt)
  ?{av:{skin:f.av.skin,hair:f.av.hair,hc:f.av.hc,beard:'ohne',eyes:'ohne'},eq:{shirt:f.eq.shirt}}:null;
function pruefe(o){
  if(!obj(o)||o.v!==1||!Number.isFinite(o.z)||!Array.isArray(o.s))return null;
  const s=o.s.map(e=>{if(!obj(e)||!Number.isFinite(e.t)||!Array.isArray(e.p))return null;const p=e.p.map(mensch).filter(Boolean);return p.length<2?null:{t:e.t,w:p.some(q=>q.k===e.w)?e.w:null,p}}).filter(Boolean).slice(-MAX);
  const f={};if(obj(o.f))for(const[k,v]of Object.entries(o.f)){const g=k.startsWith('g:')&&gast(v);if(g)f[k]=g}
  return s.length?{v:1,z:o.z,s,f}:null}
function lies(){
  let o=nurHier;if(!o)try{o=pruefe(JSON.parse(localStorage.getItem(KEY)))}catch{o=null}
  return o&&Math.abs(Date.now()-o.z)<=PAUSE?o:null}
// Bewusst nicht store.set: Das wirft bei vollem Speicher „Rückgängig“ weg und meldet sich. Der Abend ist das nicht wert
function schreib(o){try{localStorage.setItem(KEY,JSON.stringify(o));nurHier=null}catch{nurHier=o}}
function loesche(){nurHier=null;try{localStorage.removeItem(KEY)}catch{}}
const kenn=q=>q.kind==='p'?'p:'+q.pid:'g:'+String(q.name||'').trim().toLowerCase();

/* ---------- Ein Spiel eintragen ---------- */
const zaehlt=g=>!!g&&!g.online&&['x01','cricket'].includes(g.mode)&&g.over!=null&&new Set(g.ps.filter(q=>q.kind!=='bot').map(kenn)).size>1;
function eintragen(g){
  if(!zaehlt(g))return;const o=lies()||{v:1,z:0,s:[],f:{}},p=[];
  g.ps.forEach((q,i)=>{const k=kenn(q);if(q.kind==='bot'||p.some(x=>x.k===k))return;const s=gameStats(g,i),c=g.mode==='cricket';
    p.push(mensch({k,n:String(q.name||'Gast'),f:s.hiCo,h:c?0:s.hiV,l:s.best,m:c?s.marks:0,r:c?s.rounds:0}));
    if(q.kind!=='p')ja(()=>{const a=gast(Gaeste.figur(q));if(a)o.f[k]=a})});
  const w=g.ps[g.over];
  // Der Beginn des Spiels ist die Kennung: Dasselbe Spiel ersetzt seinen Eintrag und zählt nie doppelt
  o.s=[...o.s.filter(e=>e.t!==g.t0),{t:g.t0,w:w&&w.kind!=='bot'?kenn(w):null,p}].slice(-MAX);o.z=Date.now();schreib(o)}
const _fin=finishGame;
finishGame=function(){const g=G,neu=!!g&&!g.rec,r=_fin.apply(this,arguments);if(neu)ja(()=>eintragen(g));return r};

/* ---------- Auswertung ---------- */
function stand(o){
  const M=new Map();for(const e of o.s)for(const q of e.p){let x=M.get(q.k);if(!x)M.set(q.k,x={k:q.k,siege:0,spiele:0,f:0,h:0,l:0,m:0,r:0});
    x.n=q.n;x.spiele++;if(e.w===q.k)x.siege++;x.f=Math.max(x.f,q.f);x.h=Math.max(x.h,q.h);if(q.l&&(!x.l||q.l<x.l))x.l=q.l;x.m+=q.m;x.r+=q.r}
  const L=[...M.values()].sort((a,b)=>b.siege-a.siege);for(const x of L)x.platz=1+L.filter(y=>y.siege>x.siege).length;return L}
/* Jeder bekommt genau einen Titel, und er stimmt. „Höchstes …“ heißt er nur, wenn wirklich niemand mehr hat. Ist der Beste schon versorgt,
   steht beim Nächsten ausdrücklich „eigenes“: Seine Zahl ist nicht die höchste des Abends. Wer nichts davon hat, war dabei. */
const WERTE=[
  {v:x=>x.f,top:'Höchstes Finish',ein:'Höchstes eigenes Finish',z:v=>String(v)},
  {v:x=>x.l?1000-x.l:0,top:'Bestes 501-Leg',ein:'Bestes eigenes 501-Leg',z:v=>1000-v+' Pfeile'},
  {v:x=>x.h,top:'Höchste Aufnahme',ein:'Höchste eigene Aufnahme',z:v=>String(v)},
  {v:x=>x.r?+(x.m/x.r).toFixed(1):0,top:'Meiste Treffer je Runde',ein:'Eigene Treffer je Runde',z:v=>dec(v)}];
function titel(L,n){
  const T=new Map(),gleich=L.every(x=>x.platz===1),rest=[];
  const beste=(l,w)=>{const m=Math.max(0,...l.map(w.v));return m?l.filter(x=>w.v(x)===m):[]};
  if(!gleich)for(const x of L)if(x.platz===1&&x.siege)T.set(x.k,['Meiste Siege',`${x.siege} von ${n}`]);
  for(const w of WERTE){const l=beste(L,w).filter(x=>!T.has(x.k));if(l.length)for(const x of l)T.set(x.k,[w.top,w.z(w.v(x))]);else rest.push(w)}
  for(const w of rest){const x=beste(L.filter(x=>!T.has(x.k)),w)[0];if(x)T.set(x.k,[w.ein,w.z(w.v(x))])}
  for(const x of L)if(!T.has(x.k))T.set(x.k,['Spiele dabei',String(x.spiele)]);
  return T}
// Kurzer Name nur, solange er eindeutig bleibt: Konstantin F., zuletzt Konstantin
const kn=n=>{const t=n.trim().split(/\s+/);return t.length<2?n:t.slice(0,-1).join(' ')+' '+[...t.at(-1)][0]+'.'};
const vor=n=>n.trim().split(/\s+/)[0],einzig=f=>(n,alle)=>alle.some(m=>m!==n&&f(m)===f(n))?n:f(n),kurz=einzig(kn),kurz1=einzig(vor);

/* ---------- Zeile im Ergebnis ---------- */
const siege=n=>`${n} ${n===1?'Sieg':'Siege'}`;
const jetzt=()=>{const o=lies();return o&&o.s.length>1&&G&&o.s.some(e=>e.t===G.t0)?o:null};
let offen=null;   // Beginn des Spiels, bei dessen Ergebnis die Zeile aufgeklappt ist. So bleibt sie beim Neuzeichnen offen und ist beim nächsten Spiel zu
const istAuf=()=>offen!==null&&offen===G?.t0;
const zeile=o=>`<section class="ab"><button class="ab-z" data-act="abendAuf" aria-expanded="${istAuf()}" aria-controls="abAuf"><span>Heute: <b>${o.s.length} Spiele</b></span><i aria-hidden="true"></i></button>
    <div id="abAuf"${istAuf()?'':' hidden'}>${stand(o).map(x=>`<p><span>${esc(x.n)}</span><b>${siege(x.siege)}</b></p>`).join('')}<button class="ab-e" data-act="abendEnde">Abend beenden</button></div></section>`;
// So viele Namen, wie ganz hineinpassen. Eine Zahl wird nie abgeschnitten
function passe(){
  const b=document.querySelector('.ab-z'),e=b?.firstElementChild,o=e&&jetzt();if(!o)return;
  const L=stand(o),alle=L.map(x=>x.n);
  if(b.getAttribute('aria-expanded')!=='true')for(let n=Math.min(3,L.length);n>0;n--)for(const f of[x=>x,x=>kurz(x,alle),x=>kurz1(x,alle)]){
    e.innerHTML='Heute: '+L.slice(0,n).map(x=>`${esc(f(x.n))} <b>${x.siege}</b>`).join(', ')+(L.length>n?`, +${L.length-n}`:'');if(e.scrollWidth<=e.clientWidth)return}
  e.innerHTML=`Heute: <b>${o.s.length} Spiele</b>`}
const _vs=vSummary;
vSummary=function(){const h=_vs.apply(this,arguments);return ja(()=>{const o=jetzt(),i=h.indexOf('</section>');return!o||i<0?h:h.slice(0,i+10)+zeile(o)+h.slice(i+10)},h)};
let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>ja(passe),80)});document.fonts?.ready.then(()=>ja(passe));

/* ---------- Siegerehrung ---------- */
const JUBEL=['cel_fist','cel_nod','cel_crowd','cel_flex'];
function figur(x,o){const p=x.k.startsWith('p:')&&prof(x.k.slice(2));return p?{av:p.av,eq:p.eq,cel:p.eq?.cel}:o.f[x.k]||Gaeste.figur({kind:'g',name:x.n})}
// Wer sich selbst einen Jubel ausgesucht hat, zeigt ihn. Alle anderen bekommen einen schlichten. Der Pokal gehört dem, der den Abend gewinnt
const haltung=(x,i,f)=>x.platz===1&&x.siege?'cel_pokalhoch':f.cel&&f.cel!=='cel_fist'&&window.A3D?.POSE?.[f.cel]?f.cel:JUBEL[i%JUBEL.length];
// Der Erste steht in der Mitte, daneben Zweiter und Dritter
const buehne=L=>{const l=[],r=[];L.forEach((x,i)=>i===0?r.push(x):L.length<5?(i===1?l.push(x):r.push(x)):i%2?l.unshift(x):r.push(x));return[...l,...r]};
function ueberschrift(L){const S=L.filter(x=>x.platz===1&&x.siege),alle=L.map(x=>x.n);
  if(!S.length)return'Das war euer Abend';if(S.length===L.length)return'Der Abend endet unentschieden';if(S.length===1)return`${S[0].n} gewinnt den Abend`;
  return S.length===2?`${kurz(S[0].n,alle)} und ${kurz(S[1].n,alle)} gewinnen den Abend`:`${S.length} teilen sich den Abend`}
function html(){
  const o=lies();if(!o)return vHome();const L=stand(o),T=titel(L,o.s.length),B=buehne(L),u=ueberschrift(L);
  return`<div class="wrap eh"><header><p>${o.s.length===1?'1 Spiel':o.s.length+' Spiele'} an diesem Abend</p><h1${u.length>40?' class="lang"':''}>${esc(u)}</h1></header>
    <div class="eh-r"><div class="eh-b" style="--n:${B.length}${B.length>5?';--br:2.2':''}" aria-hidden="true">${B.map(x=>{const f=figur(x,o),p=haltung(x,Math.max(0,L.indexOf(x)-1),f);
      return`<div class="p${Math.min(3,x.platz)}${x.platz===1&&x.siege?' eins':''}"><span class="eh-f" data-k="${esc(x.k)}" data-p="${p}">${window.A3D?.img?.(f.av,f.eq,'jubel','',p)||''}</span><div>${x.siege?`<b>${x.siege}</b><small>${x.siege===1?'Sieg':'Siege'}</small>`:''}</div></div>`}).join('')}</div></div>
    <ul>${L.map(x=>{const f=figur(x,o),[a,z]=T.get(x.k);return`<li><i>${avatarSvg(f.av,f.eq)}</i><span><b>${esc(x.n)}</b><small>${a}</small></span><strong>${z}</strong></li>`}).join('')}</ul>
    <div class="sp-los eh-k"><button data-act="abendWeiter">Weiterspielen</button><button class="btn-acc" data-act="abendFertig">Fertig</button></div></div>`}
/* Die Bilder der App sind 256 Pixel groß. Für die Bühne zeichnet der Helfer sie nebenher größer (A3D.gross), bis dahin steht das kleine da */
async function schaerfen(){const o=window.A3D?.gross&&lies();if(!o)return;const L=stand(o);
  for(const s of document.querySelectorAll('.eh-f')){const x=L.find(y=>y.k===s.dataset.k);if(!x)continue;const f=figur(x,o),u=await A3D.gross(f.av,f.eq,640,'jubel',s.dataset.p);if(!s.isConnected)return;
    if(u){const b=new Image();b.src=u;b.alt='';b.className='av3';b.draggable=false;try{await b.decode()}catch{continue}s.replaceChildren(b)}}}
const _go=go;let auf=0;
go=function(v){const y=v==='summary'&&view===v&&istAuf()?scrollY:0,war=view,r=_go.apply(this,arguments);if(view==='abend'&&war!==view)auf=Date.now();if(view!=='home')vergiss();if(view==='summary')ja(passe);if(y&&view==='summary')scrollTo(0,y);if(view==='abend')schaerfen().catch(e=>console.warn('Abend',e));return r};
const ruhig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
ACT.abendAuf=el=>{const a=el.getAttribute('aria-expanded')!=='true',d=$('abAuf');offen=a&&G?G.t0:null;el.setAttribute('aria-expanded',a);if(d)d.hidden=!a;ja(passe);
  // Der Knopf darunter soll nicht hinter der Leiste mit „Revanche“ liegen
  const u=a&&d?.getBoundingClientRect().bottom,l=document.querySelector('.sp-los')?.getBoundingClientRect().top;if(u&&l&&u>l-8)scrollBy({top:u-l+8,behavior:ruhig()?'auto':'smooth'})};
ACT.abendEnde=()=>{if(!lies())return go('home');go('abend');confetti(200)};
// Ein schneller Doppeltipp auf „Abend beenden“ darf hier nicht gleich weiterlaufen: „Fertig“ beendet den Abend
const zuFrueh=()=>Math.abs(Date.now()-auf)<700;
ACT.abendWeiter=()=>zuFrueh()||go(G&&G.over!=null?'summary':'home');
/* „Rückgängig“ gilt nur, solange man auf der Startseite bleibt. Wer weitergeht oder neu lädt, hat den Abend beendet: So mischt er sich nie mit einem neuen */
let weg=null,wegT=0;
function vergiss(){weg=null;document.querySelector('#toast .ab-x')?.parentElement.remove()}
ACT.abendFertig=()=>{if(zuFrueh())return;const o=lies();vergiss();loesche();go('home');if(!o||view!=='home')return;
  weg=o;wegT=Date.now();toast('Abend beendet<button class="ab-x" data-act="abendZurueck">Rückgängig</button>',8000)};
// Der zweite Tipp eines Doppeltipps auf „Fertig“ trifft oft genau hier
ACT.abendZurueck=()=>{if(Math.abs(Date.now()-wegT)<500)return;const o=weg;vergiss();if(o&&!lies()){schreib(o);go('abend')}};
window.Abend={html,da:()=>!!lies(),lies,stand,titel,eintragen,ueberschrift};
// Ein abgelaufener oder kaputter Abend bleibt nicht liegen
if(!lies())loesche();
if(view==='summary')go('summary');
})();
