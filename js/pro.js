/* 180's – Profi-Werkzeuge aus Community-Wünschen:
   Finish-Assistent mit Profi-Wegen, Plan B und Setup-Tipp, persönliche Doppelquote,
   Eingabe der Aufnahme-Summe mit Schnelltasten, Erklär-Tipps beim ersten Mal, Münz-Hilfe. */
(function(){
/* ---------- Finish-Assistent ---------- */
const DRANK=[20,16,18,8,12,10,14,19,17,4,6,15,13,11,9,7,5,3,2,1];
const DC={20:0,16:0,18:.5,8:.7,12:.9,10:1,14:1.4,4:1.6,6:1.8,19:2,17:2.2,15:2.4,13:2.6,11:2.8,9:3,7:3.2,5:3.4,3:3.6,2:3,1:3.5,25:3};
const TC={20:1,19:1.3,18:1.5,17:1.6,16:1.8,15:2};
const SETUPS=ALL.filter(d=>d.m);   // alles außer Miss
const setCost=d=>d.m===1?(d.n===25?2:.3):d.m===3?(TC[d.n]??2.6):d.n===25?3.5:4;
/* Übliche Wege (Double Out), je nachdem wie viele Pfeile noch in der Hand sind.
   Grundsätze: Bull nur mit dem letzten Pfeil (50 mit zwei oder drei Pfeilen ist 10, D20, darum auch 110 zu dritt T20, 10, D20).
   Nach einem Treffer geht derselbe Weg weiter. Einzige Ausnahme ist 121: T20 T11 D14 lässt bei einfacher 11 das Bull,
   ein nackter Rest 61 mit zwei Pfeilen wird über 25 D18 gespielt.
   Steht nur der erste Pfeil da, bleibt danach ein Rest bis 60 und der wird wie dort gespielt (Zahl, dann Doppel). */
const pd=t=>t.split(' ').map(x=>x==='B'?{n:25,m:2}:x==='25'?{n:25,m:1}:/^\d/.test(x)?{n:+x,m:1}:{n:+x.slice(1),m:{D:2,T:3}[x[0]]});
const tab=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,pd(v)]));
const STD2=tab({110:'T20 B',107:'T19 B',104:'T18 B',101:'T17 B',100:'T20 D20',98:'T20 D19',97:'T19 D20',96:'T20 D18',95:'T19 D19',94:'T18 D20',93:'T19 D18',92:'T20 D16',91:'T17 D20',90:'T18 D18',89:'T19 D16',88:'T20 D14',87:'T17 D18',86:'T18 D16',85:'T15 D20',
  84:'T20 D12',83:'T17 D16',82:'T14 D20',81:'T19 D12',80:'T20 D10',79:'T13 D20',78:'T18 D12',77:'T19 D10',76:'T20 D8',75:'T17 D12',74:'T14 D16',73:'T19 D8',72:'T16 D12',71:'T13 D16',70:'T18 D8',69:'T19 D6',68:'T20 D4',67:'T17 D8',66:'T16 D9',65:'25 D20',64:'T16 D8',63:'T13 D12',62:'T10 D16',61:'25 D18'});
