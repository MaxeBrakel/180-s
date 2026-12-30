/* 180's Freunde: hinzufügen, annehmen, vergleichen, Rangliste. Der Server gibt nur fertige Summen heraus, und nur wenn beide zugestimmt haben
   (supabase/migrations/20261230112738_freunde.sql). Kennt der Server die Funktionen noch nicht, zeigt die App davon nichts.
   D: Antwort des Servers {ich, freunde, ein (wartet auf mich), aus (von mir verschickt), block}, nur im Speicher. Werte je Zeitraum (m alles, t letzte 30 Tage):
   x X01-Spiele, p Punkte, d Pfeile, da und dh Doppel versucht und getroffen, v 180er, h höchstes Finish, s Spiele gegen Menschen, g gewonnen. bil: [ich, er] im direkten Vergleich.
   Auf dem Gerät gemerkt werden nur die Namen der Freunde, damit js/bilanz.js auch ohne Netz weiß, bei wem die Zahl vom Server gilt. */
(function(){
let D=null,DU=null,sort='avg',zeit='m',wer=null,laeuft=null,zuletzt=0,netz=true;   // DU: Konto, zu dem D gehört
const konto=()=>window.CL?.me&&CL.user?.id||null,frei=()=>!['game','camera','kitraining','einwerfen','bull'].includes(view);   // Im Spiel gehört die Rechenzeit der Erkennung
/* ---------- Server ---------- */
async function rpc(f,a){const sb=window.__sb;if(!sb)throw Object.assign(new Error('Keine Verbindung zum Server.'),{netz:true});let t;
  const r=await Promise.race([sb.rpc(f,a||{}),new Promise(n=>{t=setTimeout(()=>n({error:{message:'fetch'}}),15e3)})]).finally(()=>clearTimeout(t)),e=r?.error;
  if(e){const fehlt=e.code==='PGRST202'||r.status===404,weg=/fetch|network|load failed/i.test(e.message||'');throw Object.assign(new Error(weg?'Keine Verbindung zum Server.':'Das geht gerade nicht. Versuch es später nochmal.'),{fehlt,netz:weg})}
  if(!r.data||r.data.error)throw new Error(String(r.data?.error||'Das geht gerade nicht. Versuch es später nochmal.'));return r.data}
/* Nichts vom Server blind übernehmen */
const zahl=v=>Number.isFinite(+v)&&+v>0?+v:0,liste=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[],werte=w=>{const o={};for(const k of['x','p','d','da','dh','v','h','s','g'])o[k]=zahl(w?.[k]);return o};
const kopf=f=>{const eq={shirt:'sh_black'};for(const k of['shirt','pants','shoes','head','acc'])if(typeof f.eq?.[k]==='string'&&item(f.eq[k])?.t===k)eq[k]=f.eq[k];
  return{id:String(f.id??'').replace(/[^\w-]/g,'').slice(0,40),name:String(f.name??'').slice(0,16)||'Spieler',av:cleanAv(f.av)||{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},eq}};
const rein=d=>({ich:{m:werte(d.ich?.m),t:werte(d.ich?.t)},freunde:liste(d.freunde).map(f=>({...kopf(f),m:werte(f.m),t:werte(f.t),bil:[zahl(f.bil?.[0]),zahl(f.bil?.[1])]})),ein:liste(d.ein).map(kopf),aus:liste(d.aus).map(kopf),block:liste(d.block).map(kopf)});
async function lies(u){try{const d=rein(await rpc('freunde_liste'));if(konto()!==u)return;netz=true;D=d;DU=u;store.set('freunde',{u,l:d.freunde.map(f=>f.name)});const a=alt();if(a)store.set('frAlt',{u,a:Object.fromEntries(Object.entries(a).filter(([n])=>d.freunde.some(f=>klein(f.name)===n)))})}
  catch(e){if(konto()!==u)return;netz=!e.netz;if(e.fehlt){D=null;store.set('freunde',null)}else console.warn('Freunde',e.message)}
  if(konto()===u){zeigen();punkt()}}
function holen(gleich){const u=konto();if(DU&&DU!==u){D=null;DU=null;wer=null;laeuft=null;zuletzt=0}
  if(!u||!frei()||!gleich&&Date.now()-zuletzt<6e4)return laeuft||Promise.resolve();if(laeuft&&!gleich)return laeuft;
  zuletzt=Date.now();const vor=gleich&&laeuft||Promise.resolve(),l=laeuft=vor.then(()=>lies(u)).finally(()=>{if(laeuft===l)laeuft=null});return l}
// Neu zeichnen, ohne dass Platz, Auswahl oder eine halb getippte Eingabe verloren gehen
let bild='';
function zeigen(){if(view==='summary')return window.Bilanz?.auffrischen?.();if(!['home','profile','freunde','freund'].includes(view)||document.activeElement?.matches('#app input,#app textarea'))return;
  const n=JSON.stringify([D,netz,konto()]);if(n===bild)return;if(view==='home'&&!D?.ein.length&&!document.querySelector('.fr-karte')){bild=n;return}neuMalen()}
function neuMalen(){bild=JSON.stringify([D,netz,konto()]);const y=scrollY,s=document.querySelector('.fr-sort')?.scrollLeft||0,a=document.activeElement?.closest?.('#app [data-act]'),q=a&&`#app [data-act="${a.dataset.act}"]${a.dataset.v?`[data-v="${a.dataset.v}"]`:''}${a.dataset.id?`[data-id="${a.dataset.id}"]`:''}`;
  go(view);scrollTo(0,y);const t=document.querySelector('.fr-sort');if(t)t.scrollLeft=s;if(q)document.querySelector(q)?.focus({preventScroll:true})}
/* ---------- Ansichten ---------- */
const MINX=5,MIND=20,MINS=5,wenig='noch zu wenig Spiele';
const WERT={avg:{n:'Schnitt',f:w=>w.x>=MINX&&w.d?w.p/w.d*3:null,z:v=>dec(v)},dq:{n:'Doppelquote',f:w=>w.da>=MIND?w.dh/w.da*100:null,z:v=>Math.round(v)+'\u00a0%'},v:{n:'180er',f:w=>w.x?w.v:null,z:v=>v},
  h:{n:'Finish',l:'Höchstes Finish',f:w=>w.h||null,z:v=>v},g:{n:'Siege',f:w=>w.s?w.g:null,z:v=>v},q:{n:'Siegquote',f:w=>w.s>=MINS?w.g/w.s*100:null,z:v=>Math.round(v)+'\u00a0%'}};
const fig=f=>avatarSvg(f.av,f.eq),ich=()=>({...D.ich,id:'ich',name:me().name,av:me().av,eq:me().eq});
const SIEHT='Name, Figur, Schnitt, Doppelquote, 180er, höchstes Finish, Spiele und Siege';
const seg=()=>`<div class="fr-zeit" role="group" aria-label="Zeitraum">${[['m','Gesamt'],['t','30 Tage']].map(([k,n])=>`<button data-act="frZeit" data-v="${k}" aria-pressed="${zeit===k}">${n}</button>`).join('')}</div>`;
const anfrage=f=>`<section class="fr-an"><i>${fig(f)}</i><div><b>${esc(f.name)}</b><span>möchte dein Freund sein.</span></div><p>Nimmst du an, seht ihr voneinander: ${SIEHT}. Sonst nichts.</p>
  <div class="fr-kn"><button data-act="${f.id==='link'?'frLinkNein':'frNein'}" data-id="${esc(f.id)}">Ablehnen</button><button class="btn-acc" data-act="${f.id==='link'?'frLinkJa':'frJa'}" data-id="${esc(f.id)}">Annehmen</button></div>${f.id==='link'?'':`<button class="fr-still" data-act="frBlockAn" data-id="${esc(f.id)}">Blockieren</button>`}</section>`;
function rang(an){const W=WERT[sort],L=[ich(),...D.freunde].map(f=>({f,v:W.f(f[zeit])})).sort((a,b)=>(b.v??-1)-(a.v??-1)||a.f.name.localeCompare(b.f.name));let pl=0,alt=null;
  return`<section class="fr-rang"><div class="fr-kopf"><h2>Rangliste</h2>${seg()}</div><div class="fr-sort" role="group" aria-label="Sortieren nach">${Object.entries(WERT).map(([k,w])=>`<button data-act="frSort" data-v="${k}" aria-pressed="${sort===k}">${w.n}</button>`).join('')}</div>
  <ol>${L.map(({f,v},i)=>{if(v!=null&&v!==alt){pl=i+1;alt=v}const du=f.id==='ich',t=`<em>${v==null?'–':pl}</em><i>${fig(f)}</i><b>${du?'Du':esc(f.name)}</b>${v==null?`<small>${wenig}</small>`:`<strong>${W.z(v)}</strong>`}`;
    return`<li class="${du?'du':''}${v!=null&&pl===1?' eins':''}${an===f.id?' an':''}">${du?`<div>${t}<s></s></div>`:`<button data-act="frWer" data-id="${esc(f.id)}">${t}${ICON('chevron-right',20)}</button>`}</li>`}).join('')}</ol></section>`}
// Ältere Spiele auf diesem Gerät unter demselben Namen: Ob es dieser Freund war, weiß nur der Spieler. Einmal gefragt, jederzeit änderbar. 180.frAlt: {u Konto, a {name: {j Ja, t wann}}}, nur auf diesem Gerät
const klein=n=>String(n||'').trim().toLowerCase(),alt=()=>{const o=store.get('frAlt',null);return o&&o.u===konto()&&o.a&&typeof o.a==='object'?o.a:null},antwort=n=>alt()?.[klein(n)]||null;
const spaeter=f=>{const{da,offen}=window.Bilanz?.vorher(me(),f.name)||{},w=antwort(f.name),id=esc(f.id),t=da?`Vorher auf diesem Gerät: ${da.w} zu ${da.l}`:offen&&w?'Ältere Spiele auf diesem Gerät zählen nicht.':'';
  return(t?`<p class="soft fr-mit">${t}${offen&&w?` <button class="fr-still" data-act="frAlt" data-id="${id}">Ändern</button>`:''}</p>`:'')
    +(offen&&!w?`<button class="fr-alt" data-act="frAlt" data-id="${id}"><span><b>${mz(offen.w+offen.l,'älteres Spiel','ältere Spiele')} gefunden</b><small>Gegen ${esc(f.name)} oder jemand anderen?</small></span>${ICON('chevron-right',20)}</button>`:'')};
const duell=(f,w,l)=>`<div class="fr-duell"><i>${fig(ich())}</i><div class="fr-bil"><strong aria-label="${w} zu ${l}" style="--n:${`${w}${l}`.length}">${w}<u>:</u>${l}</strong></div><i>${fig(f)}</i><div class="fr-namen"><b>Du</b><b>${esc(f.name)}</b></div></div>`;
function vergleich(f){const a=ich()[zeit],b=f[zeit],[w,l]=f.bil||[0,0];
  // Ohne Wert steht ein Strich, der Balken zeigt dann nur die Seite, die einen hat
  const zeile=(n,x,y,z)=>{const s=(x||0)+(y||0),p=s?Math.max(8,Math.min(92,x/s*100)):50,t=(v,vorn)=>v==null?'<b role="img" aria-label="noch zu wenig Spiele">–</b>':`<b class="${vorn?'vorn':''}">${z(v)}</b>`,beide=x!=null&&y!=null;
    return`<div class="fr-z">${t(x,beide&&x>y)}<span>${n}</span>${t(y,beide&&y>x)}<i class="${beide?s?'':'leer':x?'links':y?'rechts':'leer'}" style="--p:${p}%"></i></div>`};
  const st=w+l?w===l?'Ihr steht gleichauf':w>l?'Du führst':`${esc(f.name)} führt`:'Noch kein Spiel gegeneinander';
  const W=['avg','dq','v','h'].map(k=>[WERT[k].l||WERT[k].n,WERT[k].f(a),WERT[k].f(b),WERT[k].z]),fehlt=W.some(z=>z[1]==null||z[2]==null);
  return`<section class="fr-vs">${duell(f,w,l)}
    <p class="soft fr-mit"><b>${st}</b>Zählt Spiele, bei denen ihr beide angemeldet wart.</p>${seg()}
    ${W.map(z=>zeile(...z)).join('')}${zeile('Spiele',a.s,b.s,v=>v)}${zeile('Siege',a.g,b.g,v=>v)}
    ${fehlt?`<p class="soft fr-mit">Den Schnitt gibt es ab fünf X01-Spielen, die Doppelquote ab ${MIND} Versuchen.</p>`:''}${spaeter(f)}<button class="btn-acc fr-los" data-act="frSpiel" data-id="${esc(f.id)}">Online herausfordern</button>
    <p class="soft">Spiele und Siege zählen nur gegen Menschen, Training nie. Alle Zahlen gehen bis gestern, nur eure Bilanz ist sofort da.</p>
    <div class="fr-ende"><button class="fr-still" data-act="frEnde" data-id="${esc(f.id)}">Freundschaft beenden</button><button class="fr-still" data-act="frBlock" data-id="${esc(f.id)}">Blockieren</button></div></section>`}
const kopfzeile=(t,z,plus)=>`<header class="fr-titel">${z?`<button class="fr-zur" data-act="${z}" aria-label="Zurück">${ICON('chevron-left',24)}</button>`:''}<h1>${t}</h1>${plus?'<button class="fr-plus btn-acc" data-act="frNeu">Hinzufügen</button>':''}</header>`;
const ruhig=(t,p,k)=>`<div class="wrap fr">${kopfzeile('Freunde')}<section class="fr-leer"><div class="fr-paar">${me()?`<i>${fig(me())}</i>`:''}<i class="q">?</i></div><h2>${t}</h2><p>${p}</p>${k}</section></div>`;
function html(mitVergleich){setTimeout(()=>holen(false),0);
  const draussen=window.CL?.ready&&!CL.user&&!localStorage.getItem('180.auth'),nochmal='<button class="btn-acc" data-act="frLaden">Nochmal versuchen</button>',keinNetz=()=>ruhig('Kein Netz','Deine Freunde kommen, sobald du wieder Netz hast.',nochmal);
  if(draussen)return ruhig('Melde dich an','Freunde gehören zu deinem Konto. Melde dich an, dann siehst du sie auf jedem Gerät.','<button class="btn-acc" data-act="cloud">Anmelden</button>');
  if(window.CL?.ready&&!konto())return keinNetz();
  if(!D||DU!==konto())return laeuft||!zuletzt||!konto()?`<div class="wrap fr">${kopfzeile('Freunde')}<p class="soft" role="status">Freunde werden geladen</p></div>`:netz?ruhig('Gerade nicht erreichbar','Deine Freunde lassen sich gerade nicht laden.',nochmal):keinNetz();
  const f=mitVergleich&&D.freunde.find(q=>q.id===wer),ein=[...linkDa(),...D.ein].map(anfrage).join(''),zeile=(a,act,t)=>`<div><b>${esc(a.name)}</b><button class="btn-sm" data-act="${act}" data-id="${esc(a.id)}">${t}</button></div>`;
  const aus=(D.aus.length?`<section class="fr-aus"><h3>Wartet auf Antwort</h3>${D.aus.map(a=>zeile(a,'frWeg','Zurückziehen')).join('')}<p class="soft">Kommt nichts? Prüf die Schreibweise oder schick einen Link.</p></section>`:'')
    +(D.block.length?`<section class="fr-aus"><h3>Blockiert</h3>${D.block.map(a=>zeile(a,'frFrei','Aufheben')).join('')}</section>`:'');
  const st=f&&(f.bil||[0,0]);queueMicrotask(()=>window.Paar?.zeig(f&&{a:ich(),b:f,st:st[0]+st[1]?st[0]===st[1]?'gleich':st[0]>st[1]?'ich':'er':'neu'}));   // Nach dem Einsetzen der Seite leben die beiden
  const alt=netz?'':'<p class="soft" role="status">Kein Netz. Das ist der letzte Stand.</p>';
  if(!D.freunde.length)return`<div class="wrap fr">${kopfzeile('Freunde')}${alt}${ein}<section class="fr-leer"><div class="fr-paar"><i>${fig(ich())}</i><i class="q">?</i></div><h2>Wer ist besser?</h2><p>Hol deine Freunde dazu und vergleicht euren Schnitt, eure Finishes und wer öfter gewinnt.</p><button class="btn-acc" data-act="frNeu">Freund hinzufügen</button></section>${aus}</div>`;
  return`<div class="wrap fr${f?' mit':''}"><div class="fr-li">${kopfzeile('Freunde','',true)}${alt}${ein}${rang(f?.id)}${aus}</div>${f?`<div class="fr-re">${kopfzeile('Vergleich','frAuf').replace('fr-titel','fr-titel fr-nur')}${vergleich(f)}</div>`:''}</div>`}
const neu=()=>openModal(`<h2>Freund hinzufügen</h2><form data-form="frNeu" class="fr-form"><label for="frName">Genauer Spielername</label><input id="frName" maxlength="16" autocomplete="off" autocapitalize="none" spellcheck="false" required><p id="frMsg" class="hot" role="alert"></p><button class="btn-acc">Anfrage senden</button></form><p class="soft">Der andere sieht dann deinen Namen und deine Figur.</p>
  <div class="fr-oder"><span>oder</span></div><button class="fr-link" data-act="frLink">${ICON('share',22)}<span><b>Link verschicken</b><small>Gilt 7 Tage und für eine Person</small></span></button>
  <p class="soft">Erst wenn ihr beide zustimmt, seht ihr voneinander: ${SIEHT}. Nie zu sehen sind E-Mail, Training, Coach, Münzen, Bilder, Uhrzeiten und deine Spiele gegen andere.</p>`);
const karte=()=>D?.ein.length?`<button class="fr-karte" data-act="frAuf"><i>${fig(D.ein[0])}</i><span><b>${D.ein.length>1?`${D.ein.length} Anfragen`:esc(D.ein[0].name)}</b><small>${D.ein.length>1?'warten auf dich':'möchte dein Freund sein'}</small></span><em>Ansehen</em></button>`:'';
/* ---------- Aktionen ---------- */
// Ein Knopf, eine Anfrage: Solange sie läuft, ist er zu
async function tun(el,f,a,danach){const b=el?.closest?.('button');if(b)b.disabled=true;try{const r=await rpc(f,a);await holen(true);danach?.(r)}catch(e){toast(esc(e.message),4500);if(!e.netz){closeModal();holen(true)}}finally{if(b)b.disabled=false}}
const frage=(t,p,act,id,ja)=>openModal(`<h2>${t}</h2><p class="soft fr-fr">${p}</p><div class="grid2"><button data-act="closeM">Abbrechen</button><button class="btn-acc" data-act="${act}" data-id="${esc(id)}">${ja}</button></div>`);
const merke=(el,j)=>{const f=von('freunde',el);if(f)store.set('frAlt',{u:konto(),a:{...alt(),[klein(f.name)]:{j,t:Date.now()}}});closeModal();if(view==='freund')neuMalen()};
const von=(l,el)=>D?.[l].find(f=>f.id===el.dataset.id),weg=id=>{if(view==='freund'&&wer===id){wer=null;go('freunde')}};
Object.assign(ACT,{frAuf:()=>{wer=null;go('freunde')},frWer:el=>{wer=el.dataset.id;go('freund')},frZeit:el=>{zeit=el.dataset.v;neuMalen()},frSort:el=>{sort=el.dataset.v;neuMalen()},frNeu:()=>neu(),
  frAlt:el=>{const f=von('freunde',el),o=f&&window.Bilanz?.vorher(me(),f.name).offen;if(!o)return;const n=o.w+o.l;
    openModal(`<h2>${n>1?'Waren das Spiele':'War das ein Spiel'} gegen ${esc(f.name)}?</h2>${duell(f,o.w,o.l)}
      <p class="fr-fr">Auf diesem Gerät ${n>1?`liegen ${n} ältere Spiele`:'liegt ein älteres Spiel'} gegen jemanden, der auch ${esc(f.name)} heißt. ${n>1?'Das letzte war':'Es war'} am ${new Date(o.t).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}.</p>
      <div class="grid2"><button data-act="frAltNein" data-id="${esc(f.id)}">Nein</button><button class="btn-acc" data-act="frAltJa" data-id="${esc(f.id)}">Ja, gegen ${esc(f.name)}</button></div><p class="soft fr-nb">Das siehst nur du. Du kannst es später ändern.</p>`)},
  frAltJa:el=>merke(el,1),frAltNein:el=>merke(el,0),
  frLaden:async()=>{if(!konto())dispatchEvent(new Event('online'));await holen(true);if(view==='freunde')neuMalen()},
  frJa:el=>{const n=von('ein',el)?.name;tun(el,'freund_antwort',{p_id:el.dataset.id,p_art:'ja'},()=>toast(`Du und <b>${esc(n)}</b> seid jetzt Freunde.`))},
  frNein:el=>tun(el,'freund_antwort',{p_id:el.dataset.id,p_art:'nein'}),
  frWeg:el=>tun(el,'freund_zurueck',{p_id:el.dataset.id}),frFrei:el=>tun(el,'freund_frei',{p_id:el.dataset.id}),
  frEnde:el=>{const f=von('freunde',el);if(f)frage('Freundschaft beenden?',`Du und ${esc(f.name)} seht danach nichts mehr voneinander. ${esc(f.name)} bekommt keine Nachricht.`,'frEndeJa',f.id,'Beenden')},
  frBlock:el=>{const f=von('freunde',el);if(f)frage(`${esc(f.name)} blockieren?`,`Ihr seht danach nichts mehr voneinander, und ${esc(f.name)} kann dir keine Anfrage mehr schicken. ${esc(f.name)} bekommt keine Nachricht.`,'frBlockJa',f.id,'Blockieren')},
  frBlockAn:el=>{const f=von('ein',el);if(f)frage(`${esc(f.name)} blockieren?`,`${esc(f.name)} kann dir dann keine Anfrage mehr schicken und bekommt keine Nachricht.`,'frBlockAnJa',f.id,'Blockieren')},
  frEndeJa:el=>tun(el,'freund_ende',{p_id:el.dataset.id,p_block:false},()=>{closeModal();weg(el.dataset.id)}),frBlockJa:el=>tun(el,'freund_ende',{p_id:el.dataset.id,p_block:true},()=>{closeModal();weg(el.dataset.id)}),
  frBlockAnJa:el=>tun(el,'freund_antwort',{p_id:el.dataset.id,p_art:'block'},()=>closeModal()),
  // Einladen heißt: Raum öffnen und den Raum-Link verschicken. Wer schon in einem Raum sitzt, behält ihn
  frSpiel:()=>{if(Online.state().code)go('online');else Online.create();const s=Online.state();if(s.code&&s.room?.status==='lobby')ACT.onShare()},
  frLink:async el=>{el.disabled=true;try{const r=await rpc('freund_link');if($('modal').hidden)return;const l=location.origin+location.pathname+'?freund='+String(r.code).replace(/[^0-9a-f]/g,'');
      openModal(`<h2>Dein Link ist fertig</h2><p class="soft fr-fr">Wer ihn öffnet und zustimmt, ist sofort dein Freund und sieht deinen Namen und deine Figur. Der Link gilt 7 Tage und für eine Person.</p><input id="frUrl" readonly value="${esc(l)}" aria-label="Link"><div class="grid2 fr-lk"><button data-act="frKopie">Kopieren</button><button class="btn-acc" data-act="frTeilen">Verschicken</button></div>`)}
    catch(e){el.disabled=false;const m=$('frMsg');if(m)m.textContent=e.message;else toast(esc(e.message))}},
  frKopie:()=>{const i=$('frUrl');if(!i)return;const hand=()=>{i.focus();i.select();toast('Halte den Link gedrückt und kopiere ihn.')};try{navigator.clipboard.writeText(i.value).then(()=>toast('Link kopiert.'),hand)}catch{hand()}},
  frTeilen:()=>{const url=$('frUrl')?.value;if(!url)return;if(navigator.share)navigator.share({title:"180's",text:"Lass uns Freunde in 180's sein und vergleichen, wer besser Darts spielt.",url}).catch(()=>{});else ACT.frKopie()},
  frLinkJa:async el=>{const c=store.get('frLink',null)?.c;if(!c)return closeModal();el.disabled=true;try{await rpc('freund_link_ja',{p_code:c});store.set('frLink',null);closeModal();await holen(true);ACT.frAuf();toast('Ihr seid jetzt Freunde.')}
    catch(e){el.disabled=false;if(!e.netz){store.set('frLink',null);closeModal();if(view==='freunde')neuMalen()}toast(esc(e.message),5000)}},
  frLinkNein:()=>{store.set('frLink',null);closeModal();punkt();if(view==='freunde'||view==='freund')neuMalen()}});
document.addEventListener('submit',async e=>{const f=e.target;if(f.dataset?.form!=='frNeu')return;e.preventDefault();const b=f.querySelector('button'),m=$('frMsg'),n=$('frName').value.trim();if(b.disabled)return;b.disabled=true;m.textContent='';
  try{const r=await rpc('freund_frage',{p_name:n});if(f.isConnected)closeModal();toast(r.freund?`Du und <b>${esc(n)}</b> seid jetzt Freunde.`:'Anfrage ist raus.');await holen(true);if(view==='profile'||view==='home')ACT.frAuf()}
  catch(x){m.textContent=x.message}finally{b.disabled=false}});
/* ---------- Link geöffnet: ?freund=CODE. Der Code kommt sofort aus der Adresse und wartet, bis jemand angemeldet ist ---------- */
{const q=new URLSearchParams(location.search).get('freund');if(q!=null){history.replaceState(history.state,'',location.pathname);if(/^[0-9a-f]{64}$/.test(q))store.set('frLink',{c:q,t:Date.now()})}}
// Das Fenster geht nur einmal von selbst auf. Danach liegt die Anfrage still unter Freunde. l.u: das Konto, das sie schon gesehen hat, l.k: Name und Figur von dem, der einlädt
let offen=false;
const linkDa=()=>{const l=store.get('frLink',null);return l?.k&&l.u===konto()&&Date.now()-l.t<7*864e5?[{...kopf(l.k),id:'link'}]:[]};
async function pruefLink(){const l=store.get('frLink',null);if(!l||offen||l.u||window.Online?.state().code||!konto()||!frei()||view==='onboard'||view==='summary'||window.Start?.zu()||!$('modal').hidden)return;
  if(!(Date.now()-l.t<7*864e5))return store.set('frLink',null);offen=true;
  try{const f=kopf(await rpc('freund_link_zeig',{p_code:l.c}));if(!$('modal').hidden||!frei())return;store.set('frLink',{...l,u:konto(),k:{name:f.name,av:f.av,eq:f.eq}});punkt();
    openModal(`<div class="fr-gast"><i>${fig(f)}</i><h2>${esc(f.name)} möchte dein Freund sein</h2><p>Nimmst du an, seht ihr voneinander: ${SIEHT}. Sonst nichts.</p><div class="fr-kn"><button data-act="frLinkNein">Nein danke</button><button class="btn-acc" data-act="frLinkJa">Annehmen</button></div></div>`)}
  catch(e){if(!e.netz){store.set('frLink',null);toast(esc(e.message),5000)}}finally{setTimeout(()=>{offen=false},1500)}}
// Kleiner Punkt am Reiter, solange eine Anfrage auf Antwort wartet
function punkt(){const b=document.querySelector('#nav [data-v=freunde]');if(!b)return;const n=konto()?linkDa().length+(D&&DU===konto()?D.ein.length:0):0,e=b.querySelector('.nav-p');if(!n)return e?.remove();
  const h=`<i class="nav-p"><span>, ${mz(n,'Anfrage','Anfragen')}</span></i>`;if(e)e.outerHTML=h;else b.insertAdjacentHTML('beforeend',h)}
const _go=go;go=function(v){const r=_go.apply(this,arguments);punkt();if(store.get('frLink',null))setTimeout(pruefLink,350);return r};
/* ---------- Karte auf der Startseite. Im Profil steht auf schmalen Bildschirmen der Weg in den Shop, dort fehlt er in der Leiste ---------- */
const _vh=vHome;vHome=function(){const h=_vh.apply(this,arguments);setTimeout(()=>holen(false),0);return D&&DU===konto()&&me()?.self?h.replace('</header>',()=>'</header>'+karte()):h};
const _vp=vProfile;vProfile=function(){const h=_vp.apply(this,arguments);setTimeout(()=>holen(false),0);const p=me();
  return p?h.replace('</section>',()=>`</section><button class="shop-ein" data-act="tab" data-v="shop">${ICON('shop',34)}<span><b>Shop</b><small>${tsd(p.coins)} ${p.coins===1?'Münze':'Münzen'} zum Ausgeben</small></span>${ICON('chevron-right',22)}</button>`):h};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['home','profile','freunde','freund'].includes(view))holen(false)});
