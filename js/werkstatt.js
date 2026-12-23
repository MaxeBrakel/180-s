/* 180's: Trikot-Werkstatt. Oberfläche zum Bauen, Speichern und Anlegen eigener Trikots, dazu der Einlauf mit Blick auf den Rücken.
   Daten und Zeichnen: js/trikot.js. Nichts davon kostet Münzen oder ist ein Artikel. */
(function(){
if(!window.Trikot||!window.A3D)return;
const T=Trikot,$q=(s,w=document)=>w.querySelector(s),ruhig=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const TABS=[['farben','Farben'],['muster','Muster'],['wappen','Wappen'],['ruecken','Rücken']];
let S=null;// {p,i Platz,L Entwürfe,alt Rückgängig,tab,f gewählte Farbe,live}
const gut=o=>T.lesen(T.text(o));
/* ---------- Speichern und Anlegen ---------- */
function ablegen(p){p.trOffen=!!p.cloud;saveP();senden(p)}
function senden(p){if(!window.figurSenden||!p.cloud)return;const j=JSON.stringify(p.av);Promise.resolve(figurSenden(p)).then(ok=>{if(ok&&JSON.stringify(p.av)===j){p.trOffen=false;saveP()}}).catch(()=>{})}
window.trikotSenden=p=>{if(p?.trOffen)senden(p)};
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
  d.innerHTML=`<header><button class="tw-i" data-tw="zu" aria-label="Schließen">${ic('M6 6L18 18M18 6L6 18')}</button><h2>Trikot-Werkstatt</h2><button class="tw-i" data-tw="undo" aria-label="Rückgängig">${ic('M9 7L4 12L9 17M4 12H15A5 5 0 0 1 15 21H12')}</button><button class="tw-i" data-tw="wuerfel" aria-label="Zufall">${ic('M5 5H19V19H5ZM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01')}</button></header>
  <div class="tw-b"><canvas></canvas><div class="tw-pl" role="group" aria-label="Gespeicherte Trikots"></div></div><div class="tw-tabs" role="tablist"></div><div class="tw-p"></div><footer><button class="btn-acc" data-tw="save">Speichern und anlegen</button></footer>`;
  document.body.append(d);document.body.classList.add('tw-an');$q('.tw-i',d).focus({preventScroll:true});
  d.addEventListener('click',klick);d.addEventListener('input',tippen);d.addEventListener('keydown',taste);
  try{S.live=A3D.mount($q('canvas',d),{av:fig(),eq:p.eq,anim:'idle',orbit:true,mode:'full'})}catch(e){console.warn(e)}
  malen()}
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
function zeig(){if(!S.live||S.zt)return;const los=()=>{S.zt=0;S.za=Date.now();S.live.update(fig(),S.p.eq)};const w=110-(Date.now()-(S.za||0));if(w<=0)los();else S.zt=setTimeout(los,w)}
function drehen(z){if(!S.live)return;cancelAnimationFrame(S.raf);if(ruhig()){S.live.rot=z;return}const a=S.live.rot,t0=performance.now(),st=S;const f=()=>{if(S!==st||S.live.drag)return;const u=Math.min(1,(performance.now()-t0)/520),e=u*u*(3-2*u);S.live.rot=a+(z-a)*e;if(u<1)S.raf=requestAnimationFrame(f)};f()}
function setz(o,merk=true){if(merk){S.alt.push([S.i,T.text(D())]);if(S.alt.length>60)S.alt.shift()}S.L[S.i]={...D(),...o};S.neu[S.i]=false;zeig()}
const feld=(l,c)=>`<div class="tw-f"><span>${l}</span>${c}</div>`;
const wahl=(k,l,cls='')=>`<div class="tw-w ${cls}">${l.map(([v,n,b])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${String(D()[k])===String(v)}"${b?` aria-label="${n}"`:''}>${b||''}<small>${n}</small></button>`).join('')}</div>`;
function farbwahl(l){const f=S.f,v=D()[f];return`<div class="tw-cs">${l.map(([k,n])=>`<button data-f="${k}" aria-pressed="${k===f}"><i style="${D()[k]?`background:#${D()[k]}`:''}"></i>${n}</button>`).join('')}</div>
  <div class="tw-sw">${f==='h'||f==='u'?`<button class="tw-leer" data-c="" aria-pressed="${!v}">${f==='h'?'Eigene':'Ohne'}</button>`:''}${T.FARBEN.map(c=>`<button style="background:${c}" data-c="${c.slice(1)}" aria-pressed="${v===c.slice(1)}" aria-label="Farbe ${c}"></button>`).join('')}<label aria-label="Freie Farbe"><input type="color" data-frei value="#${v||'888888'}"></label></div>`}
function malen(){const d=document.getElementById('tw');if(!d||!S)return;const o=D(),P=$q('.tw-p',d),y=P.scrollTop,x=[...P.querySelectorAll('.tw-w')].map(e=>e.scrollLeft);
  $q('.tw-pl',d).innerHTML=[0,1,2].map(i=>`<button data-pl="${i}" aria-pressed="${i===S.i}" aria-label="Trikot ${i+1}${S.neu[i]?', noch leer':''}"><i style="background:linear-gradient(90deg,#${S.L[i].c1} 50%,#${S.L[i].c2} 50%);opacity:${S.neu[i]?.35:1}"></i>${i+1}</button>`).join('');
  $q('.tw-tabs',d).innerHTML=TABS.map(([k,n])=>`<button role="tab" data-tab="${k}" aria-selected="${k===S.tab}">${n}</button>`).join('');$q('[data-tw=undo]',d).disabled=!S.alt.length;let h='';
  if(S.tab==='farben'){if(!['c1','c2','c3','h','u'].includes(S.f))S.f='c1';h=feld('Schnellstart',`<div class="tw-w tw-paare">${T.PAARE.map((q,i)=>`<button data-paar="${i}"><i style="background:linear-gradient(90deg,#${q[1]} 50%,#${q[2]} 50%)"></i><small>${q[0]}</small></button>`).join('')}</div>`)+feld('Farben',farbwahl([['c1','Haupt'],['c2','Zweit'],['c3','Akzent'],['h','Hose'],['u','Stutzen']]))}
  if(S.tab==='muster')h=feld('Muster',wahl('m',T.LISTE.M.map(([v,n])=>[v,n,`<img src="${T.probe({...o,m:v})}" alt="">`]),'tw-mu'))+feld('Kragen',wahl('k',T.LISTE.K,'tw-t'))+feld('Bündchen',wahl('b',[[true,'Akzentfarbe'],[false,'Ohne']],'tw-t'))+feld('Fanschal',wahl('x',[[false,'Ohne'],[true,'Umlegen']],'tw-t'));
  if(S.tab==='wappen'){if(!['w1','w2'].includes(S.f))S.f='w1';h=feld('Form',wahl('f',T.LISTE.F.map(([v,n])=>[v,n,T.symSvg(v,true)]),'tw-sy'))+(o.f==='ohne'?'':feld('Zeichen',wahl('s',T.LISTE.S.map(([v,n])=>[v,n,T.symSvg(v)]),'tw-sy'))+feld('Farben',farbwahl([['w1','Fläche'],['w2','Zeichen']])))}
  if(S.tab==='ruecken')h=feld('Name',`<input class="tw-in" data-n maxlength="12" value="${esc(o.n)}" autocomplete="off" autocapitalize="characters" enterkeyhint="done" placeholder="Bis 12 Zeichen">`)+feld('Nummer',`<div class="tw-nr"><button data-z="-1" aria-label="Kleiner">−</button><input class="tw-in" data-nr inputmode="numeric" maxlength="3" value="${o.z??''}" placeholder="0 bis 180" aria-label="Nummer 0 bis 180"><button data-z="1" aria-label="Größer">+</button></div><div class="tw-w tw-t">${[1,7,20,26,140,180].map(n=>`<button data-zz="${n}" aria-pressed="${o.z===n}"><small>${n}</small></button>`).join('')}<button data-zz="" aria-pressed="${o.z==null}"><small>Ohne</small></button></div>`);
  P.innerHTML=h;P.scrollTop=y;P.querySelectorAll('.tw-w').forEach((e,i)=>{e.scrollLeft=x[i]||0})}
const wert=(k,v)=>k==='b'||k==='x'?v==='true':v;
function klick(e){const b=e.target.closest('button');if(!b||!S)return;const a=b.dataset;
  if(a.tw==='zu')return zu();if(a.tw==='save')return sichern();
  if(a.tw==='wuerfel')setz(T.zufall(D()));
  else if(a.tw==='undo'){const u=S.alt.pop();if(u){S.i=u[0];S.L[S.i]={...T.lesen(u[1])};zeig()}}
  else if(a.tab){S.tab=a.tab;$q('#tw .tw-p').scrollTop=0;if(S.live){const m=a.tab==='wappen'||a.tab==='ruecken'?'nah':'full';if(S.live.o.mode!==m){S.live.o.mode=m;zeig()}}drehen(a.tab==='ruecken'?Math.PI:0)}
  else if(a.pl)return wechsel(+a.pl);else if(a.f){S.f=a.f}else if('c'in a)setz({[S.f]:a.c});
  else if(a.paar){const o=D();setz({...T.paar(+a.paar),n:o.n,z:o.z,x:o.x})}else if(a.k)setz({[a.k]:wert(a.k,a.v)});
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
const wer=q=>{if(q.kind==='bot'){const b=BOTS[q.bot];return{av:b.av,eq:{shirt:b.sh}}}const p=q.kind==='p'?prof(q.pid):null;return p?{av:p.av,eq:p.eq}:{av:{skin:1,hair:'cap',hc:0,beard:'ohne',eyes:'ohne'},eq:{shirt:'sh_white'}}};
window.TrikotEinlauf={
  noetig:g=>g.ps.length===2&&g.ps.some(q=>T.dabei(wer(q).av)),derby:g=>g.ps.length===2&&T.derby(wer(g.ps[0]).av?.tr,wer(g.ps[1]).av?.tr),
  zeig(st,g){const t0=performance.now(),still=ruhig(),L=[...st.querySelectorAll('.pc-av')].map((e,i)=>{const w=wer(g.ps[i]),o=T.dabei(w.av),c=document.createElement('canvas');e.replaceChildren(c);return{m:A3D.mount(c,{...w,anim:'idle',mode:'einlauf'}),r:!!o&&(!!o.n||o.z!=null),i}});
    const s=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)},f=()=>{if(!st.isConnected){L.forEach(l=>l.m.stop());return}const t=(performance.now()-t0)/1000;for(const l of L)if(l.r)l.m.rot=still?Math.PI:Math.PI*(s(.9+l.i*.12,1.45+l.i*.12,t)+s(3.3+l.i*.12,3.85+l.i*.12,t));requestAnimationFrame(f)};f()}};
})();
