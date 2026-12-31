/* 180's – Coach: lernt aus jedem Pfeil, erkennt Schwächen, plant das Training und belohnt Fortschritt.
   Datengrundlage: Treffpunkt relativ zum Ziel (Streuung, Richtung), Nachbarfelder, Doppel, Checkouts, Busts, Average-Verlauf. */
(function(){
const pct=v=>Math.round(v*100)+'%';
/* ---------- Neue Übungen ---------- */
const mitP=G=>G.o.v==='p';
Object.assign(MODES,{
  seg:{name:'Segment-Training',
    init(G){G.o.n=G.o.n||20;Object.assign(G.ps[0],{vis:0,pts:0,darts:0,h:0})},
    run(G,p,ds){const h=ds.filter(d=>d.n===G.o.n&&d.m),s=h.reduce((a,d)=>a+d.m,0);return{sum:s,h:h.length,done:ds.length>=3,used:ds.length}},
    apply(G,p,j){p.pts+=j.sum;p.h+=j.h;p.vis++;p.darts+=3;G.visits.push({p:0,sum:j.sum,n:3});if(p.vis>=10){G.over=0;G.score=p.pts}},
    tile(G,p,i,j){return{big:p.pts+j.sum,sub:[['Ziel',G.o.n+'er'],['Aufnahme',Math.min(10,p.vis+1)+'/10'],['Treffer',p.h+j.h]]}},
    hint:(G,j)=>({t:`Nur die ${G.o.n} zählt: Einfach 1, Doppel 2, Triple 3 Punkte.`}),aim:G=>({n:G.o.n,m:3}),
    res:G=>({key:'seg'+G.o.n,v:G.score??0,txt:(G.score??0)+' von 90'}),label:G=>`Segment-Training · ${G.o.n}er · 10 Aufnahmen`},
  dfocus:{name:'Doppel-Fokus',
    // Variante v 'p' ist „mit Punkten“: gleiches Ziel, das Doppel zählt 2 und das einfache Feld 1
    init(G){G.o.n=G.o.n||16;Object.assign(G.ps[0],{vis:0,h:0,pk:0,darts:0})},
    run(G,p,ds){const h=ds.filter(d=>d.n===G.o.n&&d.m===2).length;return{sum:mitP(G)?2*h+ds.filter(d=>d.n===G.o.n&&d.m===1).length:h,h,done:ds.length>=3,used:ds.length}},
    apply(G,p,j){p.h+=j.h;p.pk=(p.pk||0)+j.sum;p.vis++;p.darts+=3;G.visits.push({p:0,hits:j.h,n:3});if(p.vis>=10){G.over=0;G.score=mitP(G)?p.pk:p.h}},
    tile(G,p,i,j){return{big:(G.o.n===25?'Bull':'D'+G.o.n),sub:[mitP(G)?['Punkte',(p.pk||0)+j.sum]:['Treffer',p.h+j.h],['Aufnahme',Math.min(10,p.vis+1)+'/10'],['Quote',p.darts+G.turn.length?pct((p.h+j.h)/(p.darts+G.turn.length)):'–']]}},
    hint:(G,j)=>({t:mitP(G)?`Doppel zählt 2, die ${G.o.n===25?'25':'einfache '+G.o.n} zählt 1.`:j.h?`${j.h} Treffer!`:'Alle Pfeile auf dasselbe Doppel. Ruhig bleiben, gleicher Ablauf.'}),aim:G=>({n:G.o.n,m:2}),
    res:G=>mitP(G)?{key:'dp'+G.o.n,v:G.score??0,txt:(G.score??0)+' von 60 Punkten'}:{key:'df'+G.o.n,v:G.score??0,txt:(G.score??0)+' von 30 Treffern'},label:G=>`${mitP(G)?'Doppel mit Punkten':'Doppel-Fokus'} · ${G.o.n===25?'Bull':'D'+G.o.n} · 30 Pfeile`}});
const _pb=pracBest;
pracBest=function(p,id,v){if(id==='seg'||id==='dfocus'){const k=(id==='seg'?'seg':'df')+(v||(id==='seg'?20:16)),b=p?.st.prac[k];return b==null?null:b+(id==='seg'?' P.':' Treffer')}if(id==='quiz'){const b=p?.st.prac.quiz;return b==null?null:b+'/10'}return _pb(p,id,v)};

/* ---------- Daten sammeln ---------- */
function aimOf(G){const m=G.mode,j=judge(),left=3-G.turn.length;
  if(m==='x01'){if(j.done)return null;const r=j.rem<=170&&finish(j.rem,left,G.o.out);return r?r[0]:{n:20,m:3}}
  if(m==='scoring')return{n:20,m:3};if(m==='seg')return{n:G.o.n,m:3};if(m==='dfocus')return{n:G.o.n,m:2};
  if(m==='bull')return{n:25,m:2};if(m==='bobs'){const p=G.ps[0];return{n:p.r<20?p.r+1:25,m:2}}
  if(m==='atc'){const n=SEQ[Math.min(20,j.t??G.ps[0].t)];return{n,m:G.o.v==='dbl'?2:G.o.v==='trp'&&n!==25?3:1}}
  return null}
const _throw=throwDart;
/* Ein Eintrag in G.co: [Ziel, quer, hoch, genau, richtige Zahl, Zahl, Platz in der Aufnahme 1 bis 3, Ziel sicher 0/1, Stelle im Verlauf, aus der Kamera 0/1].
   Sicher ist das Ziel nur in Übungen mit festem Ziel. Im Spiel und beim Scoring nimmt die App es an */
const SICHER=['seg','dfocus','bull','bobs','atc'];
throwDart=function(d,src){
  // Korrigierter Pfeil: Der alte Ort war falsch gelesen und zählt nicht mit
  if(G&&G.over===null&&sel!==null&&src!=='bot'&&src!=='cam'&&G.co?.[G.cur]){const n=G.log.length,k=sel+1;_throw(d,src);
    const l=G?.co?.[G.cur],i=l?l.findIndex(e=>e[8]===n&&e[6]===k):-1;if(i>=0){l.splice(i,1);saveG()}return}
  let aim=null,pi=null;
  try{if(G&&G.over===null&&sel===null&&(src==='tap'||src==='cam')&&cur().kind==='p'&&d.x!=null&&!d.f){aim=aimOf(G);pi=G.cur}}catch{}
  const n0=G?.turn?.length;_throw(d,src);
  if(aim&&G&&G.turn.length===n0+1){const[tx,ty]=aimPoint(aim);let dt,dr;
    if(aim.n===25){dt=d.x-tx;dr=d.y-ty}else{const L=Math.hypot(tx,ty),ux=tx/L,uy=ty/L;dr=(d.x-tx)*ux+(d.y-ty)*uy;dt=(d.x-tx)*uy-(d.y-ty)*ux}
    G.co=G.co||{};(G.co[pi]=G.co[pi]||[]).push([lab(aim),+dt.toFixed(1),+dr.toFixed(1),d.n===aim.n&&d.m===aim.m?1:0,d.n===aim.n&&d.m?1:0,d.n,n0+1,SICHER.includes(G.mode)?1:0,G.log.length,src==='cam'?1:0]);saveG()}};
// pts: [quer, hoch, Tag seit 1970, Platz in der Aufnahme, Ziel sicher, aus der Kamera]. Ältere Einträge haben nur die ersten zwei Werte und zählen als getippt
const tagNr=()=>{const t=dayKey();return Math.round(Date.UTC(+t.slice(0,4),+t.slice(5,7)-1,+t.slice(8,10))/864e5)};
function merge(p,arr){const st=p.st,c=st.co=st.co||{},tag=tagNr();
  for(const k in c){const e=c[k];if(e.n>300){const f=300/e.n;for(const q of['n','ex','sg','st','sr','st2','sr2'])e[q]*=f;for(const s in e.nb)e.nb[s]*=f}}
  for(const[k,dt,dr,ex,sg,n,pl,si,,ka]of arr){const e=c[k]=c[k]||{n:0,ex:0,sg:0,st:0,sr:0,st2:0,sr2:0,nb:{},pts:[]};
    e.n++;e.ex+=ex;e.sg+=sg;e.st+=dt;e.sr+=dr;e.st2+=dt*dt;e.sr2+=dr*dr;e.nb[n]=(e.nb[n]||0)+1;e.pts.push(pl?[Math.round(dt),Math.round(dr),tag,pl,si,ka?1:0]:[Math.round(dt),Math.round(dr)]);if(e.pts.length>80)e.pts=e.pts.slice(-80)}}

/* ---------- Kennzahlen & Analyse ---------- */
function metrics(p){const st=p.st,c=st.co||{},t=c.T20,dbl=Stil.zahl(st);
  const av=(st.avgs||[]).map(a=>a[1]);const recent=av.slice(-10),early=av.slice(0,Math.min(10,av.length));
  const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
  return{
    t20n:t?.n||0,nb20:t?.n?((t.nb?.[1]||0)+(t.nb?.[5]||0))/t.n:null,seg20:t?.n?t.sg/t.n:null,tr20:t?.n?t.ex/t.n:null,
    mt:t?.n?t.st/t.n:0,mr:t?.n?t.sr/t.n:0,sdt:t?.n?Math.sqrt(Math.max(0,t.st2/t.n-(t.st/t.n)**2)):0,sdr:t?.n?Math.sqrt(Math.max(0,t.sr2/t.n-(t.sr/t.n)**2)):0,
    dbA:dbl[0],db:dbl[0]?dbl[1]/dbl[0]:null,coA:st.coA,co:st.coA?st.coH/st.coA:null,
    avg:mean(recent),avg0:mean(early),avgN:av.length,
    f9:st.f9d?st.f9p/st.f9d*3:0,avgAll:st.xd?st.pts/st.xd*3:0,
    bull:c.Bull?.n?c.Bull.sg/c.Bull.n:null,bullN:c.Bull?.n||0}}
/* Ab wann der Coach etwas sagt. Nachgerechnet mit erfundenen Spielern (test/lehre.js): Wer genau mittig wirft, soll keine Schwäche gemeldet bekommen */
const AB={zug:30,t20:80,db:40,co:40,bull:60};
const rand=(v,n)=>{const q=(v*n+1)/(n+2);return 2.33*Math.sqrt(q*(1-q)/n)},drunter=(v,n,g)=>v+rand(v,n)<g,drueber=(v,n,g)=>v-rand(v,n)>g;
// Nur die Kamera sieht, wo der Pfeil steckt. Beim Tippen speichert die App, wo der Finger war
const kamera=p=>(p.st.co?.T20?.pts||[]).filter(q=>q?.[5]===1&&isFinite(q[0])&&isFinite(q[1]));
/* Zug: mittlere Abweichung der Kamera-Pfeile auf die 20 (höchstens die letzten 80). Gilt erst ab 5 mm und wenn der Zufall sie kaum erklärt.
   Liegen viele Pfeile weit weg, war oft etwas anderes das Ziel: dann kein Urteil */
function zug(p){const l=kamera(p),g=l.filter(q=>Math.hypot(q[0],q[1])<=60),n=g.length;
  if(n<AB.zug||n<l.length*.7)return{n,x:0,y:0,reif:false};
  const w=k=>{const m=g.reduce((a,q)=>a+q[k],0)/n,sd=Math.sqrt(g.reduce((a,q)=>a+(q[k]-m)**2,0)/n);return Math.abs(m)>=5&&Math.abs(m)>=3.4*sd/Math.sqrt(n)?m:0};
  return{n,x:w(0),y:w(1),reif:n>=60}}
const DR=(id,mode,o,name)=>({id,mode,o:o||{},name});
// Geübt wird das meistgespielte Doppel. Das mit der schlechtesten Quote ist bei wenigen Würfen oft nur Pech
function meistDoppel(p){const e=Object.entries(p.st.dbl||{}).filter(([n])=>n!=='25').sort((a,b)=>b[1][0]-a[1][0]);return e[0]?+e[0][0]:16}
const zehn=v=>{const r=Math.round(v*10);return r>1?`etwa ${r}`:r?'etwa einer':'weniger als einer'},tr=v=>Math.round(v*10)>1?'treffen':'trifft';
const PROBIER='Was dahintersteckt, sieht die App nicht. Ändere beim Üben eine Kleinigkeit, zum Beispiel deinen Stand, und bleib 30 Pfeile dabei. Prüfe zuerst, ob die Linien der Kamera genau auf der Scheibe liegen.';
/* Pfeile auf die Triple 20: Welcher Anteil in 1 oder 5 (nb) und im Triple (tr) ist beim eigenen Schnitt zu erwarten?
   Gerechnet mit runder Streuung wie bei den Bots (js/stil.js). Der Schnitt kommt aus den letzten zehn Matches und wird vorsichtig
   nach unten gerechnet, weil er schwankt. Unter fünf Matches ist die Stärke unbekannt, dann null und kein Hinweis */
const SOLL={};
function soll20(p){const a=(p.st.avgs||[]).slice(-10).map(x=>x[1]).filter(isFinite),n=a.length;if(n<5||!window.Stil?.sigma)return null;
  const u=a.reduce((x,y)=>x+y,0)/n,sf=Math.sqrt(a.reduce((x,y)=>x+(y-u)**2,0)/(n-1)/n),k=Math.round(Math.max(1,u-2*sf));
  if(!SOLL[k]){const v=Stil.sigma(k)**2,l=Stil.streu(20*4+3,{bx:0,by:0,xx:v,xy:0,yy:v}),t=g=>l.reduce((x,[f,q])=>x+(g(f)?q:0),0);SOLL[k]={nb:t(f=>f>>2===1||f>>2===5),tr:t(f=>f===20*4+3)}}
  return SOLL[k]}
/* Der Coach sagt, was er sieht, und nennt keine Ursachen: Stand, Griff und Arm kennt er nicht */
function analyse(p){const m=metrics(p),z=m.zug=zug(p),out=[];
  const add=(id,sev,title,why,tip,drill,metric,good)=>out.push({id,sev,title,why,tip,drill,metric,good});
  const S20=DR('seg20','seg',{n:20},'Segment-Training 20');
  if(z.x)add('side',Math.min(1,.5+Math.abs(z.x)/30),z.x<0?'Du ziehst nach links':'Du ziehst nach rechts',`Beim Zielen auf die 20 landen deine Pfeile im Schnitt zu weit ${z.x<0?'links, Richtung 5':'rechts, Richtung 1'}.`,PROBIER,S20,null,null);
  if(z.y)add('vert',Math.min(1,.45+Math.abs(z.y)/30),z.y>0?'Du wirfst zu hoch':'Du wirfst zu tief',`Beim Zielen auf die Triple 20 landen deine Pfeile im Schnitt ${z.y>0?'darüber':'darunter'}.`,PROBIER,S20,null,null);
  if(m.t20n>=AB.t20){
    const e=soll20(p);if(e&&drueber(m.nb20,m.t20n,e.nb+.05))add('nb20',Math.min(.6,(m.nb20-e.nb)*3),'Die 20 enger treffen',`${pct(m.nb20)} deiner Pfeile auf die 20 landen in der 1 oder 5. Bei deinem Schnitt sind etwa ${pct(e.nb)} zu erwarten.`,
      'Zähl beim Üben nur, wie viele Pfeile in der 20 bleiben.',S20,'nb20',false);
    // Höchstens 12 Prozent: Starke Spieler wechseln oft auf die 19, das sähe sonst wie eine schwache 20 aus
    if(e&&drunter(m.tr20,m.t20n,Math.min(.12,e.tr-.02)))add('tr20',Math.min(.5,(e.tr-m.tr20)*4),'Mehr Triples',`${pct(m.tr20)} deiner Pfeile auf die Triple 20 treffen sie. Bei deinem Schnitt sind etwa ${pct(e.tr)} zu erwarten.`,
      'Rund um die Uhr auf Triples bringt Abwechslung und zeigt dir, welche Felder dir liegen.',DR('atctrp','atc',{v:'trp'},'Rund um die Uhr · Triples'),'tr20',true)}
  if(m.dbA>=AB.db&&drunter(m.db,m.dbA,.3)){const d=meistDoppel(p);add('dbl',Math.min(1,(.35-m.db)*3.5),'Doppel üben lohnt sich',`Von 10 Pfeilen auf ein Doppel ${tr(m.db)} ${zehn(m.db)}.`,
    `Nimm dir ein Doppel vor und bleib dabei. D${d} spielst du am häufigsten.`,DR('dfocus','dfocus',{n:d},'Doppel-Fokus D'+d),'db',true)}
  if(m.coA>=AB.co&&drunter(m.co,m.coA,.3))add('co',Math.min(1,(.35-m.co)*3),'Mehr Finishes holen',`Von 10 Chancen auf ein Finish nutzt du ${zehn(m.co).replace('einer','eine')}.`,
    'Lerne die Wege auswendig, dann denkst du am Board nicht nach. Das Checkout-Quiz hilft dabei.',DR('cotrain','cotrain',{},'Finish-Training'),'co',true);
  if(m.bullN>=AB.bull&&drunter(m.bull,m.bullN,.25))add('bull',.3,'Bull üben',`Von 10 Pfeilen aufs Bull ${tr(m.bull)} ${zehn(m.bull)}.`,'Bull brauchst du für 170, 167, 164 und 161.',DR('bull','bull',{},'Bull-Training'),'bull',true);
  out.sort((a,b)=>b.sev-a.sev);
  // Stärken: auch hier nur, was der Zufall kaum erklärt
  const pros=[],av=(p.st.avgs||[]).map(a=>a[1]),fehl=a=>{const u=a.reduce((x,y)=>x+y,0)/a.length;return a.reduce((x,y)=>x+(y-u)**2,0)/(a.length-1)/a.length};
  if(m.dbA>=AB.db&&drueber(m.db,m.dbA,.3))pros.push(`Doppel stark: ${pct(m.db)}`);if(m.t20n>=AB.t20&&drueber(m.tr20,m.t20n,.18))pros.push(`T20 sitzt: ${pct(m.tr20)} Triples`);
  if(m.coA>=AB.co&&drueber(m.co,m.coA,.3))pros.push(`Stark im Finish: ${pct(m.co)}`);if(av.length>=20&&m.avg-m.avg0>=Math.max(3,2*Math.sqrt(fehl(av.slice(-10))+fehl(av.slice(0,10)))))pros.push(`Formkurve: Ø +${dec(m.avg-m.avg0)}`);
  // Wozu reicht es schon, wozu noch nicht?
  const stand=[['Pfeile auf die 20',m.t20n,AB.t20,'Pfeile','Pfeil'],['Doppel',m.dbA,AB.db,'Versuche','Versuch'],['Finish',m.coA||0,AB.co,'Chancen','Chance']].map(([n,a,b,w,e])=>({n,fehlt:Math.max(0,Math.ceil(b-a)),w,e}));
  return{list:out,pros,m,stand,frueh:stand.some(q=>q.fehlt)}}
window.coachAnalyse=analyse;

/* ---------- Tagesplan ---------- */
const DEF=[DR('scoring','scoring',{},'Scoring 30'),DR('bobs','bobs',{},"Bob's 27"),DR('cotrain','cotrain',{},'Finish-Training'),DR('seg20','seg',{n:20},'Segment-Training 20'),DR('quiz','quiz',{},'Checkout-Quiz'),DR('atc','atc',{v:'any'},'Rund um die Uhr')];
function cs(p){return p.st.coach=p.st.coach||{base:{},fixed:{},days:0,plan:null}}
function plan(p){const c=cs(p),today=dayKey();if(c.plan?.d===today)return c.plan;
  const a=analyse(p),items=[],seen=new Set();
  for(const w of a.list){if(items.length>=2)break;if(seen.has(w.drill.id))continue;seen.add(w.drill.id);items.push({...w.drill,why:w.title})}
  const day=Math.round(Date.UTC(+today.slice(0,4),+today.slice(5,7)-1,+today.slice(8,10))/864e5);for(let k=0;items.length<3&&k<DEF.length;k++){const d=DEF[(day+k)%DEF.length];if(!seen.has(d.id)){seen.add(d.id);items.push({...d,why:'Grundlagen'})}}
  for(const w of a.list)if(w.metric&&c.base[w.metric]==null&&sample(a.m,w.metric)>=(VERGL[w.metric]?.b||0))c.base[w.metric]=a.m[w.metric];
  // Startwerte für „Tschüss, 45!“ und „Triple-Jäger“: Ziele für alle mit Luft nach oben, auch ohne Hinweis
  if(a.m.t20n>=AB.t20){if(c.base.nb20==null&&a.m.nb20>=.28)c.base.nb20=a.m.nb20;if(c.base.tr20==null&&a.m.tr20<.12)c.base.tr20=a.m.tr20}
  c.plan={d:today,items:items.map(i=>({...i,done:false})),paid:false};saveP();return c.plan}
window.coachPlan=plan;window.coachDoppel=meistDoppel;window.coachUebungen=DEF;
/* Eine Übung zählt für den Plan mit einem Treffer und eigenen Pfeilen in mindestens der Hälfte der Aufnahmen.
   Auch eine selbst gewählte zählt: Sie nimmt den Platz der letzten offenen ein. Dieselbe noch einmal zählt nicht doppelt */
function markDone(p,mode,o,cid){const c=cs(p),pl=plan(p);let hit=false;
  for(const i of pl.items)if(!i.done&&i.mode===mode&&(mode!=='seg'&&mode!=='dfocus'&&mode!=='atc'||i.o.n===o.n&&(mode==='seg'||(i.o.v||'')===(o.v||'')))){i.done=true;hit=true;break}
  if(!hit&&mode!=='quiz'){const w=Schritt.wahl(mode,o),k=Schritt.key(w),{m,...q}=w,x=pl.items.map(i=>!i.done).lastIndexOf(true);
    if(x>=0&&!pl.items.some(i=>i.done&&Schritt.key(Schritt.wahl(i.mode,i.o))===k)){pl.items[x]={id:'selbst'+k.replace(/\W/g,''),mode,o:q,name:Schritt.name(mode,q),why:'Selbst gewählt',done:true};hit=true}}
  if(hit&&!pl.paid&&pl.items.every(i=>i.done)){pl.paid=true;c.days=(c.days||0)+1;if(!p.cloud)p.coins+=100;
    setTimeout(()=>{toast('<b>Tagesplan geschafft!</b> '+lohn(p,100),4500);confetti(120)},1200);
    claim(p,'plan:'+pl.d,cid)}
  return hit}
/* Fortschritt gegenüber Start: Es zählen nur neue Würfe (c.fx), und nur ein Unterschied, den der Zufall kaum erklärt */
function progress(p){const c=cs(p),m=metrics(p),r=[];
  const L={nb20:['1/5-Anteil auf T20',false],tr20:['Triple-Quote T20',true],db:['Doppelquote',true],co:['Checkout-Quote',true],bull:['Bull-Quote',true]};
  for(const k in c.base){const b=c.base[k],v=m[k];if(b==null||v==null)continue;const[n,up]=L[k]||[k,true];const f=c.fx?.[k],F=VERGL[k];if(!F)continue;const N=f?.n||0;if(N<F.n){r.push({k,n,b,fehlt:Math.ceil(F.n-N)});continue}
    const w=f.h/N,klar=Math.abs(w-b)>1.96*Math.sqrt(Math.max(.02,b*(1-b))/F.b+Math.max(.02,w*(1-w))/N);r.push({k,n,b,v:w,d:klar?(w-b)*(up?1:-1):0})}
  return r}
// VERGL: was die Ansicht „Fortschritt seit Start“ vergleicht. Bull gehört dazu, bringt aber keinen Erfolg
/* Erfolge für Verbesserung: Startwert erst ab b Würfen, danach zählen nur neue Würfe (mindestens n an mindestens drei Tagen).
   So zahlt absichtliches Danebenwerfen am Anfang nicht, und wer ehrlich besser wird, wird nicht von alten Würfen gebremst.
   Höchstens ein solcher Erfolg pro Woche, der nächste kommt danach. */
const FIX={db:{th:.1,b:40,n:80},co:{th:.1,b:40,n:60},tr20:{th:.05,b:60,n:150},nb20:{th:.1,b:60,n:150}},VERGL={...FIX,bull:{b:60,n:90}},FIXDAYS=3,FIXGAP=7*864e5,FORMGAP=14*864e5;
function sample(m,k){return{db:m.dbA,co:m.coA,tr20:m.t20n,nb20:m.t20n,bull:m.bullN}[k]||0}
const totals=p=>{const m=metrics(p);return{db:[m.dbA,m.dbA?m.db*m.dbA:0],co:[p.st.coA||0,p.st.coH||0]}};
function addFix(p,t0,arr){const c=cs(p),t1=totals(p),fx=c.fx=isObj(c.fx)?c.fx:{},day=dayKey(),t20=(arr||[]).filter(e=>e[0]==='T20'),bull=(arr||[]).filter(e=>e[0]==='Bull');
  const got={db:[t1.db[0]-t0.db[0],t1.db[1]-t0.db[1]],co:[t1.co[0]-t0.co[0],t1.co[1]-t0.co[1]],tr20:[t20.length,t20.filter(e=>e[3]).length],nb20:[t20.length,t20.filter(e=>e[5]===1||e[5]===5).length],bull:[bull.length,bull.filter(e=>e[4]).length]};
  for(const k in VERGL){const[n,h]=got[k];if(c.base[k]==null||c.fixed[k]||!(n>0))continue;
    const f=fx[k]=isObj(fx[k])?fx[k]:{n:0,h:0,dn:0,d:null};f.n+=n;f.h+=h;if(f.d!==day){f.d=day;f.dn++}
    const cap=VERGL[k].n*2;if(f.n>cap){f.h*=cap/f.n;f.n=cap}}}
function checkFix(p){const c=cs(p),now=Date.now(),free=()=>!Object.values(c.fixed).some(t=>now-t<FIXGAP&&now>=t);
  for(const k in FIX){const b=c.base[k],f=c.fx?.[k];if(b==null||c.fixed[k]||!f||f.n<FIX[k].n||f.dn<FIXDAYS||!free())continue;
    const v=f.h/f.n;if((k==='nb20'?b-v:v-b)>=FIX[k].th)c.fixed[k]=now}
  // Formkurve: Schnitt der ersten zehn Matches festhalten, Vergleich frühestens zwei Wochen später
  const av=p.st.avgs||[],m=metrics(p);if(!c.f0&&av.length>=10)c.f0={v:m.avg0,t:now};
  if(c.f0&&!c.fixed.form&&m.avgN>=20&&now-c.f0.t>=FORMGAP&&m.avg-c.f0.v>=5&&free())c.fixed.form=now}
/* ---------- Erfolge ---------- */
const CACH=[
  {id:'plan1',n:'Auf Kurs',d:'Erledige einen Tagesplan deines Coaches.',c:150,ok:s=>(s.coach?.days||0)>=1},
  {id:'plan7',n:'Trainingsfleiß',d:'Erledige sieben Tagespläne.',c:500,ok:s=>(s.coach?.days||0)>=7},
  {id:'plan30',n:'Profi-Routine',d:'Erledige 30 Tagespläne.',c:2000,ok:s=>(s.coach?.days||0)>=30,ti:'ti_pro'},
  {id:'fixdbl',n:'Doppel geknackt',d:'Doppelquote um 10 Prozentpunkte verbessert.',c:400,ok:s=>!!s.coach?.fixed?.db},
  {id:'fix45',n:'Tschüss, 45!',d:'10 Prozentpunkte weniger Pfeile in 1 und 5 beim Zielen auf T20.',c:400,ok:s=>!!s.coach?.fixed?.nb20},
  {id:'fixco',n:'Eiskalt',d:'Checkout-Quote um 10 Prozentpunkte verbessert.',c:400,ok:s=>!!s.coach?.fixed?.co},
  {id:'fixtr',n:'Triple-Jäger',d:'Triple-Quote auf T20 um 5 Prozentpunkte verbessert.',c:400,ok:s=>!!s.coach?.fixed?.tr20},
  {id:'form5',n:'Formkurve',d:'Dein Schnitt aus den letzten zehn Matches liegt 5 Punkte über deinem Start.',c:400,ok:s=>!!s.coach?.fixed?.form},
  {id:'quiz10',n:'Rechenkünstler',d:'Checkout-Quiz mit 10 von 10.',c:250,ok:s=>(s.prac.quiz||0)>=10},
  {id:'seg60',n:'Zwanziger-König',d:'Segment-Training 20 mit 40 Punkten.',c:300,ok:s=>(s.prac.seg20||0)>=40}];
for(const a of CACH)if(!ACH.some(x=>x.id===a.id))ACH.push({...a,coach:true});
if(!item('ti_pro'))ITEMS.push({id:'ti_pro',t:'title',n:'Trainingsweltmeister',c:'ach',p:null,r:2});
function award(p,cid){const s=p.st,got=[];for(const a of CACH)if(!p.ach[a.id]&&a.ok(s,{},p)){p.ach[a.id]=Date.now();if(!p.cloud)p.coins+=a.c;if(a.ti&&!p.own.includes(a.ti))p.own.push(a.ti);got.push(a)}
  if(got.length){saveP();got.forEach((a,k)=>setTimeout(()=>{toast(`<b>Erfolg: ${esc(a.n)}</b> ${lohn(p,a.c)}`,4500);sfx('hit')},1500+k*1800));
    got.forEach(a=>claim(p,'badge:'+a.id,cid))}}
// Mit Konto zahlt der Server. js/cloud.js merkt den Bonus und holt ihn ab, sobald das Spiel dort liegt
// Darum steht der Bonus dort erst im Beutel, wenn er wirklich bezahlt ist. Für einen Freund an der Spielstation holt dieses Gerät nichts ab
const lohn=(p,c)=>!p.cloud?`+${c} Münzen`:p.self?`Die ${c} Münzen kommen vom Konto.`:'';
const claim=(p,k,cid)=>window.bonusMerken?.(p,k,cid);

/* ---------- Spielende ---------- */
const _rec=recordGame;
recordGame=function(G){
  const t0=G.ps.map(pt=>{const p=pt.kind==='p'&&prof(pt.pid);return p?totals(p):null});
  const ach0=G.ps.map(pt=>({...(pt.kind==='p'&&prof(pt.pid)?.ach||{})}));
  try{G.ps.forEach((pt,i)=>{const p=pt.kind==='p'&&prof(pt.pid);if(!p)return;if(G.co?.[i])merge(p,G.co[i]);
    if(G.over!==null&&!MODES[G.mode].multi)Schritt.merke(p,G,i);
    if(G.over!==null&&!MODES[G.mode].multi&&G.log.some(d=>d.p===i&&d.m>0)&&ownHalf(gameStats(G,i)))markDone(p,G.mode,G.o,G.cid)})}catch(e){console.warn(e)}
  const r=_rec.apply(this,arguments);
  try{G.ps.forEach((pt,i)=>{const p=pt.kind==='p'&&prof(pt.pid);if(p){addFix(p,t0[i],G.co?.[i]);checkFix(p);
    // Einen Teil der Coach-Erfolge vergibt schon die normale Wertung. Auch die zahlt der Server nur, wenn wir sie abholen
    for(const a of CACH)if(p.ach[a.id]&&!ach0[i][a.id])claim(p,'badge:'+a.id,G.cid);award(p,G.cid)}})}catch(e){console.warn(e)}
  return r};

/* ---------- Checkout-Quiz ---------- */
let Q=null;
function qNew(){const r=Math.random;let rem;do{rem=r()<.15?2+Math.floor(r()*39):41+Math.floor(r()*130)}while(BOGEY.includes(rem)||!Ueblich.weg(rem,3));
  const ok=Ueblich.weg(rem,3).map(lab).join(' · '),opts=new Set([ok]);let g=0;
  while(opts.size<4&&g++<60){const d=[-8,-6,-4,-2,2,4,6,8,10,-10][Math.floor(r()*10)],f=Ueblich.weg(rem+d,3);if(f&&rem+d>1)opts.add(f.map(lab).join(' · '))}
  // Bei 170 oder 167 gibt es kaum Nachbarn mit Finish: weiter weg suchen (vorher Endlosschleife)
  for(let d=1;opts.size<4&&d<170;d++)for(const r of[rem-d,rem+d]){const f=opts.size<4&&r>1&&r<=170&&Ueblich.weg(r,3);if(f)opts.add(f.map(lab).join(' · '))}
  return{rem,ok,opts:[...opts].sort(()=>r()-.5)}}
function qShow(){const q=Q.q;openModal(`<div class="row"><h2 class="grow">Checkout-Quiz</h2><span class="chip">${Q.k+1}/10</span><span class="chip acc">${Q.ok} richtig</span></div>
  <p class="soft" style="margin:6px 0 10px">Wie checkst du diesen Rest mit Double Out?</p><div class="qrem num">${q.rem}</div>
  <div class="list">${q.opts.map((o,i)=>`<button class="li qopt" data-act="qans" data-i="${i}"><b class="grow">${o}</b></button>`).join('')}</div>`)}
ACT.quiz=()=>{Q={k:0,ok:0,q:qNew()};qShow()};
ACT.qans=el=>{const q=Q.q,pick=q.opts[+el.dataset.i],right=valOf(pick)===q.rem;
  document.querySelectorAll('.qopt').forEach((b,i)=>{b.disabled=true;const v=q.opts[i];if(valOf(v)===q.rem)b.classList.add('ok');else if(i===+el.dataset.i)b.classList.add('bad')});
  if(right){Q.ok++;sfx('hit')}else sfx('miss');
  setTimeout(()=>{Q.k++;if(Q.k<10){Q.q=qNew();qShow();return}
    const p=me(),best=p.st.prac.quiz,rec=best==null||Q.ok>best;if(rec)p.st.prac.quiz=Q.ok;
    // Das Quiz selbst bringt keine Münzen (der Server kennt es nicht, mit Konto wären sie beim Abgleich wieder weg). Es zählt für Tagesplan und Erfolg.
    const hadPlan=plan(p).items.some(i=>i.mode==='quiz'&&!i.done);if(Q.ok>0)markDone(p,'quiz',{});saveP();award(p);
    openModal(`<h2>${Q.ok}/10 richtig</h2><p class="soft" style="margin:6px 0 14px">${Q.ok===10?'Perfekt, du kennst die Wege.':Q.ok>=7?'Stark! Noch ein paar Wege üben.':'Übung macht den Meister. Im Spiel steht der Weg über deinen Pfeilen.'}${rec&&best!=null?' Neuer Bestwert!':''}</p><p class="${hadPlan&&Q.ok>0?'gold':'soft'}" style="margin-bottom:14px">${hadPlan&&Q.ok>0?'Zählt für deinen Tagesplan.':'Das Quiz bringt keine Münzen, zählt aber für den Tagesplan, wenn es dort steht.'}</p><div class="grid2"><button data-act="quiz">Nochmal</button><button class="btn-acc" data-act="coach">Zum Coach</button></div>`);drawTop()},right?650:1300)};
function valOf(s){return s.split(' · ').reduce((a,t)=>a+(t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t),0)}

/* ---------- Ansichten ---------- */
function scatter(p){const e=kamera(p);if(e.length<AB.zug)return'';const mw=k=>e.reduce((a,q)=>a+q[k],0)/e.length;
  const S=1.1;return`<svg viewBox="-60 -60 120 120" class="scat" role="img" aria-label="Streubild T20">
    <rect x="-60" y="-60" width="120" height="120" fill="#1a2862"/>
    <path d="M-60 -9 H60 M-60 9 H60" stroke="#e0312f" stroke-width="8" opacity=".55"/><line x1="-14" y1="-60" x2="-26" y2="60" stroke="#5269bd"/><line x1="14" y1="-60" x2="26" y2="60" stroke="#5269bd"/>
    <text x="-50" y="-44" fill="#d3dbfa" font-size="13">5</text><text x="44" y="-44" fill="#d3dbfa" font-size="13">1</text><text x="-7" y="-44" fill="#fff" font-size="13">20</text>
    ${e.map(([t,r])=>`<circle cx="${(t*S).toFixed(1)}" cy="${(-r*S).toFixed(1)}" r="2.6" fill="#2fe08b" opacity=".75"/>`).join('')}
    <circle cx="${(mw(0)*S).toFixed(1)}" cy="${(-mw(1)*S).toFixed(1)}" r="5" fill="none" stroke="#f5b93d" stroke-width="2"/></svg>`}
function planHtml(p,compact){const pl=plan(p),done=pl.items.filter(i=>i.done).length,tag=Schritt.liste(p);
  return`<section class="card col coachplan" style="gap:10px"><div class="row"><span class="label grow">${tag?'Dein Tag':'Dein Plan heute'}</span><span class="chip ${done===pl.items.length?'acc':''}">${done}/${pl.items.length}</span>${done<pl.items.length?'<span class="chip gold">+100</span>':''}</div>
  ${tag?tag.map((i,k)=>`<button class="li ${i.ok?'on':''}" data-act="csgo" data-m="${esc(i.m)}" data-n="${esc(i.o.n)}" data-v="${esc(i.o.v)}" ${i.ok?'disabled':''}><span class="ck">${i.ok?ICON('check',20):k+1}</span><div class="grow"><b>${esc(i.name)}</b><small>${esc(i.klein)}</small></div>${i.ok?'':'<span class="soft chev">'+ICON('chevron-right',20)+'</span>'}</button>`).join(''):pl.items.map((i,k)=>`<button class="li ${i.done?'on':''}" data-act="cgo" data-k="${k}" ${i.done?'disabled':''}><span class="ck">${i.done?ICON('check',20):k+1}</span><div class="grow"><b>${esc(i.name)}</b><small>${esc(i.why)}</small></div>${i.done?'':'<span class="soft chev">'+ICON('chevron-right',20)+'</span>'}</button>`).join('')}
  ${compact?'<button class="btn-ghost btn-sm" data-act="coach">Analyse ansehen</button>':''}</section>`}
function coachView(){const p=me(),a=analyse(p),m=a.m,pr=progress(p),z=m.zug,bild=scatter(p),offen=a.stand.filter(q=>q.fehlt);
  const top=a.list[0];
  openModal(`<div class="coach"><span class="label">Dein Coach</span><h2 style="margin:2px 0 4px">${top?esc(top.title):a.frueh?'Noch zu früh für ein Urteil':'Nichts Auffälliges'}</h2>
  <p class="soft" style="margin-bottom:12px">${top?esc(top.why):a.frueh?'Bei wenigen Würfen täuscht der Zufall. Tippe deine Pfeile auf der Scheibe ein oder nutz die Kamera, dann wird es genauer.':'Keine klare Schwäche gefunden. Bleib an deinem Plan dran.'}</p>
  ${top?`<div class="ctip"><b>Tipp</b><p>${esc(top.tip)}</p></div>`:''}
  ${planHtml(p)}
  ${offen.length?`<section class="card col" id="cFrueh" style="gap:4px"><h3>${top?'Hier ist es noch zu früh':'Das fehlt noch'}</h3>${offen.map(q=>`<div class="kvr"><span>${q.n}</span><b>noch ${q.fehlt} ${q.fehlt===1?q.e:q.w}</b></div>`).join('')}</section>`:''}
  ${m.t20n>=AB.zug?`<section class="card col" style="gap:8px"><div class="row"><h3 class="grow">Deine Pfeile auf die 20</h3><small class="soft">${Math.round(m.t20n)} Pfeile</small></div><div ${bild?'class="scatwrap"':''}>${bild}<div class="col" style="gap:6px">
    <div class="kvr"><span>In der 20</span><b>${pct(m.seg20)}</b></div><div class="kvr"><span>Triple</span><b>${pct(m.tr20)}</b></div><div class="kvr"><span>In 1 oder 5</span><b>${pct(m.nb20)}</b></div>
    ${bild?`<div class="kvr"><span>Zug</span><b>${z.x||z.y?[z.x<0?'links':z.x>0?'rechts':'',z.y>0?'hoch':z.y<0?'tief':''].filter(Boolean).join(' · '):z.reif?'kein klarer':'noch zu früh'}</b></div>`:''}</div></div>${bild?'<small class="soft">Das Bild zeigt nur Pfeile aus der Kamera.</small>':''}</section>`:''}
  ${a.list.length>1?`<section class="col" style="gap:8px"><h3>Daran kannst du noch arbeiten</h3>${a.list.slice(1).map(w=>`<div class="card col" style="gap:4px;padding:12px"><div class="row"><b class="grow">${esc(w.title)}</b><span class="sev" style="--s:${w.sev}"></span></div><small class="soft">${esc(w.why)}</small><small>${esc(w.tip)}</small></div>`).join('')}</section>`:''}
  ${a.pros.length?`<section class="col" style="gap:6px"><h3>Deine Stärken</h3><div class="row" style="flex-wrap:wrap;gap:6px">${a.pros.map(s=>`<span class="chip acc">${esc(s)}</span>`).join('')}</div></section>`:''}
  ${pr.length?`<section class="col" style="gap:8px"><h3>Fortschritt seit Start</h3>${pr.map(x=>`<div class="kvr"><span>${x.n}</span><b>${x.fehlt?`Start ${pct(x.b)} <span class="soft">noch zu früh</span>`:`${pct(x.b)} ${ICON('arrow-right',18)} ${pct(x.v)} <span class="${!x.d?'soft':x.d>0?'acc':'hot'}">${!x.d?'kein klarer Unterschied':ICON(x.d>0?'trend-up':'trend-down',18)}</span>`}</b></div>`).join('')}<small class="soft">Erfolge für Verbesserung zählen neue Würfe an mindestens drei Tagen, höchstens einer pro Woche.</small></section>`:''}
  <p class="soft" style="font-size:13px;margin-top:8px">Der Coach wertet nur Pfeile aus, die du auf der Scheibe tippst oder die die Kamera erkennt. Ob du zu einer Seite ziehst, sieht er nur mit der Kamera.</p></div>`)}
Object.assign(ACT,{
  coach:()=>coachView(),
  cgo:el=>{const p=me(),i=plan(p).items[+el.dataset.k];if(!i)return;closeModal();if(i.mode==='quiz')return ACT.quiz();
    if(G&&G.over===null&&!confirm('Das laufende Spiel wird ersetzt. Weiter?'))return;startGame(i.mode,{...i.o},[{kind:'p',pid:p.id,name:p.name}])}});
/* Startseite: Coach-Karte */
const _home=vHome;
vHome=function(){let h=_home();const p=me();if(!p)return h;const a=analyse(p),pl=plan(p),done=pl.items.filter(i=>i.done).length,top=a.list[0];
  const card=`<section class="coachcard" data-act="coach" role="button" tabindex="0"><div class="grow"><span class="label">Coach</span><b>${top?esc(top.title):'Dein Trainingsplan'}</b><small>${top?esc(top.why):p.st.darts?'Drei Übungen, passend zu deinem Spiel.':'Drei Übungen zum Einstieg. Je mehr du spielst, desto genauer wird dein Plan.'}</small></div><div class="cring" style="--f:${done/pl.items.length}"><b>${done}/${pl.items.length}</b></div></section>`;
  const i=h.indexOf('<section class="quests');return i>0?h.slice(0,i)+card+h.slice(i):h.replace('</div>',card+'</div>')};
/* Training: Plan oben, neue Übungen */
PRAC.push({id:'seg',d:'Zehn Aufnahmen auf eine Zahl. Einfach 1, Doppel 2, Triple 3 Punkte.',vars:[['20','20er'],['19','19er'],['18','18er']]},{id:'dfocus',d:'30 Pfeile auf ein Doppel. Jeder Treffer zählt.',vars:[['16','D16'],['20','D20'],['8','D8'],['10','D10'],['25','Bull']]});
const _vt=vTrain;
vTrain=function(){const p=me();let h=_vt();const qz=`<button class="mode-tile" data-act="quiz"><b>Checkout-Quiz</b><small>Zehn Aufgaben: Welcher Weg checkt den Rest?</small>${pracBest(p,'quiz')?`<span class="chip gold" style="margin-top:6px">Bestwert ${pracBest(p,'quiz')}</span>`:''}</button>`;
  h=h.replace('<div class="grid2">',planHtml(p,true)+'<div class="grid2">'+qz);return h};
/* Übungen mit Variante: seg/dfocus Option n */
const _pg=ACT.pracgo;
ACT.pracgo=el=>{const id=el.dataset.id;if(id==='seg'||id==='dfocus'){closeModal();const p=me();if(G&&G.over===null&&!confirm('Das laufende Spiel wird ersetzt. Weiter?'))return;return startGame(id,{n:+el.dataset.v},[{kind:'p',pid:p.id,name:p.name}])}return _pg(el)};
window.isOwnCloud=window.isOwnCloud||(()=>false);
})();