const STD3=tab({170:'T20 T20 B',167:'T20 T19 B',164:'T20 T18 B',161:'T20 T17 B',160:'T20 T20 D20',158:'T20 T20 D19',157:'T20 T19 D20',156:'T20 T20 D18',155:'T20 T19 D19',154:'T20 T18 D20',153:'T20 T19 D18',152:'T20 T20 D16',151:'T20 T17 D20',150:'T20 T18 D18',
  149:'T20 T19 D16',148:'T20 T20 D14',147:'T20 T17 D18',146:'T20 T18 D16',145:'T20 T15 D20',144:'T20 T20 D12',143:'T20 T17 D16',142:'T20 T14 D20',141:'T20 T19 D12',140:'T20 T20 D10',139:'T20 T13 D20',138:'T20 T18 D12',137:'T20 T19 D10',136:'T20 T20 D8',135:'T20 T17 D12',
  134:'T20 T14 D16',133:'T20 T19 D8',132:'T20 T16 D12',131:'T20 T13 D16',130:'T20 T18 D8',129:'T19 T16 D12',128:'T18 T14 D16',127:'T20 T17 D8',126:'T19 T19 D6',125:'25 T20 D20',124:'T20 T16 D8',123:'T19 T16 D9',122:'T18 T20 D4',121:'T20 T11 D14',120:'T20',
  119:'T19 T10 D16',118:'T20',117:'T20',116:'T20',115:'T20',114:'T20',113:'T20',112:'T20',111:'T20',110:'T20',109:'T20',108:'T20',107:'T19',106:'T20',105:'T20',104:'T18',103:'T19',102:'T20',101:'T20',99:'T19',79:'T19 D11',66:'T10 D18',61:'T15 D8'});
/* Die gängige zweite Möglichkeit mit gleich vielen Pfeilen, 0 heißt: keine, die man empfehlen würde */
const ALT2=tab({79:'T19 D11',70:'T20 D5',68:'T18 D7',66:'T10 D18',65:'T15 D10',62:'T12 D13',61:'T11 D14'});
const ALT3=Object.assign(tab({157:'T19 T20 D20',155:'T19 T20 D19',142:'T19 T15 D20',141:'T19 T20 D12',139:'T19 T14 D20',136:'T19 T19 D11',135:'25 T20 B',134:'T19 T19 D10',133:'T19 T20 D8',132:'B B D16',131:'T19 T14 D16',129:'T20 T19 D6',126:'T20 T16 D9',123:'T20 T13 D12',121:'25 T20 D18',
  110:'T19 13 D20',107:'T20 15 D16',104:'T19 15 D16',101:'T17 10 D20',82:'B D16',79:'T13 D20',78:'T20 D9',77:'T15 D16',76:'T16 D14',75:'T15 D15',73:'T15 D14',72:'T20 D6',71:'T17 D10',70:'T10 D20',69:'T15 D12',68:'T16 D10',66:'T14 D12',65:'T19 D4',64:'T14 D11',63:'T17 D6',62:'T14 D10',61:'25 D18',7:'1 D3'}),
  {158:0,120:0,100:0,98:0,95:0,60:0,59:0,58:0});
const PREF={46:'6',50:'10'};   // gleich gute Doppel, aber dieser Weg ist der übliche
const cache=new Map();
const standard=(rem,left)=>{const s=(left>=3&&STD3[rem])||(left>=2&&STD2[rem]);return s?s.length<2?[s[0],...routes(rem-val(s[0]),left-1)[0].r]:s:null};
/* Der übliche Weg, für alle gleich */
const ueblich=(rem,left)=>rem<2||rem>170||left<1?null:standard(rem,left)||(rem<=60?routes(rem,left)[0]?.r:null)||null;
function routes(rem,left){
  const key=rem+'|'+left;if(cache.has(key))return cache.get(key);
  const out=[];const ends=FIN;
  for(const e of ends)if(val(e)===rem)out.push({r:[e],c:(rem===50&&left>1?26:10)+DC[e.n]});
  // bis 60 reicht eine einfache Zahl, darüber braucht es ein Triple oder das Bull
  if(left>=2)for(const a of SETUPS){const r=rem-val(a);if(r<2||rem<=60&&a.m!==1)continue;for(const e of ends)if(val(e)===r)out.push({r:[a,e],c:20+setCost(a)+DC[e.n]-(lab(a)===PREF[rem]?.1:0)})}
  if(left>=3&&rem>98)for(let i=0;i<SETUPS.length;i++)for(let k=i;k<SETUPS.length;k++){const a=SETUPS[i],b=SETUPS[k],r=rem-val(a)-val(b);if(r<2||r>50)continue;
    for(const e of ends)if(val(e)===r)out.push({r:[a,b,e],c:30+setCost(a)+setCost(b)+DC[e.n]})}
  const std=standard(rem,left);
  if(std){const k=std.map(lab).join();const i=out.findIndex(x=>x.r.map(lab).join()===k);if(i>=0)out.splice(i,1);out.push({r:std,c:5})}
  out.sort((x,y)=>x.c-y.c);cache.set(key,out);return out}
