/* 180's Bilanz gegen Freunde: Wer führt gegen wen? Eigener kleiner Speicher (180.bilanz), nur auf diesem Gerät, je Profil.
   Zählt: X01 und Cricket zu zweit gegen einen Menschen, vor Ort und online, zu Ende gespielt und von beiden mit mindestens einem Treffer.
   Zählt nicht: Bots, Runden ab drei Spielern, Training, Aufgeben. Wer ein Profil auf diesem Gerät hat, wird daran erkannt und darf sich umbenennen, Gäste am Namen (Groß und Klein ist egal).
   Aus dem alten Verlauf kommen Sieg und Niederlage einmalig dazu, auch von Spielen, die durch Aufgeben oder ohne einen Treffer endeten: Das steht dort nicht dabei. Heißt jemand dort wie ein Bot,
   ist nicht zu erkennen, wer es war. Das Spiel wird aufgehoben (f:1) und zählt erst mit, wenn feststeht, dass es ein Mensch ist. Schnitt und Doppelquote stehen dort nur für einen selbst, sie zählen darum erst ab jetzt.
   Hat der Gegner ein Konto und ist ein Freund, gilt nur die Zahl vom Server (js/freunde.js), damit nie zwei verschiedene dastehen.
   Geht hier etwas schief, läuft das Spiel ungestört weiter. */
(function(){
const KEY='180.bilanz',MAX=1000,ja=(f,d)=>{try{return f()}catch(e){console.warn('Bilanz',e);return d}};
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),klein=n=>String(n||'').trim().toLowerCase(),nr=v=>Number.isFinite(v)&&v>0?v:0;
/* ---------- Speicher: {v:1,p:{Profil:{alt:1,s:[Spiel]}}}, Spiel: t Beginn, n Name, w gewonnen, k Profil des Gegners, a beide mit Konto, o online, f fraglich, i ich und g Gegner je [Punkte, Pfeile, Doppel getroffen, Doppel versucht] ---------- */
let D=null;
const werte=a=>Array.isArray(a)&&a.length===4?a.map(nr):null;
const spiel=s=>obj(s)&&Number.isFinite(s.t)&&typeof s.n==='string'&&klein(s.n)?{t:s.t,n:s.n.slice(0,60),w:s.w?1:0,...(typeof s.k==='string'?{k:s.k}:{}),...(s.a===0||s.a===1?{a:s.a}:{}),...(s.o===0||s.o===1?{o:s.o}:{}),...(s.f?{f:1}:{}),...(werte(s.i)&&werte(s.g)?{i:werte(s.i),g:werte(s.g)}:{})}:null;
function lies(){if(D)return D;let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch{}
  D={v:1,p:{}};if(obj(o)&&o.v===1&&obj(o.p))for(const[k,e]of Object.entries(o.p))if(obj(e)&&Array.isArray(e.s))D.p[k]={alt:e.alt?1:0,s:e.s.map(spiel).filter(Boolean).slice(-MAX)};return D}
// Bewusst nicht store.set: Das wirft bei vollem Speicher „Rückgängig“ weg und meldet sich. Dann lebt die Bilanz eben bis zum Neuladen
const sichern=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch{}};
const BOT=new Set();const bots=()=>{if(!BOT.size)for(const b of BOTS)if(b)for(const n of[b.n,...(b.namen||[])])BOT.add(klein(n));return BOT};
const wieBot=n=>bots().has(klein(n)),pid=n=>P.find(q=>klein(q.name)===klein(n))?.id;
// Bots meiden die Namen der Profile. Ein Gast mit diesem Namen in der letzten Runde ist auch ein Mensch
const sicher=n=>!wieBot(n)||!!pid(n)||!!SETUP?.parts?.some(q=>q.kind==='g'&&klein(q.name)===klein(n));
// Hat kürzlich ein Bot so geheißen, bleibt offen, von wem die alten Spiele sind
const warBot=n=>Object.values(store.get('botNamen',null)||{}).some(l=>Array.isArray(l)&&l.some(x=>klein(x)===klein(n)));
const heisst=s=>s.k&&prof(s.k)?.name||s.n;
function von(p){const d=lies(),e=d.p[p.id]||(d.p[p.id]={alt:0,s:[]});
  if(!e.alt){e.alt=1;const a=(p.hist||[]).filter(h=>['x01','cricket'].includes(h.mode)&&typeof h.vs==='string'&&h.vs.trim()&&!h.vs.includes(', ')&&!/\(bot\)$/i.test(h.vs.trim())&&['Sieg','Niederlage'].includes(h.res)).map(h=>{const k=pid(h.vs);return spiel({t:h.t,n:h.vs,w:h.res==='Sieg',f:!sicher(h.vs),...(k&&k!==p.id?{k}:{})})}).filter(Boolean);
    e.s=[...a,...e.s].sort((x,y)=>x.t-y.t).slice(-MAX);sichern()}
  return e}
