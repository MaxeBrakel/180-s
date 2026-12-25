// Coach urteilt ehrlich (js/coach.js): Aufruf node test/lehre.js http://localhost:8099/ [Bildordner]
// Erfundene Spieler mit runder Streuung, keine echten Würfe. Geprüft: kaum Fehlalarme, echter Zug wird gefunden, keine Ursachen, „noch zu früh“, Speichern je Pfeil.
const{chromium}=require('playwright');let fails=0;const ok=(c,t,x)=>{if(!c)fails++;console.log((c?'  ok   ':'  FEHLER ')+t+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/supabase/,r=>r.abort());
await p.goto(process.argv[2]||'http://localhost:8099/');await p.waitForSelector('#eName');
await p.evaluate(()=>{$('eName').value='Test';ACT.esave();closeModal();
  let S=5;const r=()=>{S=(S*1664525+1013904223)>>>0;return(S+.5)/4294967296},g=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.28318*r());
  // Statistik eines Spielers: n Kamera-Pfeile auf T20 mit Streuung sd und Versatz mx/my, D Doppelversuche und C Chancen mit Quote q
  window.spieler=(n,sd,mx=0,my=0,D=0,q=0)=>{const e={n:0,ex:0,sg:0,st:0,sr:0,st2:0,sr2:0,nb:{},pts:[]};for(let i=0;i<n;i++){const x=mx+g()*sd,y=my+g()*sd,d=hitAt(x,103+y);e.n++;e.st+=x;e.sr+=y;e.st2+=x*x;e.sr2+=y*y;e.nb[d.n]=(e.nb[d.n]||0)+1;if(d.n===20&&d.m){e.sg++;if(d.m===3)e.ex++}e.pts.push([Math.round(x),Math.round(y),1,1,0,1]);if(e.pts.length>80)e.pts.shift()}
    let h=0;for(let i=0;i<D;i++)if(r()<q)h++;return{id:'x',st:{co:n?{T20:e}:{},dbl:D?{20:[D,h]}:{},coA:D,coH:h,avgs:[]}}};
  window.normal=g;
  window.anteil=(L,f,...a)=>{let k=0;for(let i=0;i<L;i++)if(f(coachAnalyse(spieler(...a)).list))k++;return k/L}});