const _finish=finish;
finish=function(rem,left,out){
  if(out===3&&rem===50&&left>1)return pd('10 D20');   // auch bei Master Out: Bull nur mit dem letzten Pfeil
  if(out!==2)return _finish(rem,left,out);
  return window.Stil?.weg(rem,left)||ueblich(rem,left)};
/* Zweite Möglichkeit zum üblichen Weg */
function zweite(rem,left){const b=ueblich(rem,left);if(!b)return null;const f=lab(b[0]),t=left<3&&ALT2[rem]||ALT3[rem];if(t===0)return null;
  if(t&&t.length===b.length&&lab(t[0])!==f)return t;
  return routes(rem,left).find(x=>lab(x.r[0])!==f&&x.r.length===b.length)?.r||null}
// Spielt jemand seinen eigenen Weg, ist der übliche die zweite Möglichkeit
window.altRoute=(rem,left)=>window.Stil?.grund(rem,left)?.u||zweite(rem,left);
/* Wohin, wenn mit den Pfeilen in der Hand kein Finish geht: derselbe erste Pfeil wie beim üblichen Weg.
   Bis 60 stellt er ein Doppel, darüber lässt auch die einfache Zahl einen guten Rest. */
function stellUeblich(rem,left){
  let d={n:20,m:3};
  if(rem<=118){const r=ueblich(rem,rem<=60?2:3);if(!r)return null;d=r[0]}
  // letzter Pfeil: Lässt die einfache 20 eine Zahl ohne Finish stehen, auf die 19 oder 18 wechseln
  else if(left===1&&!ueblich(rem-20,3)&&rem-20<=170){const n=[19,18].find(n=>ueblich(rem-n,3)&&ueblich(rem-3*n,3));if(n)d={n,m:3}}
  const l=rem-val(d);return ueblich(l,3)?{d,l}:null}
function stellTipp(rem,left){const u=stellUeblich(rem,left);if(!u)return null;const e=window.Stil?.stell(rem,left),d=e||u.d,l=rem-val(d);
  return{d,l,r:{r:left>1&&finish(l,left-1,2)||finish(l,3,2)}}}
// bull: Rest, bei dem auch der Anfang aufs Bull oder die 25 üblich ist
window.Ueblich={weg:ueblich,alle:routes,alt:zweite,stell:stellUeblich,bull:(rem,left)=>{const t=left<3&&ALT2[rem]||ALT3[rem];return t&&t[0].n===25?t[0]:null}};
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
  if(G&&G.over===null&&G.mode==='x01'&&G.o.out===2&&src!=='bot'&&src!=='key'&&sel===null&&cur().kind!=='bot'){const j=judge();if(!j.done){const r=j.rem;if(r===50){if(G.turn.length===2||d.n===25)tgt=25}else if(r<=40&&r%2===0)tgt=r/2;pi=G.cur}}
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
  try{if(G.dbl)G.ps.forEach((pt,i)=>{const p=pt.kind==='p'&&prof(pt.pid);const m=G.dbl[i];if(!p||!m)return;const st=p.st;st.dbl=st.dbl||{};if(window.Stil)st.dblR=Stil.merke(st,m);for(const[n,[a,h]]of Object.entries(m)){const e=st.dbl[n]=st.dbl[n]||[0,0];e[0]+=a;e[1]+=h}});saveP()}catch(e){console.warn(e)}
  return r};
