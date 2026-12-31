/* 180's: Packs im Shop, Tagesmünzen, Stufen im Profil, Balken im Spiel und Fortschritt am Spielende.
   Der Server zieht, bezahlt und schreibt gut (supabase/migrations/20270101090000_packs.sql). Hier steht kein Preis, keine Chance und keine Stufe: Alles kommt aus
   packs_liste, pack_oeffnen, tag_abholen und belohnungen. Kennt der Server sie noch nicht, bleibt die App, wie sie war.
   Aufbau: 1 Aussehen, 2 Stand vom Server, 3 Shop, 4 Öffnen, 5 Tagesmünzen, 6 Stufen, 7 Balken im Spiel, 8 Spielende. Farben und Maße stehen in css/packs.css, die Taschen in js/packs-tasche.js */
(function(){
/* ---------- 1. Aussehen: alles zum Tauschen in diesem Block ---------- */
const AN=true;                                              // false: nichts davon ist zu sehen
const WEG=[['artikel','Artikel'],['packs','Packs']];        // Umschalter oben im Shop. Der erste Eintrag ist beim Öffnen gewählt
// Pack beim Server: [Tasche (Bild in avatar/packs und Modell in js/packs-tasche.js), Farbe der Karte, 1 = helle Schrift]
const LOOK={gruss:['gruss','#b9c9ff'],kneipe:['kneipe','#ff9f68'],tour:['tour','#7cc0ff'],meister:['meister','#ffc44d'],zauber:['zauber','#c0a4ff'],thema:['thema','#4fd6a0'],
  saison_gala:['gala','#8c0f24',1],gold_gala:['gala_gold','#33205a',1],saison_karneval:['karneval','#6a35a4',1],gold_karneval:['karneval_gold','#33205a',1]};
const KARTE={saison:{form:'gross'},thema:{form:'breit',titel:'Themen-Pack',text:'Du wählst den Bereich, alle Stücke kommen daraus.'}};   // Karten im Shop, die anders aussehen als die übrigen
const PI=Math.PI,NAME=['Standard','Selten','Episch','Legendär'];
const look=id=>LOOK[id]||LOOK[String(id).split('_')[0]]||LOOK.gruss;
const ecken=(n,r,off=0)=>Array.from({length:n},(_,i)=>{const a=(i/n+off)*2*PI;return`${(12+r*Math.sin(a)).toFixed(2)},${(12-r*Math.cos(a)).toFixed(2)}`}).join(' '),zacken=Array.from({length:24},(_,i)=>{const a=i/24*2*PI,r=i%2?8.6:11.5;return`${(12+r*Math.sin(a)).toFixed(2)},${(12-r*Math.cos(a)).toFixed(2)}`}).join(' ');
const FORM=['<circle cx="12" cy="12" r="10"/>',`<polygon points="${ecken(4,11.6)}"/>`,`<polygon points="${ecken(6,11.4)}"/>`,`<polygon points="${zacken}"/>`];
const zeichen=(r,s=18)=>`<svg class="pk-z z${r}" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${FORM[r]||FORM[0]}</svg>`,selten=r=>`<span class="pk-sel">${zeichen(r)}${NAME[r]||NAME[0]}</span>`;
const tbild=id=>`<img class="pk-t" src="avatar/packs/${look(id)[0]}.webp?2" alt="" width="420" height="420" decoding="async">`;
const F=n=>(+n||0).toLocaleString('de-DE'),pz=x=>(x>0&&x<.05?'unter 0,1':(+x).toLocaleString('de-DE',{maximumFractionDigits:1}))+'\u00a0%',MO=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const tagWort=md=>{const[m,d]=String(md).split('-').map(Number);return`${d}. ${MO[m-1]}`},ruhig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const preis=n=>`<span class="pk-p">${COIN}<b>${F(n)}</b></span>`;
// Bild eines Stücks: Kopfsachen am Kopf, alles andere wie im Shop
const stueck=(id,k='')=>{const i=item(id),p=me();return i?`<span class="pk-st ${k}">${i.t==='head'?avatarSvg(p.av,{...p.eq,head:id}):itemPreview(i,p)}</span>`:`<span class="pk-st ${k}">${ICON('trophy',26)}</span>`};

/* ---------- 2. Stand vom Server ---------- */
const FRISCH=()=>({liste:null,listeAlt:true,listeWeg:false,bel:null,belTag:'',belAlt:true,wahl:{},vor:{},fort:{}});
const D={u:null,kennt:store.get('packs',{})?.kennt===true?true:null,teil:WEG[0][0],grenze:null,auf:false,...FRISCH()};
const heute=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());   // der Tag des Servers
const ich=()=>{const p=me();return AN&&p&&window.CL?.user&&CL.me&&window.isOwnCloud?.(p)?p:null};
function kon(){const u=window.CL?.user?.id||null;if(u===D.u)return;Object.assign(D,FRISCH(),{u});const m=store.get('packs',{});if(u&&m?.u===u&&m.bel){D.bel=m.bel;D.belTag=m.tag||''}}
const merken=()=>store.set('packs',{kennt:D.kennt,u:D.u,tag:D.belTag,bel:D.bel});
const setzKennt=k=>{if(D.kennt!==k){D.kennt=k;merken()}};
// Fragt den Server und merkt sich, ob er die Funktion kennt. null heißt: kennt er nicht
async function frag(fn,a){let r;
  try{r=await Promise.race([CL.rpc(fn,a),new Promise((_,n)=>setTimeout(()=>n(new Error('Keine Verbindung')),25e3))])}
  catch(e){const m=String(e?.message||e);if(e?.code==='PGRST202'||/Could not find the function/i.test(m))setzKennt(false);else if(e?.code&&!/^PGRST/.test(e.code)&&CL.fehlerArt(e)==='nein'||/nicht angemeldet|permission denied/i.test(m))setzKennt(true);throw e}
  if(r==null){setzKennt(false);throw new Error('Unbekannt')}setzKennt(true);return r}
let belL=null,belPause=0,listL=null;
function holBel(){kon();const u=D.u;if(!ich()||Date.now()<belPause)return Promise.resolve(false);
  return belL=belL||frag('belohnungen').then(b=>{if(u!==D.u)return false;D.bel=b;D.belTag=heute();D.belAlt=CL.queue.some(j=>j.konto===u);merken();return true}).catch(()=>{belPause=Date.now()+(D.kennt===false?36e5:3e4);return false}).finally(()=>{belL=null})}
function holListe(){kon();const u=D.u;return listL=listL||frag('packs_liste').then(l=>{if(u!==D.u)return;D.liste=Array.isArray(l)?l:[];D.listeAlt=false;D.listeTag=heute();D.listeWeg=false}).catch(()=>{D.listeWeg=true}).finally(()=>{listL=null})}
// Ein angefangenes Pack steht mit seinem Schlüssel auf dem Gerät, bevor der Server gefragt wird. Bis das Ergebnis zu sehen war, geht es immer mit demselben Schlüssel weiter
const offen=()=>D.u&&(store.get('packOffen',{})||{})[D.u]||null;
const merkOffen=z=>{const a=store.get('packOffen',{})||{};if(z)a[D.u]=z;else delete a[D.u];store.set('packOffen',a)};
const neuKey=()=>crypto.randomUUID?crypto.randomUUID():uid()+'-'+uid()+'-'+Date.now();
const geschenke=()=>Object.values(D.bel?.geschenke||{}).reduce((a,n)=>a+(+n||0),0);

/* ---------- 3. Shop ---------- */
const weg=()=>`<nav class="pk-weg" aria-label="Bereich im Shop">${WEG.map(([v,n])=>{const g=v==='packs'&&ich()?geschenke():0;return`<button data-act="pkTeil" data-v="${v}" aria-pressed="${D.teil===v}">${n}${g?`<i aria-label="${mz(g,'geschenktes Pack','geschenkte Packs')}">${g}</i>`:''}</button>`}).join('')}</nav>`;
const chancen=p=>`<span class="pk-ch" role="img" aria-label="Chancen je Stück: ${p.chancen.map(c=>`${NAME[c.rarity]} ${pz(c.prozent)}`).join(', ')}">${p.chancen.map(c=>`<span>${zeichen(c.rarity,15)}<b>${pz(c.prozent)}</b></span>`).join('')}</span>`;
const gruppen=()=>{const g=new Map();for(const p of D.liste||[])if(p.kaufbar)g.has(p.karte)?g.get(p.karte).push(p):g.set(p.karte,[p]);return[...g]};
// „Saison-Pack Winter-Gala“ und „Saison-Pack Gold Winter-Gala“ heißen in der Auswahl „Winter-Gala“ und „Gold Winter-Gala“
const kurz=(p,l)=>{const w=p.name.split(' ');let i=0;while(i<w.length-1&&l.every(q=>q.name.split(' ')[i]===w[i]))i++;return w.slice(l.length>1?i:0).join(' ')};
const wahl=(k,l)=>l.find(p=>p.id===D.wahl[k])||l.find(p=>!p.voll)||l[0];
function karte([k,l]){const K=KARTE[k]||{},p=l[0],[,f,hell]=look(p.id),voll=l.every(q=>q.voll);
  return`<button class="pk-karte ${K.form?'pk-'+K.form:''}${hell?' hell':''}${voll?' voll':''}" data-act="pkBlatt" data-k="${esc(k)}" style="--kf:${f}">${tbild(p.id)}<span class="pk-text">${p.bis?`<small>Bis ${tagWort(p.bis)}</small>`:''}<b>${esc(l.length>1&&K.titel||p.name)}</b><span>${esc(l.length>1&&K.text||p.descr)}.</span>${chancen(p)}
    <span class="pk-reihe">${voll?`<em>${ICK}Du hast schon alles</em>`:preis(p.preis)}${l.length>1&&!K.text?`<i>Auch: ${esc(l.slice(1).map(q=>kurz(q,l)).join(', '))}</i>`:''}</span></span></button>`.replace('..</span>','.</span>')}
const ruf=(t,s,knopf='')=>`<div class="pk-ruf"><div><b>${t}</b><p>${s}</p></div>${knopf}</div>`;
function packs(){const p=me();
  if(!ich())return ruf(...!p?.cloud?['Packs gibt es mit Konto','Dann liegen deine Stücke sicher und auf jedem Gerät.','<button class="btn-acc" data-act="cloud">Zum Konto</button>']:!CL.user?['Du bist gerade nicht angemeldet','Melde dich an, dann kannst du Packs öffnen.','<button class="btn-acc" data-act="cloud">Anmelden</button>']:['Packs öffnest du auf deinem eigenen Handy','An der Spielstation geht das nicht. Deine Münzen und Geschenke warten dort auf dich.']);
  if(!D.liste)return D.listeWeg?ruf('Gerade keine Verbindung','Sobald du wieder Netz hast, sind die Packs da.','<button data-act="pkNeu">Nochmal versuchen</button>'):`<p class="pk-lade" role="status">Packs werden geladen</p>`;
  const z=offen(),ge=D.liste.filter(q=>q.frei>0),g=gruppen();
  return`<section class="pk" aria-label="Packs"><div class="pk-kopf"><h2>Packs</h2><p>Nur für erspielte Münzen. Die Chancen gelten je Stück.</p></div>
  ${z?`<div class="pk-gabe">${tbild(z.pack)}<span><b>${esc(z.name)}</b><small>Hier ging es nicht weiter. Es wird nur einmal bezahlt.</small></span><button class="btn-acc" data-act="pkWeiter">Weiter</button></div>`:''}
  ${ge.map(q=>`<div class="pk-gabe">${tbild(q.id)}<span><b>${esc(q.name)}</b><small>${q.frei>1?`${q.frei} Mal geschenkt`:'Geschenkt'}</small></span><button class="btn-acc" data-act="pkGabe" data-id="${esc(q.id)}">Öffnen</button></div>`).join('')}
  ${g.filter(([k])=>KARTE[k]?.form==='gross').map(karte).join('')}<div class="pk-vier">${g.filter(([k])=>!KARTE[k]?.form).map(karte).join('')}</div>${g.filter(([k])=>KARTE[k]?.form==='breit').map(karte).join('')}
  ${g.length?'':'<p class="soft">Gerade gibt es keine Packs.</p>'}</section>`}
const _s=vShop;
vShop=function(){if(!AN||!me())return _s.apply(this,arguments);kon();setTimeout(nachShop,0);if(D.kennt!==true)return _s.apply(this,arguments);
  if(D.teil!=='packs'){const h=_s.apply(this,arguments),i=h.indexOf('</header>');return i<0?h:h.slice(0,i+9)+weg()+h.slice(i+9)}
  const n=me().coins;return`<div class="wrap col shopv pk-seite"><header class="shop-head"><h1>Shop</h1><span class="purse" aria-label="${mz(n,'Münze','Münzen')}">${COIN}<b>${F(n)}</b><small>Münzen</small></span></header>${weg()}${packs()}</div>`};
const neuShop=()=>{if(view==='shop'&&!D.auf){const y=scrollY;go('shop');scrollTo(0,y)}};
// Die Liste kommt beim ersten Blick und nach jedem Öffnen genau einmal, sonst nicht
async function nachShop(){if(view!=='shop'||!window.CL?.ready||D.auf)return;kon();const k=D.kennt,p=ich();
  if(!p){if(k===null&&!D.gefragt){D.gefragt=true;await holListe();if(D.kennt===true)neuShop()}return}
  if(k===false&&D.gefragt||listL||D.listeWeg)return;if(!D.listeAlt&&D.listeTag===heute()&&D.liste)return;
  if(k===true&&D.teil!=='packs')return;D.gefragt=true;await holListe();if(D.kennt!==k||D.teil==='packs')neuShop()}

/* Kaufblatt: Preis, Chancen und was fehlt, alles vor dem Kauf */
function beispiele(p){const ro=p.chancen.filter(c=>c.gesamt>0).map(c=>c.rarity),f=p.fokus,im=i=>!f||(!f.typ||f.typ.includes(i.t))&&(!f.coll||f.coll.includes(i.c));
  const l=ITEMS.filter(i=>i.p>0&&ro.includes(i.r)&&collOpen(i.c)&&im(i)),a=[];for(let n=0;a.length<4&&n<l.length;n++)for(const r of[...ro].reverse()){const x=l.filter(i=>i.r===r)[n];if(x&&a.length<4&&!a.includes(x))a.push(x)}return a.sort((x,y)=>y.r-x.r)}
function blattHtml(k){const l=gruppen().find(g=>g[0]===k)?.[1];if(!l)return'';const m=me(),p=wahl(k,l),[,f]=look(p.id),z=offen(),fehl=p.preis-m.coins,einz=p.je_stueck||[],gleich=einz.every(s=>JSON.stringify(s)===JSON.stringify(einz[0])),bsp=beispiele(p);
  return`<div class="pk-blatt" style="--kf:${f}"><div class="pk-kbild">${tbild(p.id)}</div>${p.bis?`<p class="pk-bis">Bis ${tagWort(p.bis)}, kommt jedes Jahr wieder. Was du ziehst, bleibt für immer deins.</p>`:''}<h2>${esc(p.name)}</h2><p class="pk-sub">${esc(p.descr)}.</p>
  ${l.length>1?`<div class="pk-wahl" role="group" aria-label="Auswahl">${l.map(q=>`<button data-act="pkWahl" data-k="${esc(k)}" data-id="${esc(q.id)}" aria-pressed="${q===p}">${tbild(q.id)}<b>${esc(kurz(q,l))}</b><small>${q.voll?'Du hast schon alles':q.fokus&&q.fokus.stuecke===q.stuecke?`Dir fehlen noch ${q.fokus.fehlt}`:mz(q.stuecke,'Stück','Stücke')}</small>${preis(q.preis)}</button>`).join('')}</div>`:''}
  <h3>Chancen je Stück</h3><ul class="pk-lang">${p.chancen.map(c=>`<li>${zeichen(c.rarity)}<span><b>${NAME[c.rarity]}</b><small>${c.habe>=c.gesamt?`Alle ${c.gesamt} sind deine, sonst ${F(c.zurueck)} Münzen zurück`:`Du hast ${c.habe} von ${c.gesamt}`}</small></span><strong>${pz(c.prozent)}</strong></li>`).join('')}</ul>
  ${gleich?'':`<details class="pk-je"><summary>Jedes Stück einzeln</summary>${einz.map((s,i)=>`<p><b>${i+1}. Stück</b>${s.filter(c=>c.prozent>0).map(c=>`<span>${zeichen(c.rarity,15)}${pz(c.prozent)}</span>`).join('')}</p>`).join('')}</details>`}
  <p class="pk-klein">${p.fokus&&p.fokus.stuecke<p.stuecke?`Aus der Saison ${p.fokus.fehlt===1?'fehlt dir noch 1 Stück':p.fokus.fehlt?`fehlen dir noch ${p.fokus.fehlt} Stücke`:'hast du schon alles'}. `:''}${p.spaetestens?`Spätestens in jedem ${p.spaetestens}. Pack steckt ein legendäres Stück. `:''}Doppelte gibt es nicht. Hast du in einer Seltenheit schon alles, bekommst du dafür Münzen zurück.</p>
  ${bsp.length?`<h3>Zum Beispiel</h3><div class="pk-kanns">${bsp.map(i=>`<span class="pk-kann">${stueck(i.id)}${zeichen(i.r,20)}</span>`).join('')}</div>`:''}
  <div class="pk-kauf"><span>Du hast ${F(m.coins)}</span>${z?`<button class="btn-acc" data-act="pkWeiter">Erst ${esc(z.name)} öffnen</button>`:p.voll?'<button class="btn-acc" disabled>Du hast schon alles</button>':fehl>0?`<button class="btn-acc" disabled>Dir ${fehl===1?'fehlt':'fehlen'} ${mz(F(fehl),'Münze','Münzen')}</button>`:`<button class="btn-acc" data-act="pkKauf" data-id="${esc(p.id)}">Für ${F(p.preis)} kaufen</button>`}</div></div>`}
const packVon=id=>(D.liste||[]).find(p=>p.id===id);

/* ---------- 4. Öffnen ---------- */
const quell=document.currentScript?.src||'';let modell=null;
const lade3d=()=>window.PackTasche?Promise.resolve(true):modell=modell||new Promise(ja=>{const s=document.createElement('script');s.src=quell.replace('packs.js','packs-tasche.js')||'js/packs-tasche.js';s.onload=()=>ja(!!window.PackTasche);s.onerror=()=>{modell=null;s.remove();ja(false)};document.head.append(s)});
const an=(i,p)=>p.eq[i.t]===i.id&&!(i.t==='shirt'&&p.av?.tr);
const knopf=(i,p)=>`<button data-act="pkAn" data-id="${i.id}"${an(i,p)?' class="an" disabled':''}>${an(i,p)?'Angelegt':'Anlegen'}</button>`;
function stueckHtml(s,p){const i=s.item&&item(s.item),r=s.rarity;
  return`<article class="pk-stueck s${r}"><span class="pk-bildf"><svg class="pk-hin z${r}" viewBox="0 0 24 24" aria-hidden="true">${FORM[r]}</svg>${s.item?i?itemPreview(i,p):ICON('bag',90):COIN}</span><span class="pk-info">${selten(r)}<b>${s.item?esc(i?.n||'Neues Stück'):`${F(s.muenzen)} Münzen`}</b>${s.item?i?knopf(i,p):'<small>Lade die App neu, dann siehst du es.</small>':'<small>Hier hast du schon alles.</small>'}</span></article>`}
async function oeffne(o){const p=ich();if(!p||D.auf)return;
  const z=offen()||{pack:o.id,name:o.name,frei:!!o.frei,key:neuKey(),t:Date.now()};merkOffen(z);closeModal();D.auf=true;
  const e=document.createElement('div');e.className='pk-auf'+(innerWidth>innerHeight?' quer':'');e.tabIndex=-1;e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label',z.name);
  e.innerHTML=`<div class="pk-strahl"></div><header><b>${esc(z.name)}</b><span class="pk-skip">Einen Moment</span></header><div class="pk-liste"></div><div class="pk-melde" hidden></div><p class="pk-sag" role="status"></p><footer hidden><button class="btn-acc" data-act="pkZu">Fertig</button><small>Alles liegt auch in deiner Garderobe.</small></footer>`;
  const hinten=[...document.body.children].filter(x=>!x.inert&&!/^(SCRIPT|STYLE)$/.test(x.tagName)&&x.id!=='toast');hinten.forEach(x=>x.inert=true);document.body.append(e);e.focus({preventScroll:true});
  const $e=s=>e.querySelector(s),liste=$e('.pk-liste'),fuss=$e('footer'),skip=$e('.pk-skip');let flug=null,start=0,ende=0,takt=[],fertig=false,erg=null,zeige=null;
  const flach=()=>{flug?.frei();flug=null;liste.querySelectorAll('.pk-stueck').forEach(k=>k.removeAttribute('style'));fuss.removeAttribute('style')};
  const schluss=()=>{if(fertig)return;fertig=true;merkOffen(null);skip.hidden=true;fuss.hidden=false;e.classList.add('fertig');$e('.pk-sag').textContent='Du hast bekommen: '+erg.stuecke.map(s=>s.item?`${item(s.item)?.n||'ein neues Stück'}, ${NAME[s.rarity]}`:`${F(s.muenzen)} Münzen zurück`).join('. ');fuss.firstElementChild.focus({preventScroll:true})};
  const zu=()=>{removeEventListener('resize',dreh);removeEventListener('keydown',taste,true);flug?.frei();flug=null;e.remove();hinten.forEach(x=>x.inert=false);D.auf=false;D.listeAlt=true;D.listeWeg=false;if(view==='shop'){neuShop()}else drawTop()};
  const vor=()=>{if(erg&&!fertig)start=-1e9},dreh=()=>{e.classList.toggle('quer',innerWidth>innerHeight);if(!erg)return;flach();schluss()},taste=k=>{if(k.key==='Escape'){k.preventDefault();k.stopImmediatePropagation();fertig||$e('.pk-melde:not([hidden])')?zu():vor()}};
  e.addEventListener('click',k=>{if(!k.target.closest('button'))vor()});addEventListener('resize',dreh);addEventListener('keydown',taste,true);e.zu=zu;
  if(!ruhig()&&await lade3d()&&e.isConnected)try{flug=PackTasche.flug(e,look(z.pack)[0])}catch(x){console.warn('Tasche',x);flug=null}
  if(flug){let t0=0,k=0;const b=t=>{if(!flug||!e.isConnected)return;t0=t0||t;try{if(!start){flug.ankommen(t-t0);if(zeige&&t-t0>=PackTasche.BEREIT){start=t-PackTasche.BEREIT;({ENDE:ende,takt}=flug.stuecke([...liste.children],erg.stuecke.map(s=>s.rarity)));liste.style.visibility='';fuss.hidden=false;skip.textContent='Tippen zum Überspringen'}}
      if(start){const m=Math.min(ende,t-start);flug.male(m);while(k<takt.length&&m>=takt[k]){if(t-start<ende)sfx('hit');k++}if(m>=ende)return schluss()}}catch(x){console.warn('Tasche',x);flach();if(erg)schluss();return}requestAnimationFrame(b)};requestAnimationFrame(b)}
  const melde=(t,s,l)=>{e.classList.add('halt');skip.hidden=true;const m=$e('.pk-melde');m.hidden=false;m.innerHTML=`<b>${t}</b><p>${s}</p>${l}`;m.querySelector('button').focus({preventScroll:true})};
  const hol=async()=>{e.classList.remove('halt');skip.hidden=false;$e('.pk-melde').hidden=true;let r;
    try{r=await frag('pack_oeffnen',{p_pack:z.pack,p_key:z.key,p_frei:z.frei})}
    catch(x){const m=CL.msg(x);if(x?.code&&CL.fehlerArt(x)==='nein'){merkOffen(null);D.listeAlt=true;return melde(esc(m)+'.','Es wurde nichts abgezogen.','<button class="btn-acc" data-act="pkZu">Zurück</button>')}
      return melde('Gerade keine Verbindung','Dein Pack geht nicht verloren. Es wird nur einmal bezahlt, auch wenn du es nochmal versuchst.','<button class="btn-acc" data-act="pkHol">Nochmal versuchen</button><button data-act="pkZu">Später</button>')}
    // Das Seltenste kommt zuletzt
    erg={...r,stuecke:[...r.stuecke||[]].sort((a,b)=>a.rarity-b.rarity)};p.coins=+r.coins||0;if(CL.me)CL.me.coins=p.coins;for(const s of erg.stuecke)if(item(s.item)&&!p.own.includes(s.item))p.own.push(s.item);
    if(z.frei&&!r.dup&&D.bel?.geschenke?.[z.pack])D.bel.geschenke[z.pack]--;saveP();merken();drawTop();D.gleich=CL.sync([D.u]).catch(()=>{});
    liste.style.setProperty('--n',erg.stuecke.length);liste.innerHTML=erg.stuecke.map(s=>stueckHtml(s,p)).join('');if(!erg.stuecke.some(s=>s.item))fuss.lastElementChild.hidden=true;
    if(flug)liste.style.visibility='hidden';else schluss();zeige=true};
  e.hol=hol;await hol()}

/* ---------- 5. Tagesmünzen auf der Startseite ---------- */
function tagHtml(){const t=D.bel?.tag;if(!ich()||D.kennt!==true||!t?.reihe?.length)return'';const jetzt=D.belTag===heute(),L=t.reihe,k=L.findIndex(x=>x.nr===t.nr),h=L[k]||L[0],da=jetzt&&t.abgeholt,n=L[(k+1)%L.length],g=geschenke();
  const wort=x=>x.muenzen?mz(x.muenzen,'Münze','Münzen'):'ein Pack';
  return`<section class="tg${da?' da':''}" id="tagM" aria-label="Tagesmünzen"><div class="tg-kopf"><div><h2>Tagesmünzen</h2><p>${!jetzt?'Kommt, sobald du verbunden bist.':da?g?`${g>1?`${g} Packs warten`:'Ein Pack wartet'} auf dich.`:`Beim nächsten Besuch gibt es ${wort(n)}.`:'Einmal am Tag. Auslassen kostet dich nichts.'}</p></div>${!jetzt?'':da?g?'<button class="tg-hol" data-act="pkHin">Zum Pack</button>':`<span class="tg-ok">${ICK}Abgeholt</span>`:`<button class="tg-hol" data-act="tagHol">${h.muenzen?`${COIN}${h.muenzen} abholen`:'Pack abholen'}</button>`}</div>
  <ol style="--n:${L.length}">${L.map((x,i)=>{const z=!jetzt?'':i<k||da&&i===k?'weg':i===k?'heute':'';return`<li class="${z}"${jetzt&&i===k?' aria-current="step"':''}><span>${z==='weg'?ICK:x.muenzen||`<img src="avatar/packs/${look(x.pack)[0]}.webp?2" alt="">`}</span><small>${x.muenzen?`<i>Tag </i>${x.nr}`:'Pack'}</small></li>`}).join('')}</ol></section>`}
function neuTag(){if(view!=='home')return;const h=tagHtml(),e=$('tagM');if(e)h?e.outerHTML=h:e.remove();else if(h){const o=document.querySelector('.hub>.hub-start,.hub>.hub-lead');o?.insertAdjacentHTML('afterend',h)}}
async function nachHome(){if(view!=='home'||!window.CL?.ready||!ich()||D.auf)return;kon();if(!D.belAlt&&D.belTag===heute())return;if(await holBel())neuTag()}
const _h=vHome;
vHome=function(){const h=_h.apply(this,arguments);if(!AN)return h;kon();setTimeout(nachHome,0);const t=tagHtml();if(!t)return h;
  const i=h.indexOf('class="hub-lead'),s=h.indexOf('<section class="hub-start"');if(i<0)return h;const e=s>=0&&s<i?h.indexOf('</section>',i)+10:h.indexOf('</button>',i)+9;return e<10?h:h.slice(0,e)+t+h.slice(e)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)nachHome()});