const F=await p.evaluate(()=>{const zug=l=>l.some(w=>w.id==='side'||w.id==='vert'),o={falsch:[],n24:[]};
  for(const sd of[9,12,16,22,30]){o.n24.push(anteil(400,l=>l.length>0,24,sd,0,0,24,.2));for(const n of[30,80,300])o.falsch.push([sd,n,anteil(600,zug,n,sd)])}
  o.zug8=anteil(600,zug,80,16,-8);o.zug12=anteil(600,zug,40,16,12);o.links=coachAnalyse(spieler(80,12,-14)).list[0]?.title;
  o.dopGut=anteil(600,l=>l.some(w=>w.id==='dbl'),0,0,0,0,40,.32);o.dopSchwach=anteil(600,l=>l.some(w=>w.id==='dbl'),0,0,0,0,80,.12);
  // Dauerbeobachtung: nach je 9 neuen Pfeilen nachsehen, 300 Pfeile lang
  o.dauer=(()=>{let k=0;for(let i=0;i<300;i++){const q=spieler(300,16),pts=[];const alle=[];const z=spieler(80,16),y=spieler(80,16),v=spieler(80,16);alle.push(...q.st.co.T20.pts,...z.st.co.T20.pts,...y.st.co.T20.pts,...v.st.co.T20.pts);let a=0;for(let n=30;n<=300;n+=9){q.st.co.T20.pts=alle.slice(Math.max(0,n-80),n);if(zug(coachAnalyse(q).list)){a=1;break}}k+=a}return k/300})();
  // T19 und T18 im Spiel statt T20: viele Pfeile weit weg, kein Urteil
  const w=spieler(80,12);w.st.co.T20.pts=w.st.co.T20.pts.map((q,i)=>i%2?[q[0]+60,q[1]-150,...q.slice(2)]:q);o.anderesZiel=zug(coachAnalyse(w).list);
  // Dieselben Würfe getippt, alt ohne Herkunft und gemischt: Der Zug zählt nur Kamera-Pfeile
  const her=(f,D=0,q=0)=>{const w=spieler(80,12,-14,0,D,q);w.st.co.T20.pts=w.st.co.T20.pts.map(f);return coachAnalyse(w)};const tipp=her(q=>[...q.slice(0,5),0],80,.1);
  o.getippt=[zug(tipp.list),tipp.m.zug.n,tipp.list.some(w=>w.id==='dbl')&&tipp.list.some(w=>w.id==='co')];o.alt=[2,5].map(k=>zug(her(q=>q.slice(0,k)).list));
  o.misch=[zug(her((q,i)=>i<29?q:[...q.slice(0,5),0]).list),her((q,i)=>i<40?[0,0,1,1,0,1]:[q[0]*3,q[1],1,1,0,0]).m.zug.x,zug(her((q,i)=>i<40?q:[14,0,1,1,0,0]).list)];
  // 45er-Hinweis je Spielstärke: a Schnitt, Streuung passend dazu wie bei den Bots, zehn Matches mit Tagesform. quer: Streuung zur Seite mal so groß
  const eng=(a,n,L,mx=0,matches=10,id='nb20')=>{let k=0;for(let i=0;i<L;i++){const w=spieler(n,Stil.sigma(a),mx);w.st.avgs=Array.from({length:matches},(_,i)=>[i,a+normal()*8]);if(coachAnalyse(w).list.some(q=>q.id===id))k++}return k/L};
  o.eng=[35,45,55,65,75].flatMap(a=>[80,300].map(n=>[a,n,eng(a,n,400)]));o.engZug=[eng(65,300,300,12),eng(55,300,300,16)];o.engOhne=eng(55,300,100,16,4);
  o.tri=[35,45,55,65,75].flatMap(a=>[80,300].map(n=>[a,n,eng(a,n,400,0,10,'tr20')]));o.triZug=[eng(65,300,300,26,10,'tr20'),eng(55,300,300,26,10,'tr20')];let t19=0;for(let i=0;i<200;i++){const w=spieler(150,Stil.sigma(75));w.st.co.T20.n*=2;w.st.avgs=Array.from({length:10},(_,i)=>[i,75+normal()*8]);if(coachAnalyse(w).list.some(q=>q.id==='tr20'))t19++}o.tri19=t19/200;o.triOhne=eng(55,300,100,22,4,'tr20');
  const w5=spieler(300,Stil.sigma(60),14);w5.st.avgs=Array.from({length:10},(_,i)=>[i,60]);o.engText=coachAnalyse(w5).list.find(q=>q.id==='nb20');
  const w6=spieler(300,Stil.sigma(65),30);w6.st.avgs=w5.st.avgs.map(([i])=>[i,65]);o.triText=coachAnalyse(w6).list.find(q=>q.id==='tr20');return o});
