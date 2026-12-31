/* 180's – 20 Bot-Stufen mit eigener Figur und Persönlichkeit.
   s  = Streuung in mm (Tabelle SIG)
   nv = Streuung aufs Doppel im Verhältnis zur normalen, hs = heiße/kalte Phasen, sl = Ausrutscher-Quote */
(()=>{
// Streuung je Stufe: mit der echten Bot-Logik (Nerven, Phasen, Ausrutscher, Zielwahl) an je 2500 Legs 501 Double Out ausgemessen,
// bis der 3-Dart-Average über ganze Legs zum angezeigten passt. Nach Änderungen an Logik oder Persönlichkeit neu messen (test/bots.js prüft das).
const SIG=[34.23,29.59,25.02,20.21,19.73,17.8,16.23,15.8,13.61,12.44,11.45,11.24,9.77,8.83,8.51,8.13,7.24,6.72,6.38,5.77];
// Name, Geschlecht, Haut, Frisur, Haarfarbe, Bart, Brille, Trikot, Eigenart, Persönlichkeits-Anpassung (nv, hs, sl siehe oben, tp = Bedenkzeit)
const L=[
 ['Manni','m','#efc19e','glatze','#4a2f1d','voll','ohne','sh_check','Mal läuft es, mal gar nicht.',{hs:.1}],
 ['Gabi','f','#e2a97f','bob','#8a5a2b','ohne','ohne','sh_red','Lässt sich vor jedem Wurf Zeit.',{tp:1.25}],
 ['Rolf','m','#d39a70','kurz','#9aa0a6','schnauz','ohne','sh_dots','Seit 30 Jahren dabei. Ab und zu rutscht ihm ein Pfeil weg.',{sl:.03}],
 ['Silke','f','#fbe3d0','zopf','#c99a4b','ohne','brille','sh_white','Zielt lange. Am Doppel wird sie nervös.',{nv:.14,tp:1.2}],
 ['Kerstin','f','#f6d5bc','dutt','#b33a2a','ohne','brille','sh_blue','Gleichmäßig, kaum Ausreißer.',{hs:-.05,sl:-.01}],
 ['Marco','m','#c08356','seite','#1d1a17','stoppel','ohne','sh_pier','Wirft schnell und denkt nicht lange nach.',{tp:.75}],
 ['Murat','m','#a86b43','buzz','#1d1a17','kinn','ohne','sh_lime','Starke Phasen, schwache Phasen.',{hs:.08}],
 ['Nadia','f','#8d5634','lang','#1d1a17','ohne','ohne','sh_euro','Sicher auf den Doppeln.',{nv:-.14}],
 ['Jens','m','#efc19e','seite','#1d1a17','schnauz','ohne','sh_red','Ruhig und verlässlich, wenig Fehlwürfe.',{sl:-.015}],
 ['Katja','f','#e2a97f','zopf','#4a2f1d','ohne','ohne','sh_gp','Hält ihr Niveau über das ganze Spiel.',{hs:-.07}],
 ['Malik','m','#744328','spikes','#1d1a17','stoppel','ohne','sh_arena','Schnell am Board. Wenn es läuft, dann richtig.',{hs:.06,tp:.8}],
 ['Elena','f','#d39a70','bob','#1d1a17','ohne','ohne','sh_beach','Bleibt am Doppel kühl.',{nv:-.12}],
 ['Basti','m','#efc19e','kurz','#8a5a2b','stoppel','ohne','sh_premier','Ohne klare Schwäche.',{}],
 ['Jerome','m','#5c341f','afro','#1d1a17','kinn','ohne','sh_champ','Punktet stark, lässt aber Doppel liegen.',{nv:.1}],
 ['Svenja','f','#fbe3d0','lang','#e8d6a0','ohne','ohne','sh_aurora','Kann heiß laufen. Dann wird es eng.',{hs:.06}],
 ['Amara','f','#744328','iro','#e8d6a0','ohne','ohne','sh_masters','Nutzt ihre Chancen auf Doppel.',{nv:-.1}],
 ['Luca','m','#e2a97f','locken','#4a2f1d','ohne','ohne','sh_gala_green','Schwankt noch, aber auf sehr hohem Niveau.',{hs:.05}],
 ['Leyla','f','#c08356','dutt','#1d1a17','ohne','ohne','sh_gala_red','Wirft kaum einen Pfeil daneben.',{sl:-.008}],
 ['Henrik','m','#f6d5bc','maehne','#c99a4b','voll','ohne','sh_gala_gold','Nimmt sich Zeit und trifft die Doppel.',{nv:-.1,tp:1.2}],
 ['Viktor','m','#efc19e','spikes','#2fe08b','kinn','sonne','sh_flame','Für ihn brauchst du deinen besten Tag.',{}]];
// Körper je Stufe: Statur, Größe, Augen, Kinn (0 bis 1). Damit sind die Bots am Umriss zu unterscheiden
const K=[[1,.3,.4,1],[.6,.2,.6,.6],[.75,.45,.3,.7],[.2,.9,.6,.2],[.5,.55,.5,.5],[.3,.75,.4,.6],[.85,.35,.4,.9],[.35,.6,.8,.3],[.1,1,.5,.2],[.45,.35,.6,.5],[.4,.8,.7,.5],[.7,.5,.6,.7],[.55,.1,.8,.8],[.15,.7,.5,.4],[.25,1,.7,.3],[.8,.6,.5,.6],[.3,.2,1,.4],[.4,.05,.9,.6],[.95,1,.3,1],[.2,.85,.4,.1]];
const N=L.length;
/* Namensvorrat je Stufe. Figur, Stärke und Eigenart gehören zur Stufe und bleiben gleich, nur der Name wechselt von Spiel zu Spiel.
   Alle Namen sind frei gewählt und passen zur Figur der Stufe. Kein Name kommt bei zwei Stufen vor, der erste ist der Ersatzname für alte Stände. */
const NAMEN=['Manni Kalle Hotte Ede Atze Bodo Wolle Uwe Addi Hannes','Gabi Moni Uschi Conny Heike Biggi Renate Elke Marion Petra',
 'Rolf Günter Horst Werner Dieter Herbert Eckhard Siegfried Gerd Helmut','Silke Anke Birte Maren Tanja Wiebke Ute Dörte Sonja Imke',
 'Kerstin Antje Meike Simone Britta Carola Frauke Nicole Astrid Doreen','Marco Sandro Enzo Fabio Dario Matteo Renzo Claudio Gino Nino',
 'Murat Cem Emre Kaan Tarik Serkan Baris Levent Volkan Orhan','Nadia Samira Selma Yasmin Imani Farida Zahra Naima Soraya Dalila',
 'Jens Torben Olaf Carsten Holger Thorsten Frank Lars Hauke Arne','Katja Anja Sandra Miriam Verena Judith Franzi Ronja Tina Carina',
 'Malik Idris Kofi Jamal Moussa Amadou Kwame Ismael Yaya Omar','Elena Sofia Chiara Valeria Paola Lucia Marta Bianca Daria Carmen',
 'Basti Tobi Jonas Moritz Felix Timo Julian Malte Benno Jannik','Jerome Desmond Marvin Isaac Dion Cedric Emeka Femi Terence Jamil',
 'Svenja Freya Merle Annika Lotta Frieda Jette Finja Greta Ida','Amara Zuri Nia Abena Makena Thandi Ayana Safiya Adaeze Kemi',
 'Luca Davide Emilio Rafael Milo Noel Valentin Silvio Lorenzo Tiago','Leyla Aylin Derya Esra Defne Melek Nilay Ceren Shirin Samia',
 'Henrik Magnus Leif Sören Anders Björn Eskil Torge Gunnar Ole','Viktor Roman Maxim Konstantin Juri Leonid Nikita Damian Artur Kasimir'].map(s=>s.split(' '));
// Grund-Persönlichkeit wandert mit der Stufe: Anfänger wechselhafter. Aufs Doppel wird ruhiger gezielt (nv unter 1):
// sonst punkten sie weit über ihrer Stufe und hängen dann endlos am Finish
const base=t=>({nv:.72+.14*t,hs:.22-.1*t,sl:.06-.05*t});
const list=L.map(([n,g,skin,hair,hc,beard,glasses,sh,d,adj],i)=>{const l=i+1,t=i/(N-1),avg=Math.round(25+t*80),b=base(t);
  const pr={nv:Math.max(.62,b.nv+(adj.nv||0)),hs:Math.max(.06,b.hs+(adj.hs||0)),sl:Math.max(.004,b.sl+(adj.sl||0)),tp:adj.tp||1};
  return{n,namen:NAMEN[i],l,s:SIG[i],a:'~'+avg,d,pr,sh,av:{g,skin,hair,hc,beard,glasses,ec:'#3a2a1e',w:K[i][0],h:K[i][1],eye:K[i][2],jaw:K[i][3]}}});
BOTS.length=1;BOTS.push(...list);
window.botPers=lv=>BOTS[lv]?.pr;
/* ---------- Namen ----------
   Der Name steht immer am Teilnehmer selbst (Setup, G.ps, T.pp) und wird mit ihm gespeichert. Alles andere hängt an der Stufe. */
const nk=n=>String(n??'').trim().toLowerCase();
// Zuletzt gespielte Namen je Stufe: die kommen so schnell nicht wieder dran
let war=store.get('botNamen',null);if(!war||typeof war!=='object'||Array.isArray(war))war={};
const zuletzt=l=>Array.isArray(war[l])?war[l]:[];
window.botName=(l,tabu=[])=>{const t=new Set([...tabu,...P.map(p=>p.name)].map(nk)),frei=NAMEN[l-1].filter(n=>!t.has(nk(n))),neu=frei.filter(n=>!zuletzt(l).includes(n)),a=neu.length?neu:frei;
  if(a.length)return a[Math.random()*a.length|0];
  for(let k=2;;k++){const n=NAMEN[l-1][0]+' '+k;if(!t.has(nk(n)))return n}};
const istBot=q=>q?.kind==='bot'&&!!BOTS[q.bot];
/* Teilnehmer mit eindeutigen Bot-Namen. neu=true: alle Bots bekommen einen frischen Namen, sonst nur, wer wie ein anderer heißt */
window.botNamen=(parts,neu)=>{const da=parts.filter(q=>!istBot(q)).map(q=>q.name);
  return parts.map(q=>{if(!istBot(q))return q;let n=q.name;if(neu||!n||da.some(x=>nk(x)===nk(n)))n=botName(q.bot,neu?[...da,q.name]:da);da.push(n);return n===q.name?q:{...q,name:n}})};
window.botGespielt=parts=>{let ch=false;for(const q of parts)if(istBot(q)&&NAMEN[q.bot-1].includes(q.name)){war[q.bot]=[q.name,...zuletzt(q.bot).filter(n=>n!==q.name)].slice(0,5);ch=true}if(ch)store.set('botNamen',war)};
/* ---------- Zielwahl ----------
   X01: Für jede Stufe wird aus der eigenen Streuung gerechnet, wie viele Aufnahmen ein Rest noch kostet.
   Gespielt werden die üblichen Wege. Davon weicht der Bot nur ab, wenn etwas anderes für ihn klar besser ist
   (Stellen statt Bull, kein Überwerfen, kein Rest 1, keine Bogey-Zahl) oder für etwas Abwechslung. */
const S1=n=>({n,m:1}),T3=n=>({n,m:3}),BULL={n:25,m:2},same=(a,b)=>a.n===b.n&&a.m===b.m;
const NORM=[];for(let i=0;i<20;i++)for(let k=0;k<20;k++){const r=Math.sqrt(-2*Math.log((i+.5)/20)),w=(k+(i%2)/2)*Math.PI/10;NORM.push([r*Math.cos(w),r*Math.sin(w)])}
function brain(lv,out){
  const s=BOTS[lv].s,nv=BOTS[lv].pr.nv,spread=new Map(),V=[],best=[];
  // Trefferbild eines Ziels: [Punkte, Doppel/Triple, Anteil]
  const hits=t=>{const k=t.n*4+t.m;let r=spread.get(k);if(r)return r;const[x,y]=aimPoint(t),q=t.m===2?s*(t.n===25?Math.max(1,nv):nv):s,c={};
    for(const[a,b]of NORM){const d=hitAt(x+a*q,y+b*q),i=d.n*4+d.m;c[i]=(c[i]||0)+1/NORM.length}
    r=Object.entries(c).map(([i,p])=>({v:(i>>2)*(i&3),d:{n:i>>2,m:i&3},p}));spread.set(k,r);return r};
  // Erwartete weitere Aufnahmen, wenn bei Rest rem und left Pfeilen auf t geworfen wird. x = Wert bei neuer Aufnahme mit rem
  const cost=(t,rem,left,row,x)=>{let c=0;for(const h of hits(t)){const l=rem-h.v;
    if(l===0&&outOk(out,h.d))continue;
    c+=h.p*(l<=0||l===1&&out!==1?1+x:left===1?1+(h.v?at(l)[3]:x):h.v?at(l)[left-1]:row[left-1])}return c};
  const acts=(rem,left)=>{const l=[],add=t=>{if(!l.some(o=>same(o,t)))l.push(t)};
    const f=finish(rem,left,out);if(f)add(f[0]);
    const ok=l=>l>1||l===1&&out===1;for(const n of[20,19,18,17])if(ok(rem-3*n))add(T3(n));
    if(rem<=130)for(let n=20;n>0;n--)if(ok(rem-n))add(S1(n));
    if(rem<=130&&ok(rem-25))add(S1(25));
    if(rem===50)add(BULL);if(out!==1&&rem<=40&&rem%2===0)add({n:rem/2,m:2});
    return l};
  // Werte eines Rests für 1 bis 3 Pfeile; hängt nur von kleineren Resten und sich selbst ab
  function at(rem){if(V[rem])return V[rem];
    for(let r=1;r<rem;r++)if(!V[r])solve(r);
    return V[rem]||solve(rem)}
  function solve(rem){if(rem===1&&out!==1)return V[1]=[0,99,99,99];
    const A=[1,2,3].map(k=>acts(rem,k)),run=x=>{const row=[0,0,0,0];for(let k=1;k<4;k++)row[k]=Math.min(...A[k-1].map(t=>cost(t,rem,k,row,x)));return row};
    let x=1,row;for(let i=0;i<12;i++){row=run(x);const g=row[3]-x;if(Math.abs(g)<1e-4)break;const sl=run(x+1)[3]-row[3];x+=g/Math.max(.001,1-sl)}
    best[rem]=A;return V[rem]=row}
  return{warm(){if(V.length<=230)at(Math.min(230,V.length+30))},rate(rem,left){at(rem);return best[rem][left-1].map(t=>({t,c:cost(t,rem,left,V[rem],V[rem][3])})).sort((a,b)=>a.c-b.c)}}}
const BR={};
const think=(lv,out)=>{const k=[lv,out,BOTS[lv].s].join();return BR[k]=BR[k]||brain(lv,out)};
function aimX01(G,j){const lv=G.ps[G.cur].bot,out=G.o.out,rem=j.rem,left=3-G.turn.length,last=G.turn[G.turn.length-1];
  if(rem>230){ // reines Punkten: ab und zu auf die 19, wenn die 20 verstellt ist oder gerade danebenging
    const t20=G.turn.filter(d=>d.n===20&&d.m===3).length;
    if(left===1&&t20===2&&Math.random()<.15||last&&(last.n===1||last.n===5)&&Math.random()<.12)return T3(19);return T3(20)}
  const L=think(lv,out).rate(rem,left),b=L[0],f=finish(rem,left,out),cost=t=>L.find(o=>same(o.t,t))?.c??99;
  if(f){
    // Steht ein Gegner vor dem Checkout, wird das eigene Finish gespielt, sonst darf der Bot sich den Rest stellen
    const push=G.ps.some((q,i)=>i!==G.cur&&q.rem<=100&&finish(q.rem,3,out));
    if(cost(f[0])-b.c>(push?.6:.06)+.02*b.c)return b.t;
    if(out===2&&left>1&&Math.random()<.2){const a=altRoute(rem,left);if(a&&cost(a[0])-b.c<.05)return a[0]}
    return f[0]}
  const o=L.find(o=>same(o.t,T3(20)));return o&&o.c-b.c<Math.max(.02,.02*b.c)?o.t:b.t}
/* Cricket: erst in Führung gehen, dann zumachen. Wer hinten liegt, punktet auf Zahlen, die er zu hat und ein Gegner noch nicht. */
function aimCricket(G,j){const mk=j.mk,opp=G.ps.filter((q,i)=>i!==G.cur),lead=j.sc-Math.max(...opp.map(q=>q.sc)),aim=n=>n===25?BULL:T3(n);
  const open=CR.filter(n=>mk[n]<3),pay=CR.filter(n=>mk[n]>=3&&opp.some(q=>q.mk[n]<3));
  if(!open.length)return aim(pay[0]??20);
  const end=G.ps[G.cur].rounds>=G.o.rounds-2;
  if(pay.length&&(lead<0||end&&lead===0))return aim(pay[0]);
  // Zahlen, auf denen noch gepunktet werden kann, zuerst; tote Zahlen (alle Gegner zu) nur noch für den Schluss
  const live=open.filter(n=>opp.some(q=>q.mk[n]<3));
  return aim(live[0]??open[0])}
window.botWarm=(lv,out)=>think(lv,out).warm();  // Rechnung auf mehrere Würfe verteilen, damit nichts ruckelt
window.botAim=(G,j)=>G.mode==='x01'?aimX01(G,j):G.mode==='cricket'?aimCricket(G,j):MODES[G.mode].aim?.(G,G.ps[G.cur],j)||T3(20);
/* Umbenennung (alte Namen der Stufen 1 bis 20): gespeichertes Setup, laufendes Spiel, Turnier und Verlauf ziehen mit um.
   Turniere finden Spieler über den Namen, deshalb wird dort alles zusammen umbenannt. Ist der neue Name schon vergeben, bekommt der Bot einen Zusatz. */
const OLD=['Kneipen-Kalle','Tresen-Trude','Stammtisch-Sepp','Dosen-Doris','Vereins-Vera','Hobby-Holger','Kreisliga-Kurt','Bezirks-Berta','Liga-Lutz','Landes-Lena','Aufsteiger-Ali','Profi-Paula','Tour-Toni','Oche-Olli','Bühnen-Bea','Major-Mia','Finale-Finn','Weltklasse-Wanda','Maestro-Mats','Die Legende'];
try{
  let redraw=false;const isOld=q=>q&&q.kind==='bot'&&BOTS[q.bot]&&q.name===OLD[q.bot-1];
  const names=ps=>{const m={};for(const q of ps)if(isOld(q)){const n=BOTS[q.bot].n;m[q.name]=ps.some(o=>o!==q&&o.name===n)?n+' (Bot)':n}return m},to=(m,n)=>Object.hasOwn(m,n)?m[n]:n;
  if(Array.isArray(SETUP?.parts)){for(const q of SETUP.parts)if(isOld(q)){q.name=BOTS[q.bot].n;redraw=true}if(redraw)store.set('setup',SETUP)}
  const tp=T&&T.pp?Object.values(T.pp):[],tm=names(tp),inT=!!(T&&G&&G.tag),gm=inT?tm:names(G?.ps||[]);
  if(Object.keys(tm).length){T.players=T.players.map(n=>to(tm,n));tp.forEach(q=>q.name=to(tm,q.name));T.pp=Object.fromEntries(tp.map(q=>[q.name,q]));
    for(const g of T.mode==='ko'?T.rounds.flat():T.games)for(const k of['a','b','w'])if(g&&g[k])g[k]=to(tm,g[k])}
  if(Object.keys(gm).length)G.ps.forEach(q=>{if(isOld(q))q.name=to(gm,q.name)});
  if(Object.keys(tm).length||Object.keys(gm).length)saveG();
  let ch=false;for(const p of P)for(const h of p.hist||[])if(typeof h?.vs==='string'){const v=h.vs.split(', ').map(n=>OLD.includes(n)?BOTS[OLD.indexOf(n)+1].n:n).join(', ');if(v!==h.vs){h.vs=v;ch=true}}
  if(ch)saveP();if(redraw)addEventListener('DOMContentLoaded',()=>{if(view==='home')go('home')})}catch(e){console.warn('Umbenennung der Bots',e)}
// Alte Bestwerte (Stufe 1–6) auf die neue Skala umrechnen
const MAP=[0,1,5,9,13,16,20];
try{let ch=false;for(const p of P){if(!p.bm20){p.botMax=MAP[Math.min(6,p.botMax||0)];p.bm20=1;ch=true}}if(ch)saveP()}catch(e){}
// Gegner-Auswahl: alle 20 mit Eigenart, Stufen gruppiert
const GR=[[1,4,'Kneipe'],[5,8,'Verein'],[9,12,'Liga'],[13,16,'Tour'],[17,20,'Weltklasse']];
botModal=function(){const bm=me()?.botMax||0,da=view==='play'?SETUP.parts.map(q=>q.name):[],nm=BOTS.map(B=>B&&botName(B.l,da));openModal(`<h2>Gegner wählen</h2><p class="soft" style="margin:6px 0 14px">20 Stufen mit echter Streuung und eigenem Charakter. Wer einen schlägt, bekommt Extra-Münzen.</p>${GR.map(([a,b,t])=>`<h3 style="margin:16px 0 8px">${t}</h3><div class="list">${BOTS.slice(a,b+1).map(B=>`<button class="li" data-act="pickbot" data-l="${B.l}" data-n="${esc(nm[B.l])}"><span style="width:48px;height:48px;flex:none">${avatarSvg(B.av,{shirt:B.sh})}</span><div class="grow"><b>${esc(nm[B.l])}${bm>=B.l?' <span style="color:var(--acc)">'+ICON('check',20)+'</span>':''}</b><small>Stufe ${B.l} · Ø ${B.a} · ${B.d}</small></div></button>`).join('')}</div>`).join('')}`)};
})();
