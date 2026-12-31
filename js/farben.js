/* 180's Farbwelt auf allen Seiten: Jeder Bereich trägt die Farbe seiner Kachel von der Startseite (css/farben.css).
   Dazu Ordnung in Profil, Shop und Einstellungen. Hier wird nur umsortiert: Was andere Module liefern und hier
   niemand kennt, bleibt sichtbar stehen, es verschwindet nichts. */
(function(){
/* ---------- Bereich je Ansicht ---------- */
const B={play:['spielen','board'],summary:['spielen','board'],train:['training','train'],kitraining:['training','train'],online:['online','board'],turniere:['turnier','trophy'],tour:['turnier','trophy'],shop:['shop','bag'],profile:['profil','user'],camera:['kamera','cam']},BILD={};
const bild=k=>{if(!(k in BILD)){let s='';try{s=Icons.svg(k)}catch{}
  if(s&&!/xmlns=/.test(s))s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');BILD[k]=s?`url("data:image/svg+xml,${encodeURIComponent(s.replace(/currentColor/g,'#000'))}")`:'none'}return BILD[k]};
function faerbe(){const b=B[view],d=document.body;if(b){d.dataset.bereich=b[0];d.style.setProperty('--kopf-bild',bild(b[1]))}else delete d.dataset.bereich}
const _go=go;go=function(){const r=_go.apply(this,arguments);faerbe();return r};

/* ---------- Hilfen ---------- */
const teil=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content};
const html=e=>{const d=document.createElement('div');d.append(e.cloneNode(true));return d.innerHTML};
const titel=(e,t)=>[...e.querySelectorAll('h3')].find(h=>h.textContent.trim()===t);
const leiste=a=>{a=a.filter(Boolean);return a.length?`<section class="card fa-klapps"><div class="klapps">${a.join('')}</div></section>`:''};
// Inhalt einer Karte für eine Klappzeile: Überschrift steht schon in der Zeile
const innen=e=>{const c=e.cloneNode(true);c.querySelector('h3')?.remove();return c.innerHTML};
// 12345 wird 12.345
const tausend=e=>{const w=document.createTreeWalker(e,4);while(w.nextNode()){const n=w.currentNode;if(/\d{4}/.test(n.data)&&!/[.,]\d/.test(n.data))n.data=n.data.replace(/\d{4,}/g,z=>(+z).toLocaleString('de-DE'))}};
// Lange Namen auf schmalen Karten: Trennstelle statt Umbruch mitten in der Silbe
const TRENN=/(Weihnachts|Hundert|Kneipen|Legenden|Rechen|Schnee|Schweiß|Sieger|Sonnen|Strand|Trainings)(?=[a-zäöü]{5,})/g;
const trenne=c=>c.querySelectorAll('.item b,.title-tag').forEach(b=>{for(const n of b.childNodes)if(n.nodeType===3)n.data=n.data.replace(TRENN,'$1\u00ad')});
const prozent=e=>{const w=document.createTreeWalker(e,4);while(w.nextNode()){const n=w.currentNode;if(/\d%/.test(n.data)&&!n.parentElement.closest('.dgrid'))n.data=n.data.replace(/(\d)%/g,'$1\u00a0%')}};
const kopf=t=>`<h2 class="fa-h">${t}</h2>`;

/* ---------- Profil ---------- */
AUF.add('w0');
const _p=vProfile;
vProfile=function(){const h=_p.apply(this,arguments);if(!me())return h;try{return ordne(h)}catch(e){console.warn('Profil',e);return h}};
function ordne(h){const c=teil(h),w=c.querySelector('.wrap'),p=me(),st=p.st,L=lvl(p.xp),oben=w?.querySelector('.prof-head')?.closest('section'),seg=w?.querySelector(':scope>.seg');if(!oben||!seg)return h;
  const karte=w.querySelector('#pcSlot'),dot=w.querySelector('#cloudDot'),konto=dot?.closest('section'),kern=new Set([karte,oben,konto,seg]);
  const rest=[...w.children].filter(e=>!kern.has(e));
  w.querySelectorAll('.tiles,.pc-figs').forEach(tausend);
  trenne(w);prozent(w);
  const T=n=>(+n||0).toLocaleString('de-DE');
  oben.classList.add('pro-kopf');oben.querySelector('.bar')?.insertAdjacentHTML('afterend',`<small class="pro-xp">${T(Math.round(L.cur))} von ${T(Math.round(L.need))} XP</small>`);
  const z=(k,v,s)=>`<div><small>${k}</small><b>${v}</b><i>${s}</i></div>`;
  if(st.xd||st.coA||st.m)oben.querySelector('.prof-head').insertAdjacentHTML('afterend',`<div class="pro-z">${z('Schnitt',st.xd?dec(st.pts/st.xd*3):'–',st.xd?'3 Pfeile':'noch offen')}${z('Checkout',st.coA?Math.round(st.coH/st.coA*100)+'\u00a0%':'–',st.coA?`${T(st.coH)} von ${T(st.coA)}`:'noch offen')}${z('Siege',st.m?T(st.w):'–',st.m?`von ${T(st.m)}`:'noch offen')}</div>`);
  // Konto und Spielerkarte: je eine Zeile, die schon sagt, was los ist
  // Offen bleibt das Konto, wenn der Knopf „Code“ darin ist (die App schickt einen dorthin) oder der Rückweg vom fremden Profil
  let ks='',hin='';if(konto){if(konto.querySelector('[data-act=cEigen],[data-act=cCode]'))hin=html(konto);else ks=klapp('konto','Konto',dot.classList.contains('off')?'Nicht angemeldet':esc(konto.querySelector('b')?.textContent||''),html(konto))}
  const g=p.gear||{};
  const zeilen=leiste([ks,karte&&klapp('karte','Spielerkarte und Setup',esc(g.nick||g.model||'')||'Ansehen',html(karte))]);
  const m=profTab==='stats'?statistik(rest,p):profTab==='ach'?erfolge(rest):profTab==='ward'?garderobe(rest):rest.map(html).join('');
  return`<div class="${w.className} pro">${html(oben)}${hin}${zeilen}${html(seg)}${m}</div>`}
function statistik(rest,p){const st=p.st,da=new Set(rest),nimm=t=>{for(const e of da){const x=titel(e,t);if(!x)continue;
    if(e.classList.contains('grid2')){const s=x.closest('section');s.remove();if(!e.children.length)da.delete(e);return s}da.delete(e);return e}return null};
  // Ganz neu: ein Satz und ein Weg zum ersten Spiel statt lauter Striche
  if(!['xd','m','darts','coA','prN','hiV','v180','cm'].some(k=>st[k])&&!['heat','avgs'].some(k=>st[k]?.length)&&!['seg','dbl','prac'].some(k=>Object.keys(st[k]||{}).length)&&!p.hist?.length)
    return`<section class="card col pro-neu"><h2>Dein erstes Spiel</h2><p>Nach dem ersten Spiel stehen hier dein Schnitt, dein Trefferbild und deine besten Doppel.</p><button class="btn-acc" data-act="tab" data-v="play">Spiel auswählen</button></section>`;
  const tl=rest.find(e=>e.classList.contains('tiles'));let vier='',mehr='';if(tl){da.delete(tl);const a=[...tl.children],l=e=>e.querySelector('.label')?.textContent||'',V=['Erste 9 Pfeile','Höchstes Finish','Bestes Leg','Höchste Aufnahme'];
    vier=`<div class="tiles">${a.filter(e=>V.includes(l(e))).map(html).join('')}</div>`;mehr=klapp('zahlen','Mehr Zahlen','180er, Matches, Pfeile',`<div class="tiles">${a.filter(e=>!V.includes(l(e))).map(html).join('')}</div>`)}
  const sch=nimm('Dein Schnitt'),tr=nimm('Trefferbild'),au=nimm('Aufnahmen'),fe=nimm('Häufigste Felder'),be=nimm('Trainings-Bestwerte'),dq=nimm('Doppelquote'),bd=nimm('Deine besten Doppel');
  const chip=dq?.querySelector('.chip')?.textContent.replace(/^Lieblingsdoppel /,''),best=Object.entries(st.seg||{}).filter(([k])=>k!=='0').sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]).join(', '),nb=be?.querySelectorAll('.kv>span').length/2||0;
  dq?.querySelector('h3')?.remove();
  au&&tausend(au);return vier+(sch?html(sch):'')+leiste([mehr,au&&klapp('aufn','Aufnahmen',st.v100?`${(+st.v100).toLocaleString('de-DE')} mal 100 und mehr`:'Verteilung',innen(au)),be&&klapp('best','Trainings-Bestwerte',nb?mz(nb,'Übung','Übungen'):'Noch keine',innen(be))])
    +kopf('Auf der Scheibe')+(tr?html(tr):'')+(bd?html(bd):'')+leiste([dq&&klapp('doppel','Doppelquote',chip?esc(chip):'Alle Doppel',dq.innerHTML),fe&&klapp('felder','Häufigste Felder',esc(best)||'Noch keine',innen(fe))])
    +[...da].map(html).join('')}
function erfolge(rest){return rest.map(e=>{if(!e.classList.contains('ach'))return html(e);const a=[...e.children],ja=a.filter(x=>x.classList.contains('got')),nein=a.filter(x=>!x.classList.contains('got')),g=l=>`<div class="ach">${l.map(html).join('')}</div>`;
    return(ja.length?`<h2 class="fa-h">Geschafft <span>${ja.length} von ${a.length}</span></h2>`+g(ja.slice(0,6))+(ja.length>6?leiste([klapp('achja','Alle geschafften',`${ja.length-6} weitere`,g(ja.slice(6)))]):''):'')
      +(nein.length?`<h2 class="fa-h">${ja.length?'Noch offen':'Deine ersten Ziele'}</h2>`+g(nein.slice(0,6))+(nein.length>6?leiste([klapp('achnein','Alle offenen',`${nein.length-6} weitere`,g(nein.slice(6)))]):''):'')}).join('')}
function garderobe(rest){let aus='',kl=[],i=0;for(const e of rest){const t=e.querySelector(':scope>h3');if(!t){aus+=html(e);continue}
    const n=e.querySelectorAll('.item,.tw-karte').length;kl.push(klapp('w'+i++,t.innerHTML,n?`${n} ${n===1?'Teil':'Teile'}`:'Noch nichts',innen(e)))}
  return aus+leiste(kl)}

/* ---------- Shop: Neues, Übriges, Eigenes ---------- */
const _s=vShop;
vShop=function(){const h=_s.apply(this,arguments);try{const c=teil(h),s=c.querySelector('.shop');if(!s)return h;trenne(c);const a=[...s.children].filter(e=>e.classList.contains('item'));const fertig=()=>{const d=document.createElement('div');d.append(c);return d.innerHTML};if(a.length<5)return fertig();const von=e=>item(e.dataset.id)?.c,immer=c=>!!COLLS[c]?.immer;
    const eigen=a.filter(e=>e.classList.contains('own')),neu=a.filter(e=>e.querySelector('.it-tag.new')),rest=a.filter(e=>!eigen.includes(e)&&!neu.includes(e)),dauer=rest.filter(e=>immer(von(e))),uebrig=rest.filter(e=>!immer(von(e)));if([eigen,neu,dauer,uebrig].filter(l=>l.length).length<2)return fertig();
    const f=COLLS[featured()].n;a.forEach(e=>e.remove());
    for(const[t,l]of[['Neu: '+f,neu],['Im Shop',uebrig],[COLLS[von(dauer[0]||a[0])]?.n,dauer],['Gehört dir',eigen]])if(l.length){const x=document.createElement('h2');x.className='fa-h';x.textContent=t;s.append(x,...l)}
    return fertig()}catch(e){console.warn('Shop',e);return h}};

/* ---------- Ergebnis: Der nächste Schritt klebt unten, statt hinter der Statistik zu liegen ---------- */
const _erg=vSummary;
vSummary=function(){const h=_erg.apply(this,arguments);try{const c=teil(h),w=c.querySelector('.wrap'),k=[...c.querySelectorAll('.grid2>.btn-acc')].find(b=>['again','tour'].includes(b.dataset.act));if(!w||!k)return h;
    const l=document.createElement('div'),t=k.dataset.act==='tour';l.className='sp-los';l.innerHTML=`<p class="sp-was"><b>${t?'Weiter im Turnier':'Noch eine Runde?'}</b><small>${t?'Tabelle und nächstes Spiel':G.ps.length>1?'Gleiche Spieler, gleiche Regeln':'Gleiches Spiel noch einmal'}</small></p>`;
    w.classList.add('fa-erg');k.removeAttribute('style');
    // Nach einer Übung nennt der Coach den nächsten Schritt (js/schritt.js)
    const s=!t&&window.Schritt?.leiste(G);if(s){k.remove();l.classList.add('cs-bar');l.innerHTML=s}else l.append(k);w.append(l);const d=document.createElement('div');d.append(c);return d.innerHTML}catch(e){console.warn('Ergebnis',e);return h}};

/* ---------- Aufstieg: Karte über der unteren Leiste, gleiche Bildsprache wie der Balken beim Leg-Gewinn ---------- */
// Das Ergebnis wird manchmal neu gezeichnet (Figuren fertig, Antwort vom Server). Die Karte liegt darum außerhalb und läuft weiter. Gefeiert wird je Spiel nur einmal
const LV={spiel:null,bis:0,el:null,uhr:0,y:0,sig:''};
// Bei Konten zählt das Level vom Server. Bis er antwortet, steht keine Zahl da. l: neues Level, v: altes, m: gutgeschriebene Münzen, a und b: Fortschritt vorher und nachher
const steiger=()=>{const A=window.CL?.res?.[G?.cid],S=A?.players||[];return(lastRes||[]).flatMap(r=>{const p=r.p&&prof(r.p),s=p?.cloud&&S.find(x=>x.player===p.cloud);if(!p||p.cloud&&A?.err)return[];   // Vom Server abgelehnt: kein Aufstieg
  const d=s||r;if(!(d.lv1>d.lv0))return[];const e={p,n:p.name,l:0,v:0,m:0,a:0,b:0};if(p.cloud&&!s)return[e];
  const vor=lvl(Math.max(0,p.xp-(d.xp||0))),jetzt=lvl(p.xp);e.l=d.lv1;e.v=d.lv0;if(vor.l===d.lv0)e.a=vor.cur/vor.need;if(jetzt.l===d.lv1)e.b=jetzt.cur/jetzt.need;
  const su=(l,f)=>(l||[]).reduce((x,y)=>x+(+f(y)||0),0);
  // Der Server nennt den Bonus nicht einzeln: Er ist, was nach Abrechnung, Aufgaben und Erfolgen übrig bleibt. Hat das Tageslimit ihn gekürzt, steht nur der Rest da
  if(s){const m=s.coins-su(Object.values(s.breakdown||{}),x=>x)-su(s.quests,x=>x.coins)-su(s.achievements,x=>x.coins);if(m>0&&m<=(e.l-e.v)*COINR.level)e.m=m}
  else e.m=su(r.brk,([t,x])=>/^Level-Aufstieg$|Level-Aufstiege$/.test(t)?x:0);
  return[e]})};
const lkFigur=(p,gross)=>gross&&window.avatarFull?avatarFull(p.av,p.eq,'','cel_fist'):avatarSvg(p.av,p.eq);
const lkMuenzen=(m,je='')=>m?`<span class="lk-m">${ICON('coin',16)}${je}+${m}</span>`:'';
function lkInhalt(L){const eins=L.length===1,gleich=L.every(e=>e.m===L[0].m);
  return(eins?'':`<div class="lk-k"><span>Neues Level</span>${gleich?lkMuenzen(L[0].m,'je '):''}</div>`)+`<div class="lk-r">${L.map(e=>`<div class="lk-p" style="--a:${e.a.toFixed(3)};--b:${e.b.toFixed(3)}"><div class="lk-f">${lkFigur(e.p,eins)}</div>
    <div class="lk-t">${eins?`<div class="lk-k"><span>Neues Level</span>${lkMuenzen(e.m)}</div>`:''}<strong>${esc(e.n)}</strong><div class="lk-b" aria-hidden="true"><i></i><b></b></div></div>
    <div class="lk-z">${e.l?`<i aria-hidden="true">${e.v}</i><b>${e.l}</b>`:'<u aria-hidden="true"></u>'}</div></div>`).join('')}</div>`}
// Platz suchen: zwischen Abendzeile und Leiste. Reicht er nicht, rückt das Ergebnis von Anfang an zusammen. Handy quer: links in der Leiste, dort steht sonst nur „Noch eine Runde?“
function lkPlatz(L,zeigen){const f=document.querySelector('.fa-erg'),b=f?.querySelector('.sp-los');if(!b)return null;const quer=innerHeight<=480,n=L.length;
  f.classList.remove('lk-eng');f.classList.toggle('lk-quer',quer&&zeigen);
  const B=b.getBoundingClientRect(),unten=()=>Math.max(...[...f.querySelectorAll('.hero,.ab')].map(e=>e.getBoundingClientRect().bottom))+scrollY,li=f.getBoundingClientRect().left+parseFloat(getComputedStyle(f).paddingLeft),re=2*(B.left+B.width/2)-li;
  if(quer){const h=f.querySelector('.hero,.tr-ek').getBoundingClientRect().bottom+scrollY,k=b.querySelector('.btn-acc').getBoundingClientRect(),a=f.querySelector('.ab')?.getBoundingClientRect();
    // Beim Coach steht die Leiste rechts daneben (css/trainer.css): Die Karte kommt links unten, über der Bühne
    const seit=B.left>innerWidth/2,u=seit?$('nav').getBoundingClientRect().top:B.bottom,r=seit?B.left-12:Math.min(k.left,a?.left??1e4)-12;return{li,br:r-li,frei:u-h-6,bis:u-4,n}}
  if(B.top-unten()<(n>1?132:122)){f.classList.add('lk-eng');   // Ein langer Siegername bleibt dann in einer Zeile, sonst fehlt der Platz wieder
    const h=f.querySelector('.hero h1');h.style.removeProperty('font-size');for(let g=parseFloat(getComputedStyle(h).fontSize);h.scrollWidth>h.clientWidth&&g>18;)h.style.setProperty('font-size',(g-=1)+'px','important')}return{li,br:re-li,frei:B.top-unten(),bis:B.top,n}}
function lkSetz(L){const o=LV.el&&lkPlatz(L,true);if(!o)return;const s=LV.el.style,h=Math.min(o.frei-(o.frei>120?26:21),o.n===1?Math.min(136,o.br*.345):o.br>=560?124:o.n===2&&o.frei>=150?150:124);
  s.left=o.li+'px';s.width=o.br+'px';s.bottom=innerHeight-o.bis+'px';s.setProperty('--lh',h+'px');s.setProperty('--fh',Math.min(h*1.28,o.frei-24)+'px');s.setProperty('--mb',o.frei>120?'10px':'6px');s.setProperty('--sp',o.n===1?1:o.br>=560?o.n:o.n===2&&h>=136?1:2);LV.el.classList.toggle('eng',o.br<(o.n===1?400:330)||innerHeight<=480&&o.n>2);LV.el.classList.toggle('quer',innerHeight<=480)}
function lkWeg(sofort){clearInterval(LV.uhr);const e=LV.el;LV.el=null;LV.bis=0;if(!e)return;const f=document.querySelector('.fa-erg');f?.classList.add('lk-zurueck');f?.classList.remove('lk-quer');if(sofort)return e.remove();e.classList.add('zu');setTimeout(()=>e.remove(),380)}
function lkZeig(L){lkWeg(true);const e=LV.el=document.createElement('div');e.id='lvKarte';e.setAttribute('role','status');e.dataset.n=L.length;e.innerHTML=`<div class="lk-karte">${lkInhalt(L)}</div>`;document.body.append(e);LV.bis=Date.now()+5000;LV.sig=JSON.stringify(L.map(x=>[x.n,x.l]));LV.y=scrollY;lkSetz(L);
  e.addEventListener('click',()=>lkWeg());
  LV.uhr=setInterval(()=>{const N=view==='summary'&&G?.t0===LV.spiel?steiger():[];if(!N.length)return lkWeg(true);if(Date.now()>=LV.bis||Math.abs(scrollY-LV.y)>24)return lkWeg();
    // Die Antwort vom Server kam, während die Karte steht: Jetzt springt die Zahl um
    const s=JSON.stringify(N.map(x=>[x.n,x.l]));if(s!==LV.sig&&N.length===+e.dataset.n){LV.sig=s;e.classList.add('nach');e.firstChild.innerHTML=lkInhalt(N);LV.bis=Math.max(LV.bis,Date.now()+2600)}},100)}
window.aufstieg=()=>{const k=G?.t0,L=steiger();if(!k||!L.length)return;const da=LV.spiel===k;if(L.length===1)lkFigur(L[0].p,true);   // Die Figur wird schon gezeichnet, bevor die Karte kommt
  if(da){LV.el?lkSetz(L):lkPlatz(L,false);return}lkPlatz(L,true);
  // Erst wenn Wiederholung und Jubel vorbei sind, sonst läuft die Karte ungesehen darunter ab
  if(LV.warte&&LV.auf===k)return;clearInterval(LV.warte);LV.auf=k;const t=Date.now();let ruhe=0;
  LV.warte=setInterval(()=>{const zu=()=>{clearInterval(LV.warte);LV.warte=0},da=document.getElementById('nah')||document.getElementById('cheer')||window.Nah?.laeuft();if(view!=='summary'||G?.t0!==k)return zu();if(da)ruhe=Date.now();if(da||Date.now()-t<700||ruhe&&Date.now()-ruhe<500)return;zu();
    const N=steiger();if(LV.spiel===k||!N.length)return;LV.spiel=k;if(scrollY>40||lkPlatz(N,true)?.frei<78){lkPlatz(N,false);return}   // Kein Platz: Das neue Level steht dann nur an der Spielerkarte
    lkZeig(N);confetti(120)},80)};
addEventListener('resize',()=>{if(LV.el)lkSetz(steiger())});
addEventListener('keydown',e=>{if(e.key==='Escape'&&LV.el)lkWeg()});

/* ---------- Einstellungen in Klappen ---------- */
const GR=[['Ton und Ansage',['tonTest','voice','callerPick','voicePick','volPick','sfx','tonLaut']],['Kamera',['mini','nah','onBild','ggSehenAn','camLog','testspiel','sammel']],['Im Spiel',['padtogS','wegeArt','cheer','abflug','intro','warm','clock','tipreset']],['App und Daten',['navHow','backup','restore','dienstAus','delprof']]];
// Vier Klappen, Ton und Kamera zuerst. Rechts steht, was gerade gilt. Offen bleibt offen, bis die App neu geladen wird (AUF merkt es sich)
const GS=(t,da)=>({'Ton und Ansage':()=>SET.voice?SET.sfx?'An':'Nur Ansage':SET.sfx?'Nur Geräusche':'Aus','Kamera':()=>da('sammel')?'Spenden '+(da('sammel').querySelector(':scope>.chip').textContent==='An'?'an':'aus'):'Livebild '+(SET.mini?'an':'aus'),'Im Spiel':()=>SET.clock?`Wurfuhr ${SET.clock} s`:'Wurfuhr aus','App und Daten':()=>da('dienstAus')?'Würfe teilen an':'Sicherung'})[t]?.()||'';
const _e=settingsModal;
settingsModal=function(){const r=_e.apply(this,arguments);try{const m=document.querySelector('#modal [role=dialog]'),L=[...m.querySelectorAll(':scope>.list')];if(!L.length)return r;
    const alle=L.flatMap(l=>[...l.children]),sinn=e=>['toggle','nahAn'].includes(e.dataset.act)?e.dataset.k:e.dataset.act||(e.querySelector('[data-act=clockSet]')?'clock':e.querySelector('[data-act]')?.dataset.act),K=GR.map(g=>[g[0],[]]),x=[];
    for(const e of alle){const i=GR.findIndex(g=>g[1].includes(sinn(e)));(i<0?x:K[i][1]).push(e)}
    K.forEach((k,i)=>k[1].sort((a,b)=>GR[i][1].indexOf(sinn(a))-GR[i][1].indexOf(sinn(b))));if(x.length)K.push(['Weiteres',x]);
    L[0].textContent='';L[0].classList.add('fa-set');L.slice(1).forEach(l=>l.remove());
    for(const[t,l]of K)if(l.length){L[0].insertAdjacentHTML('beforeend',klapp('set '+t,'',GS(t,a=>l.find(e=>sinn(e)===a)),''));const d=L[0].lastElementChild,u=document.createElement('h3');u.className='fa-g';u.textContent=t;d.querySelector('span').replaceWith(u);d.lastElementChild.append(...l);
      // Was unter dem Rand aufgeht, rückt nach oben unter die Kopfzeile
      d.firstElementChild.addEventListener('click',()=>{AUF[d.open?'delete':'add'](d.dataset.k);if(!d.open)requestAnimationFrame(()=>{const D=m.getBoundingClientRect();if(d.getBoundingClientRect().bottom>D.bottom)m.scrollBy({top:d.getBoundingClientRect().top-(m.querySelector(':scope>.fa-fest')?.getBoundingClientRect().bottom??D.top),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})})})}
    // An und Aus ist überall derselbe Schalter, der Text bleibt für Vorleseprogramme stehen
    for(const e of alle){const c=e.querySelector(':scope>.chip'),t=c?.textContent;if(e.dataset.act==='sammel'){c.insertAdjacentHTML('afterend',`<span class="chev">${ICON('chevron-right',20)}</span>`);continue}   // öffnet erst ein Fenster, also Pfeil statt Schalter
      if(t==='An'||t==='Aus'){c.classList.add('fa-sw');e.setAttribute('role','switch');e.setAttribute('aria-checked',t==='An')}}
    // Titel und Schließen stehen in der festen Kopfzeile (js/bedienung.js), hier immer mit Linie
    if(m.querySelector(':scope>.fa-fest'))m.classList.add('fa-einst')}catch(e){console.warn('Einstellungen',e)}return r};
/* ---------- Kleinigkeiten ---------- */
// „Fertig“ heißt der Knopf in der Kamera erst, wenn sie zählt. Vorher ist es der Weg zurück
const _dp=drawPill;drawPill=function(){const r=_dp.apply(this,arguments),b=view==='camera'&&document.querySelector('#app [data-act=camBack]');if(b)b.textContent=Cam.on?'Fertig':'Zurück';return r};
// Hinweise verdecken keine Knöpfe: Ist ein Fenster offen, kommen sie von oben
const _t=toast;toast=function(){const e=document.getElementById('toast');e?.classList.toggle('oben',!!document.querySelector('#modal:not([hidden]) [role=dialog]'));return _t.apply(this,arguments)};
window.Farben={B,faerbe,alt:{profil:_p,shop:_s,einst:_e}};
if(typeof view!=='undefined'&&P.length&&view!=='game'&&view!=='onboard'&&!document.body.classList.contains('playing'))faerbe();
})();
