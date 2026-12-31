/* 180's – Spielgefühl am Board: Lupe beim Antippen, Leg-/Satz-Meldung, kompakte Anzeige ab drei Spielern,
   ausführliche Match-Statistik mit Leg-Übersicht, Tastenkürzel. */
(function(){
/* ---------- Kompaktes Scoreboard, Korrektur-Hinweis, Zurück nach Spielende sperren ---------- */
const _upd=updPlay;
updPlay=function(){_upd();if(!G||view!=='game')return;
  const sc=$('scores');if(sc)sc.classList.toggle('many',G.ps.length>=3);
  if(sel!==null&&G.over===null){const d=G.turn[sel];if(d&&!(typeof unsure==='function'&&unsure(d)))$('hint').innerHTML=`<span>Pfeil ${sel+1} (<b>${esc(lab(d))}</b>) ändern: Tippe das richtige Feld. <span class="soft">Nochmal antippen bricht ab.</span></span>`}
  if(G.rec){const u=$('bUndo');if(u)u.disabled=true}};
const _undo=undo;
undo=function(){if(G&&G.rec)return;return _undo.apply(this,arguments)};

/* ---------- Leg- und Satzgewinn melden ---------- */
const _next=next;
next=function(){
  const g=G,n0=g&&g.mode==='x01'?(g.legLog||[]).length:-1,s0=g?(g.setLog||[]).length:0;
  const r=_next.apply(this,arguments);
  if(G===g&&n0>=0&&G.legLog.length>n0&&G.over===null){
    const l=G.legLog[G.legLog.length-1],w=G.ps[l.p],v=[...G.visits].reverse().find(x=>x.p===l.p&&x.co);
    const set=(G.setLog||[]).length>s0;
    // Beim Nachspielen einer Online-Aufnahme ist flash stumm, dann bleibt auch das Bild weg
    if(!window.__still)LegBild.zeig({satz:set,i:l.p,pfeile:l.darts,finish:v?.co||0,stand:G.ps.map(q=>set?q.sets||0:q.legs)})}
  return r};

/* ---------- Match-Statistik ---------- */
function x01Stats(G){
  return G.ps.map((p,i)=>{const s=gameStats(G,i);const legs=(G.legLog||[]).filter(l=>l.p===i);
    return{...s,bestLeg:legs.length?Math.min(...legs.map(l=>l.darts)):0,legsWon:legs.length}})}
function statTable(G){
  const S=x01Stats(G),pc=G.ps.length;
  const rows=[
    ['Schnitt',s=>s.darts?s.avg:null,v=>dec(v),1],
    ['Erste 9 Pfeile',s=>s.f9d?s.f9:null,v=>dec(v),1],
    ['Höchste Aufnahme',s=>s.hiV||null,v=>v,1],
    ['100 bis 139',s=>s.v100-s.v140,v=>v,1],
    ['140 bis 179',s=>s.v140-s.v180,v=>v,1],
    ['180',s=>s.v180,v=>v,1],
    ['Höchstes Finish',s=>s.hiCo||null,v=>v,1],
    ['Checkout',s=>s.coA?s.coH/s.coA:null,(v,s)=>`${Math.round(v*100)}% <small>${s.coH}/${s.coA}</small>`,1],
    ['Bestes Leg',s=>s.bestLeg||null,v=>v+' Pfeile',-1],
    ['Legs',s=>s.legsWon,v=>v,1],
    ['Pfeile',s=>s.darts,v=>v,0]];
  const body=rows.map(([k,f,fmt,dir])=>{const vals=S.map(f),ok=vals.filter(v=>v!=null&&v!==0);
    const best=dir&&pc>1&&ok.length?(dir>0?Math.max(...ok):Math.min(...ok)):null;
    return`<tr><th scope="row">${k}</th>${vals.map((v,i)=>`<td class="${best!=null&&v===best?'best':''}">${v==null?'–':fmt(v,S[i])}</td>`).join('')}</tr>`}).join('');
  return`<section class="card tscroll mstat"><table class="t ms"><tr><th></th>${G.ps.map((p,i)=>`<th scope="col"><div>${i===G.over?'<span class="acc">'+ICON('star',20)+'</span> ':''}<span class="nm">${esc(p.name)}</span></div></th>`).join('')}</tr>${body}</table></section>`}
function legList(G){
  const L=G.legLog||[];if(L.length<2)return'';
  return`<section class="card col legs" style="gap:6px"><h3>Legs</h3>${L.map((l,k)=>{
    const vs=G.visits.filter(v=>v.leg===k),co=vs.find(v=>v.p===l.p&&v.co);
    const av=G.ps.map((p,i)=>{const m=vs.filter(v=>v.p===i),d=m.reduce((a,v)=>a+(v.n||0),0),pt=m.reduce((a,v)=>a+(v.sum||0),0);return d?`${esc(p.name)} ${dec(pt/d*3)}`:''}).filter(Boolean).join(' · ');
    return`<div class="li"><span class="num lgn">${k+1}</span><div class="grow"><b>${esc(G.ps[l.p].name)}</b><small>Schnitt: ${av}</small></div><div class="lgr"><b>${l.darts} Pfeile</b>${co?`<small>Finish ${co.co}</small>`:''}</div></div>`}).join('')}</section>`}
const _vs=vSummary;
vSummary=function(){let h=_vs.apply(this,arguments);if(!G||G.mode!=='x01')return h;
  h=h.replace(/<section class="card tscroll">[\s\S]*?<\/section>/,()=>statTable(G)+legList(G));
  if(MODES.x01.multi&&G.ps.length>1){const sc=G.o.sets?G.ps.map(q=>q.sets||0):G.ps.map(q=>q.legs);if(sc.length===2&&G.over===1)sc.reverse();   // Zu zweit steht der Sieger vorn, wie im Bild zum Teilen
    h=h.replace('</h1>',()=>`</h1>${sc.length<5?`<div class="mscore num">${sc.join(' : ')}</div>`:''}<small class="soft">${esc(MODES.x01.label(G))}</small>`)}
  return h};

/* ---------- Lupe beim Antippen (Touch) ---------- */
const SPAN=70,HOLD=110;let lp=null,supp=0;
function boardPt(b,x,y){const r=b.getBoundingClientRect();return[(x-r.left)/r.width*452-226,226-(y-r.top)/r.height*452]}
function canTap(){return G&&G.over===null&&view==='game'&&!(cur().kind==='bot'&&sel===null)&&!(G.turn.length&&judge().done&&sel===null)}
function showLoupe(){const b=$('board');if(!lp||!b)return;let el=$('loupe');
  if(!el){el=document.createElement('div');el.id='loupe';el.innerHTML='<svg viewBox="0 0 10 10"></svg><i></i><b></b>';document.body.appendChild(el)}
  el.querySelector('svg').innerHTML=b.innerHTML;lp.el=el;el.hidden=false;moveLoupe()}
function moveLoupe(){if(!lp||!lp.el)return;const b=$('board');if(!b)return;const[x,y]=boardPt(b,lp.cx,lp.cy),el=lp.el,sz=el.offsetWidth||132;
  el.querySelector('svg').setAttribute('viewBox',`${x-SPAN/2} ${-y-SPAN/2} ${SPAN} ${SPAN}`);
  const d=hitAt(x,y);el.querySelector('b').textContent=d.m?lab(d):'Daneben';
  let top=lp.cy-sz-56;if(top<6)top=lp.cy+48;el.style.top=top+'px';el.style.left=Math.max(6,Math.min(innerWidth-sz-6,lp.cx-sz/2))+'px'}
function endLoupe(){if(lp){clearTimeout(lp.t)}const el=$('loupe');if(el)el.hidden=true;lp=null}
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'||!e.target.closest||!e.target.closest('#board')){return}
  if(lp){endLoupe();return}   // zweiter Finger: abbrechen
  if(!canTap())return;
  lp={id:e.pointerId,cx:e.clientX,cy:e.clientY,x0:e.clientX,y0:e.clientY,el:null};lp.t=setTimeout(showLoupe,HOLD)});