/* ---------- Eintragen ---------- */
const mensch=q=>q&&q.kind!=='bot';
function zaehlt(g){if(!g||g.over==null||!['x01','cricket'].includes(g.mode)||g.ps.length!==2||!g.ps.every(mensch)||klein(g.ps[0].name)===klein(g.ps[1].name))return false;
  if(![0,1].every(i=>g.log.some(d=>d.p===i&&d.m>0)))return false;if(g.mode!=='x01')return!g.online?.out?.length;
  const w=g.ps[g.over],o=g.o;return o.sets?(w.sets||0)>=o.sets:w.legs>=(o.legs||1)}   // online kann ein Spiel auch durch Aufgeben enden
const zahlen=(g,i)=>{if(g.mode!=='x01')return[0,0,0,0];const s=gameStats(g,i);return[s.pts,s.darts,s.coH,s.coA]};
const raus=t=>{const d=lies();for(const k in d.p)d.p[k].s=d.p[k].s.filter(s=>s.t!==t)};
function eintragen(g){if(!zaehlt(g))return;raus(g.t0);   // Der Beginn ist die Kennung: Nach einer Korrektur ersetzt das Spiel seinen Eintrag
  g.ps.forEach((q,i)=>{const p=q.kind==='p'&&prof(q.pid),o=g.ps[1-i];if(!p)return;const e=von(p),n=String(o.name).slice(0,60);
    if(!warBot(n))for(const s of e.s)if(s.f&&klein(s.n)===klein(n))delete s.f;   // Jetzt steht fest: Das ist ein Mensch
    e.s.push({t:g.t0,n,w:g.over===i?1:0,o:g.online?1:0,...(o.kind==='p'?{k:o.pid,a:p.cloud&&prof(o.pid)?.cloud?1:0}:{}),i:zahlen(g,i),g:zahlen(g,1-i)})});
  for(const e of Object.values(D.p))e.s=e.s.slice(-MAX);sichern()}
const _fin=finishGame;
finishGame=function(){const g=G,neu=!!g&&!g.rec;
  if(neu)ja(()=>g.ps.forEach(q=>{const p=q.kind==='p'&&prof(q.pid);if(p)von(p)}));   // Alten Verlauf holen, bevor dieses Spiel selbst darin steht
  const r=_fin.apply(this,arguments);if(neu)ja(()=>eintragen(g));return r};
// Siegpfeil zurückgenommen: Das Spiel läuft wieder und zählt erst, wenn es noch einmal zu Ende geht
const _undo=undo;undo=function(){const war=G&&G.over!=null?G.t0:null,r=_undo.apply(this,arguments);if(war!==null&&G&&G.over==null&&G.t0===war)ja(()=>{raus(war);sichern()});return r};
// Ein gelöschter Spieler nimmt seine Bilanz mit. Beim Abmelden bleibt sie liegen, dann ist das Profil nur geparkt
const _del=ACT.delprof;ACT.delprof=function(){const id=me()?.id,name=me()?.name,konto=!!me()?.cloud,r=_del.apply(this,arguments);if(id&&!P.some(q=>q.id===id))ja(()=>{const d=lies();delete d.p[id];
  for(const e of Object.values(d.p))for(const s of e.s)if(s.k===id){s.n=name;delete s.k;if(konto&&s.a==null)s.a=1}sichern()});return r};   // Bei den anderen bleiben die Spiele unter seinem letzten Namen
/* ---------- Auswerten ---------- */
const summe=(L,k)=>L.reduce((a,s)=>s[k]?a.map((v,j)=>v+s[k][j]):a,[0,0,0,0]);
function gegen(p,name,gast){const n=klein(name),fr=frei(p,name),L=von(p).s.filter(s=>!s.f&&klein(heisst(s))===n&&(!fr.fr||gastspiel(s,name)===!!gast));if(!L.length)return null;const w=L.reduce((a,s)=>a+s.w,0),z=L.filter(s=>s.i&&s.i[1]&&s.g[1]);
  return{n:heisst(L.at(-1)),s:L,w,l:L.length-w,i:summe(z,'i'),g:summe(z,'g'),z:z.length,...(gast?fr.fr?{gast:1}:{}:fr)}}
