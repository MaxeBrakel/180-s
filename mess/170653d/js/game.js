/* 180's Spielanzeige: Scoreboard im Stil einer TV-Grafik.
   Nur Darstellung. Spielregeln, Zählung und Eingabe bleiben unverändert im Hauptskript.
   Wird vor pro.js und match.js geladen, damit deren Ergänzungen (Sätze, Finish-Tipps, Zahleneingabe) darauf aufsetzen. */
(function(){
const MARK=['',
  '<path d="M7 17L17 7"/>',
  '<path d="M7 17L17 7M7 7l10 10"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M8.5 15.5l7-7M8.5 8.5l7 7"/>'];
const markSvg=k=>k?`<svg viewBox="0 0 24 24" aria-hidden="true">${MARK[Math.min(3,k)]}</svg>`:'';

function stripHtml(sub){
  return sub.map(([k,v])=>{const bust=v==='Bust'||v==='Überworfen';
    return`<span${bust?' class="bx"':''}><i>${esc(String(k))}</i><b>${v==='Bust'?'Überworfen':v}</b></span>`}).join('')}

/* ---------- Mienen auf der Punktetafel (runde Figur) ----------
   Vier Kopfbilder je Spieler entstehen, wenn das Spiel auf den Bildschirm kommt. Danach werden nur fertige Bilder getauscht,
   während eines Wurfs wird nie gezeichnet: Die Kamera-Erkennung braucht die Rechenleistung. */
const MIENEN=['grinsen','jubel','zittern','entsetzt'];let koepfe=[],fuer=null,stand=null;
const figur=p=>{if(p.kind==='bot'){const b=BOTS[p.bot];return[b.av,{shirt:b.sh}]}const q=p.kind==='p'&&prof(p.pid);if(q)return[q.av,q.eq];const n=window.OnBild?.look(p)||Gaeste.figur(p);return[n.av,n.eq]};
function vorbereiten(){if(!window.A3D_H?.rund||!window.A3D?.wenn||stand===G)return;const g=stand=G,k=JSON.stringify(g.ps.map(figur));
  // Rückgängig baut G neu auf: bei denselben Figuren bleiben die Bilder stehen
  if(fuer===k)return;fuer=k;koepfe=[];
  // Ein Bild nach dem anderen und erst, wenn die Kamera die Scheibe hat: sonst stockt das Einmessen
  // Zuerst das normale Gesicht für alle, das kommt sofort auf die Tafel. Die übrigen Mienen folgen
  const L=g.ps.map(()=>({})),offen=MIENEN.flatMap(m=>g.ps.map((p,i)=>[p,i,m])),bild=([p,,m])=>{const[av,eq]=figur(p);return A3D.img(av,eq,'head','','m_'+m)},bereit=()=>typeof Cam==='undefined'||!Cam.on||Cam.st==='ready';
  const weiter=()=>{if(fuer!==k)return;if(!G){fuer=stand=null;return}if(!bereit()||G.turn.length)return void setTimeout(weiter,400);const n=offen.shift();
    if(n){const[,i,m]=n,b=bild(n);
      // Noch in Arbeit (Zeichenhelfer): gleich noch einmal fragen, erst das fertige Bild kommt auf die Tafel. Das nächste ist schon bestellt, damit der Helfer nicht wartet
      if(b?.includes('data-a3p')){if(offen[0]?.[2]===m)bild(offen[0]);offen.unshift(n);return void setTimeout(weiter,120)}L[i][m]=b;
      if(koepfe!==L&&L.every(o=>o.grinsen)){koepfe=L;if(view==='game')updPlay()}
      return void setTimeout(weiter,60)}};
  A3D.wenn(()=>setTimeout(weiter,60))}
function miene(p,i,j,over){
  if(over)return i===G.over?'jubel':'grinsen';
  if(i===G.cur){if(j.bust)return'entsetzt';if(j.win)return window.SiegFrage?.offen()?'zittern':'jubel';if(G.mode==='x01'){if(j.done&&j.sum>=100)return'jubel';const r=j.rem,frei=!j.done&&(G.o.out??2)>1&&(r===50||r>1&&r<=40&&r%2===0);if(frei)return'zittern'}}
  // Die letzte Aufnahme wirkt nach, bis der nächste Pfeil steckt
  const v=G.visits&&G.visits[G.visits.length-1];if(v&&v.p===i&&!G.turn.length){if(v.bust)return'entsetzt';if(v.co||G.mode==='x01'&&v.sum>=100)return'jubel'}
  return'grinsen'}
// Bis das erste Bild fertig ist, steht ein einfacher Kopf in Haut-, Haar- und Hemdfarbe da, auf der Tafel und im Einlauf (js/playercard.js), nie ein leeres Feld. Er tauscht sich von selbst aus
const farbe=(c,d)=>/^#[0-9a-f]{3,8}$/i.test(c)?c:d;
const vorlaeufig=p=>{const[av,eq]=figur(p),a=(window.avNorm||(x=>x||{}))(av),h=farbe(a.skin,'#efc19e'),r=farbe(a.hc,'#4a2f1d');
  return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><ellipse cx="50" cy="102" rx="38" ry="18" fill="${farbe(item(eq?.shirt)?.c1,'#1b1d22')}"/><g fill="${h}"><circle cx="15" cy="56" r="8"/><circle cx="85" cy="56" r="8"/><circle cx="50" cy="52" r="36"/></g>${a.hair==='glatze'?'':`<path d="M13 50C10 24 28 11 50 11s40 13 37 39C80 37 68 32 50 32S20 37 13 50Z" fill="${r}"/>`}<g fill="#fff"><circle cx="37" cy="50" r="10"/><circle cx="63" cy="50" r="10"/></g><g fill="#1b1512"><circle cx="39" cy="51" r="4.5"/><circle cx="61" cy="51" r="4.5"/></g><ellipse cx="50" cy="61" rx="6.5" ry="5.5" fill="${h}"/><ellipse cx="50" cy="61" rx="6.5" ry="5.5" fill="#a33" opacity=".22"/><path d="M36 70q14 14 28 0Z" fill="#5a1414"/></svg>`)};
window.partVorab=p=>{const h=partAv(p);return h.includes('data-a3p')?h.replace(/src="[^"]*"/,()=>`src="${vorlaeufig(p)}"`):h};
// Fehlt eine Miene noch, steht das neutrale Bild da, nie das falsche Gesicht
const kopf=(p,i,j,over)=>koepfe[i]?.[miene(p,i,j,over)]||partVorab(p);

window.kopfMiene=(i,m)=>koepfe[i]?.[m]||koepfe[i]?.grinsen||partVorab(G.ps[i]);   // nur fertige Bilder, gezeichnet wird dafür nichts (js/blatt.js)

function scoresHtml(m,j,over){vorbereiten();
  const sieg=j.win&&!window.SiegFrage?.offen();   // Wird der Siegpfeil gerade berichtigt, zählt das Leg nicht
  return G.ps.map((p,i)=>{const t=m.tile(G,p,i,j),now=!over&&i===G.cur,win=over&&i===G.over;
    const st=now&&j.bust?' bust':now&&sieg?' out':'';
    const tag=p.kind==='bot'?`<em class="tag">Bot ${String(BOTS[p.bot].a).replace('~','Ø ')}</em>`:'';
    const legs=G.mode==='x01'&&G.o.legs>1?`<div class="lg"><b>${p.legs+(now&&sieg?1:0)}</b><small>Legs</small></div>`:'';
    return`<div class="ps${now?' now':''}${win?' win':''}${st}"><span class="stripe"></span>`+
      `<div class="pl">${kopf(p,i,j,over)}<div class="who"><b>${esc(p.name)}</b></div></div>`+
      `${legs}<div class="sc">${t.big}</div><div class="strip${t.sub.some(([k,v])=>v==='Bust'||v==='Überworfen')?' mitbx':''}">${tag}${stripHtml(t.sub)}</div></div>`}).join('')}

function cricketHtml(m,j,over){
  const live=G.ps.map((p,i)=>i===G.cur&&!over?j.mk:p.mk);
  const head=CR.map(n=>{const dead=live.every(mk=>mk[n]>=3);return`<span class="h${dead?' dead':''}">${n===25?'B':n}</span>`}).join('')+'<span class="h p">Pkt</span>';
  const rows=G.ps.map((p,i)=>{const now=!over&&i===G.cur;
    return`<span class="who${now?' now':''}${p.name.length>8?' lang':''}">${esc(p.name)}</span>`+CR.map(n=>{const k=live[i][n];return`<span class="c${k>=3?' shut':''}" aria-label="${n===25?'Bull':n}: ${k>=3?'zu':k+' von 3'}">${markSvg(k)}</span>`}).join('')+
      // Punkte-Spalte: nur auf kleinen Handys sichtbar (css/klein.css), dort ersetzt sie die Zeilen im Scoreboard
      `<span class="p${now?' now':''}${over&&i===G.over?' win':''}" aria-label="Punkte: ${m.tile(G,p,i,j).big}">${m.tile(G,p,i,j).big}</span>`}).join('');
  return`<div class="crk" role="table" aria-label="Cricket"><span class="h"></span>${head}${rows}</div>`}

const _upd=updPlay;
updPlay=function(){_upd();if(!G||view!=='game')return;
  const m=MODES[G.mode],j=judge(),over=G.over!==null,bot=!over&&cur().kind==='bot';
  const play=$('play');if(!play)return;
  play.dataset.mode=G.mode;play.style.setProperty('--n',G.ps.length);
  $('scores').innerHTML=scoresHtml(m,j,over);
  $('scores').dataset.n=G.ps.length;
  if(G.mode==='cricket')$('extra').innerHTML=cricketHtml(m,j,over);
  /* Pfeil-Felder: leere Felder zeigen ihre Nummer, das nächste Feld bekommt die Oche-Linie */
  const free=G.turn.length;
  [...$('turn').querySelectorAll('button')].forEach((b,i)=>{const d=G.turn[i];
    if(!d){b.textContent='';b.dataset.slot=i+1}
    b.classList.toggle('next',!over&&!bot&&sel===null&&i===free&&!j.done)});
  /* Hinweis: Überworfen, Leg und Sieg bekommen eigene Zustände */
  const h=$('hint');
  if(over)h.classList.add('won');
  else if(sel===null&&!bot){if(j.bust)h.classList.add('bust');else if(j.win)h.classList.add('won')}
};
})();
