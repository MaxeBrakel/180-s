/* 180's Spieler antippen: Ein Tipp auf eine Kachel oder Cricket-Zeile öffnet ein Blatt mit den Werten aus diesem Spiel und den Wegen zum Checkout, auch wenn gerade jemand anders wirft.
   Das Spiel läuft darunter weiter: Das Blatt ist kein Dialog (#modal), Kamera, Ansagen, Bots und Spielerwechsel laufen also ganz normal, bei jeder Änderung zeichnet es sich neu.
   Es liegt unter den Pfeil-Feldern oder im Querformat über der Scheibe. Sobald etwas gefragt oder gefeiert wird, geht es von selbst zu.
   Gerechnet wird hier nichts Neues: gameStats, finish, js/stil.js und js/pro.js. */
(()=>{
let i=-1,bild='',zurueck=null;const el=()=>document.getElementById('spBlatt'),offen=()=>i>=0;
const geht=()=>view==='game'&&!!G&&G.over===null&&['x01','cricket'].includes(G.mode);
// Gerade wichtiger: Auswahl, Siegfrage, Dialog, Wiederholung, Jubel, Leg-Balken
const stoert=()=>sel!==null||!$('modal').hidden||judge().win||!!window.SiegFrage?.offen()||!!window.Fehlt?.wahl||!!document.querySelector('#fixSheet,#prallFrage,#nah,#cheer,#legBild,#sgJ,#pcStage,#hint [data-act=okDart]');
/* Bis zu drei Wege: zuerst der, den auch der Hinweis im Spiel zeigt (samt eigener starker Doppel), dann der übliche und weitere mit gleich vielen Pfeilen */
function wege(k,rem,left){const o=G.o.out;if(rem<2||rem>170||left<1)return[];if(o!==2){const f=finish(rem,left,o);return f?[f]:[]}
  const L=[],neu=r=>{if(r&&L.length<3&&!L.some(q=>q.map(lab).join()===r.map(lab).join()))L.push(r)},alt=Ueblich.alt(rem,left);
  neu(window.Stil?.weg(rem,left,k));neu(Ueblich.weg(rem,left));neu(alt);
  if(alt)for(const x of Ueblich.alle(rem,left)){if(L.length>2)break;if(x.r.length===alt.length&&!L.some(q=>lab(q[0])===lab(x.r[0])))neu(x.r)}
  // Mit zwei Pfeilen geht es nur auf eine Art, einer ist aber noch übrig: ein Weg über drei
  if(L.length===1&&rem>60&&L[0].length<left)for(const n of[20,19,18,17]){const w=lab(L[0][0])!=='T'+n&&Ueblich.weg(rem-3*n,left-1);if(w){neu([{n,m:3},...w]);break}}
  return L}
// Strahlt auf einem Finish oder nach 100 und mehr, erschrickt nach Überworfen
function miene(k,rem,left){const j=judge(),x=G.mode==='x01',v=G.visits.findLast(v=>v.p===k),z=k===G.cur&&G.turn.length>0;if(z&&j.bust||!z&&v?.bust)return'entsetzt';if(!x)return z&&j.marks>=5||!z&&v?.marks>=5?'jubel':'grinsen';
  return z&&j.sum>=100||!z&&v?.sum>=100||!(G.o.in===2&&!G.ps[k].drin)&&wege(k,rem,left).length?'jubel':'grinsen'}
const z=(n,v)=>`<div><b>${v}</b><small>${n}</small></div>`,proz=(h,a)=>a?`${Math.round(h/a*100)} %<i>${h} von ${a}</i>`:'–';
function finishHtml(k,rem,left){const p=G.ps[k],zahl=['','ein Pfeil','zwei Pfeile','drei Pfeile'][left];
  if(G.o.in===2&&!p.drin)return['','<p>Erst mit einem Doppel geht es los.</p>'];
  if(rem>170)return['',`<p>Noch ${rem-170} bis zum ersten möglichen Finish.</p>`];
  const L=wege(k,rem,left);if(L.length)return[`<h3>Checkout, ${zahl}</h3>`,`<ol>${L.map(r=>`<li>${r.map(d=>`<span class="${d.m===2?'d':''}">${lab(d)}</span>`).join('')}</li>`).join('')}</ol>`];
  const s=G.o.out===2&&Ueblich.stell(rem,left);return['<h3>Kein Finish möglich</h3>',s?`<p>Mit ${lab(s.d)} bleiben ${s.l}.</p>`:'']}
function html(){const p=G.ps[i],s=gameStats(G,i),x=G.mode==='x01',dran=i===G.cur,j=judge(),n=G.ps.length,V=G.visits.filter(v=>v.p===i),st=p.kind==='p'?prof(p.pid)?.st:null;
  let oben,W,letzte,m;
  if(x){const rem=dran&&!j.bust?j.rem:p.rem,frei=dran&&!j.bust?3-G.turn.length:3,left=frei||3,leg=V.filter(v=>v.leg===G.leg),ld=leg.reduce((a,v)=>a+(v.n||0),0),lp=leg.reduce((a,v)=>a+(v.sum||0),0);
    m=miene(i,rem,left);oben=[rem,'Rest',...finishHtml(i,rem,left)];
    W=[z('Schnitt im Spiel',s.darts?dec(s.avg):'–'),z('Schnitt im Leg',ld?dec(lp/ld*3):'–'),z('Erste 9',s.f9d?dec(s.f9):'–'),z('180er',s.v180),z('100 und mehr',s.v100),z('Doppel',proz(s.coH,s.coA))];
    if(st?.xd)W.push(z('Schnitt über alle Spiele',dec(st.pts/st.xd*3)));
    letzte=V.slice(-6).reverse().map(v=>v.bust?'<span class="aus">Überworfen</span>':`<span class="${v.sum>=100?'hoch':''}">${v.sum}</span>`)}
  else{const mk=dran?j.mk:p.mk,offen=CR.filter(n=>mk[n]<3).map(n=>n===25?'Bull':n);
    m=miene(i);oben=[MODES.cricket.tile(G,p,i,j).big,'Punkte',`<h3>${offen.length?'Noch offen':'Alles zu'}</h3>`,`${offen.length?`<ol><li>${offen.map(n=>`<span>${n}</span>`).join('')}</li></ol>`:''}`];
    W=[z('Treffer je Runde',s.rounds?dec(s.marks/s.rounds):'–'),z('Treffer',s.marks),z('Runden',s.rounds)];letzte=V.slice(-6).reverse().map(v=>`<span>${v.marks}</span>`)}
  const mehr=n>1?`<button type="button" data-act="blNaechst" data-d="-1" aria-label="Voriger Name">${ICON('chevron-right',24)}</button><button type="button" data-act="blNaechst" data-d="1" aria-label="Nächster Name">${ICON('chevron-right',24)}</button>`:'';
  return`<header><i class="bl-g" aria-hidden="true"></i><h2><b>${esc(p.name)}</b>${dran?'<small>wirft gerade</small>':''}</h2>${mehr}<button type="button" data-act="blZu" aria-label="Schließen">×</button></header>
    <div class="bl-o"><span class="bl-k" data-m="${m}" aria-hidden="true">${kopfMiene(i,m)}</span><div class="bl-r"><b>${oben[0]}</b><div><small>${oben[1]}</small>${oben[2]}</div></div>${oben[3]||''}</div><div class="bl-i"><div class="bl-z">${W.join('')}</div>${letzte.length?`<div class="bl-l"><small>${x?'Zuletzt':'Zuletzt getroffen'}</small>${letzte.join('')}</div>`:''}</div>`}
// Hochkant unter den Pfeil-Feldern, im Querformat über der Spalte mit der Scheibe
function lege(e){const t=$('turn')?.getBoundingClientRect(),r=$('pRight')?.getBoundingClientRect();if(!t||!r)return;const quer=r.left>t.left+40,s=e.style;
  const l=quer?r.left:Math.max(0,(innerWidth-680)/2);s.left=l+'px';s.width=(quer?Math.min(r.width,innerWidth-r.left):Math.min(innerWidth,680))+'px';s.maxHeight=Math.max(220,innerHeight-(quer?8:t.bottom+6))+'px'}
function mal(){let e=el();if(!offen())return;if(!geht()||stoert()||!G.ps[i])return vonSelbst();const h=html();
  if(!e){e=document.createElement('section');e.id='spBlatt';e.className='bl-blatt';e.setAttribute('role','dialog');e.tabIndex=-1;document.body.append(e);bild='';wisch(e)}
  if(h!==bild){const y=e.querySelector('.bl-i')?.scrollTop||0,a=e.contains(document.activeElement)?document.activeElement:null,q=a?.dataset.act&&`[data-act="${a.dataset.act}"]${a.dataset.d?`[data-d="${a.dataset.d}"]`:''}`;
    e.innerHTML=bild=h;e.querySelector('.bl-i').scrollTop=y;if(q)e.querySelector(q)?.focus({preventScroll:true})}
  lege(e);const nb=e.querySelector('h2 b');nb.style.fontSize='';if(nb.scrollWidth>nb.clientWidth)nb.style.fontSize=Math.max(17,Math.floor(28*nb.clientWidth/nb.scrollWidth))+'px';   // lange Namen kleiner statt gekürzt
  e.setAttribute('aria-label',`${G.ps[i].name}, Werte in diesem Spiel`);
  document.querySelectorAll('#scores .ps').forEach((t,k)=>t.classList.toggle('bl-an',k===i))}
function auf(k){if(!geht()||stoert()||!G.ps[k])return;if(!offen())zurueck=taste?document.activeElement:null;const neu=i!==k;i=k;const war=!!el();mal();if(neu&&el())lugen(el());if(!war&&taste&&el())el().focus({preventScroll:true})}
// Der Kopf lugt kurz über die Kante des Blatts, nur beim Öffnen und beim Blättern
let lugT=0;function lugen(e){clearTimeout(lugT);e.classList.remove('lugt');void e.offsetWidth;e.classList.add('lugt');lugT=setTimeout(()=>e.classList.remove('lugt'),460)}
function zu(){if(!offen())return;const k=i;i=-1;bild='';const e=el(),drin=e?.contains(document.activeElement);document.querySelectorAll('.bl-an').forEach(t=>t.classList.remove('bl-an'));
  if(e){e.id='';e.classList.add('zu');e.inert=true;setTimeout(()=>e.remove(),matchMedia('(prefers-reduced-motion:reduce)').matches?0:180)}
  // Zurück zur Kachel geht der Fokus nur, wenn mit der Tastatur geöffnet wurde. Sonst öffnete Enter das Blatt noch einmal, statt die Summe einzutragen
  if(drin)document.activeElement.blur();
  if(drin&&zurueck&&view==='game')(zurueck.isConnected?zurueck:document.querySelector(`#scores .ps[data-i="${k}"]`))?.focus?.({preventScroll:true});zurueck=null}
// Geht das Blatt von selbst zu, war der Finger vielleicht schon unterwegs: Kurz danach trägt ein Tipp auf Scheibe oder Tasten nichts ein
let sperre=0;function vonSelbst(){if(offen())sperre=Date.now()+400;zu()}
// Nach unten wischen schließt, solange oben nichts mehr zu scrollen ist
function wisch(e){let y0=null,dy=0;e.addEventListener('touchstart',t=>{y0=t.touches.length===1&&(t.target.closest('header')||!e.querySelector('.bl-i').scrollTop)?t.touches[0].clientY:null;dy=0},{passive:true});
  e.addEventListener('touchmove',t=>{if(y0===null)return;dy=Math.max(0,t.touches[0].clientY-y0);e.style.transform=dy>6?`translateY(${dy}px)`:''},{passive:true});
  const los=()=>{if(y0===null)return;y0=null;if(dy>70)zu();else e.style.transform=''};e.addEventListener('touchend',los,{passive:true});e.addEventListener('touchcancel',()=>{dy=0;los()},{passive:true})}

let taste=false;   // gerade mit Enter oder Leertaste gedrückt
const ohne=()=>{if(!taste)document.activeElement?.closest?.('#spBlatt,[data-act=spBlatt]')?.blur()};   // nach Maus oder Finger behält hier nichts den Fokus
ACT.spBlatt=t=>{ohne();const k=+t.dataset.i;if(offen()&&i===k)return zu();auf(k)};
ACT.blZu=zu;ACT.blNaechst=t=>{const e=event;if(e?.detail)ohne();const L=Reihe.liste(),n=L.length;auf(L[(L.indexOf(i)+ +t.dataset.d+n)%n])};
// Ein Tipp daneben schließt nur. Er soll nicht zugleich einen Pfeil eintragen oder weiterschalten
// Gesperrte Knöpfe melden keinen Klick, darum schließt schon das Loslassen. Kommt der Klick danach doch, verfällt er
let ab=null,schluck=0;
// Weiter, Rückgängig und ein geworfener Pfeil sind neben dem Blatt zu sehen und wirken gleich
const knopf=t=>!!t.closest?.('#bNext,#play [data-act=undo]')||!!G?.turn[t.closest?.('#turn button')?.dataset.i],
  aussen=e=>e.isTrusted&&!e.target.closest?.('#spBlatt,[data-act=spBlatt],#scores,#modal,#toast,#nachtrag,#prallFrage')&&!knopf(e.target),daneben=e=>aussen(e)&&(offen()||Date.now()<sperre&&!!e.target.closest?.('#pRight,#pad'));
for(const n of['pointerdown','pointerup','mousedown','touchstart','touchend'])addEventListener(n,e=>{if(!daneben(e))return;e.stopImmediatePropagation();
  if(n==='pointerdown')ab=[e.clientX,e.clientY];else if(n==='pointerup'&&ab&&Math.hypot(e.clientX-ab[0],e.clientY-ab[1])<14)setTimeout(()=>{if(offen()){schluck=Date.now()+350;zu()}},40)},{capture:true,passive:true});
addEventListener('click',e=>{const d=daneben(e);if(!d&&!(Date.now()<schluck&&aussen(e)))return;schluck=0;e.stopImmediatePropagation();e.preventDefault();zu()},true);
// Bei vielen Spielern sind die Zeilen niedrig: Ein Tipp in die Lücke dazwischen gilt für die nächste Kachel
addEventListener('click',e=>{if(e.target.id!=='scores'||!geht())return;const F=[...document.querySelectorAll('#scores .ps')],w=t=>{const r=t.getBoundingClientRect();return Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-e.clientY,0,e.clientY-r.bottom))},t=F.sort((a,b)=>w(a)-w(b))[0];if(t&&w(t)<14)ACT.spBlatt(t);else zu()});
addEventListener('keydown',e=>{if(offen()&&e.key==='Escape'){e.stopImmediatePropagation();return zu()}
  if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('[data-act=spBlatt]')){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat){taste=true;try{ACT.spBlatt(e.target.closest('[data-act=spBlatt]'))}finally{taste=false}}}
  else if((e.key==='Enter'||e.key===' ')&&offen()&&(e.repeat||e.target.closest?.('#spBlatt button')))e.stopImmediatePropagation()},true);