// Freunde mit Konto: Es gilt überall nur die Zahl vom Server (js/freunde.js). fr: Zahl vom Server, warte: warum sie gerade fehlt
const frei=(p,n)=>{const f=window.Freunde?.bilanz(p,n);return f?f.warte?{fr:1,warte:f.warte}:{fr:1,w:f.w,l:f.l}:{}}
const alle=p=>[...new Set(von(p).s.filter(s=>!s.f).map(s=>klein(heisst(s))))].flatMap(n=>[gegen(p,n),frei(p,n).fr&&gegen(p,n,true)]).filter(Boolean).sort((a,b)=>b.s.at(-1).t-a.s.at(-1).t);
const stand=(b,p)=>{const ich=p===me();return b.warte?esc(b.warte):b.fr&&!b.w&&!b.l?'Noch kein Spiel mit beiden Konten':b.w===b.l?`<b>${b.w} zu ${b.l}</b>, unentschieden`:b.w>b.l?`${ich?'Du führst':esc(p.name)+' führt'} <b>${b.w} zu ${b.l}</b>`:`${esc(b.n)} führt <b>${b.l} zu ${b.w}</b>`};
/* Spiele unter dem Namen eines Freundes. Der Server kennt nur die, bei denen beide angemeldet waren. Zu wem die anderen gehören, ist nur sicher, wenn der Freund hier gerade mit seinem Konto eingecheckt ist.
   Sonst fragt js/freunde.js den Spieler einmal. Sagt er Ja, stehen sie als „Vorher auf diesem Gerät“ beim Freund, sonst ist es ein Gast mit demselben Namen und hat seine eigene Bilanz.
   'server': dort schon gezählt oder nicht auszuschließen (so zählt nie etwas doppelt), 'freund': sicher er, 'offen': der Spieler muss es sagen */
const SEIT=Date.UTC(2026,11,30);   // Seit diesem Tag zählt der Server auch Online-Spiele. Ganzer Tag, falls eine Uhr falsch geht
const art=(s,name)=>{const q=s.k&&prof(s.k),ich=Date.parse(window.CL?.user?.created_at);
  // Aus dem alten Verlauf (ohne i) steht nicht fest, ob der Gegner damals mit Konto eingecheckt war. Nur was vor dem eigenen Konto liegt, kann der Server nicht kennen
  if(s.o||s.a===1||!s.k&&s.o==null&&s.t>=SEIT||s.a==null&&(s.k?!q||q.cloud:!s.i)&&!(s.t<ich))return'server';return q?.cloud&&klein(q.name)===klein(name)?'freund':'offen'};
const gastspiel=(s,name)=>{const w=window.Freunde?.antwort(name);return art(s,name)==='offen'&&!(w?.j&&s.t<=w.t)};
const zu=L=>{const w=L.filter(s=>s.w).length;return L.length?{w,l:L.length-w,t:L.at(-1).t}:null};
const vorher=(p,name)=>ja(()=>{const L=p?von(p).s.filter(s=>!s.f&&klein(heisst(s))===klein(name)):[];
  return{da:zu(L.filter(s=>art(s,name)!=='server'&&!gastspiel(s,name))),offen:zu(L.filter(s=>art(s,name)==='offen'))}},{});
/* ---------- Zeile im Ergebnis ---------- */
function hier(){if(!zaehlt(G))return null;const m=me(),i=G.ps.findIndex(q=>q.kind==='p'&&q.pid===m?.id),k=i>=0?i:G.ps.findIndex(q=>q.kind==='p'&&prof(q.pid));if(k<0)return null;
  const p=prof(G.ps[k].pid),s=von(p).s.find(s=>s.t===G.t0);if(!s)return null;const n=heisst(s);return{p,b:gegen(p,n,!!frei(p,n).fr&&gastspiel(s,n))}}
const _vs=vSummary;
vSummary=function(){const h=_vs.apply(this,arguments);return ja(()=>{const x=hier(),i=h.indexOf('</section>');if(!x||i<0)return h;
  return h.slice(0,i+10)+zeile(x)+h.slice(i+10)},h)};
