/* 180's – Turniere: Vorlagen zum Sofortstarten, Legs je Runde, Setzliste, Endspiel der Liga, Auffüllen mit Bots,
   Bot-Spiele ohne Zuschauen austragen und Double In (erst ein Doppel, dann zählen die Punkte).
   Spielplan und Tabelle rechnet index.html (koRounds, rrGames, rrTable). Turniere aus älteren Versionen haben die Zusatzfelder
   nicht (name, plan, end, auto, setup) und laufen genau wie vorher weiter.
   T.plan zählt vom Finale her: [Finale, Halbfinale, Viertelfinale, alles davor], jeweils {legs,sets}. */
(function(){
/* ---------- Double In ---------- */
const X=MODES.x01,_run=X.run,_apply=X.apply,_hint=X.hint,_label=X.label;
const zu=(G,p)=>G.o.in===2&&!p.drin;   // wartet noch auf das erste Doppel
X.run=function(G,p,ds){
  if(!zu(G,p))return _run.call(this,G,p,ds);
  const i=ds.findIndex(d=>d.m===2);if(i<0)return{rem:p.rem,sum:0,done:ds.length>=3,used:ds.length,zu:true};
  const r=_run.call(this,G,p,ds.slice(i));r.used+=i;r.done=r.done||ds.length>=3;return r};
X.apply=function(G,p,j){
  if(G.o.in!==2)return _apply.call(this,G,p,j);
  const alle=G.turn,leg=G.leg,i=zu(G,p)?alle.findIndex(d=>d.m===2):0;
  // Pfeile vor dem ersten Doppel zählen nicht, auch nicht für die Checkout-Quote
  if(zu(G,p))G.turn=alle.map((d,k)=>i<0||k<i?{n:0,m:0}:d);
  try{_apply.call(this,G,p,j)}finally{G.turn=alle}
  if(G.leg!==leg||G.over!==null)G.ps.forEach(q=>q.drin=false);else if(i>=0&&!j.bust)p.drin=true};
X.hint=function(G,j){return j.zu?{t:j.done?'Noch kein Doppel.':'Erst ein Doppel treffen, dann zählt es.'}:_hint.call(this,G,j)};
X.label=G=>{const l=_label(G);return G.o.in===2?l.replace(' · ',' · Double In · '):l};
const _aim=botAim;
botAim=(G,j)=>G.mode==='x01'&&j.zu?{n:20,m:2}:_aim(G,j);
const _upd=updPlay;
updPlay=function(){_upd.apply(this,arguments);if(!G||view!=='game'||G.mode!=='x01'||G.o.in!==2||G.over!==null)return;
  document.querySelectorAll('#scores .ps').forEach((el,i)=>el.classList.toggle('tu-zu',i===G.cur?!!judge().zu:!G.ps[i].drin));
  if(!judge().zu&&!zu(G,cur()))return;
  // Aus einer Summe lässt sich das erste Doppel nicht ablesen: solange tippt man auf der Scheibe statt auf dem Zahlenfeld
  const pad=$('pad');if(pad){pad.remove();$('board').style.display=''}
  if(cur().kind!=='bot'&&sel===null&&judge().zu){const h=$('hint');h.className='setup';h.textContent=X.hint(G,judge()).t}};

/* ---------- Vorlagen ---------- */
const V=[
  {id:'schnell',n:'Schneller Abend',c:'k-gelb',d:'Kurze Spiele, wenig Warten. Genau richtig für zwischendurch.',fmt:'ko',start:301,out:1,setz:'zufall',plan:[{legs:2},{legs:1}]},
  {id:'runde',n:'Runde für Runde',c:'k-mint',d:'Mit jeder Runde kommt ein Leg dazu. Wer spät patzt, kann es noch drehen.',fmt:'ko',start:501,out:2,setz:'zufall',plan:[{legs:3},{legs:2},{legs:1}]},
  {id:'buehne',n:'Große Bühne',c:'k-flieder',d:'Die Stärksten treffen sich erst spät, das Finale läuft über Sätze. Für lange Abende.',fmt:'ko',start:501,out:2,setz:'setz',plan:[{legs:2,sets:2},{legs:3},{legs:2}]},
  {id:'doppel',n:'Doppel rein, Doppel raus',c:'k-himmel',d:'Erst wenn du ein Doppel triffst, zählen deine Punkte. Zumachen geht auch nur mit Doppel.',fmt:'ko',start:301,out:2,din:1,setz:'zufall',plan:[{legs:2},{legs:1}]},
  {id:'liga',n:'Liga mit Endspiel',c:'k-weiss',d:'Jeder gegen jeden. Die zwei Besten der Tabelle spielen um den Sieg.',fmt:'rr',start:301,out:2,end:true,ln:1,plan:[{legs:3}],max:8},
  {id:'solo',n:'Allein gegen sieben',c:'k-rot',d:'Nur du gegen Bots rund um deine Stärke. Mit jeder Runde wird der Gegner besser.',fmt:'ko',start:501,out:2,setz:'weg',plan:[{legs:3},{legs:2}],solo:true}];
const sauber=pl=>(Array.isArray(pl)?pl:[]).slice(0,6).map(x=>({legs:Math.max(1,Math.min(11,x?.legs|0||1)),sets:Math.max(0,Math.min(7,x?.sets|0)),...(x?.bo?{bo:x.bo|0}:{})}));
const RN=['Finale','Halbfinale','Viertelfinale','Achtelfinale'];
const runde=(k,N)=>RN[N-1-k]||'Runde '+(k+1);
const format=x=>x.sets?`First to ${x.sets} Sätze, je ${x.bo?'Best of '+x.bo:x.legs>1?`First to ${x.legs} Legs`:'1 Leg'}`:fmtLabel(x);
const OUT=['','Single Out','Double Out','Master Out'];
const regeln=o=>`${o.start} · ${o.in===2||o.din?'Double In · ':''}${OUT[o.out]||''}`;

/* ---------- Spielstärke, Auffüllen ---------- */
const GAST=40;   // angenommener Schnitt, solange nichts bekannt ist
const schnitt=q=>q.kind==='bot'&&BOTS[q.bot]?+BOTS[q.bot].a.slice(1):(q.kind==='p'&&prof(q.pid)&&qSkill(prof(q.pid)))||GAST;
const stufe=a=>Math.max(1,Math.min(20,Math.round(1+(a-25)*19/80)));
/* k Bots rund um die Stärke der Menschen, jede Stufe höchstens einmal */
function bots(parts,k){const M=parts.filter(q=>q.kind!=='bot'),da=new Set(parts.filter(q=>q.kind==='bot').map(q=>q.bot)),m=stufe(M.length?M.reduce((s,q)=>s+schnitt(q),0)/M.length:50),l=[];
  for(let d=0;d<20&&l.length<k;d++)for(const b of d?Math.random()<.5?[m+d,m-d]:[m-d,m+d]:[m])if(b>0&&b<21&&!da.has(b)&&l.length<k){da.add(b);l.push(b)}
  return l}
const voll=(parts,n)=>botNamen([...parts,...bots(parts,Math.max(0,n-parts.length)).map(b=>({kind:'bot',bot:b,name:''}))]);

/* ---------- Dauer: Aufnahmen je Leg aus den Schnitten, 25 Sekunden je Aufnahme am Brett, Bots werfen in 9 ---------- */
const legsZu=n=>n<=1?1:1.6*n-.7;   // im Mittel gespielte Legs bei „First to n“
function dauer(S,n,parts){const M=parts.filter(q=>q.kind!=='bot'),h=Math.min(n,M.length),a=M.length?M.reduce((s,q)=>s+schnitt(q),0)/M.length:GAST;
  const auf=S.start/a*(S.out===1?.85:1)+1+(S.din?3:0),spiel=x=>legsZu(x.legs)*(x.sets?legsZu(x.sets):1)*auf,mm=50/60,mb=34/60;
  const gegen=(m,b)=>{const c=m*(m-1),g=(m+b)*(m+b-1);return[g?c/g:0,g?2*m*b/g:0]};   // Anteil Mensch gegen Mensch und Mensch gegen Bot
  let min=0;if(S.fmt==='ko'){const N=Math.ceil(Math.log2(n)),pl=sauber(S.plan);
      for(let k=0;k<N;k++){const f=k?2**(N-k):n,sp=k?f/2:n-2**(N-1),x=pl[Math.min(N-1-k,pl.length-1)],l=S.lj==='plan'?x:S;
        if(h===1){min+=spiel(l)*mb;continue}   // allein: der Weg bis ins Finale
        const m=h*f/n,[c,b]=gegen(m,f-m);min+=sp*spiel(l)*(c*mm+b*mb)}}
  else{const[c,b]=gegen(h,n-h);min=n*(n-1)/2*spiel(S)*(c*mm+b*mb);if(S.end)min+=spiel(sauber(S.plan)[0])*(h>1?mm:mb)}
  return min}
const zeit=m=>{m=m<60?Math.max(5,Math.round(m/5)*5):Math.round(m/15)*15;return m<60?`${m} Min`:`${Math.floor(m/60)} Std${m%60?` ${m%60} Min`:''}`};
const spiele=(S,n)=>S.fmt==='ko'?n-1:n*(n-1)/2+(S.end?1:0);
/* „1 Leg, Halbfinale First to 2, Finale First to 3“ */
function planText(S,n){if(S.fmt==='rr')return[format(S),...(S.end?['Endspiel '+format(sauber(S.plan)[0])]:[])].join(', ');
  if(S.lj!=='plan')return format(S);const N=Math.ceil(Math.log2(n)),pl=sauber(S.plan),r=[];
  for(let k=0;k<N;k++){const f=format(pl[Math.min(N-1-k,pl.length-1)]);if(r.length&&r[r.length-1].f===f)r[r.length-1].k=k;else r.push({f,k})}
  return r.map((x,i)=>i===r.length-1&&r.length>1||x.k===N-1?(r.length>1?'Finale ':'')+x.f:i===0?x.f:runde(x.k,N)+' '+x.f).join(', ')}

/* ---------- Turnier anlegen ---------- */
const laeuft=()=>!!(T&&!sieger()&&(T.mode==='ko'?T.rounds.flat():T.games).some(g=>g.w&&!g.bye));
const wegplan=l=>{const ich=l.find(q=>q.kind!=='bot'),b=l.filter(q=>q!==ich).sort((x,y)=>schnitt(x)-schnitt(y)),n=l.length;let N=2;while(N<n)N*=2;
  if(N!==n)return[ich,...b.reverse()];   // nur bei vollem Feld geht der Weg von leicht nach schwer auf
  let seed=[0];while(seed.length<N)seed=seed.flatMap(s=>[s,seed.length*2-1-s]);const o=Array(N);seed.forEach((s,i)=>o[s]=i?b[i-1]:ich);return o};
function los(S){
  if(S.parts.length<3)return toast('Ein Turnier braucht mindestens drei Teilnehmer.');
  const lg=S.lm==='bo'?Math.ceil((S.ln||3)/2):S.ln||S.legs||1,parts=uniqParts(S.parts),M=parts.filter(q=>q.kind!=='bot').length,plan=S.fmt==='ko'&&S.lj==='plan'?sauber(S.plan):null;
  const o={start:S.start,out:S.out,legs:lg,sets:plan?0:S.sets||0,bo:!plan&&S.lm==='bo'?S.ln:0,in:S.din?2:0};
  T={mode:S.fmt,name:S.tn||null,o,players:parts.map(q=>q.name),pp:Object.fromEntries(parts.map(q=>[q.name,q])),auto:M&&M<parts.length?1:0,setup:{...S,parts:S.parts.map(q=>({...q}))}};
  if(S.fmt==='ko'){let l=shuffled(parts);if(S.setz==='weg'&&M===1)l=wegplan(l);else if(S.setz&&S.setz!=='zufall')l.sort((a,b)=>schnitt(b)-schnitt(a));
    T.rounds=koRounds(l.map(q=>q.name));if(plan?.length)T.plan=plan}
  else{T.games=rrGames(shuffled(T.players));if(S.end){T.end=true;T.plan=sauber(S.plan).slice(0,1);if(!T.plan.length)T.plan=[{legs:lg+1,sets:0}]}}
  if($('rounds'))$('rounds').scrollLeft=0;  // neuer Plan beginnt vorn, nicht beim alten Finale
  botGespielt(parts);G=null;saveG();go('tour')}

/* ---------- Laufendes Turnier ---------- */
const alle=()=>T.mode==='ko'?T.rounds.flatMap((r,k)=>r.map((g,i)=>({g,tag:[k,i]}))):T.games.map((g,i)=>({g,tag:[i]}));
const fmtVon=tag=>{const g=tGame(tag);if(T.mode==='ko')return T.plan?.length?T.plan[Math.min(T.rounds.length-1-tag[0],T.plan.length-1)]:T.o;return g.fin&&T.plan?.[0]?T.plan[0]:T.o};
const optsVon=tag=>{const f=fmtVon(tag);return{...T.o,legs:f.legs,sets:f.sets||0,bo:f.bo||0}};
const live=tag=>!!(G&&G.over===null&&G.tag!=null&&String(G.tag)===String(tag));
const offen=()=>alle().filter(x=>!x.g.w&&x.g.a&&x.g.b);
const teil=n=>T.pp?.[n]||{kind:'g',name:n};
const botSpiel=g=>teil(g.a).kind==='bot'&&teil(g.b).kind==='bot';
/* Liga: sind alle Spiele durch, kommt das Endspiel dazu */
function weiter(){if(T?.mode!=='rr'||!T.end||T.games.some(g=>g.fin||!g.w))return;const t=rrTable(T);T.games.push({a:t[0].n,b:t[1].n,w:null,fin:true})}
function sieger(){if(!T)return null;if(T.mode==='ko')return T.rounds[T.rounds.length-1]?.[0]?.w?[T.rounds[T.rounds.length-1][0].w]:null;
  if(T.end)return T.games.find(g=>g.fin)?.w?[T.games.find(g=>g.fin).w]:null;
  if(!T.games.length||!T.games.every(g=>g.w))return null;const t=rrTable(T),l=t.filter(r=>r.w===t[0].w&&r.d===t[0].d);return l.length<3?[t[0].n]:l.filter(r=>r.s===t[0].s).map(r=>r.n)}
const _res=tourResult;tourResult=function(g){_res(g);const m=tGame(g.tag);m.av=[m.a,m.b].map(n=>{const p=g.ps.find(q=>q.name===n);return p.darts?+(p.pts/p.darts*3).toFixed(1):0});weiter()};
const _undo=tourUndo;tourUndo=function(g){if(T.end&&!tGame(g.tag).fin)T.games=T.games.filter(x=>!x.fin);_undo(g)};

/* Zwei Bots spielen ohne Anzeige, mit derselben Zielwahl und Streuung wie am Brett (botWurf in js/match.js). In kleinen Stücken, damit nichts ruckelt */
let tun=null;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function simuliere(t,tag){
  const m=tGame(tag),paar=m.a+'|'+m.b,g=newGame('x01',optsVon(tag),[t.pp[m.a],t.pp[m.b]],tag);X.init(g);
  for(const q of g.ps)for(let i=0;i<9;i++){botWarm(q.bot,g.o.out);await pause(0)}
  const stumm=sayLater;let n=0;
  while(g.over===null){
    if(T!==t||m.w||live(tag)||m.a+'|'+m.b!==paar)return null;if(n>40000)throw new Error('kein Ende');
    const ende=performance.now()+8;sayLater=()=>{};
    try{while(g.over===null&&performance.now()<ende){const p=g.ps[g.cur],j=X.run(g,p,g.turn);n++;if(j.done){X.apply(g,p,j);g.turn=[]}else g.turn.push(botWurf(g,j))}}finally{sayLater=stumm}
    await pause(0)}
  return g}
async function austragen(liste){
  if(tun)return;const t=T;tun='';
  try{for(;;){if(T!==t)return;const x=liste?offen().find(x=>liste.includes(String(x.tag))&&!live(x.tag)):T.auto?offen().find(x=>botSpiel(x.g)&&!live(x.tag)):null;if(!x)break;
      tun=String(x.tag);if(view==='tour')go('tour');
      const g=await simuliere(t,x.tag);if(T!==t)return;if(!g){if(live(x.tag))break;continue}
      tourResult(g);saveG();await pause(150)}}
  catch(e){console.warn('Bot-Spiele',e);if(T===t)T.auto=0}
  finally{tun=null;if(view==='tour'&&T)go('tour')}}  // auch wenn inzwischen ein neues Turnier läuft: go stößt dessen Bot-Spiele an

/* ---------- Ansicht: Turnier ---------- */
const bild=q=>`<span class="tu-av">${partAv(q)}</span>`;
function karte({g,tag}){
  const ln=(n,s,i)=>`<span class="tu-p${g.w?g.w===n?' w':' l':''}">${n?bild(teil(n)):''}<span>${n?esc(n):g.bye?'Freilos':'noch offen'}${g.av?.[i]?`<small>Schnitt ${dec(g.av[i])}</small>`:''}</span></span><span class="num">${s??''}</span>`,l=live(tag);
  return`<div class="m${g.bye?' frei':''}">${ln(g.a,g.sa,0)}${ln(g.b,g.sb,1)}${tun===String(tag)?'<small class="tu-tut">Wird gespielt …</small>':!g.w&&g.a&&g.b?`<button data-act="tplay" data-tag="${tag}" class="${l?'btn-acc':''}">${l?'Fortsetzen':botSpiel(g)?'Zuschauen':'Spielen'}</button>`:''}</div>`}
const wo=({g,tag})=>T.mode==='ko'?runde(tag[0],T.rounds.length):g.fin?'Endspiel':`Spiel ${tag[0]+1} von ${T.games.filter(x=>!x.fin).length}`;
function naechstes(){const o=offen();return o.find(x=>live(x.tag))||(T.auto?o.find(x=>!botSpiel(x.g)):o[0])}
function dran(){const x=naechstes();
  if(!x)return`<section class="tu-next"><span class="hub-k">Einen Moment</span><b class="tu-gg">Die Bots spielen noch</b></section>`;
  const l=live(x.tag),b=botSpiel(x.g);
  return`<section class="tu-next"><span class="hub-k">${l?'Läuft gerade':'Nächstes Spiel'}</span><div class="tu-duo">${[x.g.a,x.g.b].map(n=>`<div>${bild(teil(n))}<b>${esc(n)}</b></div>`).join('<i>gegen</i>')}</div>
    <p>${wo(x)}, ${format(fmtVon(x.tag))}</p><button data-act="tplay" data-tag="${x.tag}">${l?'Weiterspielen':b?'Zuschauen':'Spielen'}</button>${b&&!l&&!tun?'<button class="zart" data-act="tuBots">Bot-Spiele sofort austragen</button>':''}</section>`}
function ehrung(s){const M=Object.values(T.pp||{}).filter(q=>q.kind!=='bot'),ich=M.length===1&&!s.includes(M[0].name)?M[0].name:null;let raus='';
  if(ich&&T.mode==='ko'){const x=alle().find(x=>x.g.w&&!x.g.bye&&x.g.w!==ich&&[x.g.a,x.g.b].includes(ich));if(x)raus=wo(x)==='Finale'?'Du warst im Finale. Stark!':`Für dich war in dieser Runde Schluss: ${wo(x)}.`}
  else if(ich){const p=rrTable(T).findIndex(r=>r.n===ich)+1;raus=`Du bist in der Tabelle auf Platz ${p}.`}
  return`<section class="tu-next tu-sieg"><span class="hub-k">Turniersieg</span><div class="tu-duo">${s.map(n=>`<div>${bild(teil(n))}</div>`).join('')}</div><h2>${esc(s.join(' und '))}</h2>${raus?`<p>${raus}</p>`:''}
    ${T.setup?'<button data-act="tuNochmal">Nochmal spielen</button>':''}<button class="${T.setup?'zart':''}" data-act="turniere">Neues Turnier</button></section>`}
function html(){
  weiter();const s=sieger(),ko=T.mode==='ko',n=T.players.length;let plan='';
  if(ko){const N=T.rounds.length;plan=`<div class="opts tu-sprung" role="group" aria-label="Runde zeigen" hidden>${T.rounds.map((r,k)=>`<button data-act="tuRunde" data-k="${k}">${runde(k,N)}</button>`).join('')}</div><div id="rounds" class="tu-runden">${T.rounds.map((r,k)=>`<div><span class="label">${runde(k,N)}<br><small>${format(fmtVon([k,0]))}</small></span>${r.map((g,i)=>karte({g,tag:[k,i]})).join('')}</div>`).join('')}</div>`}
  else{const t=rrTable(T),L=alle(),fin=L.filter(x=>x.g.fin),mitte=T.end?2:0;
    plan=`${fin.map(x=>`<h3>Endspiel</h3>${karte(x)}`).join('')}<section class="card tu-tab"><table class="t"><tr><th>#</th><th>Name</th><th>Sp.</th><th>S</th><th>+/−</th><th>Pkt.</th></tr>${t.map((r,i)=>`<tr${i===mitte-1?' class="strich"':''}><td>${i+1}</td><td>${esc(r.n)}</td><td>${r.g}</td><td>${r.w}</td><td>${r.d>0?'+':''}${r.d}</td><td><b>${r.w*2}</b></td></tr>`).join('')}</table><p class="soft">${T.end?'Die ersten zwei spielen das Endspiel. ':''}Bei Gleichstand zählt der direkte Vergleich, danach der Schnitt.</p></section>
    <h3>Alle Spiele</h3><div class="tu-liga">${L.filter(x=>!x.g.fin).map(karte).join('')}</div>`}
  return`<div class="wrap col tu"><header class="tu-kopf"><h1>${T.name?esc(T.name):ko?'K.-o.-Turnier':'Jeder gegen jeden'}</h1>
    <p class="soft">${regeln(T.o)} · ${ko&&T.plan?`${n} Spieler`:format(T.o)}</p></header>
  ${s?ehrung(s):dran()}
  ${plan}
  <div class="row tu-fuss">${s?'':'<button class="grow" data-act="tuEin">Einstellungen</button>'}<button class="grow${s?'':' btn-hot'}" data-act="tend">${s?'Turnier schließen':'Turnier beenden'}</button></div></div>`}

/* Einstellungen im laufenden Turnier: nur Runden, in denen noch nichts gespielt ist */
const zaehler=(txt,act,d,k,v)=>`<div class="tu-zahl"><span>${txt}</span><button data-act="${act}" data-d="${d}" data-k="${k}" data-s="-1" aria-label="${txt} weniger">−</button><b>${v}</b><button data-act="${act}" data-d="${d}" data-k="${k}" data-s="1" aria-label="${txt} mehr">+</button></div>`;
const stepper=(name,x,d,act)=>`<div class="tu-step"><b>${name}</b><small>${format(x)}</small>${zaehler('Legs',act,d,'legs',x.legs)}${zaehler('Sätze',act,d,'sets',x.sets||'aus')}</div>`;
const dreh=(x,k,s)=>{x[k]=k==='legs'?Math.max(1,Math.min(11,x.legs+s)):Math.max(0,Math.min(7,(x.sets||0)+s));if(k==='sets'&&x.sets===1)x.sets=s>0?2:0;delete x.bo};
function einstellungen(){if(!T)return;const beg=l=>l.some(x=>x.g.w&&!x.g.bye||live(x.tag)||tun===String(x.tag)),L=alle();let h='';
  if(T.mode==='ko'){const N=T.rounds.length;for(let k=0;k<N;k++)if(!beg(L.filter(x=>x.tag[0]===k)))h+=stepper(runde(k,N),fmtVon([k,0]),N-1-k,'tuLang')}
  else{if(!beg(L.filter(x=>!x.g.fin)))h+=stepper('Jedes Spiel',T.o,'o','tuLang');if(T.end&&!beg(L.filter(x=>x.g.fin)))h+=stepper('Endspiel',T.plan[0],0,'tuLang')}
  const b=Object.values(T.pp||{}).filter(q=>q.kind==='bot').length>1;
  openModal(`<h2>Turnier einstellen</h2><p class="soft" style="margin:6px 0 14px">Ändern kannst du alles, was noch nicht begonnen hat.</p>${h||'<p>Alle Runden haben schon begonnen.</p>'}
  ${b?`<div class="col" style="gap:6px;margin-top:16px"><span class="label">Spiele zwischen zwei Bots</span><div class="opts">${[[1,'Sofort austragen'],[0,'Zuschauen']].map(([v,n])=>`<button data-act="tuAuto" data-v="${v}" aria-pressed="${!!T.auto===!!v}">${n}</button>`).join('')}</div></div>`:''}
  <button class="btn-acc" data-act="closeM" style="width:100%;margin-top:18px">Fertig</button>`)}

/* ---------- Ansicht: Vorlagen ---------- */
let LEUTE=store.get('turnLeute',null),FELD=store.get('turnFeld',0);
function leute(){if(!Array.isArray(LEUTE)){const p=me();LEUTE=(SETUP?.parts||[]).filter(q=>q.kind!=='bot').map(q=>({kind:q.kind,pid:q.pid,name:q.name}));if(!LEUTE.length&&p)LEUTE=[{kind:'p',pid:p.id,name:p.name}]}
  LEUTE=LEUTE.filter(q=>q&&(q.kind==='g'&&typeof q.name==='string'||q.kind==='p'&&prof(q.pid)));LEUTE.forEach(q=>{if(q.kind==='p')q.name=prof(q.pid).name});return LEUTE}
const merk=()=>{store.set('turnLeute',LEUTE);store.set('turnFeld',FELD)};
/* Wie viele spielen mit? FELD 0: ab drei Leuten nur die Menschen, allein oder zu zweit kommen Bots dazu */
function feld(v){if(v.solo)return 8;const m=leute().length,n=FELD||(m>=3?m:m===2?4:v.fmt==='rr'?5:8);return Math.max(3,m,Math.min(v.max||16,n))}
function setup(v,parts){return{...defSetup(),start:v.start,out:v.out,fmt:v.fmt,lm:'ft',ln:v.ln||1,legs:v.ln||1,sets:0,din:v.din||0,setz:v.setz||'zufall',lj:v.fmt==='ko'?'plan':'gleich',plan:sauber(v.plan),end:v.end?1:0,tn:v.n,parts}}
function vorlage(id){const v=V.find(v=>v.id===id),p=me(),m=v.solo?[{kind:'p',pid:p.id,name:p.name}]:leute().map(q=>({...q}));return setup(v,voll(m,feld(v)))}
function kachel(v){const m=v.solo?leute().filter(q=>q.pid===me().id).slice(0,1):leute(),M=m.length?m:[{kind:'g'}],n=feld(v),h=Math.min(n,v.solo?1:leute().length),S=setup(v,[]),b=n-h;
  return`<article class="tu-v ${v.c}"><h2>${v.n}</h2><p>${v.d}</p><dl>
    <div><dt>Feld</dt><dd>${n} Spieler${b?`, davon ${b===1?'1 Bot':b+' Bots'}`:''}</dd></div>
    <div><dt>Regeln</dt><dd>${regeln(S)}</dd></div>
    <div><dt>Länge</dt><dd>${planText(S,n)}</dd></div>
    <div><dt>Dauer</dt><dd>${h===1&&v.fmt==='ko'?'bis zu':'ungefähr'} ${zeit(dauer(S,n,M))}, ${h===1&&v.fmt==='ko'?`${Math.ceil(Math.log2(n))} Spiele für dich`:spiele(S,n)+' Spiele'}</dd></div></dl>
    <div class="tu-k"><button data-act="tuStart" data-v="${v.id}">Starten</button><button class="zart" data-act="tuEdit" data-v="${v.id}">Anpassen</button></div></article>`}
function vorlagen(){const l=leute(),frei=P.filter(p=>!l.some(q=>q.pid===p.id)),m=l.length,s=T&&sieger();
  return`<div class="wrap col tu"><header class="tu-kopf"><h1>Turnier</h1></header>
  ${T?`<button class="hub-row breit k-weiss tu-lauf" data-act="tour"><span class="hub-ix">${icon('trophy')}</span><span class="hub-rt"><b>${s?'Turnier beendet':'Läuft gerade'}</b><small>${esc(T.name||(T.mode==='ko'?'K.-o.-Turnier':'Jeder gegen jeden'))}, ${s?'gewonnen von '+esc(s.join(' und ')):T.players.length+' Spieler'}</small></span></button>`:''}
  <section class="card col tu-leute"><h3>Wer spielt mit?</h3>
    <div class="opts">${l.map((q,i)=>`<button data-act="tuRaus" data-i="${i}" aria-pressed="true" aria-label="${esc(q.name)} entfernen">${esc(q.name)}${ICON('close',20)}</button>`).join('')}${frei.map(p=>`<button data-act="tuRein" data-id="${p.id}">${ICON('add',20)}${esc(p.name)}</button>`).join('')}</div>
    <form class="row" data-form="tugast"><input id="tuGast" class="grow" placeholder="Name eintragen" maxlength="16" autocomplete="off" aria-label="Name" style="width:auto"><button>Hinzufügen</button></form>
    <div class="col" style="gap:6px"><span class="label">Mit Bots auffüllen</span><div class="opts tu-feld">${[[0,'Nur wenn nötig'],[4,'Auf 4'],[8,'Auf 8'],[16,'Auf 16']].map(([n,t])=>`<button data-act="tuFeld" data-n="${n}" aria-pressed="${FELD===n}" ${n&&n<=m?'disabled':''}>${t}</button>`).join('')}</div></div></section>
  <div class="tu-vs">${V.map(kachel).join('')}</div>
  <button data-act="tuEigen">Eigenes Turnier zusammenstellen</button></div>`}

/* ---------- Spielen-Seite: Turnier-Einstellungen ---------- */
const _vPlay=vPlay;
vPlay=function(){let h=_vPlay.apply(this,arguments);const S=SETUP,i=h.indexOf('</h1>');
  if(i>=0)h=h.slice(0,i+5)+`<section class="card row on-entry"><div class="grow"><b>Turniervorlagen</b><small class="soft">Fertig eingestellt, ein Tipp und es geht los.</small></div><button class="btn-sm" data-act="turniere">Ansehen</button></section>`+h.slice(i+5);
  if(S.mode!=='x01'||S.fmt==='single')return h;
  const opt=(k,vals,lbl)=>`<div class="col" style="gap:6px"><span class="label">${lbl}</span><div class="opts">${vals.map(([v,n])=>`<button data-act="setopt" data-k="${k}" data-v="${v}" aria-pressed="${String(S[k]??vals[0][0])===String(v)}">${n}</button>`).join('')}</div></div>`;
  const n=S.parts.length,ko=S.fmt==='ko';let b='';S.plan=sauber(S.plan);
  if(ko){const plan=S.lj==='plan';if(plan&&!S.plan.length)S.plan=[{legs:3,sets:0},{legs:2,sets:0},{legs:1,sets:0}];
    b=opt('setz',[['zufall','Zufall'],['setz','Nach Stärke'],...(S.setz==='weg'?[['weg','Von leicht nach schwer']]:[])],'Auslosung')+opt('lj',[['gleich','Alle Runden gleich'],['plan','Je Runde anders']],'Länge');
    if(plan){const N=Math.max(1,Math.ceil(Math.log2(Math.max(2,n))));while(S.plan.length<Math.min(4,N))S.plan.push({...S.plan[S.plan.length-1]});b+=S.plan.slice(0,Math.min(4,N)).map((x,d)=>stepper(d===3&&N>4?'Alles davor':RN[d],x,d,'tuPlan')).join('');h=h.replace('<div class="wrap col">','<div class="wrap col mitplan">')}}
  else{b=opt('end',[[0,'Tabelle entscheidet'],[1,'Endspiel der ersten zwei']],'Am Ende');if(S.end){if(!S.plan.length)S.plan=[{legs:3,sets:0}];b+=stepper('Endspiel',S.plan[0],0,'tuPlan')}}
  const p2=2**Math.ceil(Math.log2(Math.max(4,n)));
  if(ko&&n<p2||n<3)b+=`<button data-act="tuVoll" data-n="${ko?p2:4}">Mit Bots auf ${ko?p2:4} auffüllen</button>`;
  if(n>=3)b+=`<p class="soft">${n} Spieler, ${spiele(S,n)} Spiele, ungefähr ${zeit(dauer({...S,legs:S.lm==='bo'?Math.ceil(S.ln/2):S.ln},n,S.parts))}.${ko&&n<p2?` ${p2-n===1?'Ein Spieler hat':p2-n+' Spieler haben'} in der ersten Runde ein Freilos.`:''}</p>`;
  const j=h.indexOf('<section class="card col">',h.indexOf('<section class="card col">')+10);
  return h.slice(0,j)+`<section class="card col tu-opt"><h3>Turnier</h3>${b}</section>`+h.slice(j)};
const _so=ACT.setopt;
ACT.setopt=function(el){const k=el.dataset.k;if(k==='fmt'&&SETUP.fmt!==el.dataset.v){delete SETUP.tn;if(SETUP.setz==='weg')SETUP.setz='setz'}
  if(k==='end'){SETUP.end=el.dataset.v==='1'?1:0;return go('play')}return _so.apply(this,arguments)};

/* ---------- Knöpfe ---------- */
const ersetzen=()=>{if(laeuft())return confirm('Das laufende Turnier wird ersetzt. Weiter?');return!(G&&G.over===null)||confirm('Das laufende Spiel wird ersetzt. Weiter?')};
Object.assign(ACT,{
  turniere:()=>{closeModal();go('turniere')},
  tuStart:el=>{if(ersetzen())los(vorlage(el.dataset.v))},
  tuEdit:el=>{SETUP=vorlage(el.dataset.v);store.set('setup',SETUP);go('play')},
  tuEigen:()=>{SETUP={...defSetup(),fmt:'ko',parts:leute().map(q=>({...q}))};go('play')},
  tuRaus:el=>{leute().splice(+el.dataset.i,1);if(!LEUTE.length){const p=me();LEUTE=[{kind:'p',pid:p.id,name:p.name}];toast('Einer muss mindestens mitspielen.')}merk();go('turniere')},
  tuRein:el=>{const p=prof(el.dataset.id);if(p)leute().push({kind:'p',pid:p.id,name:p.name});merk();go('turniere')},
  tuFeld:el=>{FELD=+el.dataset.n;merk();go('turniere')},
  tuVoll:el=>{SETUP.parts=voll(SETUP.parts,+el.dataset.n);go('play')},
  tuPlan:el=>{dreh(SETUP.plan[+el.dataset.d],el.dataset.k,+el.dataset.s);go('play')},
  tuLang:el=>{if(!T)return;const d=el.dataset.d;
    if(d==='o')dreh(T.o,el.dataset.k,+el.dataset.s);
    else{if(T.mode==='ko'){const N=T.rounds.length;if(!T.plan)T.plan=[];const letzte=T.plan[T.plan.length-1]||{legs:T.o.legs,sets:T.o.sets||0,...(T.o.bo?{bo:T.o.bo}:{})};while(T.plan.length<N)T.plan.push({...letzte});T.o.sets=0;T.o.bo=0}dreh(T.plan[+d],el.dataset.k,+el.dataset.s)}
    saveG();if(view==='tour')go('tour');einstellungen()},
  tuEin:()=>einstellungen(),
  tuAuto:el=>{T.auto=+el.dataset.v;saveG();einstellungen();if(T.auto)austragen()},
  tuBots:()=>austragen(offen().filter(x=>botSpiel(x.g)).map(x=>String(x.tag))),
  tuRunde:el=>{const b=$('rounds'),e=b?.children[el.dataset.k];if(e){b.scrollLeft=e.offsetLeft-b.offsetLeft-20;sprung()}},
  tuNochmal:()=>{const S=T?.setup;if(!S)return;const parts=S.parts.filter(q=>q.kind!=='p'||prof(q.pid));if(parts.length<3)return toast('Es fehlen Teilnehmer. Stell das Turnier neu zusammen.');los({...S,parts:botNamen(parts,true)})}});
document.addEventListener('submit',e=>{if(e.target.dataset?.form!=='tugast')return;e.preventDefault();const n=$('tuGast').value.trim();if(!n)return;
  if(leute().some(q=>q.name.toLowerCase()===n.toLowerCase()))return toast('Den Namen gibt es schon.');LEUTE.push({kind:'g',name:n});merk();go('turniere');$('tuGast')?.focus({preventScroll:true})});

/* Passt der Plan nicht ganz auf den Schirm, stehen darüber alle Runden zum Antippen. Hell ist, was man gerade sieht, der Rand blendet zur verdeckten Seite aus */
function sprung(){const b=$('rounds'),l=document.querySelector('.tu-sprung');if(!b||!l)return;const zu=b.scrollWidth>b.clientWidth+4,q=b.getBoundingClientRect();l.hidden=!zu;
  b.dataset.mehr=!zu?'':(b.scrollLeft>8?'l':'')+(b.scrollLeft+b.clientWidth<b.scrollWidth-8?'r':'');  // kein Klassenname: daran erkennt js/bedienung.js die Reihe nach dem Neuzeichnen wieder
  [...l.children].forEach((e,k)=>{const r=b.children[k].getBoundingClientRect();e.setAttribute('aria-pressed',Math.min(r.right,q.right)-Math.max(r.left,q.left)>r.width*.6)})}
document.addEventListener('scroll',e=>{if(e.target.id==='rounds')sprung()},{capture:true,passive:true});
addEventListener('resize',sprung);

/* Nach dem Öffnen: Bots spielen lassen, Spielplan auf die laufende Runde schieben, Sieg einmal feiern */
const _go=go;
go=function(v){const war=view,r=_go.apply(this,arguments);if(view!=='tour'||!T)return r;
  if(T.auto&&!tun&&offen().some(x=>botSpiel(x.g)&&!live(x.tag)))austragen();
  if(war!=='tour'&&T.mode==='ko'){const x=naechstes(),k=x?x.tag[0]:T.rounds.length-1,b=$('rounds'),e=b?.children[k];if(e&&k)b.scrollLeft=e.offsetLeft-b.offsetLeft-20}
  sprung();
  const s=sieger();if(s&&!T.gefeiert){const M=Object.values(T.pp||{}).filter(q=>q.kind!=='bot');T.gefeiert=1;saveG();if(M.length!==1||s.includes(M[0].name))confetti(200)}  // wer allein spielt und verliert, bekommt keinen Konfettiregen
  return r};

window.Turnier={V,html,vorlagen,los,laeuft,sieger,fmtVon,optsVon,naechstes,austragen,simuliere,dauer,planText,voll,sauber,busy:()=>tun!==null};
})();