ok(F.n24.every(v=>v===0),'nach 24 Pfeilen und 24 Doppelversuchen: kein Urteil',F.n24);
ok(F.falsch.every(e=>e[2]<=.02),'mittige Spieler: Zug höchstens bei 2 von 100 gemeldet',F.falsch);
ok(F.dauer<=.1,`mittiger Vereinsspieler, 300 Pfeile lang beobachtet: irgendwann falsch gemeldet bei ${Math.round(F.dauer*100)} von 100`,F.dauer);
ok(F.zug8>=.8&&F.zug12>=.8,`echter Zug wird gefunden: 8 mm nach 80 Pfeilen bei ${Math.round(F.zug8*100)}, 12 mm nach 40 bei ${Math.round(F.zug12*100)} von 100`,F);
ok(F.links==='Du ziehst nach links','Richtung stimmt',F.links);ok(!F.anderesZiel,'oft anderes Ziel: kein Urteil');
ok(!F.getippt[0]&&F.getippt[1]===0&&F.getippt[2],'nur getippt: kein Satz zum Zug, dafür Doppel und Finish',F.getippt);ok(!F.alt.some(Boolean),'alte Pfeile ohne Herkunft zählen als getippt',F.alt);
ok(F.eng.every(e=>e[2]<=.02),'45er-Hinweis: normale Spieler jeder Stärke höchstens bei 2 von 100',F.eng);ok(F.engZug.every(v=>v>=.6),'45er-Hinweis: deutlich mehr als üblich wird gefunden',F.engZug);
ok(F.engOhne===0,'45er-Hinweis: unter fünf Matches ist die Stärke unbekannt, kein Hinweis',F.engOhne);ok(/zu erwarten/.test(F.engText?.why),'45er-Hinweis nennt, was beim eigenen Schnitt zu erwarten ist',F.engText);
ok(F.tri.every(e=>e[2]<=.02),'Mehr Triples: normale Spieler jeder Stärke höchstens bei 2 von 100',F.tri);ok(F.triZug.every(v=>v>=.6),'Mehr Triples: deutlich weniger als üblich wird gefunden',F.triZug);
ok(F.tri19<=.02,'Mehr Triples: Wer jeden zweiten Pfeil auf die 19 wirft (Schnitt 75), wird nicht getadelt',F.tri19);ok(F.triOhne===0,'Mehr Triples: unter fünf Matches kein Hinweis',F.triOhne);ok(/zu erwarten/.test(F.triText?.why),'Mehr Triples nennt, was beim eigenen Schnitt zu erwarten ist',F.triText);
ok(!F.misch[0]&&F.misch[1]===0&&F.misch[2],'gemischt: nur Kamera-Pfeile zählen beim Zug',F.misch);
ok(F.dopGut<=.02&&F.dopSchwach>=.8,'Doppel: gute Quote höchstens bei 2 von 100 getadelt, schwache gefunden',[F.dopGut,F.dopSchwach]);
const T=await p.evaluate(()=>{const t=[];for(const a of[[300,30,0,0,300,.05],[300,16,-9,9,300,.12],[300,12,9,-9,300,.2]]){const q=spieler(...a);q.st.avgs=Array.from({length:10},(_,i)=>[i,85]);q.st.co.Bull={n:90,ex:2,sg:5,nb:{},pts:[]};for(const w of coachAnalyse(q).list)t.push([w.title,w.why,w.tip].join(' '))}return t});
ok(T.length>8&&!T.some(t=>/[–—]|NaN|undefined|Ellbogen|Stell dich|früher los|Kraft|Problem|kosten dich|nutzt du nutzt/.test(t)),'keine Ursachen, keine Gedankenstriche',T);
// Speichern je Pfeil
const S=await p.evaluate(()=>{const q=me(),o={},solo=(m,x)=>startGame(m,x,[{kind:'p',pid:q.id,name:q.name}]);q.st.co={};solo('x01',{start:501,out:2,legs:1});
  throwDart({n:20,m:1,x:0,y:120},'cam');throwDart({n:5,m:1,x:-40,y:95},'cam');throwDart({n:20,m:3,x:0,y:103},'tap');o.vor=G.co[0].map(e=>[e[6],e[7],e[9]]);
  sel=1;throwDart({n:20,m:1,x:3,y:120},'tap');o.fix=[G.co[0].map(e=>e[6]),G.turn.map(lab).join()];undo();o.zurueck=G.co[0].map(e=>e[6]);sel=1;throwDart({n:20,m:1,x:3,y:120},'tap');
  next();throwDart({n:20,m:1,x:0,y:120},'tap');sel=0;throwDart({n:20,m:1,x:3,y:120},'pad');o.zweite=G.co[0].map(e=>[e[6],e[8]]);recordGame(G);o.pts=q.st.co.T20.pts;
  solo('dfocus',{n:16});throwDart({n:16,m:2,x:0,y:0},'tap');o.uebung=G.co[0].map(e=>[e[0],e[6],e[7]]);
  // alter Spielstand mit kurzen Einträgen
  q.st.co={T20:{n:2,ex:0,sg:0,st:0,sr:0,st2:0,sr2:0,nb:{},pts:[[1,2],[3,4]]}};solo('scoring',{});G.co={0:[['T20',1,2,0,1,20]]};recordGame(G);o.alt=q.st.co.T20.pts;
  const f=fixProfile(JSON.parse(JSON.stringify({...q,st:{...q.st,co:{T20:{n:1,pts:o.pts}}}})));o.bleibt=f.st.co.T20.pts.length===o.pts.length&&f.st.co.T20.pts[0].length===6;
  o.stil=!!Stil.modell({...q.st,co:{T20:{n:2,ex:0,pts:o.pts}}}).avg;o.tag=Math.floor(Date.now()/864e5);return o});
