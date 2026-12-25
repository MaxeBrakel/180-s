/* 180's Zielfeld: Ist ein Finish möglich, bleibt auf der Scheibe das Feld hell, das der Finish-Weg (js/weg.js) als Nächstes nennt.
   Weißer Rand wie dort, Gelb beim letzten Pfeil zum Sieg. Nur Anzeige: Tippen geht überall wie sonst.
   Für Bots und für den Gegner online bleibt die Scheibe normal, das Ziel gilt nur dem, der hier wirft. */
(function(){
const P=(r,a)=>[(r*Math.sin(a)).toFixed(1),(-r*Math.cos(a)).toFixed(1)].join(' ');
const kreis=r=>`M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
function form(d){
  if(d.n===25)return d.m===2?kreis(R.bull):kreis(R.outer)+kreis(R.bull);
  const i=ORDER.indexOf(d.n),a=(i*18-9)*Math.PI/180,b=(i*18+9)*Math.PI/180;
  const teil=(u,v)=>`M${P(u,a)}A${u} ${u} 0 0 1 ${P(u,b)}L${P(v,b)}A${v} ${v} 0 0 0 ${P(v,a)}Z`;
  return d.m===3?teil(R.t1,R.t2):d.m===2?teil(R.d1,R.d2):teil(R.outer,R.t1)+teil(R.t2,R.d1)}
// Der Rand ums Bull liegt außen, sonst deckt er das kleine Feld zu
const rand=d=>d.n===25?kreis((d.m===2?R.bull:R.outer)+4):form(d);
const g=(k,h)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','g');e.setAttribute('class',k);e.setAttribute('aria-hidden','true');e.innerHTML=h;return e};
const hier=()=>cur().kind!=='bot'&&!(G.online&&window.OnBild&&!OnBild.dran());
let war='';
function ziel(b){
  const w=G.over===null&&hier()?Weg.jetzt():null,d=w?.ziel,k=d?[G.t0,G.leg,G.cur,G.turn.length,d.n,d.m,w.sieg].join():'',da=b.querySelector('.zielfeld');
  if(k===war&&!!da===!!k)return;war=k;da?.remove();if(!d)return;
  const r=rand(d);
  b.querySelector('.marks').before(g('zielfeld'+(w.sieg?' sieg':''),`<path class="aus" fill-rule="evenodd" d="${kreis(R.d2+1)}${form(d)}"/><g class="rand"><path d="${r}"/><path d="${r}"/></g>`))}
const _upd=updPlay;
updPlay=function(){_upd.apply(this,arguments);const b=$('board');if(b&&G&&view==='game')ziel(b)};
})();