/* ---------- 6. Stufen im Profil ---------- */
const IK={krone:'M4 18h16M4 18L3 8l5 4 4-7 4 7 5-4-1 10',jubel:'M12 13v8M12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 13L6 6M12 13l6-7M9 21h6',umhang:'M8 4h8l4 16c-5 2-11 2-16 0ZM8 4c1 3 7 3 8 0',band:'M4 9c0-3 16-3 16 0v6c0 3-16 3-16 0ZM4 9c0 3 16 3 16 0M12 11v6',hand:'M7 21v-7L5 9.500c0-2 2-2 2.500-.5L9 12V4.500c0-1.600 2-1.600 2 0V10M11 4c0-1.600 2.200-1.600 2.200 0v6M13.200 5c0-1.600 2.200-1.600 2.200 0v6M15.400 7.500c0-1.500 2.100-1.500 2.100 0V15c0 3-1.500 4-1.500 6',flight:'M12 21V9M12 9L6 13V6l6-3 6 3v7Z',rahmen:'M4 4h16v16H4ZM8 8h8v8H8Z',kranz:'M9 20C4 18 3 11 6 5M15 20c5-2 6-9 3-15M4 10l3 1M4 14l3.500 0M6 18l3-1.500M20 10l-3 1M20 14l-3.500 0M18 18l-3-1.500',board:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 3v5M12 16v5M3 12h5M16 12h5',schuh:'M3 17V8l5 1 3 4 8 2c2 .5 2 2 2 3ZM3 17v2h18v-1M11 11l-2 1',titel:'M4 7h16v10H4ZM8 12h8',schaerpe:'M6 4l12 14M9 3l11 13M18 18l-1 4M20 16l2 4',pokal:'M7 4h10v5c0 4-2 6-5 6s-5-2-5-6ZM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v4M8 20h8',trikot:'M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3c-1 3-7 3-8 0Z'};
const ART=[[/umhang/i,'umhang'],[/kron/i,'krone'],[/kranz|lorbeer/i,'kranz'],[/jubel/i,'jubel'],[/armband/i,'band'],[/handschuh/i,'hand'],[/flight/i,'flight'],[/rahmen/i,'rahmen'],[/board/i,'board'],[/schuh/i,'schuh'],[/titel/i,'titel'],[/schärpe/i,'schaerpe'],[/trikot/i,'trikot']];
const ik=n=>`<i class="er-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[ART.find(a=>a[0].test(n))?.[1]||'pokal']}"/></svg></i>`,stBild=(s,k='')=>item(s.item)&&item(s.item).t!=='title'?stueck(s.item,k):ik(item(s.item)?.t==='title'?'Titel':s.stueck);
// „noch 3 bis zur Silberkrone“. Bei Namen, die sich so nicht beugen lassen, steht der Name hinten
const bis=(n,s)=>/^\S*(krone|schärpe)(\s|$)/i.test(s)?`noch ${F(n)} bis zur ${s}`:/^\S*(kranz|band|handschuh|flight|rahmen|board|titel|pokal|trikot|umhang|regen|flügel|typ|sieger)( \d+)?$/i.test(s)?`noch ${F(n)} bis zum ${s}`:`noch ${F(n)}, dann: ${s}`;
const gross=t=>t[0].toUpperCase()+t.slice(1);
function stufenHtml(){const S=D.bel?.stufen;if(!ich()||D.kennt!==true||!S?.length)return'';const R=S.filter(r=>!r.hoehepunkt&&r.stufen?.length),H=S.filter(r=>r.hoehepunkt&&r.stufen?.length);
  return`<section class="er" aria-label="Deine Stufen"><div class="er-kopf"><h2>Deine Stufen</h2><p>Es zählen Würfe, die die Kamera gesehen hat.</p></div>${R.map(r=>{const k=r.stufe,L=r.stufen,n=r.naechste,da=L[k-1],von=da?.zahl||0,an=n?(r.stand-von)/(n.zahl-von):1,z=n&&L.find(s=>s.stufe===n.stufe);
    return`<article class="er-reihe"><div class="er-oben">${stBild(da||L[0],'gross')}<div><h3>${esc(r.name)}<b>${F(r.stand)}</b></h3><p>${da?`Stufe ${k} von ${L.length}: ${esc(da.stueck)}`:`Noch keine Stufe von ${L.length}`}</p><p class="er-noch">${z?esc(gross(bis(n.fehlt,z.stueck))):'Alles geschafft'}</p></div></div>
    <ol style="--n:${L.length}">${L.map((s,i)=>`<li class="${i<k?'da':i===k?'dran':''}" style="--f:${i<k?1:i===k?Math.max(0,an).toFixed(3):0}">${stBild(s)}${i<k?`<u>${ICK}</u>`:''}<b>${F(s.zahl)}</b></li>`).join('')}</ol></article>`}).join('')}
  ${H.length?`<div class="er-kopf"><h2>Höhepunkte</h2><p>Einmal geschafft, für immer deins.</p></div><ul class="er-einmal">${H.map(r=>`<li class="${r.stufe?'da':''}">${stBild(r.stufen[0])}<span><b>${esc(r.name)}</b><small>${esc(r.stufen[0].stueck)}</small></span>${r.stufe?`<em>${ICK}Geschafft</em>`:''}</li>`).join('')}</ul>`:''}</section>`}
const _p=vProfile;
vProfile=function(){const h=_p.apply(this,arguments);if(!AN||profTab!=='ach')return h;kon();setTimeout(async()=>{if(view==='profile'&&profTab==='ach'&&ich()&&window.CL?.ready&&(D.belAlt||D.belTag!==heute())&&await holBel()&&view==='profile'&&profTab==='ach'){const y=scrollY;go('profile');scrollTo(0,y)}},0);
  const t=stufenHtml(),i=h.lastIndexOf('data-act="proftab"'),e=i<0?-1:h.indexOf('</div>',i);return!t||e<0?h:h.slice(0,e+6)+t+h.slice(e+6)};

/* ---------- 7. Balken im Spiel ---------- */
// Gleiche Regeln wie _leistung_werte beim Server: nur X01, nur mit der Kamera gezählte Pfeile. Schnitt und Siege prüft allein der Server, sie werden hier nie versprochen
function werte(g,i){const ds=g.log.filter(d=>d.p===i),A=[];let k=0;for(const v of g.visits.filter(v=>v.p===i)){const n=v.u??v.n??3;A.push({v,d:ds.slice(k,k+n)});k+=n}
  const ss=[],dd=[],cc=[],aus=[];let grenz=0;
  A.forEach(({v,d},x)=>{const o=[];aus.push(o);let s=d.reduce((a,q)=>a+(q.n>0&&q.n<=20||q.n===25?q.n*Math.min(q.n===25?2:3,Math.max(0,q.m)):0),0);const nd=d.length,nc=d.filter(q=>q.src==='cam').length;if(v.bust||g.o.in===2&&!v.sum)s=0;ss.push(s);dd.push(nd);cc.push(nc);
    if(!s||s>180||nd>3)return;const cam=nc>=Math.max(1,nd-1);if(cam)o.push(['aufnahme',s]);if((v.co||0)!==s||d.at(-1)?.m!==2||s>170)return;if(cam)o.push(['finish',s]);
    if(g.o.start===501){let su=0,w=0,c=0,j=x;while(j>=grenz&&su<501){su+=ss[j];w+=dd[j];c+=cc[j];j--}if(su===501&&w>=9&&(w-c)*9<=w)o.push(['leg',w])}grenz=x+1});return aus}
const passt=(r,[m,w])=>r.metrik===m&&(m==='leg'?w<=r.grenze:w>=r.grenze);
async function holGrenzen(){if(D.grenze||!ich()||D.kennt!==true)return;try{const{data}=await CL.sb.from('leistungs_reihen').select('id,metrik,grenze');if(data?.length)D.grenze=data.map(r=>({...r,grenze:+r.grenze}))}catch{}}
// Was diese Aufnahme bringt, sobald das Spiel beim Server ist. null: nichts, oder der Stand ist nicht sicher
function gewinn(g){const v=g.visits.at(-1),p=v&&g.ps[v.p],m=ich();if(!m||g.mode!=='x01'||p?.kind!=='p'||p.pid!==m.id||!D.grenze||D.belAlt||!D.bel?.stufen||CL.queue.some(j=>j.konto===D.u))return null;
  const W=werte(g,v.p),neu=W.at(-1)||[],alle=W.flat(),L=[];
  for(const r of D.bel.stufen){const q=D.grenze.find(x=>x.id===r.reihe);if(!q||!neu.some(w=>passt(q,w)))continue;const st=r.stand+alle.filter(w=>passt(q,w)).length,vor=st-neu.filter(w=>passt(q,w)).length,da=r.stufen.filter(s=>s.zahl>vor&&s.zahl<=st).at(-1),n=r.stufen.find(s=>s.zahl>st);
    if(da)L.push({r,s:da,da:true,rang:r.hoehepunkt?2e6-(q.metrik==='leg'?q.grenze:-q.grenze):1e6+da.stufe});else if(n&&n.zahl-st<=10)L.push({r,s:n,fehlt:n.zahl-st,rang:100-(n.zahl-st)})}
  return L.sort((a,b)=>b.rang-a.rang)[0]||null}
let bal=null,balU=0;
const balWeg=()=>{clearInterval(balU);balU=0;bal?.remove();bal=null};
const VOR='#cheer,#nah,#legBild,#abflug,.flash,#tonStreif,#camAlarm,#fixSheet,#lvKarte,#siegFrage,#nachtrag';
const stoert=()=>view!=='game'||!$('modal').hidden||sel!==null||!!Leer.el||!!window.Nah?.laeuft?.()||!!document.querySelector(VOR);
// Nur wo wirklich Platz ist: nie über Punkten, Pfeilen, Scheibe oder Knöpfen
function platz(e){const l=e.offsetLeft,o=e.offsetTop,R={left:l,top:o,right:l+e.offsetWidth,bottom:o+e.offsetHeight},tr=x=>{const r=x.getBoundingClientRect();return r.width&&r.height&&r.left<R.right&&r.right>R.left&&r.top<R.bottom&&r.bottom>R.top};
  return R.left>=0&&R.top>=0&&R.bottom<=innerHeight&&R.right<=innerWidth+1&&![...document.querySelectorAll('#play .pbar,#scores,#extra,#turn,#letzte,#hint,#board,#pad,#play .ctl,#neu,#camPill,#play button,#play canvas,#play video')].some(tr)}
// Erst der feste Platz, sonst hochkant neben die Scheibe (iPad hochkant). Passt beides nicht, bleibt der Balken weg
function setz(e){if(platz(e))return true;const b=$('board')?.getBoundingClientRect(),w=b?Math.min(210,b.left-28):0;if(w<150)return false;e.classList.add('seite');e.style.cssText=`left:16px;right:auto;width:${w}px;top:${b.top}px`;return platz(e)}
function balken(b,g){const n=g.visits.length;if(balU)balWeg();const t0=Date.now();let zeig=0;
  balU=setInterval(()=>{const jetzt=Date.now();if(G!==g||g.visits.length!==n||g.turn.length||view!=='game'||g.over!==null||jetzt-t0>12e3&&!bal)return balWeg();
    if(bal){if(stoert()||jetzt-zeig>5200||!platz(bal))balWeg();return}
    if(stoert()||jetzt-t0<350)return;
    const e=document.createElement('div');e.className='er-balken';e.setAttribute('role','status');e.innerHTML=`${stBild(b.s)}<span><b>${esc(b.da?b.s.stueck:b.r.name)}</b><small>${b.da?`<i>${b.r.hoehepunkt||b.s.zahl===1?`Dein Lohn für: ${esc(b.r.name)}`:`${esc(b.r.name)}, ${F(b.s.zahl)} geschafft`}. </i>Kommt nach dem Spiel`:esc(gross(bis(b.fehlt,b.s.stueck)))}</small></span>`;
    document.body.append(e);if(!setz(e)){e.remove();return balWeg()}bal=e;zeig=jetzt},120)}
const _n=next,_t=throwDart,_u=undo;
next=function(){const g=G,n=g?.visits.length;balWeg();const r=_n.apply(this,arguments);try{if(AN&&g&&G===g&&g.over===null&&g.visits.length>n){const b=gewinn(g);if(b)balken(b,g)}}catch(e){console.warn('Balken',e)}return r};
throwDart=function(){balWeg();return _t.apply(this,arguments)};
undo=function(){balWeg();return _u.apply(this,arguments)};
const _st=startGame;startGame=function(){setTimeout(holGrenzen,0);if(D.belAlt)setTimeout(()=>{if(!Cam?.on)holBel()},0);return _st.apply(this,arguments)};

/* ---------- 8. Fortschritt am Spielende ---------- */
const _r=recordGame;
recordGame=function(g){const r=_r.apply(this,arguments);if(AN&&g?.cid){kon();if(!(g.cid in D.vor))D.vor[g.cid]=D.belAlt?null:D.bel?.stufen||null;D.belAlt=true}return r};
function fortHtml(cid){const res=window.CL?.res?.[cid]?.players,z=D.fort[cid]||[];if(!Array.isArray(res))return'';const m=ich();
  const neu=res.flatMap(q=>{const p=P.find(x=>x.cloud===q.player);return p?(q.verdient||[]).filter(v=>item(v.item)).map(v=>{const i=item(v.item),k=m===p;return`<li class="da">${stueck(i.id)}<span><b>${esc(i.n)}</b><small>${k?'Neu und schon deins':`Neu für ${esc(p.name)}`}</small></span>${k?knopf(i,p):''}</li>`}):[]}),
    ge=m&&(res.find(q=>q.player===m.cloud)?.packs||[]).length;
  if(!neu.length&&!z.length&&!ge)return'';
  return`<h3>Deine Stufen</h3><ul class="er-einmal">${neu.join('')}${ge?`<li class="da"><img class="pk-st" src="avatar/packs/gruss.webp?2" alt=""><span><b>${ge>1?`${ge} Packs geschenkt`:'Ein Pack geschenkt'}</b><small>Wartet im Shop</small></span><button data-act="pkHin">Zum Pack</button></li>`:''}${z.map(x=>`<li>${stBild(x.s)}<span><b>${esc(x.n)}</b><small>${esc(gross(bis(x.fehlt,x.s.stueck)))}</small></span><strong>${F(x.stand)}</strong></li>`).join('')}</ul>`}
async function nachSumme(){const cid=G?.cid,res=window.CL?.res?.[cid]?.players,m=ich();if(view!=='summary'||!m||!Array.isArray(res)||!res.some(q=>q.player===m.cloud)||D.fort[cid]||D.kennt===false)return;
  D.fort[cid]=[];D.belAlt=true;belPause=0;if(!await holBel()){delete D.fort[cid];return}const vor=D.vor[cid];
  if(vor)D.fort[cid]=D.bel.stufen.flatMap(r=>{const a=vor.find(x=>x.reihe===r.reihe),n=r.naechste;return a&&!r.hoehepunkt&&n&&r.stand>a.stand?[{n:r.name,stand:r.stand,fehlt:n.fehlt,s:r.stufen.find(s=>s.stufe===n.stufe)}]:[]}).slice(0,4);
  if((res.find(q=>q.player===m.cloud)?.packs||[]).length)D.listeAlt=true;neuSumme(cid)}
const neuSumme=cid=>{const e=$('erFort');if(e&&G?.cid===cid&&view==='summary'){const h=fortHtml(cid);e.innerHTML=h;e.hidden=!h}};
const _v=vSummary;
vSummary=function(){const h=_v.apply(this,arguments);if(!AN||!G?.cid||!h.includes('class="wrap'))return h;kon();setTimeout(nachSumme,0);const t=fortHtml(G.cid);let i=h.indexOf('class="sp-los');i=i<0?h.lastIndexOf('</div>'):h.lastIndexOf('<',i);return h.slice(0,i)+`<section class="card er er-fort" id="erFort"${t?'':' hidden'}>${t}</section>`+h.slice(i)};

/* ---------- Knöpfe ---------- */
for(const k of['shopcat','kitzu','kollzu']){const a=ACT[k];if(a)ACT[k]=function(){D.teil=WEG[0][0];return a.apply(this,arguments)}}
const _tab=ACT.tab;ACT.tab=function(el){if(el?.dataset.v==='shop')D.teil=WEG[0][0];return _tab.apply(this,arguments)};
Object.assign(ACT,{
  pkTeil:el=>{D.teil=el.dataset.v;go('shop');document.querySelector('.pk-weg [aria-pressed=true]')?.focus({preventScroll:true})},
  pkHin:()=>{D.teil='packs';go('shop');scrollTo(0,0)},
  pkNeu:()=>{D.listeWeg=false;D.listeAlt=true;neuShop()},
  pkBlatt:el=>{const h=blattHtml(el.dataset.k);if(!h)return;if(!ruhig())lade3d();openModal(h)},
  pkWahl:el=>{const d=document.querySelector('#modal [role=dialog]'),y=d?.scrollTop||0;D.wahl[el.dataset.k]=el.dataset.id;openModal(blattHtml(el.dataset.k));const n=document.querySelector('#modal [role=dialog]');if(n){n.scrollTop=y;n.querySelector('.pk-wahl [aria-pressed=true]')?.focus({preventScroll:true})}},
  pkKauf:el=>{const p=packVon(el.dataset.id);if(p)oeffne({id:p.id,name:p.name})},
  pkGabe:el=>{const p=packVon(el.dataset.id);if(p)oeffne({id:p.id,name:p.name,frei:true})},
  pkWeiter:()=>{const z=offen();if(z)oeffne(z)},
  pkHol:el=>el.closest('.pk-auf')?.hol(),pkZu:el=>el.closest('.pk-auf')?.zu(),
  pkAn:async el=>{const i=item(el.dataset.id);if(!i||!ich())return;el.disabled=true;el.textContent='Angelegt';await D.gleich;const y=scrollY,wo=view;if(!me().own.includes(i.id))return;await ACT.equip(el);if(view===wo)scrollTo(0,y);for(const b of document.querySelectorAll('[data-act=pkAn]')){const j=item(b.dataset.id),ja=an(j,me());b.disabled=ja;b.className=ja?'an':'';b.textContent=ja?'Angelegt':'Anlegen'}},
  tagHol:async el=>{const p=ich();if(!p)return;el.disabled=true;
    try{const r=await frag('tag_abholen');p.coins=+r.coins||0;CL.me.coins=p.coins;saveP();D.bel.tag={...D.bel.tag,nr:r.nr,abgeholt:true};if(r.pack&&!r.schon){const g=D.bel.geschenke=D.bel.geschenke||{};g[r.pack]=(+g[r.pack]||0)+1;D.listeAlt=true}merken();neuTag();drawTop();sfx('hit');if(r.muenzen&&!r.schon)toast(`<b>${mz(r.muenzen,'Münze','Münzen')}</b> für dich.`)}
    catch(e){el.disabled=false;toast(D.kennt===false?'Das geht gerade nicht.':e?.code&&CL.fehlerArt(e)==='nein'?esc(CL.msg(e)):'Gerade keine Verbindung. Deine Münzen warten auf dich.')}}
});
window.Packs={D,werte,gewinn,bis,oeffne,offen,FORM};
if(AN&&typeof view!=='undefined'&&view==='home')nachHome();
})();