new MutationObserver(()=>{if(offen()&&stoert())vonSelbst()}).observe(document.body,{childList:true});addEventListener('resize',()=>{const e=el();if(e)lege(e)});

const _upd=updPlay;updPlay=function(){const a=document.activeElement?.closest?.('[data-act=spBlatt]'),war=a&&[a.dataset.i,a.classList.contains('ps')],r=_upd.apply(this,arguments);if(!geht()){zu();return r}
  const j=judge(),merk=(t,k)=>{t.dataset.act='spBlatt';t.dataset.i=k},name=(t,k)=>{if(t.getBoundingClientRect().height<27.5){for(const a of['role','tabindex','aria-label'])t.removeAttribute(a);return}t.setAttribute('role','button');t.tabIndex=0;t.setAttribute('aria-label',`${G.ps[k].name}, ${G.mode==='x01'?'Rest':'Punkte'} ${MODES[G.mode].tile(G,G.ps[k],k,j).big}, Werte zeigen`)};
  // Sechs bis acht Namen auf kleinen Handys: Zeilen unter 28 px sind kein eigener Knopf. Ein Tipp geht trotzdem, sicher erreicht man alle über die große Kachel und die Pfeile im Blatt
  document.querySelectorAll('#scores .ps').forEach((t,k)=>{merk(t,k);name(t,k)});
  // Cricket-Tabelle: neun Felder je Zeile, die erste Zeile ist der Kopf
  if(G.mode==='cricket')[...document.querySelectorAll('#extra .crk>span')].forEach((t,q)=>{const k=Math.floor(q/9)-1;if(k<0||!G.ps[k])return;merk(t,k);if(t.classList.contains('who'))name(t,k)});
  if(war)document.querySelector(war[1]?`#scores .ps[data-i="${war[0]}"]`:`#extra .who[data-i="${war[0]}"]`)?.focus({preventScroll:true});
  mal();return r};
const _go=go;go=function(v){if(v!=='game')zu();return _go.apply(this,arguments)};
window.Blatt={offen,zu,auf,wege}})();
