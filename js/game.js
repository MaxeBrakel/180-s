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
const MIENEN=['grinsen','jubel','zittern','entsetzt'],GAST={skin:1,hair:'cap',hc:0,beard:'ohne',eyes:'ohne'};let koepfe=[],fuer=null,stand=null;
const figur=p=>{if(p.kind==='bot'){const b=BOTS[p.bot];return[b.av,{shirt:b.sh}]}const q=p.kind==='p'&&prof(p.pid);return q?[q.av,q.eq]:[GAST,{shirt:'sh_white'}]};
function vorbereiten(){if(!window.A3D_H?.rund||!window.A3D?.wenn||stand===G)return;const g=stand=G,k=JSON.stringify(g.ps.map(figur));
  // Rückgängig baut G neu auf: bei denselben Figuren bleiben die Bilder stehen
  if(fuer===k)return;fuer=k;koepfe=[];
  // Ein Bild nach dem anderen und erst, wenn die Kamera die Scheibe hat: sonst stockt das Einmessen
  const L=g.ps.map(()=>({})),offen=g.ps.flatMap((p,i)=>MIENEN.map(m=>[p,i,m])),bereit=()=>typeof Cam==='undefined'||!Cam.on||Cam.st==='ready';
  const weiter=()=>{if(fuer!==k)return;if(!G){fuer=stand=null;return}if(!bereit()||G.turn.length)return void setTimeout(weiter,400);const n=offen.shift();
    if(n){const[p,i,m]=n,[av,eq]=figur(p);const b=A3D.img(av,eq,'head','','m_'+m);
      // Noch in Arbeit (Zeichenhelfer): gleich noch einmal fragen, erst das fertige Bild kommt auf die Tafel
      if(b?.includes('data-a3p')){offen.unshift(n);return void setTimeout(weiter,120)}L[i][m]=b;return void setTimeout(weiter,60)}
    if(L.every(o=>o.grinsen)){koepfe=L;if(view==='game'&&!G.turn.length)updPlay()}};
  A3D.wenn(()=>setTimeout(weiter,60))}
function miene(p,i,j,over){
  if(over)return i===G.over?'jubel':'grinsen';
  if(i===G.cur){if(j.bust)return'entsetzt';if(j.win)return window.SiegFrage?.offen()?'zittern':'jubel';if(G.mode==='x01'){if(j.done&&j.sum>=100)return'jubel';const r=j.rem,frei=!j.done&&(G.o.out??2)>1&&(r===50||r>1&&r<=40&&r%2===0);if(frei)return'zittern'}}
  // Die letzte Aufnahme wirkt nach, bis der nächste Pfeil steckt
  const v=G.visits&&G.visits[G.visits.length-1];if(v&&v.p===i&&!G.turn.length){if(v.bust)return'entsetzt';if(v.co||G.mode==='x01'&&v.sum>=100)return'jubel'}
  return'grinsen'}
const kopf=(p,i,j,over)=>koepfe[i]?.[miene(p,i,j,over)]||partAv(p);

function scoresHtml(m,j,over){vorbereiten();
  const sieg=j.win&&!window.SiegFrage?.offen();   // Noch nicht bestätigt: Der Legstand bleibt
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