const zeile=x=>`<button class="bi-z" data-act="bilanz" data-p="${esc(x.p.id)}" data-n="${esc(x.b.n)}"${x.b.gast?' data-g="1"':''}><span><small>Bilanz gegen ${esc(x.b.n)}${x.b.gast?' (Gast)':''}</small><span>${stand(x.b,x.p)}</span></span>${ICON('chevron-right',20)}</button>`;
const auffrischen=()=>ja(()=>{const e=document.querySelector('.bi-z'),x=view==='summary'&&e&&hier();if(x)e.outerHTML=zeile(x)});
/* ---------- Liste im Verlauf ---------- */
const figur=n=>{const p=P.find(q=>klein(q.name)===klein(n)),f=p||Gaeste.figur({kind:'g',name:n});return avatarSvg(f.av,f.eq)};
const reihe=(b,p)=>`<button class="li bi-r" data-act="bilanz" data-p="${esc(p.id)}" data-n="${esc(b.n)}"${b.gast?' data-g="1"':''}><i>${figur(b.n)}</i><div class="grow"><b>${esc(b.n)}${b.gast?' (Gast)':''}</b><small>${b.fr?'Mit beiden Konten gezählt':mz(b.s.length,'Spiel','Spiele')+' zu zweit'}</small></div>${b.warte?'':`<strong${b.w>b.l?' class="vorn"':''} aria-label="${b.w} zu ${b.l}">${b.w} : ${b.l}</strong>`}</button>`;
const _vp=vProfile;
vProfile=function(){const h=_vp.apply(this,arguments);if(profTab!=='hist')return h;return ja(()=>{const p=me(),L=p?alle(p):[];if(!L.length)return h;const i=h.indexOf('<div class="list">');if(i<0)return h;
  return h.slice(0,i)+`<h2 class="fa-h">Bilanz gegen Freunde</h2><div class="list bi-l">${L.map(b=>reihe(b,p)).join('')}</div><h2 class="fa-h">Letzte Spiele</h2>`+h.slice(i)},h)};
/* ---------- Direkter Vergleich ---------- */
const eins=a=>a[1]?a[0]/a[1]*3:null,dq=a=>a[3]?a[2]/a[3]*100:null;
ACT.bilanz=el=>{const p=prof(el.dataset.p),b=p&&gegen(p,el.dataset.n,!!el.dataset.g);if(!b)return;if(b.fr)return window.Freunde.zeig(b.n);const ich=p===me()?'Du':p.name;
  const zeile=(t,x,y,f)=>`<tr><td${x!=null&&(y==null||x>y)?' class="best"':''}>${x==null?'–':f(x)}</td><th scope="row">${t}</th><td${y!=null&&(x==null||y>x)?' class="best"':''}>${y==null?'–':f(y)}</td></tr>`;
  const letzte=b.s.slice(-5).reverse();
  openModal(`<h2>Bilanz gegen ${esc(b.n)}${b.gast?' (Gast)':''}</h2><div class="bi-k"><div><i>${avatarSvg(p.av,p.eq)}</i><b>${esc(ich)}</b></div><strong aria-label="${b.w} zu ${b.l}">${b.w} : ${b.l}</strong><div><i>${figur(b.n)}</i><b>${esc(b.n)}</b></div></div>
    ${b.z?`<table class="bi-t">${zeile('Schnitt',eins(b.i),eins(b.g),v=>dec(v))}${zeile('Doppelquote',dq(b.i),dq(b.g),v=>Math.round(v)+'\u00a0%')}</table>${b.z<b.s.length?`<p class="soft bi-h">Schnitt und Doppelquote aus ${mz(b.z,'Spiel','Spielen')}. Ältere Spiele zählen nur als Sieg oder Niederlage.</p>`:''}`:`<p class="soft bi-h">Schnitt und Doppelquote stehen hier nach eurem nächsten 501.</p>`}
    <h3>${letzte.length>1?`Die letzten ${letzte.length} Spiele`:'Letztes Spiel'}</h3><div class="list">${letzte.map(s=>`<div class="li"><div class="grow"><b>${esc(s.w?ich:b.n)} ${s.w&&ich==='Du'?'gewinnst':'gewinnt'}</b><small>${new Date(s.t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}</small></div>${s.i&&s.i[1]?`<span class="bi-s">Schnitt ${dec(eins(s.i))} : ${dec(eins(s.g))}</span>`:''}</div>`).join('')}</div>
    <p class="soft bi-h">Gezählt wird auf diesem Gerät: Spiele zu zweit, zu Ende gespielt.</p>`)};
window.Bilanz={auffrischen,vorher,alle,gegen,zaehlt,eintragen,neu:()=>{D=null}};
if(view==='summary')go('summary');
})();