ok(JSON.stringify(S.vor)==='[[1,0,1],[2,0,1],[3,0,0]]','Platz und Herkunft gemerkt, Ziel im Spiel nur angenommen',S.vor);
ok(S.fix[0].join()==='1,3'&&S.fix[1]==='20,20,T20','korrigierter Pfeil: falscher Ort fliegt raus',S.fix);ok(S.zurueck.join()==='1,2,3','Rückgängig holt ihn zurück',S.zurueck);
ok(JSON.stringify(S.zweite)==='[[1,0],[3,0]]','auch in der zweiten Aufnahme nur der richtige',S.zweite);
ok(S.pts.length===2&&S.pts.every(e=>e.length===6&&Math.abs(e[2]-S.tag)<=1)&&S.pts.map(e=>e[5]).join()==='1,0','Datum, Platz, Ziel und Herkunft im Profil',S.pts);
ok(JSON.stringify(S.uebung)==='[["D16",1,1]]','Übung: Ziel sicher',S.uebung);ok(JSON.stringify(S.alt)==='[[1,2],[3,4],[1,2]]'&&S.bleibt&&S.stil,'alte Einträge und Finish-Wege laufen weiter',S);
// Ansicht
const zeig=async(a,name,mehr,tipp)=>{await p.evaluate(([a,mehr,tipp])=>{const q=me(),z=spieler(...a);if(mehr)z.st.co.Bull={n:90,ex:2,sg:20,nb:{},pts:[]};if(tipp)z.st.co.T20.pts.forEach(e=>e[5]=0);Object.assign(q.st,{co:z.st.co,dbl:z.st.dbl,coA:z.st.coA,coH:z.st.coH,darts:a[0]});q.st.coach={base:mehr?{db:.2,tr20:.1,bull:.2}:{},fx:mehr?{db:{n:20,h:5,dn:1,d:'x'},tr20:{n:300,h:72,dn:4,d:'x'}}:{},fixed:{},days:0,plan:null};G=null;go('home');ACT.coach()},[a,mehr,tipp]);await p.waitForTimeout(300);if(process.argv[3])await p.screenshot({path:`${process.argv[3]}/${name}.png`});return p.evaluate(()=>[$('modal').innerText,document.querySelector('.coachcard').innerText,$('modal').scrollWidth-$('modal').clientWidth])};
const A=await zeig([12,16],'coach-frueh'),B=await zeig([80,16,-10,0,20,.2],'coach-befund',1),C=await zeig([300,11,0,0,300,.36],'coach-gut'),D=await zeig([120,16,-10,0,80,.1],'coach-getippt',0,1);
ok(!/Du ziehst|Zug|Das Bild zeigt/.test(D[0])&&/Doppel üben lohnt sich/i.test(D[0])&&/In der 20/.test(D[0]),'nur getippt: Quoten ohne Bild und ohne Zug',D[0]);
ok(/Noch zu früh für ein Urteil/i.test(A[0])&&/noch 68 Pfeile/.test(A[0])&&/noch 40 Versuche/.test(A[0])&&!/Deine Pfeile auf die 20/.test(A[0]),'wenig Würfe: „noch zu früh“ mit dem, was fehlt',A[0]);
ok(/Du ziehst nach links/i.test(B[0])&&/Hier ist es noch zu früh/.test(B[0])&&/Doppelquote\s*Start 20% noch zu früh/.test(B[0])&&/Bull-Quote\s*Start 20% noch zu früh/.test(B[0]),'Befund, dazu was noch fehlt',B[0]);
ok(/Nichts Auffälliges|Die 20 enger/i.test(C[0])&&!/noch zu früh/i.test(C[0]),'viele Würfe: klares Urteil',C[0]);
ok([A,B,C,D].every(x=>x[2]<=0&&!/NaN|undefined/.test(x[0]+x[1])),'passt aufs Handy, keine Platzhalter',[A[2],B[2],C[2],D[2]]);
ok(!errs.length,'keine Seitenfehler',errs);await b.close();process.exit(fails?1:0)})();
