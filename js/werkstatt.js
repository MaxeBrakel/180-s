/* 180's: Trikot-Werkstatt. Oberfläche zum Bauen, Speichern und Anlegen eigener Trikots, dazu der Einlauf mit Blick auf den Rücken.
   Daten und Zeichnen: js/trikot.js. Nichts davon kostet Münzen oder ist ein Artikel. */
(function(){
if(!window.Trikot||!window.A3D)return;
const T=Trikot,$q=(s,w=document)=>w.querySelector(s),ruhig=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Fünf Schritte, jeder mit eigener Kachelfarbe und eigenem Ausschnitt der Figur: y Mitte, h halbe Höhe, b halbe Breite
const TABS=[['farben','Farben','gelb'],['muster','Muster','mint'],['schnitt','Schnitt','himmel'],['wappen','Wappen','flieder'],['ruecken','Rücken','weiss']];
const GANZ={y:2.86,h:3.12,b:1.95},NAH={y:1.62,h:1.42,b:1.42};
let S=null;// {p,i Platz,L Entwürfe,alt Rückgängig,tab,f gewählte Farbe,live}
const gut=o=>T.lesen(T.text(o));
/* ---------- Speichern und Anlegen ---------- */
function ablegen(p){p.trOffen=!!p.cloud;saveP();senden(p)}
function senden(p){if(!window.figurSenden||!p.cloud)return;const j=JSON.stringify(p.av);Promise.resolve(figurSenden(p)).then(ok=>{if(ok&&JSON.stringify(p.av)===j){p.trOffen=false;saveP()}}).catch(()=>{})}
window.figurAblegen=ablegen;window.trikotSenden=p=>{if(p?.trOffen)senden(p)};
/* Getragener Platz. Bei zwei gleichen Trikots zählt der zuletzt gewählte, nach dem Neuladen der erste */
const platz=new WeakMap(),angelegt=p=>{const t=p.av?.tr,l=p.av?.ts||[],i=platz.get(p);return!t?-1:l[i]===t?i:l.indexOf(t)};
window.TrikotAnlegen=i=>{const p=me(),t=p.av?.ts?.[i];if(!t)return;if(angelegt(p)===i)delete p.av.tr;else{p.av.tr=t;platz.set(p,i)}ablegen(p);go(view)};
const frei=(p,i)=>{if(!p?.av?.tr||!i||!p.own.includes(i.id))return false;if(i.t==='shirt'){delete p.av.tr;return true}
  // Gekaufte Hose zum eigenen Trikot: das Trikot gibt seine Hose frei
  if(i.t==='pants'){const o=T.lesen(p.av.tr);if(o&&(o.h||o.u)){p.av.tr=T.text({...o,h:'',u:''});return true}}return false};
const _eq=ACT.equip,_kauf=ACT.buy;
ACT.equip=el=>{const p=me(),neu=frei(p,item(el.dataset.id)),r=_eq(el);if(neu)ablegen(p);return r};
/* Der Kauf legt den Artikel gleich an, also muss auch hier das Trikot weichen. Mit Konto antwortet erst der Server */
ACT.buy=el=>{const p=me(),i=item(el.dataset.id),vor=!i||p?.own.includes(i.id),nach=x=>{if(!vor&&frei(p,i)){ablegen(p);go(view)}return x},r=_kauf(el);return r?.then?r.then(nach):nach(r)};
/* Solange das eigene Trikot getragen wird, gilt kein gekauftes Shirt als angelegt */
const ohneShirt=f=>function(){const p=me();if(!p?.av?.tr)return f.apply(this,arguments);const o=T.lesen(p.av.tr),s=p.eq.shirt,h=p.eq.pants;p.eq.shirt=null;if(o?.h||o?.u)p.eq.pants=null;try{return f.apply(this,arguments)}finally{p.eq.shirt=s;p.eq.pants=h}};
itemCard=ohneShirt(itemCard);itemModal=ohneShirt(itemModal);

/* ---------- Einstieg in Shop und Garderobe ---------- */
const streifen=t=>{const o=T.lesen(t);return o?`<img src="${T.probe(o,72,72)}" alt="">`:''};
const tor=p=>{const t=p.av?.tr||p.av?.ts?.find(Boolean)||T.text(T.paar(0));return`<button class="tw-tor" data-act="werkstatt"><span class="tw-tor-b">${streifen(t)}</span><span class="tw-tor-t"><b>Trikot-Werkstatt</b><small>Bau dein eigenes Trikot mit Wappen, Name und Nummer. Kostet nichts.</small></span></button>`};
const _vShop=vShop;vShop=function(){const h=_vShop(),i=h.indexOf('<section class="coll"');return i<0?h:h.slice(0,i)+tor(me())+h.slice(i)};
const _vP=vProfile;vProfile=function(){const h=_vP();if(profTab!=='ward')return h;const p=me(),i=h.indexOf('<section class="col" style="gap:8px"><h3>');if(i<0)return h;
  const L=(p.av?.ts||[]).map((t,k)=>{const o=T.lesen(t);if(!o)return'';const an=angelegt(p)===k;return`<button class="tw-karte" data-act="twAn" data-i="${k}" aria-pressed="${an}"><span>${avatarFull({...T.ohne(p.av),tr:t},p.eq)}</span><b>${esc(o.n||'Trikot '+(k+1))}${o.z!=null?' '+o.z:''}</b><small>${an?'Angelegt':'Anlegen'}</small></button>`}).join('');
  return h.slice(0,i)+`<section class="col tw-ward">${tor(p)}${L?`<div class="tw-reihe">${L}</div>`:''}</section>`+h.slice(i)};
ACT.twAn=el=>TrikotAnlegen(+el.dataset.i);

/* ---------- Werkstatt ---------- */
const D=()=>S.L[S.i];
function auf(){const p=me();if(!p)return;closeModal();const ts=p.av?.ts||[],i=Math.max(0,angelegt(p));
  S={p,i,L:[0,1,2].map(k=>({...(T.lesen(ts[k])||T.paar([0,5,2][k],p.name,180))})),alt:[],tab:'farben',f:'c1',dreh:0};S.neu=[0,1,2].map(k=>!T.lesen(ts[k]));stand();
  const d=document.createElement('div');d.id='tw';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Trikot-Werkstatt');
  d.innerHTML=`<header><button class="tw-i" data-tw="zu" aria-label="Schließen">${ic('M6 6L18 18M18 6L6 18')}</button><h2>Trikot-Werkstatt</h2><button class="tw-i" data-tw="undo" aria-label="Rückgängig">${ic('M9 7L4 12L9 17M4 12H15A5 5 0 0 1 15 21H12')}</button><button class="tw-zu" data-tw="wuerfel">${ic('M5 5H19V19H5ZM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01')}Zufall</button></header>
  <div class="tw-b"><div class="tw-licht"></div><canvas></canvas><div class="tw-pl" role="group" aria-label="Gespeicherte Trikots"></div><button class="tw-um" data-tw="um">${ic('M4 9A8 4 0 0 1 20 9M20 5V9H16M20 15A8 4 0 0 1 4 15M4 19V15H8')}<span>Rücken</span></button><p class="tw-tipp">Tippe aufs Trikot, um den Teil zu ändern</p></div><div class="tw-tabs" role="tablist"></div><div class="tw-p"></div><footer><button class="tw-weiter" data-tw="weiter">Weiter</button><button class="btn-acc" data-tw="save">Speichern und anlegen</button></footer>`;
  document.body.append(d);document.body.classList.add('tw-an');$q('.tw-i',d).focus({preventScroll:true});
  d.addEventListener('click',klick);d.addEventListener('input',tippen);d.addEventListener('keydown',taste);
  // Antippen geht, sobald sich die Figur bewegt. Ein früherer Tipp auf das Standbild wird dann nachgeholt
  let frueh=null;d.addEventListener('click',e=>{if(!d.classList.contains('tippbar'))frueh=e.target.closest('.tw-b')&&!e.target.closest('button')?[e.clientX,e.clientY]:null});
  const lebt=()=>{if(!S||!A3D_H?.rund||!d.isConnected)return;d.classList.add('tippbar');if(frueh)getippt(S.live.treffer(...frueh))};
  try{S.live=A3D.mount($q('canvas',d),{av:fig(),eq:p.eq,anim:'idle',orbit:true,mode:'full',sanft:true,ruhig:ruhig(),tipp:getippt,vorBild:blickSeite,lebt});if(A3D_H?.rund)S.live.nah={...GANZ}}catch(e){console.warn(e)}
  hinten();malen()}
/* ---------- Antippen und Blick ---------- */
const um=a=>Math.atan2(Math.sin(a),Math.cos(a)),istRuecken=()=>!!S?.live&&Math.abs(um(S.live.rot))>1.7;
function blickSeite(){if(!S?.live)return;const r=istRuecken();if(r!==S.seite){S.seite=r;const b=$q('#tw .tw-um span');if(b)b.textContent=r?'Vorne':'Rücken'}}
/* Teil der Figur zu Schritt und Abschnitt. d ist die Stelle am Rumpf, z nach vorn */
function getippt(t){if(!S||!t?.teil)return;const o=D();let z={kragen:['schnitt','k'],aermel:['muster','ae'],hose:['farben','farbe','h'],bein:['farben','farbe','u']}[t.teil];
  if(t.teil==='rumpf'){const{x,y,z:v}=t.d;z=v<0?['ruecken',y>.72?'n':'z']:o.f!=='ohne'&&(o.wp?Math.abs(x)<.45:x>.12)&&y>.25?['wappen','f']:['muster','m']}
  if(!z)return;$q('#tw').classList.add('gelernt');try{navigator.vibrate?.(8)}catch{}schritt(z[0],t.teil!=='rumpf');if(z[2]){S.f=z[2]}malen();const f=$q(`#tw [data-s="${z[1]}"]`),P=$q('#tw .tw-p');if(f){P.scrollTop+=f.getBoundingClientRect().top-P.getBoundingClientRect().top-8;f.classList.add('blink')}}
function schritt(k,bleib){S.tab=k;$q('#tw .tw-p').scrollTop=0;const n=k==='wappen'||k==='ruecken';if(S.live?.nah)S.live.nah=n?{...NAH}:{...GANZ};else if(S.live){const m=n?'nah':'full';if(S.live.o.mode!==m){S.live.o.mode=m;zeig()}}if(!bleib)drehen(k==='ruecken'?Math.PI:0)}
/* Hintergrund: die Markenfarbe, von der sich das Trikot am besten abhebt. Wechselt nur, wenn eine andere klar besser ist */
const GRUND=['#ffc44d','#4fd6a0','#7cc0ff','#c0a4ff','#f3f6ff'];
function hinten(){const b=$q('#tw .tw-b');if(!b)return;const o=D(),v=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),ab=(a,c)=>{const[x,y]=[v(a),v('#'+c)];return Math.hypot((x[0]-y[0])*.6,(x[1]-y[1])*.8,(x[2]-y[2])*.6)},w=g=>Math.min(ab(g,o.c1),ab(g,o.m==='uni'||o.m==='aermel'?o.c1:o.c2)*1.3,ab(g,o.h||'888888')*1.5),l=GRUND.map(g=>[w(g),g]).sort((a,c)=>c[0]-a[0]);
  if(!S.grund||w(S.grund)<l[0][0]*.7)S.grund=l[0][1];b.style.setProperty('--bg',S.grund)}
const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const fig=()=>({...T.ohne(S.p.av),tr:T.text(D())});
/* Ungespeicherte Änderungen: Es geht immer nur um den offenen Platz, denn auch der Wechsel des Platzes fragt nach */
const stand=()=>{S.ur=[0,1,2].map(k=>[T.text(S.L[k]),S.neu[k]])},offen=()=>!!S&&T.text(D())!==S.ur[S.i][0];
let DANN=null;
function frage(speichern,verwerfen){DANN={speichern,verwerfen};openModal(`<h2>Änderungen speichern?</h2><p class="soft" style="margin:6px 0 16px">Trikot ${S.i+1} hat Änderungen, die noch nicht gespeichert sind.</p><div class="list"><button class="btn-acc" data-act="twFrage" data-v="speichern">Speichern</button><button data-act="twFrage" data-v="verwerfen">Verwerfen</button><button data-act="closeM">Weiter bearbeiten</button></div>`)}
ACT.twFrage=el=>{const f=DANN?.[el.dataset.v];DANN=null;closeModal();if(S)f?.()};
function zu(){if(!document.getElementById('tw'))return false;if(offen())frage(sichern,weg);else weg();return true}
function wechsel(i){if(i===S.i)return;const los=()=>{S.i=i;S.alt=[];stand();zeig();malen()};if(!offen())return los();
  frage(()=>{const{p,i:k}=S,an=angelegt(p)===k;S.neu[k]=false;merken(an?k:-1);los();toast('Trikot gespeichert.')},()=>{const[t,n]=S.ur[S.i];S.L[S.i]={...T.lesen(t)};S.neu[S.i]=n;los()})}
function weg(){const d=document.getElementById('tw');if(!d)return false;cancelAnimationFrame(S?.raf);clearTimeout(S?.zt);const m=S?.live;d.remove();m?.stop?.();document.body.classList.remove('tw-an');S=null;return true}
window.Werkstatt={auf,zu,offen:()=>!!document.getElementById('tw')};
function taste(e){if(e.key==='Escape'){e.stopPropagation();zu()}if(e.key!=='Tab')return;const l=[...document.querySelectorAll('#tw button:not(:disabled),#tw input')].filter(b=>b.offsetParent),a=l[0],z=l.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
/* Figur höchstens alle 110 ms neu bauen, damit das Ziehen am Farbwähler flüssig bleibt */
function zeig(){if(!S.live||S.zt)return;const los=()=>{S.zt=0;S.za=Date.now();hinten();S.live.update(fig(),S.p.eq)};const w=110-(Date.now()-(S.za||0));if(w<=0)los();else S.zt=setTimeout(los,w)}
function drehen(z){if(!S.live)return;cancelAnimationFrame(S.raf);S.live.schwung=0;if(Math.abs(z)<4)S.live.rot=um(S.live.rot);if(ruhig()){S.live.rot=z;return}const a=S.live.rot,t0=performance.now(),st=S;const f=()=>{if(S!==st||S.live.drag)return;const u=Math.min(1,(performance.now()-t0)/520),e=u*u*(3-2*u);S.live.rot=a+(z-a)*e;if(u<1)S.raf=requestAnimationFrame(f)};f()}
function setz(o,merk=true){if(merk){S.alt.push([S.i,T.text(D())]);if(S.alt.length>60)S.alt.shift()}S.L[S.i]={...D(),...o};S.neu[S.i]=false;zeig()}
const feld=(l,c,s='')=>`<div class="tw-f"${s?` data-s="${s}"`:''}><span>${l}</span>${c}</div>`;
const wahl=(k,l,cls='')=>`<div class="tw-w ${cls}">${l.map(([v,n,b])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${String(D()[k])===String(v)}"${b?` aria-label="${n}"`:''}>${b||''}<small>${n}</small></button>`).join('')}</div>`;
const FREI={h:'Eigene',u:'Ohne',nf:'Auto'};
function farbwahl(l){const f=S.f,v=D()[f];return`<div class="tw-cs">${l.map(([k,n])=>`<button data-f="${k}" aria-pressed="${k===f}"><i style="${D()[k]?`background:#${D()[k]}`:''}"></i>${n}</button>`).join('')}</div>
  <div class="tw-sw">${FREI[f]?`<button class="tw-leer" data-c="" aria-pressed="${!v}">${FREI[f]}</button>`:''}${T.FARBEN.map(c=>`<button style="background:${c}" data-c="${c.slice(1)}" aria-pressed="${v===c.slice(1)}" aria-label="Farbe ${c}"></button>`).join('')}<label aria-label="Freie Farbe"><input type="color" data-frei value="#${v||'888888'}"></label></div>`}
function malen(){const d=document.getElementById('tw');if(!d||!S)return;const o=D(),P=$q('.tw-p',d),y=P.scrollTop,x=[...P.querySelectorAll('.tw-w')].map(e=>e.scrollLeft);
  $q('.tw-pl',d).innerHTML=[0,1,2].map(i=>`<button data-pl="${i}" aria-pressed="${i===S.i}" aria-label="Trikot ${i+1}${S.neu[i]?', noch leer':''}"><i style="background:linear-gradient(90deg,#${S.L[i].c1} 50%,#${S.L[i].c2} 50%);opacity:${S.neu[i]?.35:1}"></i>${i+1}</button>`).join('');
  $q('.tw-tabs',d).innerHTML=TABS.map(([k,n,f],i)=>`<button role="tab" data-tab="${k}" aria-selected="${k===S.tab}" style="--t:${f==='weiss'?'#fff':`var(--k-${f})`}"><i>${i+1}</i>${n}</button>`).join('');$q('[data-tw=undo]',d).disabled=!S.alt.length;$q('[data-tw=weiter]',d).textContent=S.tab==='ruecken'?'Von vorn':'Weiter';let h='';
  if(S.tab==='farben'){if(!['c1','c2','c3','h','u'].includes(S.f))S.f='c1';h=feld('Schnellstart',`<div class="tw-w tw-paare">${T.PAARE.map((q,i)=>`<button data-paar="${i}"><i style="background:linear-gradient(90deg,#${q[1]} 50%,#${q[2]} 50%)"></i><small>${q[0]}</small></button>`).join('')}</div>`)+feld('Farben',farbwahl([['c1','Haupt'],['c2','Zweit'],['c3','Akzent'],['h','Hose'],['u','Stutzen']]),'farbe')}
  if(S.tab==='muster')h=feld('Muster',wahl('m',T.LISTE.M.map(([v,n])=>[v,n,`<img src="${T.probe({...o,m:v,sn:'',wp:'',nv:false})}" alt="">`]),'tw-mu'),'m')+feld('Ärmel',wahl('ae',T.LISTE.AE,'tw-t'),'ae')+feld('Einsätze',wahl('sn',T.LISTE.SN,'tw-t'),'sn');
  if(S.tab==='schnitt')h=feld('Kragen',wahl('k',T.LISTE.K.map(([v,n])=>[v,n,kragen(v,o)]),'tw-kr'),'k')+feld('Bündchen am Ärmel',wahl('b',[[true,'Akzentfarbe'],[false,'Wie der Ärmel']],'tw-t')+(o.b?wahl('e',T.LISTE.E,'tw-t'):''),'b')+feld('Fanschal',wahl('x',[[false,'Ohne'],[true,'Umlegen']],'tw-t'),'x');
  if(S.tab==='wappen'){if(!['w1','w2'].includes(S.f))S.f='w1';h=feld('Form',wahl('f',T.LISTE.F.map(([v,n])=>[v,n,T.symSvg(v,true)]),'tw-sy'),'f')+(o.f==='ohne'?'':feld('Zeichen',wahl('s',T.LISTE.S.map(([v,n])=>[v,n,T.symSvg(v,false,o.n)]),'tw-sy'),'s')+feld('Platz',wahl('wp',T.LISTE.WP,'tw-t'),'wp')+feld('Farben',farbwahl([['w1','Fläche'],['w2','Zeichen']])+(T.kontrast(o.w1,o.w2)<2.2?'<button class="tw-warn" data-tw="lesbar">Schwer zu erkennen. Farbe anpassen</button>':''),'farbe'))}
  if(S.tab==='ruecken'){S.f='nf';h=feld('Name',`<input class="tw-in" data-n maxlength="12" value="${esc(o.n)}" autocomplete="off" autocapitalize="characters" enterkeyhint="done" placeholder="Bis 12 Zeichen">`,'n')+feld('Nummer',`<div class="tw-nr"><button data-z="-1" aria-label="Kleiner">−</button><input class="tw-in" data-nr inputmode="numeric" maxlength="3" value="${o.z??''}" placeholder="0 bis 180" aria-label="Nummer 0 bis 180"><button data-z="1" aria-label="Größer">+</button></div><div class="tw-w tw-t">${[1,7,20,26,140,180].map(n=>`<button data-zz="${n}" aria-pressed="${o.z===n}"><small>${n}</small></button>`).join('')}<button data-zz="" aria-pressed="${o.z==null}"><small>Ohne</small></button></div>`,'z')+feld('Schrift',wahl('sf',T.LISTE.SF.map(([v,n])=>[v,n,`<b class="sf-${v||'schmal'}">${o.z??'180'}</b>`]),'tw-sf'),'sf')+feld('Stil',wahl('so',T.LISTE.SO,'tw-t'),'so')+feld('Schriftfarbe',farbwahl([]),'farbe')+(o.z==null?'':feld('Nummer auch vorn',wahl('nv',[[false,'Nein'],[true,'Ja']],'tw-t')+(o.nv&&o.wp==='gross'?'<p class="tw-hin">Das große Wappen verdeckt sie gerade.</p>':''),'nv'))}
  P.innerHTML=h;P.scrollTop=y;P.querySelectorAll('.tw-w').forEach((e,i)=>{e.scrollLeft=x[i]||0})}
/* Kleine Kragenbilder in den eigenen Farben */
const kragen=(k,o)=>{const a='#'+o.c1,b='#'+o.c3;return`<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M4 44V20Q6 12 20 9H40Q54 12 56 20V44Z" fill="${a}" stroke="rgba(255,255,255,.35)"/>${{rund:`<path d="M20 9Q30 24 40 9" fill="#efc19e" stroke="${b}" stroke-width="4"/>`,v:`<path d="M20 9L30 27L40 9" fill="#efc19e" stroke="${b}" stroke-width="4" stroke-linejoin="round"/>`,polo:`<path d="M22 8L30 20L38 8Z" fill="#efc19e"/><path d="M20 6L15 17L25 23L30 17L35 23L45 17L40 6L30 17Z" fill="${b}"/>`,knopf:`<path d="M21 8Q30 18 39 8" fill="#efc19e" stroke="${b}" stroke-width="4"/><path d="M27 14H33V37H27Z" fill="${b}"/><path d="M30 20h.01M30 26h.01M30 32h.01" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`,steh:`<path d="M20 3H40V13Q30 18 20 13Z" fill="${b}"/><path d="M30 13V32" stroke="#c4c9d2" stroke-width="2.5"/>`}[k]||''}</svg>`};
const wert=(k,v)=>k==='b'||k==='x'||k==='nv'?v==='true':v;
function klick(e){const b=e.target.closest('button');if(!b||!S)return;const a=b.dataset;
  if(a.tw==='zu')return zu();if(a.tw==='save')return sichern();
  if(a.tw==='wuerfel'){setz(T.zufall(D()));if(S.live&&!ruhig()){const z=istRuecken()?Math.PI:0;S.live.rot=um(S.live.rot)-Math.PI*2;drehen(z===0?0:-Math.PI)}}
  else if(a.tw==='um'){drehen(istRuecken()?0:Math.PI);return}
  else if(a.tw==='weiter'){const i=TABS.findIndex(t=>t[0]===S.tab);schritt(TABS[(i+1)%TABS.length][0])}
  else if(a.tw==='lesbar'){const o=D(),c=[o.c1,o.c2,o.c3,'0f0f0e','f7f4ec'].find(c=>T.kontrast(c,o.w1)>=4)||'0f0f0e';setz({w2:c})}
  else if(a.tw==='undo'){const u=S.alt.pop();if(u){S.i=u[0];S.L[S.i]={...T.lesen(u[1])};zeig()}}
  else if(a.tab)schritt(a.tab);
  else if(a.pl)return wechsel(+a.pl);else if(a.f){S.f=a.f}else if('c'in a)setz({[S.f]:a.c});
  else if(a.paar){const o=D();setz({...T.paar(+a.paar),n:o.n,z:o.z,x:o.x,sf:o.sf,so:o.so})}else if(a.k)setz({[a.k]:wert(a.k,a.v)});
  else if('zz'in a)setz({z:a.zz===''?null:+a.zz});else if(a.z){const z=D().z;setz({z:z==null?(a.z>0?0:180):(z+ +a.z+181)%181})}else return;
  malen()}
function tippen(e){const t=e.target;if(!S)return;
  if('frei'in t.dataset){const c=T.hx(t.value);if(c)setz({[S.f]:c},Date.now()-(S.zf||0)>800);S.zf=Date.now();$q('.tw-cs [aria-pressed=true] i').style.background='#'+c;t.closest('.tw-sw').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));$q('[data-tw=undo]').disabled=!S.alt.length}
  if('n'in t.dataset){const n=T.name(t.value);if(n!==t.value)t.value=n;setz({n},Date.now()-(S.zf||0)>800);S.zf=Date.now();$q('[data-tw=undo]').disabled=false}
  if('nr'in t.dataset){let v=t.value.replace(/\D/g,'');if(v!=='')v=String(Math.min(180,+v));t.value=v;setz({z:v===''?null:+v},Date.now()-(S.zf||0)>800);S.zf=Date.now();$q('[data-tw=undo]').disabled=false}}
