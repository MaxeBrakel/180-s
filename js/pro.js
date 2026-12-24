/* 180's – Profi-Werkzeuge aus Community-Wünschen:
   Finish-Assistent mit Profi-Wegen, Plan B und Setup-Tipp, persönliche Doppelquote,
   Eingabe der Aufnahme-Summe mit Schnelltasten, Erklär-Tipps beim ersten Mal, Münz-Hilfe. */
(function(){
/* ---------- Finish-Assistent ---------- */
const DRANK=[20,16,18,8,12,10,14,19,17,4,6,15,13,11,9,7,5,3,2,1];
const DC={20:0,16:0,18:.5,8:.7,12:.9,10:1,14:1.4,4:1.6,6:1.8,19:2,17:2.2,15:2.4,13:2.6,11:2.8,9:3,7:3.2,5:3.4,3:3.6,2:3,1:3.5,25:3};
const TC={20:1,19:1.3,18:1.5,17:1.6,16:1.8,15:2};
const SETUPS=ALL.filter(d=>d.m);   // alles außer Miss
const favOf=()=>{try{const pt=G?.ps?.[G.cur];const p=pt?.kind==='p'?prof(pt.pid):null;return p?.st?.dbl||null}catch{return null}};
function dblCost(d,fav){
  let c=DC[d.n];
  const f=fav?.[d.n];if(f&&f[0]>=8){const r=f[1]/f[0];c-=Math.max(-2,Math.min(3,(r-.3)*8))}
  return c}
const setCost=d=>d.m===1?(d.n===25?2:.3):d.m===3?(TC[d.n]??2.6):d.n===25?3.5:4;
/* Gängige Profi-Wege (Double Out): mit drei Pfeilen bzw. zwei Pfeilen in der Hand */
const pd=t=>t.split(' ').map(x=>x==='B'?{n:25,m:2}:x==='25'?{n:25,m:1}:{n:+x.slice(1),m:{S:1,D:2,T:3}[x[0]]});
const STD3=Object.fromEntries(Object.entries({170:'T20 T20 B',167:'T20 T19 B',164:'T20 T18 B',161:'T20 T17 B',160:'T20 T20 D20',158:'T20 T20 D19',157:'T20 T19 D20',156:'T20 T20 D18',155:'T20 T19 D19',154:'T20 T18 D20',153:'T20 T19 D18',152:'T20 T20 D16',151:'T20 T17 D20',150:'T20 T18 D18',
  149:'T20 T19 D16',148:'T20 T20 D14',147:'T20 T17 D18',146:'T20 T18 D16',145:'T20 T15 D20',144:'T20 T20 D12',143:'T20 T17 D16',142:'T20 T14 D20',141:'T20 T19 D12',140:'T20 T20 D10',139:'T20 T13 D20',138:'T20 T18 D12',137:'T20 T19 D10',136:'T20 T20 D8',135:'T20 T17 D12',
  134:'T20 T14 D16',133:'T20 T19 D8',132:'T20 T16 D12',131:'T20 T13 D16',130:'T20 T18 D8',129:'T19 T16 D12',128:'T18 T14 D16',127:'T20 T17 D8',126:'T19 T19 D6',125:'25 T20 D20',124:'T20 T16 D8',123:'T19 T16 D9',122:'T18 T20 D4',121:'T20 T11 D14',120:'T20 S20 D20',
  119:'T19 T12 D13',118:'T20 S18 D20',117:'T20 S17 D20',116:'T20 S16 D20',115:'T20 S15 D20',114:'T20 S14 D20',113:'T20 S13 D20',112:'T20 S12 D20',111:'T20 S11 D20',109:'T20 S9 D20',108:'T20 S16 D16',106:'T20 S14 D16',105:'T20 S13 D16',103:'T19 S6 D20',102:'T20 S10 D16',99:'T19 S10 D16'}).map(([k,v])=>[k,pd(v)]));
const STD2=Object.fromEntries(Object.entries({110:'T20 B',107:'T19 B',104:'T18 B',101:'T17 B',100:'T20 D20',98:'T20 D19',97:'T19 D20',96:'T20 D18',95:'T19 D19',94:'T18 D20',93:'T19 D18',92:'T20 D16',91:'T17 D20',90:'T18 D18',89:'T19 D16',88:'T20 D14',87:'T17 D18',86:'T18 D16',85:'T15 D20',
  84:'T20 D12',83:'T17 D16',82:'T14 D20',81:'T19 D12',80:'T20 D10',79:'T19 D11',78:'T18 D12',77:'T19 D10',76:'T20 D8',75:'T17 D12',74:'T14 D16',73:'T19 D8',72:'T16 D12',71:'T13 D16',70:'T18 D8',69:'T19 D6',68:'T20 D4',67:'T17 D8',66:'T10 D18',65:'25 D20',64:'T16 D8',63:'T13 D12',62:'T10 D16',61:'T15 D8'}).map(([k,v])=>[k,pd(v)]));
const cache=new Map();
function routes(rem,left,fav){
  const key=rem+'|'+left+'|'+JSON.stringify(fav||0);if(cache.has(key))return cache.get(key);
  const out=[];const ends=FIN;
  for(const e of ends)if(val(e)===rem)out.push({r:[e],c:10+dblCost(e,fav)});
  if(left>=2)for(const a of SETUPS){const r=rem-val(a);if(r<2)continue;for(const e of ends)if(val(e)===r)out.push({r:[a,e],c:20+setCost(a)+dblCost(e,fav)})}
  if(left>=3&&rem>40)for(let i=0;i<SETUPS.length;i++)for(let k=i;k<SETUPS.length;k++){const a=SETUPS[i],b=SETUPS[k],r=rem-val(a)-val(b);if(r<2||r>50)continue;
    for(const e of ends)if(val(e)===r)out.push({r:[a,b,e],c:30+setCost(a)+setCost(b)+dblCost(e,fav)})}
  const std=(left>=3&&STD3[rem])||(left>=2&&STD2[rem]);
  if(std){const k=std.map(lab).join();const i=out.findIndex(x=>x.r.map(lab).join()===k);if(i>=0)out.splice(i,1);out.push({r:std,c:5})}
  out.sort((x,y)=>x.c-y.c);if(cache.size>4000)cache.clear();cache.set(key,out);return out}
const _finish=finish;
finish=function(rem,left,out){if(out!==2)return _finish(rem,left,out);const r=routes(rem,left,favOf());return r.length?r[0].r:null};
window.altRoute=(rem,left)=>{const r=routes(rem,left,favOf());if(r.length<2)return null;const f=lab(r[0].r[0]);const a=r.find(x=>lab(x.r[0])!==f&&x.r.length===r[0].r.length);return a?a.r:null};
/* Setup-Tipp, wenn kein Finish geht */
function stellTipp(rem,left){
  let best=null;
  for(const d of[{n:20,m:3},{n:19,m:3},{n:18,m:3},{n:17,m:3},{n:20,m:1},{n:19,m:1},{n:18,m:1},{n:16,m:1},{n:12,m:1},{n:10,m:1},{n:8,m:1}]){
    const l=rem-val(d);if(l<2)continue;
    const r1=routes(l,1,favOf())[0],r2=routes(l,2,favOf())[0],r3=routes(l,3,favOf())[0];
    const sc=left>1?(r1?r1.c:r2?r2.c+5:r3?r3.c+20:200):(r1?r1.c-5:r2?r2.c:r3?r3.c+8:200+l/10);
    if(!best||sc<best.sc)best={d,l,sc,r:r1||r2||r3}}
  // ganz kleiner ungerader Rest: mit einer kleinen Zahl auf ein Doppel stellen
  if(!best||best.sc>=200)for(const n of[1,3,5,7]){const l=rem-n,r=l>1&&routes(l,1,favOf())[0];if(r&&(!best||r.c<best.sc))best={d:{n,m:1},l,sc:r.c,r}}
  return !best||best.sc>=200?null:best}
window.stellTipp=stellTipp;
function setupTip(rem,left){const best=stellTipp(rem,left);if(!best)return null;
  return`Kein Finish. ${lab(best.d)} spielen, dann bleibt <b>${best.l}</b>${best.r?` (${best.r.r.map(lab).join(' · ')})`:''}`}
const _xh=MODES.x01.hint;
MODES.x01.hint=function(G,j){const h=_xh.call(this,G,j);if(j.win||j.bust||j.done)return h;
  const left=3-G.turn.length;
  if(h.fin&&G.o.out===2){const alt=altRoute(j.rem,left);
    const f=finish(j.rem,left,2),d1=f[0];
    let planB='';if(f.length>1&&d1.m===3){const miss={n:d1.n,m:1},l=j.rem-val(miss),r=l>1&&finish(l,left-1,2);planB=r?` · Plan B bei ${d1.n}: ${r.map(lab).join(' · ')}`:''}
    return{fin:`${f.map(lab).join(' · ')}${alt?`<small class="alt">oder ${alt.map(lab).join(' · ')}${planB}</small>`:planB?`<small class="alt">${planB.slice(3)}</small>`:''}`}}
  if(G.o.out===2&&j.rem<=230&&j.rem>1){const t=setupTip(j.rem,left);if(t)return{t:'',html:t}}
  return h};
/* updPlay: html-Tipps anzeigen */
const _upd=updPlay;
updPlay=function(){_upd();if(!G||view!=='game')return;const j=judge();
  // Pfeil korrigieren geht nur auf der Scheibe, auch wenn sonst Zahlen eingegeben werden. Wirft der Bot, bleiben die Zahlen stehen, aber gesperrt
  if(sel!==null&&G.over===null){document.getElementById('pad')?.remove();const b=$('board');if(b)b.style.display='';return}
  if(G.over!==null)return;if(cur().kind==='bot')return drawPad();
  if(G.mode==='x01'){const h=MODES.x01.hint(G,j);if(h.html){$('hint').className='setup';$('hint').innerHTML=h.html}}
  const a=$('hint').querySelector('small.alt');if(a)$('hint').appendChild(a);
  drawPad()};

/* ---------- Doppelquote ---------- */
const _throw=throwDart;
throwDart=function(d,src){
  let tgt=null,pi=null;
  if(G&&G.over===null&&G.mode==='x01'&&G.o.out===2&&src!=='bot'&&src!=='key'&&sel===null&&cur().kind!=='bot'){const j=judge();if(!j.done){const r=j.rem;if(r===50)tgt=25;else if(r<=40&&r%2===0)tgt=r/2;pi=G.cur}}
  // Korrektur eines Pfeils: Doppelquote mitkorrigieren (Treffer neu bewerten, weggefallene Pfeile austragen)
  const fix=G&&G.over===null&&sel!==null&&src!=='bot'&&src!=='cam'?{i:sel,pi:G.cur,old:G.turn.slice()}:null;
  const n0=G?.turn?.length;_throw(d,src);
  if(tgt&&G&&G.turn.length===n0+1){G.dbl=G.dbl||{};const m=G.dbl[pi]=G.dbl[pi]||{};const e=m[tgt]=m[tgt]||[0,0];e[0]++;if(d.m===2&&d.n===tgt)e[1]++;G.turn[n0].dt=tgt;saveG()}
  if(fix&&G&&G.turn[fix.i]&&G.turn[fix.i]!==fix.old[fix.i]){const hit=(x,t)=>x.m===2&&x.n===t?1:0,m=G.dbl?.[fix.pi]||{},o=fix.old[fix.i],nd=G.turn[fix.i];
    if(o.dt&&m[o.dt]){m[o.dt][1]+=hit(nd,o.dt)-hit(o,o.dt);nd.dt=o.dt}
    for(let k=G.turn.length;k<fix.old.length;k++){const x=fix.old[k];if(x.dt&&m[x.dt]){m[x.dt][0]--;m[x.dt][1]-=hit(x,x.dt)}}
    for(const e of Object.values(m)){e[0]=Math.max(0,e[0]);e[1]=Math.max(0,Math.min(e[0],e[1]))}saveG()}};
const _rec=recordGame;
recordGame=function(G){const r=_rec.apply(this,arguments);
  try{if(G.dbl)G.ps.forEach((pt,i)=>{const p=pt.kind==='p'&&prof(pt.pid);const m=G.dbl[i];if(!p||!m)return;const st=p.st;st.dbl=st.dbl||{};for(const[n,[a,h]]of Object.entries(m)){const e=st.dbl[n]=st.dbl[n]||[0,0];e[0]+=a;e[1]+=h}});saveP()}catch(e){console.warn(e)}
  return r};
const _stats=statsHtml;
statsHtml=function(p){let h=_stats(p);const db=p.st.dbl||{};const keys=[...DRANK.slice().sort((a,b)=>b-a),25];const any=Object.values(db).some(e=>e[0]);
  const fav=Object.entries(db).filter(([,e])=>e[0]>=5).sort((a,b)=>b[1][1]/b[1][0]-a[1][1]/a[1][0])[0];
  const box=`<section class="card col" style="gap:10px"><div class="row"><h3 class="grow">Doppelquote</h3>${fav?`<span class="chip acc">Lieblingsdoppel ${fav[0]==='25'?'Bull':'D'+fav[0]} · ${Math.round(fav[1][1]/fav[1][0]*100)}%</span>`:''}</div>
    ${any?`<div class="dgrid">${keys.map(n=>{const e=db[n]||[0,0],r=e[0]?e[1]/e[0]:null;return`<div style="--q:${r??0}" class="${r==null?'na':''}"><b>${n===25?'Bull':'D'+n}</b><span>${r==null?'–':Math.round(r*100)+'%'}</span><small>${e[1]}/${e[0]}</small></div>`}).join('')}</div>
    <p class="soft" style="font-size:13px">Gezählt wird jeder Pfeil, wenn ein Doppel zum Checken übrig war. Der Finish-Assistent bevorzugt deine starken Doppel.</p>`
    :'<p class="soft">Spiel ein X01 mit Double Out. Dann siehst du hier, welche Doppel dir liegen, und der Finish-Assistent rechnet damit.</p>'}</section>`;
  return h+box};

/* ---------- Zahleneingabe (Aufnahme-Summe) ---------- */
const NOPE=new Set([163,166,169,172,173,175,176,178,179]);
let pad='';
const LIST=[...ALL.filter(d=>d.m===1&&d.n<25).sort((a,b)=>b.n-a.n),{n:25,m:1},...ALL.filter(d=>d.m===3),...ALL.filter(d=>d.m===2),{n:0,m:0}];
const tier=d=>!d.m?.2:d.m===1?(d.n===25?.5:0):d.m===3?1:d.n===25?1.5:1.2;
function split(S){let best=null;
  for(let a=0;a<LIST.length;a++)for(let b=a;b<LIST.length;b++){const r=S-val(LIST[a])-val(LIST[b]);if(r<0)continue;
    for(let c=b;c<LIST.length;c++){if(val(LIST[c])!==r)continue;const ds=[LIST[a],LIST[b],LIST[c]],cost=ds.reduce((s,d)=>s+tier(d)+(d.n===20||!d.m?0:.01),0);if(!best||cost<best.c)best={ds,c:cost}}}
  return best?.ds.sort((x,y)=>val(y)-val(x))||null}
const padOn=()=>SET.pad&&G&&G.mode==='x01'&&G.over===null;
function enter(S,darts){
  if(!G||G.turn.length||cur().kind==='bot')return;
  const j=judge(),rem=j.rem,out=G.o.out;let ds,bust=false;
  if(darts){ds=finish(rem,darts,out);if(!ds)return toast('So geht das Finish nicht.');
    ds=ds.slice();while(ds.length<darts)ds.unshift({n:0,m:0})}   // Pfeilanzahl wie angegeben (Fehlwürfe vorweg)
  else{if(S>180||NOPE.has(S))return toast(`${S} kann man mit drei Pfeilen nicht werfen.`);
    if(S===rem&&[1,2,3].some(n=>finish(rem,n,out)))return checkModal(rem);
    ds=split(S);if(!ds)return toast('Ungültige Summe.');
    // Überworfen: zu viel, Rest 1 ohne Single Out, oder Rest genau getroffen, aber nicht checkbar.
    // Reihenfolge so wählen, dass kein Zwischenstand versehentlich als Checkout zählt.
    bust=S>=rem||(out!==1&&rem-S===1);
    if(bust){const P=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(p=>p.map(i=>ds[i]));ds=P.find(o=>!x01run(G,rem,o,out).win)||[{n:0,m:0},{n:0,m:0},{n:0,m:0}]}}
  const s=say;say=()=>{};
  try{for(const d of ds)throwDart({...d},'key')}finally{say=s}
  const k=judge();if(k.win)say(`Game shot! ${cur().name}`);else if(k.bust||bust)say('Überworfen');else callScore(k.sum);
  pad='';const g0=G;setTimeout(()=>{if(G!==g0)return;if(G&&G.turn.length&&judge().done&&G.over===null)next();else if(G&&G.over!==null)updPlay()},450)}
/* Eine Summe ist eine Eingabe: „Rückgängig“ nimmt sie ganz zurück, nicht jeden der angenommenen Pfeile einzeln */
const _undo=undo;
undo=function(){_undo.apply(this,arguments);while(padOn()&&!G.online&&HIST.length&&G.turn.length&&G.turn.every(d=>d.src==='key'))_undo.apply(this,arguments)};
function checkModal(rem){const opts=[1,2,3].filter(n=>finish(rem,n,G.o.out));
  if(opts.length===1)return enter(rem,opts[0]);
  openModal(`<h2>Gecheckt! ${ICON('dart',24)}</h2><p class="soft" style="margin:6px 0 14px">Mit wie vielen Pfeilen hast du ${rem} gecheckt?</p><div class="grid3">${opts.map(n=>`<button class="btn-acc" data-act="padco" data-n="${n}">${n}</button>`).join('')}</div>`)}
function drawPad(){
  let el=document.getElementById('pad');const brd=$('board');
  if(!padOn()){if(el)el.remove();if(brd)brd.style.display='';return}
  if(brd)brd.style.display='none';
  if(!el){el=document.createElement('div');el.id='pad';$('pRight').prepend(el)}
  const j=judge(),rem=j.rem,can=!G.turn.length&&cur().kind!=='bot';const bot=cur().kind==='bot',fin=!bot&&rem<=180&&finish(rem,3,G.o.out);   // ohne Double Out gehen auch 171, 174, 177 und 180
  const n=+pad||0,bad=pad&&(n>180||NOPE.has(n));
  el.innerHTML=`<div class="pdisp ${bad?'bad':''}"><span class="label">${can?'Aufnahme eingeben':bot?esc(cur().name)+' wirft':'Erst die Pfeile oben fertig'}</span><b class="num">${pad||'0'}</b>${pad&&!bad&&n<=rem?`<small>Rest ${rem-n}</small>`:''}</div>
  <div class="quick">${[26,41,45,60,81,85,100,140,180].map(v=>`<button data-act="padq" data-v="${v}" ${can&&v<=rem?'':'disabled'}>${v}</button>`).join('')}</div>
  <div class="keys">${[1,2,3,4,5,6,7,8,9].map(v=>`<button data-act="padk" data-v="${v}" ${can?'':'disabled'}>${v}</button>`).join('')}
  <button data-act="padx" ${can?'':'disabled'} aria-label="Löschen">${ICON('backspace',24)}</button><button data-act="padk" data-v="0" ${can?'':'disabled'}>0</button><button class="btn-acc" data-act="padok" ${can?'':'disabled'}>OK</button></div>
  <div class="padrow"><button class="bustbtn" data-act="padq" data-v="0" ${can?'':'disabled'}>Überworfen / 0</button>${fin?`<button class="checkbtn" data-act="padcheck" ${can?'':'disabled'}>${ICON('check',20)}Gecheckt (${rem})</button>`:''}</div>`}
Object.assign(ACT,{
  padk:el=>{if(pad.length<3)pad=(pad==='0'?'':pad)+el.dataset.v;drawPad()},
  padx:()=>{pad=pad.slice(0,-1);drawPad()},
  padq:el=>enter(+el.dataset.v),
  padok:()=>enter(+pad||0),
  padcheck:()=>checkModal(judge().rem),
  padco:el=>{closeModal();enter(0,+el.dataset.n)},
  padtog:()=>{SET.pad=!SET.pad;saveS();pad='';updPlay();const b=document.getElementById('padTog');if(b)b.textContent=SET.pad?'Scheibe':'Zahlen';if(SET.pad)tip('pad')}
});
/* Umschalter im Spiel */
const _vGame=vGame;
vGame=function(){let h=_vGame();if(!G||G.mode!=='x01')return h;
  return h.replace('<button class="btn-sm" data-act="voice" id="vBtn"></button>','<button class="btn-sm" data-act="padtog" id="padTog">'+(SET.pad?'Scheibe':'Zahlen')+'</button><button class="btn-sm" data-act="voice" id="vBtn"></button>')};
/* Tastatur am Tablet/PC */
document.addEventListener('keydown',e=>{if(!padOn()||view!=='game'||!document.getElementById('modal')?.hidden||/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(/^\d$/.test(e.key)){if(pad.length<3)pad+=e.key;drawPad()}else if(e.key==='Backspace'){pad=pad.slice(0,-1);drawPad()}else if(e.key==='Enter'){e.preventDefault();enter(+pad||0)}});   // sonst löst Enter auch den zuletzt geklickten Knopf aus (Zahlen/Scheibe)

/* ---------- Erklär-Tipps beim ersten Mal ---------- */
const TIPS={
  home:['Willkommen bei 180’s','Die große Karte startet sofort ein 501. Einen Gegner suchst du dir unter <b>Gegen Bot</b> oder <b>Spielen</b> aus. Mit der <b>Kamera</b> zählt 180’s deine Pfeile selbst. Gute Aufnahmen, Finishes und Siege bringen Münzen für den Shop.'],
  game:['So zählst du',()=>'Tippe auf die Scheibe, <b>wo dein Pfeil steckt</b>. Falsch getippt? Den Pfeil oben antippen und neu tippen.'+(G?.mode==='x01'?' Lieber nur die Summe eingeben? Oben auf <b>Zahlen</b>.':'')+' Mit der <b>Kamera</b> zählt 180’s von selbst.'],
  pad:['Zahleneingabe','Summe der drei Pfeile eintippen und OK oder eine Schnelltaste. Beim Finish auf <b>Gecheckt</b>. Die Doppelquote zählt nur, wenn du auf der Scheibe tippst.'],
  play:['Spiel einrichten','Modus und Länge wählen, dann Mitspieler dazu: Gäste, Bots oder Freunde mit Konto über <b>Einchecken</b>. Ungleich stark? Mit <b>Vorgabe</b> startet der Schwächere mit weniger Punkten.'],
  shop:['Der Shop','Neue Kollektionen kommen und gehen. Jedes Teil siehst du vorher in 3D an deiner Figur. Münzen verdienst du beim Spielen. Mehr dazu unten unter „Wie verdiene ich Münzen?“.'],
  train:['Training','Jede Übung hat einen Bestwert. Ein neuer Bestwert bringt Münzen extra.']};
const seen=()=>store.get('tips')||{};
function tip(k){const s=seen();if(s[k]||document.getElementById('coach')?.dataset.k===k||!TIPS[k]||!document.getElementById('modal')?.hidden)return;
  document.getElementById('coach')?.remove();
  const el=document.createElement('div');el.id='coach';el.dataset.k=k;el.setAttribute('role','dialog');el.innerHTML=`<b>${TIPS[k][0]}</b><p>${typeof TIPS[k][1]==='function'?TIPS[k][1]():TIPS[k][1]}</p><button class="btn-acc btn-sm" data-act="tipok" data-k="${k}">Verstanden</button>`;
  document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('on'))}
window.tip=tip;
document.addEventListener('pointerdown',e=>{const c=document.getElementById('coach');if(c&&!c.contains(e.target))ACT.tipok({dataset:{k:c.dataset.k}})},true);
ACT.tipok=el=>{const s=seen();s[el.dataset.k]=1;store.set('tips',s);const c=document.getElementById('coach');if(c){c.classList.remove('on');setTimeout(()=>c.remove(),250)}};
ACT.tipreset=()=>{store.set('tips',{});toast('Tipps werden wieder angezeigt.')};
const _go=go;go=function(v,a){_go(v,a);const c=document.getElementById('coach');if(c&&c.dataset.k!==view&&!(c.dataset.k==='pad'&&view==='game'))c.remove();if(['home','game','play','shop','train'].includes(view))setTimeout(()=>{if(['home','game','play','shop','train'].includes(view))tip(view)},700)};

/* ---------- Münz-Hilfe ---------- */
/* Mit Online-Konto rechnet der Server ab, ohne Konto recordGame mit denselben Beträgen aus js/coins.js.
   Was nur ohne Konto gilt (Tagesgrenze, Mindestwert, getippte Erfolge), steht auch nur dort. */
const coinRules=on=>{const C=COINR,F=[...C.fin].reverse();return[
  ['Finish',on?`${F[0][1]} bis ${C.fin[0][1]}, je höher das Finish, desto mehr`:F.map(([v,c],k)=>`${k===F.length-1?v:v+' bis '+(F[k+1][0]-1)}: ${c}`).join(' · ')],
  ['Aufnahmen',`100+: ${C.v100} · 140+: ${C.v140} · 180: ${C.v180} · drei 180er in einem Leg: +${C.trio}`],
  ['Legs und Siege',`Jedes Leg ${C.leg}, jeder Matchsieg ${C.win}`],
  ['Bots',`Eine Stufe zum ersten Mal schlagen: ${C.bot} × Stufe`],
  ['Training',`Übung beenden ${C.prac}, neuer Bestwert ${C.best}${on?'':`. Scoring zählt ab Ø ${C.minRes.scoring}, der Bestwert einmal am Tag je Übung und höchstens ${C.bestDay}-mal am Tag.`}`],
  ['Tagesaufgaben','Drei Aufgaben jeden Tag auf der Startseite, je 50 bis 100'],
  ['Coach','Ganzer Tagesplan 100'],
  ['Serie',`Jeden Tag spielen: +${C.streak} % pro Tag auf deine Spiel-Münzen, bis +${C.streakMax} %`],
  ['Level',`Jeder Aufstieg ${C.level}`],
  ['Rekord-Darts',`9-Darter ${C.nine}, 10-Darter ${C.ten} (nur mit Kamera)`],
  ['Erfolge',on?'Einmalig, die Beträge stehen im Profil':`Einmalig, die Beträge stehen im Profil. Große Leistungen zahlen nur mit Kamera voll, eingetippt gibt es ${ACH_TYPED}.`]]};
ACT.coinhelp=()=>{const on=!!me()?.cloud;openModal(`<h2>Münzen verdienen</h2><p class="soft" style="margin:6px 0 14px">Alles, was im echten Spiel zählt, bringt Münzen. Mit Kamera gezählte Spiele bringen das 1,5-fache.</p>
<div class="list">
${coinRules(on).map(([a,b])=>`<div class="li"><div class="grow"><b>${a}</b><small>${b}</small></div></div>`).join('')}
</div><p class="soft" style="font-size:13px;margin-top:10px">Ab ${COINR.half} Münzen aus Spielen am Tag zählen weitere Spiele nur noch halb${on?'':`, bei ${COINR.cap} ist für den Tag Schluss`}.</p>`)};
const _vShop=vShop;
vShop=function(){return _vShop()+`<div class="wrap" style="padding-top:0"><button class="btn-ghost" data-act="coinhelp" style="width:100%">Wie verdiene ich Münzen?</button></div>`};
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const m=document.querySelector('#modal [role=dialog]');if(!m)return;
  const box=document.createElement('div');box.className='list';box.style.marginTop='12px';
  box.innerHTML=`<button class="li${SET.pad?' on':''}" data-act="padtogS"><div class="grow"><b>Zahleneingabe im X01</b><small>Summe statt Scheibe eintippen</small></div><b>${SET.pad?'An':'Aus'}</b></button><button class="li" data-act="tipreset"><div class="grow"><b>Erklär-Tipps wieder zeigen</b></div></button>`;
  m.appendChild(box)};
ACT.padtogS=()=>{SET.pad=!SET.pad;saveS();settingsModal()};
if(['home','play','shop','train'].includes(view))setTimeout(()=>tip(view),900);
})();
