/* 180's – Leg oder Satz gewonnen: breiter Balken quer über das Bild mit Figur, Finish und neuem Spielstand.
   Nur Darstellung, bewegt wird nur transform und opacity. Fängt keine Berührung ab und verschwindet mit dem ersten Pfeil des nächsten Legs.
   Er kommt direkt nach dem Siegpfeil, nicht erst beim Ziehen. Nahaufnahme und Jubel laufen vorher zu Ende.
   Ist ein Pfeil noch unsicher, wartet er auf die Bestätigung. Wird der Siegpfeil korrigiert, verschwindet er wieder. */
(()=>{
const DAUER=4600;let el=null,uhr=0,warte=0;
const weg=sofort=>{clearTimeout(uhr);clearInterval(warte);warte=0;const e=el;el=null;if(!e)return;if(sofort)return e.remove();e.classList.add('zu');setTimeout(()=>e.remove(),380)};
const look=p=>{if(p.kind==='bot'){const b=BOTS[p.bot];return{av:b.av,eq:{shirt:b.sh}}}const q=p.kind==='p'?prof(p.pid):null;return q?{av:q.av,eq:q.eq}:window.OnBild?.look(p)||null};
const figur=p=>{const l=look(p);return l&&window.avatarFull?avatarFull(l.av,l.eq,'','cel_fist'):partAv(p)};
// d: {satz,i (Gewinner),pfeile,finish,stand:[Zahl je Spieler],matt} Der Sieger steht im Stand schon mit der neuen Zahl
function zeig(d){
  const w=G.ps[d.i],zwei=G.ps.length===2,wort=d.satz?'Satz':'Leg',e=document.createElement('div');e.id='legBild';e.setAttribute('role','status');if(d.finish>=100)e.className='gross';
  const zahl=i=>i===d.i?`<span class="lb-z neu"><i>${d.stand[i]-1}</i><b>${d.stand[i]}</b></span>`:`<span class="lb-z"><b>${d.stand[i]}</b></span>`;
  const stand=zwei?`<span class="lb-n${d.i===0?' s':''}">${esc(G.ps[0].name)}</span>${zahl(0)}<span class="lb-d">:</span>${zahl(1)}<span class="lb-n r${d.i===1?' s':''}">${esc(G.ps[1].name)}</span>`
    :G.ps.map((p,i)=>`<span class="lb-p${i===d.i?' s':''}"><span class="lb-n">${esc(p.name)}</span>${zahl(i)}</span>`).join('');
  e.innerHTML=`<div class="lb-band"><div class="lb-in"><div class="lb-f">${figur(w)}</div><div class="lb-t"><span class="lb-w">${wort} für</span><strong>${esc(w.name)}</strong><span class="lb-i">mit ${d.pfeile} Pfeilen</span></div>${d.finish?`<div class="lb-c"><b>${d.finish}</b><span>Finish</span></div>`:''}</div></div>
    <div class="lb-u${zwei?'':' viele'}"><div class="lb-s">${stand}</div><div class="lb-a"><b>${esc(G.ps[d.an].name)}</b> wirft an</div></div>`;
  document.getElementById('legBild')?.remove();document.body.append(e);el=e;
  const n=e.querySelector('strong');if(n.scrollWidth>n.clientWidth+1)n.style.fontSize=Math.max(.5,n.clientWidth/n.scrollWidth)*parseFloat(getComputedStyle(n).fontSize)+'px';
  uhr=setTimeout(weg,DAUER)}
const frei=()=>!document.getElementById('cheer')&&!document.getElementById('nah')&&!window.Nah?.laeuft();
const nr=(k=0)=>G.t0+'|'+(G.legLog.length-k);
let fuer=null,stumm=false;   // fuer: Leg, dessen Balken schon läuft oder lief
// Steht nach diesem Pfeil ein Leg oder Satz fest, ohne dass das Spiel vorbei ist? Rechnet nur vor, geändert wird nichts (Regeln wie in js/match.js)
function sieg(){
  if(!G||G.mode!=='x01'||G.over!==null||view!=='game'||!G.turn.length)return null;const j=judge();if(!j.win||G.turn.some(unsure)||window.SiegFrage?.offen())return null;
  const o=G.o,n=G.ps.length,i=G.cur,p=G.ps[i],voll=p.legs+1>=o.legs;let satz=false,an;
  if(o.sets){satz=voll;if(satz&&(p.sets||0)+1>=o.sets)return null;an=satz?((G.set||0)+1)%n:((G.set||0)+G.ps.reduce((a,q)=>a+q.legs,0)+1)%n}
  else{if(voll)return null;an=(G.leg+1)%n}
  return{satz,i,an,pfeile:p.ld+j.used,finish:j.sum,stand:G.ps.map((q,k)=>(satz?q.sets||0:q.legs)+(k===i?1:0))}}
function plane(d,k){weg(true);fuer=k;if(stumm||window.__still)return;const g=G,t0=Date.now();let ruhe=Date.now();
  // Eine halbe Sekunde Ruhe abwarten: der Jubel startet erst kurz nach dem Pfeil
  warte=setInterval(()=>{if(G!==g||view!=='game'||fuer!==k||Date.now()-t0>16000){clearInterval(warte);warte=0;return}
    if(!frei())ruhe=Date.now();else if(Date.now()-ruhe>=500){clearInterval(warte);warte=0;zeig(d)}},80)}
// Aufruf beim Weiterschalten (js/play.js): nur nötig, wenn der Balken nicht schon nach dem Siegpfeil kam
window.LegBild={zeig(d){const k=nr(1);if(fuer!==k)plane({...d,an:G.cur},k)},weg};
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);
  if(!G||G.mode!=='x01'||view!=='game')return r;
  // Pfeil angetippt zum Korrigieren: Der Balken läge genau über der Auswahl. War er noch nicht zu sehen, kommt er danach
  if(sel!==null){if(warte)fuer=null;if(el||warte)weg(true);return r}
  const d=sieg();
  if(d){const k=nr();if(fuer!==k)plane(d,k)}else if(G.turn.length){if(el||warte)weg();if(fuer===nr())fuer=null}
  return r};
const _undo=undo;undo=function(){weg(true);stumm=true;try{return _undo.apply(this,arguments)}finally{stumm=false}};
const _go=go;go=function(v){if(v!=='game')weg(true);return _go.apply(this,arguments)};
})();