/* an: Platz, der danach getragen wird, -1 lässt es wie es ist */
function merken(an){const{p,L,neu}=S,ts=[0,1,2].map(k=>neu[k]?'':T.text(L[k]));p.av={...p.av,ts};if(an>=0){p.av.tr=ts[an];platz.set(p,an)}while(p.av.ts.length&&!p.av.ts.at(-1))p.av.ts.pop();ablegen(p)}
function sichern(){S.neu[S.i]=false;merken(S.i);weg();toast('Trikot gespeichert und angelegt.');go(view)}
ACT.werkstatt=auf;

/* ---------- Einlauf: Figuren zeigen kurz den Rücken ---------- */
const wer=q=>{if(q.kind==='bot'){const b=BOTS[q.bot];return{av:b.av,eq:{shirt:b.sh}}}const p=q.kind==='p'?prof(q.pid):null;return p?{av:p.av,eq:p.eq}:Gaeste.figur(q)};
// Zwei Spieler ausgewählt und einer trägt ein eigenes Trikot: Die Leinwände für den Einlauf entstehen schon jetzt
let warmT=0;const _vPl=vPlay;vPlay=function(){clearTimeout(warmT);warmT=setTimeout(()=>{const S=SETUP,ps=S?.parts;if(view!=='play'||!SET.intro||S.mode!=='x01'||ps?.length!==2||!TrikotEinlauf.noetig({ps}))return;A3D.paarWaermen?.(ps.map(wer),()=>view==='play')},700);return _vPl.apply(this,arguments)};
window.TrikotEinlauf={
  noetig:g=>g.ps.length===2&&g.ps.some(q=>T.dabei(wer(q).av)),derby:g=>g.ps.length===2&&T.derby(wer(g.ps[0]).av?.tr,wer(g.ps[1]).av?.tr),
  // Die Figuren entstehen in Stücken hinter einem Standbild. Die Drehung beginnt, sobald sich beide bewegen, lebt meldet das der Karte
  zeig(st,g,lebt){let t0=0,da=0;const still=ruhig(),L=[...st.querySelectorAll('.pc-av')].map((e,i)=>{const w=wer(g.ps[i]),o=T.dabei(w.av),c=document.createElement('canvas'),r=!!o&&(!!o.n||o.z!=null);e.style.position='relative';e.replaceChildren(c);
      return{m:A3D.mount(c,{...w,anim:'idle',mode:'einlauf',sanft:true,rot:still&&r?Math.PI:0,lebt:()=>{if(++da===2){t0=performance.now();lebt?.()}}}),r,i}});
    const s=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)},f=()=>{if(!st.isConnected){L.forEach(l=>l.m.stop());return}const t=t0?(performance.now()-t0)/1000:0;for(const l of L)if(l.r)l.m.rot=still?Math.PI:Math.PI*(s(.9+l.i*.12,1.45+l.i*.12,t)+s(3.3+l.i*.12,3.85+l.i*.12,t));requestAnimationFrame(f)};f()}};
})();