const _stats=statsHtml;
statsHtml=function(p){let h=_stats(p);const db=p.st.dbl||{};const keys=[...DRANK.slice().sort((a,b)=>b-a),25];const any=Object.values(db).some(e=>e[0]);
  const fav=Object.entries(db).filter(([,e])=>e[0]>=5).sort((a,b)=>b[1][1]/b[1][0]-a[1][1]/a[1][0])[0];
  const box=`<section class="card col" style="gap:10px"><div class="row"><h3 class="grow">Doppelquote</h3>${fav?`<span class="chip acc">Lieblingsdoppel ${fav[0]==='25'?'Bull':'D'+fav[0]} · ${Math.round(fav[1][1]/fav[1][0]*100)}%</span>`:''}</div>
    ${any?`<div class="dgrid">${keys.map(n=>{const e=db[n]||[0,0],r=e[0]?e[1]/e[0]:null;return`<div style="--q:${r??0}" class="${r==null?'na':''}"><b>${n===25?'Bull':'D'+n}</b><span>${r==null?'–':Math.round(r*100)+'%'}</span><small>${e[1]}/${e[0]}</small></div>`}).join('')}</div>
    <p class="soft" style="font-size:13px">Gezählt wird jeder Pfeil, wenn ein Doppel zum Checken übrig war.</p>`
    :'<p class="soft">Spiel ein X01 mit Double Out. Dann siehst du hier, welche Doppel dir liegen, und deine Finish-Wege richten sich danach.</p>'}</section>`;
  const S=any&&window.Stil?.block(p),wg=r=>r.map(lab).join(' · ');
  return h+box+(S?`<section class="card col" id="besteD" style="gap:10px"><h3>Deine besten Doppel</h3>
    ${S.l.length?`<div class="dgrid beste">${S.l.map(d=>`<div style="--q:${d.h/d.a}"><b>D${d.n}</b><span>${Math.round(d.h/d.a*100)}%</span><small>${d.h} von ${d.a}</small></div>`).join('')}</div>`:''}
    <p class="soft">${S.t}</p>${S.w.length?`<ul class="meinweg">${S.w.map(w=>`<li><b>Rest ${w.r}: ${wg(w.weg)}</b><small>Statt ${wg(w.u)} mit ${w.k===2?'zwei':'drei'} Pfeilen. ${w.t}.</small></li>`).join('')}</ul>`:''}</section>`:'')};

/* ---------- Zahleneingabe (Aufnahme-Summe) ---------- */
const NOPE=new Set([163,166,169,172,173,175,176,178,179]);
let pad='',letzteQ=null;
const LIST=[...ALL.filter(d=>d.m===1&&d.n<25).sort((a,b)=>b.n-a.n),{n:25,m:1},...ALL.filter(d=>d.m===3),...ALL.filter(d=>d.m===2),{n:0,m:0}];
const tier=d=>!d.m?.2:d.m===1?(d.n===25?.5:0):d.m===3?1:d.n===25?1.5:1.2;
function split(S){let best=null;
  for(let a=0;a<LIST.length;a++)for(let b=a;b<LIST.length;b++){const r=S-val(LIST[a])-val(LIST[b]);if(r<0)continue;
    for(let c=b;c<LIST.length;c++){if(val(LIST[c])!==r)continue;const ds=[LIST[a],LIST[b],LIST[c]],cost=ds.reduce((s,d)=>s+tier(d)+(d.n===20||!d.m?0:.01),0);if(!best||cost<best.c)best={ds,c:cost}}}
  return best?.ds.sort((x,y)=>val(y)-val(x))||null}
