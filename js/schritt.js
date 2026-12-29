/* 180's: Was kommt als Nächstes? Nach jeder Übung genau ein Schritt mit einem Satz Begründung aus den eigenen Würfen.
   Tagebuch p.st.coach.tag: d der Tag, l die Übungen von heute, erst das Doppel vom letzten Mal (dafür reicht heute ein Durchgang), erstW die Pfeile darauf.
   Eintrag: m Übung, n Feld, v Variante, t0 Anfang, t Ende, w eigene Pfeile, h Treffer aufs Ziel, f Pfeile in der Zahl, x Ergebnis, a mit „Weiter“ aufgefüllt, id Kennung des Spiels, pz Pause danach (alt).
   tag.pz: wann zuletzt auf „Pause“ geantwortet wurde. erstD: der Tag, von dem erst stammt.
   Die Treffer entscheiden nur, wohin gewechselt wird. Nach zwei gleichen Durchgängen wird immer gewechselt. „Besser geworden“ sagt die App nicht: Das gäben 60 Pfeile nicht her. */
(function(){
const RUHE=6e5,HINWEIS=90,PAUSE=150,WENIG=6,VIEL=15;
const feld=n=>n===25?'Bull':'Doppel '+n,einfach=n=>n===25?'die 25':'die einfache '+n,treffer=n=>`${n||'Kein'} Treffer`;
const wahl=(m,o={})=>({m,...(m==='seg'||m==='dfocus'?{n:o.n}:{}),...(o.v&&(m==='atc'||m==='dfocus')?{v:o.v}:{})}),key=e=>`${e.m}:${e.n??''}${e.v||''}`;
const name=(m,o={})=>m==='dfocus'?o.v==='p'?feld(o.n)+' mit Punkten':'Doppel-Fokus '+(o.n===25?'Bull':'D'+o.n):m==='seg'?'Segment-Training '+o.n:m==='atc'&&['dbl','trp'].includes(o.v)?`${MODES.atc.name} · ${o.v==='dbl'?'Doppel':'Triples'}`:m==='quiz'?'Checkout-Quiz':MODES[m]?.name||'Übung';
const kopf=s=>s.m==='dfocus'&&s.o.v!=='p'?feld(s.o.n):s.name;

// Nur saubere Einträge bleiben: Ein beschädigter oder fremder Stand darf nicht bis in die Sätze kommen
const zahl=v=>Number.isFinite(v)&&v>=0,feldOk=n=>Number.isInteger(n)&&(n>0&&n<21||n===25);
const heil=e=>isObj(e)&&typeof e.m==='string'&&Object.hasOwn(MODES,e.m)&&(e.n===undefined?e.m!=='dfocus'&&e.m!=='seg':feldOk(e.n))&&(e.v===undefined||['p','any','dbl','trp'].includes(e.v))&&['t0','t','w','h','f'].every(k=>zahl(e[k]))&&typeof e.x==='string';
/* Zwei Quellen, ein Tagebuch: tag.l schreibt dieses Gerät, coach.fern.l holt js/coach-konto.js vom Konto. Dieselbe Übung hat überall dieselbe Kennung (id)
   und denselben Anfang (t0), darum zählt sie nur einmal, und der eigene Eintrag geht vor. Ohne Netz und ohne Konto bleibt fern leer oder alt, sonst ändert sich nichts */
const ALTER=14*864e5,tagVon=e=>dayKey(new Date(e.t)),gleich=(a,b)=>!!a.id&&a.id===b.id||a.t0===b.t0&&key(a)===key(b);
const fern=p=>{const f=p.st.coach.fern,j=Date.now();return(isObj(f)&&f.u===p.cloud&&Array.isArray(f.l)?f.l:[]).filter(e=>heil(e)&&j-e.t<ALTER&&e.t<j+3e5).slice(-120)};
// Das Doppel, das an dem Tag mindestens zweimal dran war
const doppelt=l=>{const e=l.find(q=>q.m==='dfocus'&&!q.v&&l.filter(r=>key(r)===key(q)).length>1);return e?{erst:e.n,erstW:l.filter(r=>key(r)===key(e)).reduce((a,r)=>a+r.w,0)}:{erst:0,erstW:0}};
// Lesen verändert den Spieler nicht. Nur buch() schreibt: nach einer beendeten Übung und nach der Antwort auf „Pause“
function tag(p){coachPlan(p);const d=dayKey(),t=isObj(p.st.coach.tag)?p.st.coach.tag:{},eig=(Array.isArray(t.l)?t.l:[]).filter(heil),heut=t.d===d,F=fern(p);
  const alle=[...eig.map(e=>({e,d:t.d})),...F.filter(e=>!eig.some(q=>gleich(q,e))).map(e=>({e,d:tagVon(e)}))],l=alle.filter(q=>q.d===d).map(q=>q.e).sort((a,b)=>a.t0-b.t0);
  const vor=alle.filter(q=>q.d<d),D=vor.reduce((a,q)=>q.d>a?q.d:a,''),neu=doppelt(vor.filter(q=>q.d===D).map(q=>q.e));
  let erst=feldOk(t.erst)?t.erst:0,erstW=zahl(t.erstW)?t.erstW:0,erstD=typeof t.erstD==='string'?t.erstD:'';
  // Heute schon gemerkt: Das Konto geht nur vor, wenn es von einem späteren Tag weiß oder am selben Tag mehr
  if(D&&(!heut&&D>=erstD||heut&&(D>erstD||D===erstD&&!erst)))({erst,erstW}=neu),erstD=D;
  return{d,l,erst,erstW,erstD,pz:zahl(t.pz)?t.pz:0,eig:heut?eig:[]}}
const buch=p=>{const t=tag(p);return p.st.coach.tag={d:t.d,l:t.eig,erst:t.erst,erstW:t.erstW,erstD:t.erstD,pz:t.pz}};
function merke(p,G,i){const s=gameStats(G,i);if(!ownHalf(s))return;const ds=G.log.filter(d=>d.p===i),n=G.o.n,l=buch(p).l;
  l.push({...wahl(G.mode,G.o),...(G.cid?{id:G.cid}:{}),t0:G.t0,t:Date.now(),w:ds.filter(d=>d.src!=='auto').length,h:ds.filter(d=>d.n===n&&d.m===2).length,f:ds.filter(d=>d.n===n&&d.m).length,x:MODES[G.mode].res?.(G)?.txt||'',a:ds.some(d=>d.src==='auto')?1:0});if(l.length>40)l.splice(0,l.length-40)}

/* Der nächste Schritt aus der Liste l. grund: der Satz dazu. fest: Teil ohne Zahlen, gilt auch für später */
const S=(m,o,grund,x)=>({m,o,name:name(m,o),grund,...x});
const halb=n=>n===20?10:n===16?8:16;
function naechster(p,l){const t=tag(p);l=l||t.l;const e=l[l.length-1];if(!e)return null;
  const oft=k=>l.filter(q=>key(q)===k).length,dop=n=>oft('dfocus:'+n);
  const ausPlan=()=>{const i=coachPlan(p).items.find(i=>!i.done&&!oft(key(wahl(i.mode,i.o))));if(i)return S(i.mode,{...i.o},'Steht heute auf deinem Plan.');
    const d=coachUebungen.filter(d=>d.mode!=='quiz'&&key(wahl(d.mode,d.o))!==key(e)).map(d=>[oft(key(wahl(d.mode,d.o))),d]).sort((a,b)=>a[0]-b[0])[0];return S(d[1].mode,{...d[1].o},d[0]?'Zur Abwechslung.':'Das war heute noch nicht dran.')};
  const finish=()=>oft('cotrain:')?ausPlan():S('cotrain',{},'Die Doppel hast du geübt. Jetzt der Weg dorthin.');
  if(e.m==='dfocus'){const n=e.n,k=dop(n);
    if(!e.v&&k<2){if(t.erst===n)return ausPlan();return S('dfocus',{n},'Ein Durchgang sagt noch wenig.',{wdh:1})}
    const zwei=l.filter(q=>key(q)==='dfocus:'+n).slice(-2),T=zwei.reduce((a,q)=>a+q.h,0),F=zwei.reduce((a,q)=>a+q.f,0),voll=!zwei.some(q=>q.a),satz=`${treffer(T)} ${voll?'bei 60 Pfeilen':'in zwei Durchgängen'}`,za=!e.v&&voll?{t:T,von:60}:{};   // za: die Zahlen zum Wechsel, nur wenn alle Pfeile geworfen sind
    const zweites=l.some(q=>q.m==='dfocus'&&!q.v&&q.n!==n&&dop(q.n)>1);
    if(!zweites){
      if(!e.v&&T<=WENIG&&!oft(`dfocus:${n}p`))return S('dfocus',{n,v:'p'},`${satz}${F>T?`, aber ${F} in der ${n}`:''}. Darum zählt jetzt auch ${einfach(n)}.`,{seite:`Heute ${satz.replace('Kein','kein')}${F>T?`, ${F} in der ${n}`:''}. Doppel zählt 2, ${einfach(n)} zählt 1.`,...za});
      const h=halb(n);if(e.v||T<VIEL){const fest=h===16?'Triffst du statt der Doppel 16 die einfache, bleibt Doppel 8.':`Triffst du bei ${2*n} Rest die einfache ${n}, bleibt Doppel ${h}.`;return S('dfocus',{n:h},(e.v?'':satz+'. ')+fest,{fest,...za})}}
    return oft('bobs:')?finish():S('bobs',{},(zweites?'Zwei Doppel geübt':satz)+'. Jetzt alle Doppel der Reihe nach.',zweites?{}:za)}
  if(e.m==='bobs'&&l.some(q=>q.m==='dfocus'))return finish();
  return ausPlan()}

/* Pfeile am Stück: zehn Minuten Ruhe oder eine Antwort auf den Vorschlag „Pause“ fangen neu an */
function amStueck(p){const{l,pz}=tag(p);let n=0,bis=Date.now();for(let i=l.length-1;i>=0;i--){const e=l[i];if(e.pz||e.t<=pz||bis-e.t>=RUHE)break;n+=e.w||0;bis=e.t0}return n}
const starte=(m,o)=>{closeModal();if(m==='quiz')return ACT.quiz();if(G&&G.over===null&&!confirm('Das laufende Spiel wird ersetzt. Weiter?'))return;const p=me();startGame(m,{...o},[{kind:'p',pid:p.id,name:p.name}])};
const ruhe=p=>{if(tag(p).l.length){buch(p).pz=Date.now();saveP()}};
Object.assign(ACT,{
  csgo:el=>{const p=me();if(!p)return;if(el.dataset.m)return starte(el.dataset.m,{...(el.dataset.n?{n:+el.dataset.n}:{}),...(el.dataset.v?{v:el.dataset.v}:{})});const s=naechster(p);if(!s)return;if(amStueck(p)>=PAUSE)ruhe(p);starte(s.m,s.o)},
  cspause:()=>{const p=me();if(p)ruhe(p);go('train')},
  csweg:()=>go('train')});

/* Leiste unter der Auswertung. null: alles wie bisher */
function leiste(g){const p=me();if(!p||!g||g.over===null||g.online||g.tag!=null||g.ps.length!==1||g.ps[0].kind!=='p'||g.ps[0].pid!==p.id||MODES[g.mode]?.multi||Trainer.stufe()==='aus')return null;
  const l=tag(p).l;if(l[l.length-1]?.t0!==g.t0)return null;const s=naechster(p),n=amStueck(p),laut=Trainer.stufe()==='an';if(!s)return null;
  const zeile=(o,t,k)=>`<p class="sp-was"><span>${o}</span><b>${esc(t)}</b>${k&&laut?`<small>${esc(k)}</small>`:''}</p>`,kn=(a,t,h='')=>`<button ${h} data-act="${a}">${t}</button>`,acc='class="btn-acc"';
  if(n>=PAUSE)return zeile(n+' Pfeile am Stück','Mach kurz Pause',`Danach: ${s.wdh?'noch mal ':''}${kopf(s)}${s.m==='bobs'?', alle Doppel der Reihe nach':''}.`)+`<div class="cs-kn">${kn('csgo','Weiter')}${kn('cspause','Pause',acc)}</div>`;
  return zeile('Als Nächstes',(s.wdh?'Noch mal ':'')+kopf(s),s.grund+(n>=HINWEIS?` Schon ${n} Pfeile am Stück.`:''))+`<div class="cs-kn">${s.wdh?kn('csweg','Etwas anderes')+kn('again','Los',acc):kn('again','Noch mal')+kn('csgo','Los',acc)}</div>`}

/* Trainingsseite: n das Feld, auf das er zeigt, ziel: leuchtet es? */
function heute(p){const t=tag(p),s=naechster(p);
  if(!s){const pl=coachPlan(p),d=pl.items.find(i=>i.mode==='dfocus');
    if(t.erst)return{n:t.erst,ziel:1,m:'dfocus',o:{n:t.erst},seite:`Zuletzt ${t.erstW||'schon mehrere'} Pfeile auf ${t.erst===25?'das Bull':feld(t.erst)}. Heute reicht ein Durchgang.`};
    // Stand von früher: Übung heute schon abgehakt, aber noch ohne Tagebuch
    const i=d?.done&&pl.items.find(i=>!i.done);if(i)return zeig(S(i.mode,{...i.o},'Steht heute auf deinem Plan.'));
    const n=d?.o.n||coachDoppel(p);return{n,ziel:1,m:'dfocus',o:{n}}}
  const h=zeig(s);if(amStueck(p)>=PAUSE)h.seite=amStueck(p)+' Pfeile am Stück. Mach erst kurz Pause.';return h}
const zeig=s=>{const n=s.o.n,D=s.m==='dfocus',das=n===25?'das Bull':'die '+feld(n);
  return{m:s.m,o:s.o,n:D||s.m==='seg'?n:s.m==='bobs'?1:s.m==='bull'?25:20,ziel:D||s.m==='bobs'||s.m==='bull',seite:s.seite||s.grund,
    satz:s.o.v==='p'?`${feld(n)},<br>jetzt mit Punkten.`:D?`${s.wdh?'Noch mal':'Jetzt'} ${das}.<br>30 Pfeile.`:`Als Nächstes<br>${esc(s.name)}.`}};

/* Der Tag als Liste: was war, was dran ist, was danach kommt. null: noch nichts geübt, dann steht dort der Plan */
function liste(p){const l=tag(p).l;if(!l.length)return null;const it=coachPlan(p).items,da=new Set(),r=[];
  for(const i of it.filter(i=>i.done)){const k=key(wahl(i.mode,i.o)),q=l.filter(e=>key(e)===k),z=q.length;da.add(k);
    r.push({ok:1,m:i.mode,o:i.o,name:i.name,k,klein:!z?i.why:`${z===1?'1 Durchgang':z+' Durchgänge'}${i.mode==='dfocus'&&!i.o.v?`, ${q.reduce((a,e)=>a+e.h,0)} Treffer`:q[z-1].x?', '+(z>1?'zuletzt ':'')+q[z-1].x:''}`})}
  const erst=x=>l.findIndex(e=>key(e)===x.k);r.sort((a,b)=>erst(a)-erst(b));   // in der Reihenfolge, in der geübt wurde
  const sim=[...l];for(let k=0;r.length<it.length&&k<9;k++){const s=naechster(p,sim),e=wahl(s.m,s.o),K=key(e);
    if(!k&&s.wdh){const q=r.find(x=>x.k===K);if(q)q.klein+='. Noch einer'}
    if(!da.has(K)){da.add(K);r.push({m:s.m,o:s.o,name:s.name,k:K,klein:k?'Danach'+(s.fest?'. '+s.fest:''):'Als Nächstes'})}
    sim.push({h:0,f:0,...[...l].reverse().find(q=>key(q)===K),...e})}
  return r}
window.Schritt={heil,gleich,fern,ALTER,tag,merke,naechster,amStueck,leiste,heute,liste,name,key,wahl};
})();
