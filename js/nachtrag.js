/* 180's – Nur 2 Pfeile gezählt: Die Pfeile sind gezogen, aber es fehlen welche in der Liste.
   Das Spiel wartet nicht, der Nächste ist sofort dran. Eine Einblendung sagt groß, was gezählt wurde, und mit zwei Tipps (Knopf, Feld) kommt der fehlende Pfeil in die Aufnahme davor.
   Was der Nächste inzwischen geworfen hat, bleibt: Die alte Aufnahme wird aus dem Verlauf (HIST) geholt, ergänzt und alles danach genauso wieder gebucht.
   Online lässt sich eine abgeschickte Aufnahme nicht mehr ändern. Dort steht dieselbe Einblendung vor dem Abschicken, für WARTE ms. */
(()=>{
let el=null,A=null,wahl=false,tm=0,mitT=0,zuletzt='';const WARTE=8000,ENDE=45000;   // A: {k Aufnahme, p Spieler, l gezählte Pfeile, n Länge des Protokolls danach, vor: online, noch nicht abgeschickt}
const key=()=>Leer.key(),wort=['Kein Pfeil','Nur 1 Pfeil','Nur 2 Pfeile'],vorn=p=>G.ps.length>1?esc(G.ps[p].name)+': ':'';
// Am Handy steht der Name vor dem Satz, sonst bezieht ihn der Nächste auf sich. Vorname, außer zwei heißen gleich. Wo die Zeile mit den Feldern passt, steht er dort
const kurzN=n=>n.trim().split(/\s+/)[0],wer=p=>{if(G.ps.length<2)return'';const n=G.ps[p].name,k=kurzN(n);return`<em><span>${esc(G.ps.some((q,i)=>i!==p&&kurzN(q.name)===k)?n:k)}</span>:</em> `};
function schluss(){if(!wahl)return;wahl=false;if($('fehltF'))closeModal();window.Fehlt?.ende()}
function weg(){clearTimeout(tm);clearInterval(mitT);el?.remove();el=null;A=null;schluss()}
function zeig(){const n=A.l.length;if(n>2)return weg();
  if(!el){el=document.createElement('div');el.id='nachtrag';el.setAttribute('role','status');document.body.append(el);clearInterval(mitT);mitT=setInterval(platz,150)}   // Karten und Schilder darüber wachsen oft erst nach dem Umschalten: Die Einblendung geht mit, sonst schauen die Pfeilfelder darunter hervor
  el.innerHTML=`<strong>${wer(A.p)}<span>${wort[n]}<i> gezählt</i></span></strong><p>${vorn(A.p)}${A.l.map(esc).join(', ')}</p><div class="nt-k"><button class="ja" data-act="ntRein">${n+1}. Pfeil eintragen</button><button data-act="ntPasst">Stimmt so</button></div>`;
  clearTimeout(tm);tm=setTimeout(A.vor?passt:()=>{if(wahl)tm=setTimeout(weg,ENDE);else weg()},A.vor?WARTE:ENDE);sync()}
// Platz: groß über letzter Aufnahme und leeren Pfeilfeldern, klein nur über der letzten Aufnahme (Aussehen: css/nachtrag.css)
function platz(){if(!el)return;const b=id=>{const r=$(id)?.getBoundingClientRect();return r&&r.height>0&&r.width>0?r:null},z=b('letzte')||b('hint'),t=b('turn'),kurz=el.classList.contains('kurz'),l=(kurz?[z]:[z,t]).filter(Boolean);
  if(!kurz&&l.length&&Math.max(...l.map(r=>r.bottom))-Math.min(...l.map(r=>r.top))<56){el.classList.add('kurz');return platz()}   // Zahlenfeld am Handy: Für zwei Zeilen ist kein Platz
  el.hidden=!l.length;if(!l.length)return;const x=Math.min(...l.map(r=>r.left)),y=Math.min(...l.map(r=>r.top));
  for(const[k,v]of Object.entries({l:x,t:y,w:Math.max(...l.map(r=>r.right))-x,h:Math.max(...l.map(r=>r.bottom))-y}))el.style.setProperty('--nt-'+k,Math.round(v)+'px')}
// Wirft der Nächste schon, wird die Einblendung klein. Ist seine Aufnahme vorbei, ist sie weg. Bots werfen von selbst und nehmen niemandem die Zeit
function sync(){if(!A)return;if(!G||view!=='game'||G.t0!==A.t0||G.over!==null)return weg();
  if(A.vor){if(key()!==A.k||judge().done)return weg()}
  else{if(key()===A.k||G.log.length<A.n||G.log.slice(A.n).some(d=>G.ps[d.p].kind!=='bot'))return weg();
    el?.classList.toggle('kurz',G.turn.length>0)}
  platz()}
/* Statt next(), wenn die Kamera das Ziehen sieht */
function weiter(){const k=key(),p=G.cur,t0=G.t0,l=G.turn.map(lab),fehlt=!judge().done&&l.length>0;
  if(fehlt&&G.online){if(A?.k===k)return;weg();A={k,p,l,t0,vor:true};return zeig()}
  weg();next();if(!fehlt||!G||G.t0!==t0||key()===k||G.over!==null||view!=='game')return;
  zuletzt=k;A={k,p,l,t0,n:G.log.length};zeig()}
function passt(){const v=A?.vor&&key()===A.k;weg();if(v)next()}
// Fest im Protokoll, ohne Ansage und ohne den Nächsten aufzurufen (wie step in js/online.js)
function buche(){snap();while(!judge().done)G.turn.push({n:0,m:0,src:'auto'});const j=judge(),p=cur(),i=G.cur,ds=G.turn.slice(0,j.used);
  ds.forEach(d=>G.log.push({p:i,n:d.n,m:d.m,x:d.x,y:d.y,src:d.src,leg:G.leg}));(G.zul=G.zul||{})[i]={d:ds.map(d=>d.src==='auto'?'–':lab(d)),s:j.bust?'überworfen':j.sum??''};G.zulP=i;
  const nv=G.visits.length;MODES[G.mode].apply(G,p,j);G.turn=[];if(G.visits.length>nv)G.visits[G.visits.length-1].u=j.used}
const schl=t=>{const g=JSON.parse(t);return g.t0+'|'+g.leg+'|'+g.log.length+'|'+g.cur};
function trage(d){const a=A;schluss();if(!a||!G)return;
  if(a.vor){weg();if(key()!==a.k)return;throwDart(d,'tap');const j=judge();if(!j.done){A={...a,l:G.turn.map(lab)};zeig()}else if(j.win)Leer.gleich();else next();return}   // voll: sofort abschicken, nur ein Sieg darf kurz gefeiert werden
  let i=HIST.length-1;while(i>=0&&schl(HIST[i])!==a.k)i--;if(i<0)return weg();
  const jetzt=G,lage=jetzt.turn;clearTimeout(botTimer);G=JSON.parse(HIST[i]);HIST.length=i;sel=null;
  // Nach der alten Aufnahme kommen im Protokoll nur ganze Aufnahmen von Bots
  const nach=[];for(const q of jetzt.log.slice(a.n)){const l=nach[nach.length-1];if(l&&l.p===q.p&&l.leg===q.leg&&l.d.length<3)l.d.push(q);else nach.push({p:q.p,leg:q.leg,d:[q]})}
  // Leg oder Match war damit schon gewonnen: Was danach flog, zählt nicht. Der Pfeil geht den normalen Weg, mit Ansage, Jubel, Siegfrage und Doppelquote
  const sieg=MODES[G.mode].run(G,cur(),[...G.turn,{...d,src:'tap'}]).win;
  if(sieg){weg();throwDart(d,'tap');if(!window.SiegFrage?.offen())toast(`<b>${esc(lab(d))}</b> war der Siegpfeil.${lage.length||nach.length?' Die Pfeile danach zählen nicht.':''}`,5000);Leer.gleich();return}
  const id=uid(),mit=G.turn.map(lab),neu={n:d.n,m:d.m,...(Number.isFinite(d.x)&&Number.isFinite(d.y)?{x:d.x,y:d.y}:{}),src:'tap',hb:id};
  snap();G.turn.push(neu);window.Fehlt?.bild(id,neu,a.k,mit);const j=judge(),l=G.turn.map(lab);
  buche();const n=G.log.length;
  for(const v of nach){if(G.over!==null||G.cur!==v.p)break;G.turn=v.d.map(({p,leg,...q})=>q);buche()}
  if(G.over===null&&G.cur===jetzt.cur){for(const q of lage){snap();G.turn.push(q)}for(const f of['co','dbl'])if(jetzt[f]!==undefined)G[f]=jetzt[f]}   // Coach und Doppelquote zählen beim Werfen mit
  saveG();window.CamLog?.nachtrag?.(a.k,l);
  if(G.over!==null){weg();return finishGame()}
  if(j.done)weg();else{A={...a,l,n};zeig()}
  updPlay();botTick()}
// Tippt jemand auf die hervorgehobene Scheibe, gehört der Pfeil dem Vorigen
const _throw=throwDart;throwDart=function(d,src){if(wahl&&A&&(src==='tap'||src==='key')&&sel===null)return trage(d);return _throw.apply(this,arguments)};
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);sync();
  // Mit „Rückgängig“ zurückgeholt: Gezogen ist schon, also geht es nach dem letzten Pfeil von selbst weiter
  if(zuletzt&&G?.over===null&&view==='game'&&key()===zuletzt&&human()&&judge().done&&G.turn[G.turn.length-1]?.src!=='cam')Leer.gleich();return r};
const _go=go;go=function(v){if(v!=='game')weg();return _go.apply(this,arguments)};
const _undo=undo;undo=function(){weg();const r=_undo.apply(this,arguments);if(zuletzt&&G&&key()===zuletzt)Leer.neinT=Date.now();return r};
addEventListener('resize',()=>requestAnimationFrame(platz));addEventListener('scroll',platz,true);
Object.assign(ACT,{ntPasst:()=>passt(),ntRein:()=>{if(!A)return;const nr=A.l.length+1;if(A.vor){clearTimeout(tm);tm=setTimeout(passt,20000)}Fehlt.frage(`${vorn(A.p)}Wo steckte Pfeil ${nr}?`,nr);wahl=true}});
window.Nachtrag={weiter,trage,wartet:()=>wahl,ab:()=>{wahl=false},offen:()=>!!A,weg};
})();