// Vor dem ersten Doppel (Double In) zählt man auf der Scheibe, dann nimmt auch die Tastatur keine Summe an
const padOn=()=>SET.pad&&G&&G.mode==='x01'&&G.over===null&&!(G.o.in===2&&!cur().drin);
function enter(S,darts){
  if(!G||G.turn.length||cur().kind==='bot')return;
  const j=judge(),rem=j.rem,out=G.o.out;let ds,bust=false;
  if(darts){ds=finish(rem,darts,out);if(!ds)return toast('Mit so vielen Pfeilen geht dieses Finish nicht.');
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
  const k=judge();if(k.win)say(`Game shot! ${cur().name}`);else if(k.bust||bust)say('Überworfen');else callScore(k.sum,-1);
  pad='';const g0=G;setTimeout(()=>{if(G!==g0)return;if(G&&G.turn.length&&judge().done&&G.over===null)next();else if(G&&G.over!==null)updPlay()},450)}
/* Eine Summe ist eine Eingabe: „Rückgängig“ nimmt sie ganz zurück, nicht jeden der angenommenen Pfeile einzeln */
const _undo=undo;
undo=function(){_undo.apply(this,arguments);while(padOn()&&!G.online&&HIST.length&&G.turn.length&&G.turn.every(d=>d.src==='key'))_undo.apply(this,arguments)};
function checkModal(rem){const opts=[1,2,3].filter(n=>finish(rem,n,G.o.out));
  if(opts.length===1)return enter(rem,opts[0]);
  openModal(`<h2>Gecheckt! ${ICON('dart',24)}</h2><p class="soft" style="margin:6px 0 14px">Mit wie vielen Pfeilen hast du ${rem} gecheckt?</p><div class="grid3">${opts.map(n=>`<button class="btn-acc" data-act="padco" data-n="${n}">${n}</button>`).join('')}</div>`)}
// Zweimal OK getippt: Die leere Eingabe wäre sonst eine 0 für den nächsten Spieler
const padOk=()=>{if(pad||!zuFrueh())enter(+pad||0)};
function drawPad(){
  let el=document.getElementById('pad');const brd=$('board');
  const auf=!!padOn()&&!G.turn.length&&cur().kind!=='bot';$('bNext')?.classList.toggle('ruhig',auf);   // Solange man tippt, ist nur OK rot
  if(!padOn()){if(el)el.remove();if(brd)brd.style.display='';return}
  if(brd)brd.style.display='none';
  if(!el){el=document.createElement('div');el.id='pad';$('pRight').prepend(el)}
  const j=judge(),rem=j.rem,can=!G.turn.length&&cur().kind!=='bot';const bot=cur().kind==='bot',fin=!bot&&rem<=180&&finish(rem,3,G.o.out);   // ohne Double Out gehen auch 171, 174, 177 und 180
  const n=+pad||0,bad=pad&&(n>180||NOPE.has(n));
  el.innerHTML=`<div class="pdisp ${bad?'bad':''}"><span class="label">${can?'Aufnahme eingeben':bot?esc(cur().name)+' wirft':'Erst diese Aufnahme beenden'}</span><b class="num">${pad||'0'}</b>${can&&pad&&!bad&&n<=rem?`<small>Rest ${rem-n}</small>`:''}</div>
  <div class="quick">${[26,41,45,60,81,85,100,140,180].map(v=>`<button data-act="padq" data-v="${v}" ${can&&v<=rem?'':'disabled'}>${v}</button>`).join('')}</div>
  <div class="keys">${[1,2,3,4,5,6,7,8,9].map(v=>`<button data-act="padk" data-v="${v}" ${can?'':'disabled'}>${v}</button>`).join('')}
  <button data-act="padx" ${can?'':'disabled'} aria-label="Löschen">${ICON('backspace',24)}</button><button data-act="padk" data-v="0" ${can?'':'disabled'}>0</button><button class="btn-acc" data-act="padok" ${can?'':'disabled'}>OK</button></div>
  <div class="padrow"><button class="bustbtn" data-act="padq" data-v="0" ${can?'':'disabled'}>Überworfen / 0</button>${fin?`<button class="checkbtn" data-act="padcheck" ${can?'':'disabled'}>${ICON('check',20)}Gecheckt (${rem})</button>`:''}</div>`}
Object.assign(ACT,{
  padk:el=>{if(pad.length<3)pad=(pad==='0'?'':pad)+el.dataset.v;drawPad()},
  padx:()=>{pad=pad.slice(0,-1);drawPad()},
  // Dieselbe Schnelltaste gleich nach dem Wechsel nochmal ist ein Doppeltipp, keine Aufnahme des Nächsten
  padq:el=>{const v=+el.dataset.v;if(!G||zuFrueh()&&letzteQ===v+'|'+(G.visits.length-1))return;letzteQ=v+'|'+G.visits.length;enter(v)},
  padok:()=>padOk(),
  // Steht schon eine Zahl im Feld, zählt „Weiter“ wie OK. Sonst wären es drei Pfeile daneben und die Zahl bliebe für den Nächsten stehen
  next:()=>padOn()&&pad&&!G.turn.length&&cur().kind!=='bot'?enter(+pad):weiter(),
  padcheck:()=>checkModal(judge().rem),
  padco:el=>{closeModal();enter(0,+el.dataset.n)},
  padtog:()=>{SET.pad=!SET.pad;saveS();pad='';updPlay();const b=document.getElementById('padTog');if(b)b.innerHTML=padText();if(SET.pad)tip('pad')}
});
/* Umschalter im Spiel: sagt genau, was danach passiert */
const padText=()=>SET.pad?ICON('board',20)+'<span>Scheibe <br>antippen</span>':ICON('tasten',20)+'<span>Summe <br>eintippen</span>';
const _vGame=vGame;
vGame=function(){let h=_vGame();if(!G||G.mode!=='x01')return h;
  return h.replace('<button class="btn-sm" data-act="voice" id="vBtn"></button>','<button class="btn-sm" data-act="padtog" id="padTog">'+padText()+'</button><button class="btn-sm" data-act="voice" id="vBtn"></button>')};
/* Tastatur am Tablet/PC */
document.addEventListener('keydown',e=>{if(!padOn()||view!=='game'||!document.getElementById('modal')?.hidden||/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(/^\d$/.test(e.key)){if(pad.length<3)pad+=e.key;drawPad()}else if(e.key==='Backspace'){pad=pad.slice(0,-1);drawPad()}else if(e.key==='Enter'){e.preventDefault();padOk()}});   // sonst löst Enter auch den zuletzt geklickten Knopf aus (Zahlen/Scheibe)

/* ---------- Erklär-Tipps beim ersten Mal ----------
   Kurzer Satz genau an der Stelle, um die es geht. Er steht im Seitenfluss und verdeckt nichts, es gibt immer nur einen.
   Weg geht er mit „Verstanden“, im Spiel auch, sobald man es einfach macht. kette: Wer den ersten Tipp gelesen hat, bekommt danach die kleinen Folgetipps. */
const TIPS={   // Text, Stelle, davor oder danach
  home:['Hier legst du los. Allein da? Unter <b>Gegen Bot</b> wartet ein Gegner.','.hub-start,.hub-lead','afterend'],
  play:['Trag hier ein, wer mitspielt: Gäste, Bots oder Freunde mit Konto.','.wer .list','beforebegin'],
  vorgabe:['Ungleich stark? Mit <b>Vorgabe</b> startet der Schwächere mit weniger Punkten.','.wer .list','afterend'],
  shop:['Tippe ein Teil an, dann siehst du es an deiner Figur. Münzen gibt es fürs Spielen.','#app .shop','beforebegin'],
  train:['Jede Übung hat einen Bestwert. Ein neuer Bestwert bringt Münzen extra.','#app .grid2','beforebegin'],
  game:['Tippe auf die Scheibe, <b>wo dein Pfeil steckt</b>.','#hint','beforebegin'],
  pfeil:['Falsch getippt? Tippe den Pfeil an und dann das richtige Feld.','#hint','beforebegin'],
  zahlen:['Lieber nur die Summe eingeben? Oben auf <b>Summe eintippen</b>.','#hint','beforebegin'],
  pad:['Summe eintippen, dann <b>OK</b>. Leg beendet? Dann <b>Gecheckt</b>.','#hint','beforebegin']};
const seen=()=>store.get('tips')||{},da=()=>document.getElementById('coach');
const gesehen=k=>{const s=seen();s[k]=1;if(k==='game'||k==='play')s.kette=1;store.set('tips',s)};
function tip(k){if(seen()[k]||!TIPS[k])return;const[t,wo,wie]=TIPS[k],ziel=document.querySelector(wo);if(da()?.dataset.k===k||!ziel)return;da()?.remove();
  ziel.insertAdjacentHTML(wie,`<div id="coach" role="note" data-k="${k}" class="${wie==='afterend'?'hoch':''}"><p>${t}</p><button data-act="tipok" data-k="${k}">Verstanden</button></div>`)}
window.tip=tip;
/* Im Spiel: erst der Weg zum ersten Pfeil, dann Korrigieren, bei der nächsten eigenen Aufnahme die Zahleneingabe. Nie über einem Finish oder dem Hinweis auf „Weiter“ */
function spielTipp(){
  if(!G||view!=='game')return;const s=seen(),c=da(),n=G.turn.length,j=G.over===null?judge():null,ich=j&&cur().kind!=='bot'&&(!G.online||human()),pad=!!document.getElementById('pad');
  if(c&&((c.dataset.k==='game'||c.dataset.k==='zahlen')&&n||c.dataset.k==='zahlen'&&pad||c.dataset.k==='pad'&&!pad||c.dataset.k==='pfeil'&&(j?.done||!n)))gesehen(c.dataset.k);
  const s2=seen(),fin=document.getElementById('hint')?.classList.contains('fin');let k='';
  if(ich&&sel===null&&!j.done&&!fin&&!Cam.on&&!window.CamLink?.main?.st?.armed&&G.ps.length<5&&['x01','cricket'].includes(G.mode)){
    if(pad)k=!s2.pad&&!n?'pad':'';
    else if(!n)k=!s2.game?'game':s2.kette&&!s2.zahlen&&s2.pfeil&&G.mode==='x01'&&G.log.length>=G.ps.length?'zahlen':'';
    else if(s2.kette&&!s2.pfeil)k='pfeil'}
  if(k)tip(k);else da()?.remove()}
function seitenTipp(){const s=seen();if(view==='game')return spielTipp();
  if(['home','play','shop','train'].includes(view)&&!s[view])return tip(view);
  if(view==='play'&&s.kette&&!s.vorgabe&&document.querySelector('.wer [data-act=hcp]'))tip('vorgabe')}
ACT.tipok=el=>{gesehen(el.dataset.k);const c=da(),f=c?.contains(document.activeElement);c?.remove();if(f)$('app').focus?.({preventScroll:true});seitenTipp()};
ACT.tipreset=()=>{store.set('tips',{});toast('Tipps werden wieder angezeigt.');seitenTipp()};
const _go=go;go=function(v,a){_go(v,a);seitenTipp()};
const _updT=updPlay;updPlay=function(){_updT.apply(this,arguments);spielTipp()};

/* ---------- Münz-Hilfe ---------- */
/* Mit Online-Konto rechnet der Server ab, ohne Konto recordGame mit denselben Beträgen aus js/coins.js.
   Was nur ohne Konto gilt (Tagesgrenze, Mindestwert, getippte Erfolge), steht auch nur dort. */
const coinRules=on=>{const C=COINR,F=[...C.fin].reverse();return[
  ['Finish',on?`${F[0][1]} bis ${C.fin[0][1]}, je höher das Finish, desto mehr`:F.map(([v,c],k)=>`${k===F.length-1?v:v+' bis '+(F[k+1][0]-1)}: ${c}`).join(' · ')],
  ['Aufnahmen',`100+: ${C.v100} · 140+: ${C.v140} · 180: ${C.v180} · drei 180er in einem Leg: +${C.trio}`],
  ['Legs und Siege',`Jedes Leg ${C.leg}, jeder Matchsieg ${C.win}`],
  ['Bots',`Erster Sieg gegen einen Bot: ${C.bot} mal seine Stufe. Bei Stufe 4 also ${C.bot*4}`],
  ['Training',`Übung beenden ${C.prac}, neuer Bestwert ${C.best}${on?'':`. Scoring zählt ab Ø ${C.minRes.scoring}, der Bestwert einmal am Tag je Übung und höchstens ${C.bestDay}-mal am Tag.`}`],
  ['Tagesaufgaben','Drei Aufgaben jeden Tag auf der Startseite, je 50 bis 100'],
  ['Coach','Alle Übungen im Tagesplan geschafft: 100'],
  ['Serie',`Jeden Tag spielen: +${C.streak} % pro Tag auf deine Spiel-Münzen, bis +${C.streakMax} %`],
  ['Level',`Jeder Aufstieg ${C.level}`],
  ['Rekord-Darts',`9-Darter ${C.nine}, 10-Darter ${C.ten} (nur mit Kamera)`],
  ['Erfolge',on?'Einmalig, die Beträge stehen im Profil':`Einmalig, die Beträge stehen im Profil. Große Leistungen zahlen nur mit Kamera voll, eingetippt gibt es ${ACH_TYPED}.`]]};
ACT.coinhelp=()=>{const on=!!me()?.cloud;openModal(`<h2>Münzen verdienen</h2><p class="soft" style="margin:6px 0 14px">Gutes Spiel bringt Münzen. Zählt die Kamera mit, gibt es 1,5-mal so viel.</p>
<div class="list">
${coinRules(on).map(([a,b])=>`<div class="li"><div class="grow"><b>${a}</b><small>${b}</small></div></div>`).join('')}
</div><p class="soft" style="font-size:13px;margin-top:10px">Ab ${COINR.half} Münzen aus Spielen am Tag zählen weitere Spiele nur noch halb${on?'':`, bei ${COINR.cap} ist für den Tag Schluss`}.</p>`)};
const _vShop=vShop;
vShop=function(){return _vShop()+`<div class="wrap" style="padding-top:0"><button class="btn-ghost" data-act="coinhelp" style="width:100%">Wie verdiene ich Münzen?</button></div>`};
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const m=document.querySelector('#modal [role=dialog]');if(!m)return;
  const box=document.createElement('div');box.className='list';box.style.marginTop='12px';
  box.innerHTML=`<button class="li${SET.pad?' on':''}" data-act="padtogS"><div class="grow"><b>Zahleneingabe im X01</b><small>Summe eintippen statt auf die Scheibe tippen. Zählt nicht für deine Doppelquote</small></div><span class="chip${SET.pad?' acc':''}">${SET.pad?'An':'Aus'}</span></button><button class="li${SET.wege!==false?' on':''}" data-act="wegeArt"><div class="grow"><b>Finish-Wege</b><small>Aus deinen eigenen Würfen oder für alle gleich</small></div><span class="chip${SET.wege!==false?' acc':''}">${SET.wege!==false?'An mich angepasst':'Wie üblich'}</span></button><button class="li" data-act="tipreset"><div class="grow"><b>Tipps noch einmal zeigen</b></div></button>`;
  m.appendChild(box)};
ACT.wegeArt=()=>{SET.wege=SET.wege===false;saveS();settingsModal();if(view==='game')updPlay();else if(view==='profile')go('profile')};
ACT.padtogS=()=>{SET.pad=!SET.pad;saveS();settingsModal()};
setTimeout(seitenTipp,900);
})();