addEventListener('online',()=>{if(['home','profile','freunde','freund'].includes(view))holen(true)});
/* ---------- Eine Zahl: Für js/bilanz.js. null: kein Freund, dann zählt das Gerät ---------- */
let gezaehlt=null;
function bilanz(p,name){const s=store.get('freunde',null);if(!p?.self||!p.cloud||s?.u!==p.cloud||!Array.isArray(s.l)||!s.l.some(n=>klein(n)===klein(name)))return null;
  const f=DU===p.cloud&&D?.freunde.find(q=>klein(q.name)===klein(name));
  // Direkt nach einem Spiel stimmt der Stand erst, wenn der Server es hat. Online meldet jede Seite selbst, darum etwas später noch ein Blick
  if(view==='summary'&&G?.cid&&G.over!==null&&gezaehlt!==G.cid+'!'){const c=G.cid,r=CL.res[c];if(!r||r.pending||CL.queue.some(j=>j.client_id===c))return{warte:'Zählt, sobald das Spiel übertragen ist'};
    if(gezaehlt!==c){gezaehlt=c;const nach=()=>holen(true).then(()=>{if(gezaehlt===c)gezaehlt=c+'!';if(view==='summary')Bilanz.auffrischen()});if(G.online)setTimeout(nach,5000);else nach()}return{warte:'Wird gezählt'}}
  return f?{w:f.bil[0],l:f.bil[1]}:{warte:netz?'Zahl kommt gleich':'Kommt, sobald du Netz hast'}}
window.Freunde={html,holen,bilanz,antwort,zeig:n=>{const f=D?.freunde.find(q=>klein(q.name)===klein(n));wer=f?.id||null;closeModal();go(f?'freund':'freunde')}};
if(['home','profile'].includes(view))holen(false);if(store.get('frLink',null))setTimeout(pruefLink,800);
})();
