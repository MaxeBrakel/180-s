/* 180's Trefferquote: Nach jedem Spiel mit Kamera steht da, wie viele Pfeile die Kamera richtig gelesen hat.
   Verglichen wird, was die Kamera gemeldet hat, mit dem, was am Ende zählt. Alles bleibt auf diesem Gerät.
   falsch: gelesen und geändert. nicht: Kamera lief, der Pfeil wurde von Hand eingetragen. zuviel: gemeldet und wieder gelöscht, ohne dass dort ein anderer Pfeil von Hand kam.
   Nicht gewertet: „Daneben“ von Hand (Abpraller, neben der Scheibe) und Summen über die Zahlentastatur. */
(()=>{
const key=g=>String(g.online?.gid||g.t0),laeuft=()=>!!(Cam.on||window.CamLink?.hold?.()&&!CamLink.dev);
// S: Platz des Pfeils im Spiel (laufende Nummer) → g gelesen, w wieder gelöscht, z zu viel gemeldet, h von Hand bei laufender Kamera
let D=store.get('quote',null);
const akt=()=>{const k=key(G);if(D?.k!==k)D={k,s:{}};return D.s},platz=()=>G.log.length+G.turn.length,sichern=()=>store.set('quote',D);
const _td=throwDart;
throwDart=function(d,src){
  const g=G,n=G&&G.over===null?platz():-1,aend=sel!==null,r=_td.apply(this,arguments);
  try{if(n<0||G!==g||!d)return r;const m=platz();
    if(src==='cam'&&m>n){const S=akt(),a=S[n];S[n]={g:lab(d),z:(a?.z||0)+(a?.w?1:0)};sichern()}
    else if((src==='tap'||src==='key')&&!aend&&m>n){const S=akt(),a=S[n];if(src==='key')delete S[n];else if(a?.g!=null||laeuft())S[n]={...a,h:1};sichern()}
    else if(aend&&m<n){const S=akt();for(const i in S)if(+i>=m)delete S[i];sichern()}
  }catch(e){}return r};
const _undo=undo;
undo=function(){const g=G,n=G?platz():0,r=_undo.apply(this,arguments);
  try{if(g&&G&&key(g)===key(G)&&platz()<n){const S=akt();for(const i in S)if(+i>=platz()){if(S[i].g!=null)S[i].w=1;else delete S[i]}sichern()}}catch(e){}return r};
function zaehle(g){
  const S=D&&D.k===key(g)?D.s:{},q={k:key(g),t:Date.now(),n:0,ok:0,falsch:0,nicht:0,zuviel:0,l:[]};
  for(const i of Object.keys(S).map(Number).sort((a,b)=>a-b)){const s=S[i],d=g.log[i];if(!d)continue;q.zuviel+=s.z||0;
    if(d.src==='auto'){if(s.w)q.zuviel++;continue}
    const l=lab(d);if(s.g==null){if(!d.m)continue;q.n++;q.nicht++;q.l.push(['',l])}
    else{q.n++;if(s.g===l)q.ok++;else{q.falsch++;q.l.push([s.g,l])}}}
  return q}
const liste=()=>{const l=store.get('quoten',[]);return Array.isArray(l)?l:[]};
const _fin=finishGame;
finishGame=function(){const g=G,neu=G&&!G.rec,r=_fin.apply(this,arguments);
  try{if(neu){const q=zaehle(g);if(q.n)store.set('quoten',[...liste().filter(x=>x.k!==q.k),q].slice(-40))}}catch(e){}return r};
const wort=l=>l==='0'||l==='–'?'Daneben':l,proz=l=>{const n=l.reduce((a,q)=>a+q.n,0);return n?Math.floor(l.reduce((a,q)=>a+q.ok,0)/n*1000)/10:0};
function karte(){const q=G&&liste().find(x=>x.k===key(G));if(!q)return'';
  const z=[q.falsch&&`${q.falsch} falsch gelesen`,q.nicht&&`${q.nicht} nicht gesehen`].filter(Boolean),alt=liste().slice(-10);
  return`<section class="card qt"><h3>Kamera</h3><p class="qt-g"><b class="num">${q.ok}</b> von <b class="num">${q.n}</b> ${q.n===1?'Pfeil':'Pfeilen'} richtig erkannt</p>
    <div class="qt-b" aria-hidden="true"><i style="width:${q.ok/q.n*100}%"></i></div>
    <p class="soft">${z.length?z.join(', ')+'.':'Du musstest nichts ändern.'}${q.zuviel?` Dazu ${q.zuviel} ${q.zuviel===1?'Pfeil':'Pfeile'} zu viel gezählt.`:''}</p>
    ${q.l.length?`<ul>${q.l.slice(0,6).map(([a,b])=>`<li><b>${esc(wort(b))}</b> <span class="soft">${a?`gelesen als ${esc(wort(a))}`:'nicht gesehen'}</span></li>`).join('')}</ul>${q.l.length>6?`<p class="soft">und ${q.l.length-6} weitere</p>`:''}`:''}
    ${alt.length>1?`<p class="qt-s">Letzte ${alt.length} Spiele: <b class="num">${dec(proz(alt))} %</b> richtig</p>`:''}</section>`}
const _vs=vSummary;
vSummary=function(){const h=_vs.apply(this,arguments);let k='';try{k=karte()}catch(e){}if(!k)return h;const i=h.lastIndexOf('<div class="grid2">');return i<0?h:h.slice(0,i)+k+h.slice(i)};
window.Quote={liste,zaehle};
if(view==='summary')go('summary');
})();