document.addEventListener('pointermove',e=>{if(!lp||e.pointerId!==lp.id)return;lp.cx=e.clientX;lp.cy=e.clientY;
  if(!lp.el&&Math.hypot(lp.cx-lp.x0,lp.cy-lp.y0)>8){clearTimeout(lp.t);showLoupe()}
  if(lp.el){e.preventDefault();moveLoupe()}},{passive:false});
document.addEventListener('pointerup',e=>{if(!lp||e.pointerId!==lp.id)return;const shown=!!lp.el,{cx,cy}=lp;endLoupe();
  if(!shown)return;   // kurzer Tipp: normaler Klick übernimmt
  supp=Date.now();if(canTap())boardTap({clientX:cx,clientY:cy})});
document.addEventListener('pointercancel',e=>{if(lp&&e.pointerId===lp.id)endLoupe()});
window.addEventListener('click',e=>{if(supp&&Date.now()-supp<700&&e.target.closest&&e.target.closest('#board')){supp=0;e.stopPropagation();e.preventDefault()}},true);
/* Eine offene Auswahl ist von selbst zugegangen, und es ist schon der Nächste dran: Wer genau jetzt tippt, meint noch seinen eigenen Pfeil.
   Eine Sekunde lang trägt deshalb kein Tipp und keine Taste etwas ein, auch kein Finger, der schon vorher lag. Pfeile, die die Kamera sieht, zählen weiter */
let zuT=0,abT=0;window.tippZu=()=>{zuT=Date.now();endLoupe()};const zuFrueh=()=>Date.now()-zuT<1000;
addEventListener('pointerdown',e=>{abT=Date.now();if(zuFrueh()&&e.target.closest?.('#board'))e.stopImmediatePropagation()},true);
addEventListener('click',e=>{if((zuFrueh()||e.detail&&abT<zuT)&&e.target.closest?.('#board,#pad,#bMiss,#bNext')){e.stopImmediatePropagation();e.preventDefault()}},true);
addEventListener('keydown',e=>{if(view==='game'&&zuFrueh()&&(e.key==='Enter'||/^\d$/.test(e.key))){e.stopImmediatePropagation();e.preventDefault()}},true);
/* Während die Lupe offen ist, nicht scrollen */
document.addEventListener('touchmove',e=>{if(lp&&lp.el)e.preventDefault()},{passive:false});
const _go=go;go=function(){endLoupe();return _go.apply(this,arguments)};

/* ---------- Tastenkürzel (Scheiben-Eingabe am Tablet/PC) ---------- */
document.addEventListener('keydown',e=>{
  if(view!=='game'||!G||!$('modal').hidden||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  const pad=SET.pad&&G.mode==='x01'&&G.over===null;
  if(e.key==='Enter'&&!pad&&e.target.tagName!=='BUTTON'){const b=$('bNext');if(b&&!b.disabled){e.preventDefault();weiter()}}
  else if((e.key==='Backspace'&&!pad)||(e.key==='z'||e.key==='Z')){const b=$('bUndo');if(b&&!b.disabled){e.preventDefault();undo()}}
  else if(e.key==='Escape'&&sel!==null){sel=null;updPlay()}});
})();
