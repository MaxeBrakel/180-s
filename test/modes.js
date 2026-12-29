// Regeltest für alle Nicht-X01-Modi (Cricket, Rund um die Uhr, Bob's 27, 121, Finish-Training,
// Scoring 30, Halve-It, Bull, Segment-Training, Doppel-Fokus) mit festen Pfeilfolgen.
// Aufruf: python3 -m http.server 8104 &  dann  node test/modes.js [url]
// Playwright wird global gesucht (NODE_PATH oder /opt/node22/lib/node_modules).
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8104/';
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++}else{fails++;console.log('  FEHLER:',msg)}};
const eq=(a,b,msg)=>ok(JSON.stringify(a)===JSON.stringify(b),`${msg}: erwartet ${JSON.stringify(b)}, bekommen ${JSON.stringify(a)}`);

// Hilfsfunktionen, die im Browser laufen
const HELP=`
window.D=s=>{s=String(s);if(s==='0'||s==='-')return{n:0,m:0};if(s==='Bull')return{n:25,m:2};if(s==='25')return{n:25,m:1};
  const m=s[0]==='T'?3:s[0]==='D'?2:1,n=+(m>1||s[0]==='S'?s.slice(1):s);return{n,m}};
// wirft die Pfeile einer Aufnahme (fehlende = Daneben über next()) und schließt sie ab
window.V=(...ds)=>{for(const s of ds)throwDart(D(s),'pad');if(G.over===null)next();return snapG()};
window.TH=(...ds)=>{for(const s of ds)throwDart(D(s),'pad');return snapG()};
window.snapG=()=>JSON.parse(JSON.stringify({over:G.over,cur:G.cur,ps:G.ps,turn:G.turn,score:G.score,o:G.o}));
window.solo=(mode,o)=>{const p=me();G=null;startGame(mode,o||{},[{kind:'p',pid:p.id,name:p.name}]);return snapG()};
window.st=()=>JSON.parse(JSON.stringify(me().st));
`;

(async()=>{
  const br=await pw.chromium.launch();const pg=await br.newPage();pg.setDefaultTimeout(180000);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
    localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
  await pg.goto(URL);await pg.waitForSelector('#eName');await pg.evaluate(()=>{document.getElementById('eName').value='Tester';document.querySelector('[data-act=esave]').click()});
  await pg.waitForFunction(()=>typeof me==='function'&&me());
  await pg.evaluate(HELP);
  const E=(f,...a)=>pg.evaluate(f,...a);
  const run=async(name,fn)=>{const f0=fails;try{await fn()}catch(e){fails++;console.log('  AUSNAHME:',e.message)}console.log((fails===f0?'ok   ':'FAIL ')+name)};

  /* ---------- Cricket ---------- */
  const cric=async(n,o)=>E(([n,o])=>{const p=me();const ps=[{kind:'p',pid:p.id,name:p.name}];for(let i=1;i<n;i++)ps.push({kind:'g',name:'Gast'+i});G=null;startGame('cricket',o||{rounds:20},ps);return snapG()},[n,o]);
  await run('Cricket: Marks, Schließen, Punkte nur bei offenem Gegner',async()=>{
    await cric(2);
    let g=await E(()=>V('T20','20','S19'));eq(g.ps[0].mk[20],3,'T20 schließt');eq(g.ps[0].sc,20,'Überzähliger Treffer auf offene 20 zählt');eq(g.ps[0].mk[19],1,'S19 = 1 Mark');eq(g.ps[0].marks,5,'Marks inkl. Punkte-Mark');
    g=await E(()=>V('T20','0','0'));eq(g.ps[1].mk[20],3,'Gegner schließt 20');eq(g.ps[1].sc,0,'Schließen bringt keine Punkte');
    g=await E(()=>V('T20','D5','14'));eq(g.ps[0].sc,20,'Keine Punkte auf von allen geschlossene Zahl');eq(g.ps[0].marks,5,'Tote Treffer zählen nicht als Marks');
    g=await E(()=>V('Bull','25','0'));eq(g.ps[1].mk[25],3,'Bull=2, 25=1 Mark');
    g=await E(()=>V('Bull','0','0'));eq(g.ps[0].mk[25],2,'Bull 2 Marks');
    g=await E(()=>V('Bull','0','0'));eq(g.ps[1].sc,50,'Bull auf offenes Bull = 50');
  });
  await run('Cricket: Sieg nur mit allen Zahlen zu und mindestens gleichen Punkten',async()=>{
    await cric(2);
    await E(()=>{V('0','0','0');V('T20','D20','0');V('T20','T19','T18');V();V('T17','T16','T15');V()});// P2: 20 zu, 40 Punkte
    let g=await E(()=>snapG());eq(g.ps[1].sc,40,'P2 40 Punkte');
    g=await E(()=>V('Bull','25','0'));eq(g.over,null,'P1 alles zu, aber 0<40: kein Sieg');eq(g.ps[0].mk[25],3,'Bull zu');
    g=await E(()=>V());eq(g.over,null,'P2 wirft daneben');
    g=await E(()=>TH('T19'));ok(g.over===null&&g.turn.length===1,'Sieg-Pfeil wartet auf Weiter');g=await E(()=>V());ok(g.ps[0].sc===57&&g.over===0,'P1 gewinnt sofort mit 57:40 (over '+g.over+')');
  });
  await run('Cricket: Gleichstand bei allen geschlossenen Zahlen = Sieg',async()=>{
    await cric(2);
    await E(()=>{V('T20','D20','0');V('0','0','0')});// P1 40 Punkte, 20 zu
    await E(()=>{V('0','0','0');V('T20','T20','0')});// P2: 20 zu (3) + 3 überzählig, aber 20 bei P1 zu -> keine Punkte
    let g=await E(()=>snapG());eq(g.ps[1].sc,0,'P2 keine Punkte auf geschlossene 20');
    // P1 schließt alles: 40>0 -> Sieg
    await E(()=>{V('T19','T18','T17');V('0','0','0');V('T16','T15','Bull');V()});g=await E(()=>V('25'));
    eq(g.over,0,'P1 gewinnt beim letzten Mark');
  });
  await run('Cricket: Rundenlimit, Sieger nach Punkten, dann Marks',async()=>{
    await cric(2,{rounds:2});
    await E(()=>{V('S20','0','0');V('T19','0','0');V('S20','0','0')});
    let g=await E(()=>V('0','0','0'));eq(g.over,1,'Gleich 0 Punkte -> mehr Marks gewinnt (P2 3 vs 2)');
    await cric(3,{rounds:1});
    await E(()=>{V('T20','T20','0');V('0','0','0')});g=await E(()=>V('0','0','0'));eq(g.over,0,'3 Spieler, nach 1 Runde P1 vorne');
  });
  await run('Cricket: 4 Spieler, Punkte solange einer offen ist, Statistik MPR',async()=>{
    const before=await E(()=>st().cr);
    await cric(4);
    let g=await E(()=>V('T20','T20','0'));eq(g.ps[0].sc,60,'60 Punkte, drei Gegner offen');
    await E(()=>{V('T20');V('T20');V('T20')});// alle schließen 20
    g=await E(()=>V('S20','0','0'));eq(g.ps[0].sc,60,'Nach Schließen aller keine Punkte');
    eq(g.ps[0].marks,6,'P1 6 Marks in 2 Runden');
    // P1 gewinnt: alles schließen
    await E(()=>{V();V();V();V('T19','T18','T17');V();V();V();V('T16','T15','Bull');V();V();V()});g=await E(()=>V('25'));eq(g.over,0,'P1 gewinnt');
    const after=await E(()=>st().cr);eq(after.marks-before.marks,6+9+9,'Profil-Marks');eq(after.rounds-before.rounds,5,'Profil-Runden');
    const h=await E(()=>me().hist[0]);eq([h.mode,h.res],['cricket','Sieg'],'Verlauf');
  });
  await run('Cricket: Bot spielt bis zum Ende',async()=>{
    await E(()=>{const p=me();G=null;startGame('cricket',{rounds:20},[{kind:'p',pid:p.id,name:p.name},{kind:'bot',bot:6,name:'Bot'}])});
    // Mensch wirft immer daneben; Bot muss alles schließen und gewinnen
    for(let k=0;k<40;k++){const done=await E(()=>G.over!==null);if(done)break;
      await E(()=>{if(cur().kind!=='bot')V('0','0','0')});await pg.waitForFunction(()=>G.over!==null||cur().kind!=='bot',null,{timeout:90000})}
    const g=await E(()=>snapG());eq(g.over,1,'Bot gewinnt gegen Nullwürfe');
  });
  await run('Cricket: Zurück innerhalb und über Aufnahmen',async()=>{
    await cric(2);await E(()=>V('T20','T20','0'));let g=await E(()=>TH('T19'));eq(g.ps[1].mk[19],0,'Live-Marks noch nicht übernommen');
    g=await E(()=>{undo();return snapG()});eq(g.turn.length,0,'Pfeil zurück');
    g=await E(()=>{undo();return snapG()});eq([g.cur,g.ps[0].sc,g.ps[0].mk[20],g.turn.length],[0,0,0,3],'Aufnahme zurück (letzter Pfeil wieder offen)');
  });

  /* ---------- Rund um die Uhr ---------- */
  const SEQ=[...Array(20)].map((_,i)=>i+1);
  for(const[v,pre,bull]of[['any','S','25'],['dbl','D','Bull'],['trp','T','25']]){
    await run(`Rund um die Uhr (${v}): endet nach 21 Treffern`,async()=>{
      await E(v=>solo('atc',{v}),v);const ds=[...SEQ.map(n=>pre+n),bull];
      // falsche Varianten zählen nicht
      let g=await E(v=>V(v==='any'?'S2':'S1',v==='trp'?'D1':'0','0'),v);eq(g.ps[0].t,v==='any'?0:0,'Falscher Treffer zählt nicht');
      for(let i=0;i<ds.length;i+=3)await E(a=>V(...a),ds.slice(i,i+3));
      g=await E(()=>snapG());eq([g.over,g.score],[0,24],'Geschafft mit 24 Pfeilen');
      const b=await E(v=>st().prac['atc_'+v],v);eq(b,24,'Bestwert gespeichert');
    });
  }
  await run('Rund um die Uhr: Sieg mitten in der Aufnahme zählt nur benutzte Pfeile',async()=>{
    await E(()=>solo('atc',{v:'any'}));for(let n=1;n<=20;n+=2)await E(a=>V(...a),[String(n),String(n+1),'0']);
    let g=await E(()=>V('25'));eq([g.over,g.score],[0,31],'31 Pfeile');
  });
  await run('Rund um die Uhr: Triples – Bull zählt als Ziel (Single oder Bull)',async()=>{
    await E(()=>solo('atc',{v:'trp'}));for(let n=1;n<=20;n+=3)await E(a=>V(...a),[n,n+1,n+2].filter(x=>x<=20).map(x=>'T'+x));
    let g=await E(()=>snapG());eq(g.ps[0].t,20,'Alle Triples');g=await E(()=>V('Bull'));eq(g.over,0,'Bull beendet');
  });

  /* ---------- Bob's 27 ---------- */
  await run("Bob's 27: Punkte, Abzug, Ende bei 0 und nach Bull",async()=>{
    await E(()=>solo('bobs'));let g=await E(()=>V('D1','D1','0'));eq(g.ps[0].sc,31,'27+2*2');
    g=await E(()=>V('0','0','0'));eq(g.ps[0].sc,27,'-4 (D2)');
    g=await E(()=>V('S3','T3','0'));eq(g.ps[0].sc,21,'Nur Doubles zählen');
    g=await E(()=>V());eq(g.ps[0].sc,13,'-8');g=await E(()=>V());eq(g.ps[0].sc,3,'-10');
    g=await E(()=>V());eq([g.over,g.score],[0,0],'Unter 0 -> Ende mit 0');
    await E(()=>solo('bobs'));for(let r=1;r<=20;r++)await E(r=>V('D'+r),r);
    g=await E(()=>snapG());eq(g.over,null,'Nach D20 läuft Bull-Runde');eq(g.ps[0].sc,27+2*(210),'Summe Einzeltreffer');
    g=await E(()=>V('Bull','Bull','25'));eq([g.over,g.score],[0,447+100],'Bull doppelt zählt 50');
    eq(await E(()=>st().prac.bobs),547,'Bestwert');
  });

  /* ---------- 121 ---------- */
  await run('121 Checkout: Ziel steigt, drei Aufnahmen, zehn Versuche',async()=>{
    await E(()=>solo('co121'));let g=await E(()=>V('T20','T11','D14'));eq([g.ps[0].tg,g.ps[0].rem,g.ps[0].ok],[122,122,1],'121 gecheckt -> 122');
    g=await E(()=>V('T20','T20','0'));eq(g.ps[0].rem,2,'Rest 2');g=await E(()=>V('S1','0','0'));eq(g.ps[0].rem,2,'Bust auf 1');
    g=await E(()=>V('0','0','0'));eq([g.ps[0].att,g.ps[0].rem,g.ps[0].vis],[2,122,0],'Nach 3 Aufnahmen neuer Versuch auf gleichem Ziel');
    for(let k=0;k<8;k++)await E(()=>{V();V();V()});g=await E(()=>snapG());eq([g.over,g.score],[0,121],'Ende nach 10 Versuchen, Bestwert 121');
    eq(await E(()=>me().hist[0].res),'Bis 121','Verlaufstext');
  });

  /* ---------- Finish-Training ---------- */
  await run('Finish-Training: zehn Finishes, je zwei Aufnahmen',async()=>{
    const g0=await E(()=>solo('cotrain'));const L=g0.o.list;eq(L.length,10,'10 Finishes');ok(L.every(v=>v>=41&&v<=170&&![159,162,163,165,166,168,169].includes(v)),'Bereich ohne Bogeys');
    const way=await E(L=>L.map(r=>finish(r,3,2).map(lab)),L);
    for(let k=0;k<10;k++){if(k%2===0)await E(w=>V(...w),way[k].map(x=>x==='Bull'?'Bull':x));else await E(()=>{V();V()})}
    const g=await E(()=>snapG());eq([g.over,g.score],[0,5],'5 von 10');
  });

  /* ---------- Scoring, Halve-It, Bull ---------- */
  await run('Scoring 30: Average nach zehn Aufnahmen',async()=>{
    await E(()=>solo('scoring'));for(let k=0;k<9;k++)await E(()=>V('T20','T20','T20'));let g=await E(()=>V('0','0','0'));eq([g.over,g.score],[0,162],'Ø 162');
  });
  await run('Halve-It: Treffer addieren, Fehlrunde halbiert',async()=>{
    await E(()=>solo('halve'));let g=await E(()=>V('T20','S20','5'));eq(g.ps[0].sc,40+80,'20er Runde');
    g=await E(()=>V('0','0','0'));eq(g.ps[0].sc,60,'16er verfehlt -> halbiert');
    g=await E(()=>V('D3','Bull','0'));eq(g.ps[0].sc,60+6+50,'Doubles inkl. Bull');
    g=await E(()=>V('17'));g=await E(()=>V('T1'));eq(g.ps[0].sc,116+17+3,'Triple-Runde');
    g=await E(()=>V('18'));g=await E(()=>V('25'));g=await E(()=>V('19'));eq([g.over,g.score],[0,136+18+25+19],'Ende nach 8 Runden');
  });
  await run('Bull-Training',async()=>{
    await E(()=>solo('bull'));for(let k=0;k<9;k++)await E(()=>V('Bull','25','20'));let g=await E(()=>V());eq([g.over,g.score,g.ps[0].h],[0,9*75,18],'Punkte und Treffer');
  });

  /* ---------- Segment-Training, Doppel-Fokus ---------- */
  await run('Segment-Training 19: Single 1, Double 2, Triple 3',async()=>{
    await E(()=>solo('seg',{n:19}));for(let k=0;k<9;k++)await E(()=>V('T19','D19','S19'));let g=await E(()=>V('T20','3','0'));eq([g.over,g.score],[0,54],'9*6');
    eq(await E(()=>st().prac.seg19),54,'Bestwert seg19');
  });
  await run('Doppel-Fokus D8: nur D8 zählt',async()=>{
    await E(()=>solo('dfocus',{n:8}));for(let k=0;k<9;k++)await E(()=>V('D8','S8','D16'));let g=await E(()=>V('D8','D8','D8'));eq([g.over,g.score],[0,12],'12 Treffer');
    eq(await E(()=>st().prac.df8),12,'Bestwert df8');
  });
  await run('Nochmal behält die Variante (Segment, Doppel, Rund um die Uhr)',async()=>{
    for(const[m,o,k]of[['seg',{n:18},'n'],['dfocus',{n:25},'n'],['atc',{v:'dbl'},'v']]){
      const g=await E(([m,o,k])=>{solo(m,o);again();return G.o[k]},[m,o,k]);eq(g,o[k],m+' Variante bei Nochmal');}
  });
  await run('Training-Ansicht: Bestwerte der Varianten je Modus',async()=>{
    await E(()=>{closeModal();AUF.add('best');go('profile')});   // Die Bestwerte liegen im Profil in einer Klappzeile
    const txt=await E(()=>document.body.innerText);
    ok(/Segment-Training · 19er\s*54 P\./.test(txt),'Profil zeigt Segment-Bestwert 19er');
    ok(/Doppel-Fokus · D8\s*12 Treffer/.test(txt),'Profil zeigt Doppel-Fokus-Bestwert');
    await E(()=>{go('train')});await pg.click('[data-act=prac][data-id=seg]');const m=await E(()=>document.querySelector('.modal, #modal')?.innerText||document.body.innerText);
    ok(/19er\s*Bestwert 54 P\./.test(m),'Auswahl zeigt Bestwert je Segment');
  });
  await run('Zurück in Trainings: Pfeil und Aufnahme',async()=>{
    for(const[m,o]of[['bobs'],['halve'],['co121'],['seg',{n:20}],['dfocus',{n:16}],['atc',{v:'trp'}],['scoring'],['bull'],['cotrain']]){
      const a=await E(([m,o])=>{solo(m,o);return snapG()},[m,o]);await E(()=>V('T20','D16','Bull'));await E(()=>TH('T1'));
      await E(()=>{undo();undo()});const b=await E(()=>snapG());eq(b.ps,a.ps,m+': Zurück stellt Ausgangslage her');}
  });
  await run('Ergebnisseite rendert für jeden Modus',async()=>{
    for(const[m,o]of[['bobs'],['halve'],['scoring'],['bull'],['seg',{n:20}],['dfocus',{n:16}]]){
      await E(([m,o])=>{solo(m,o);for(let k=0;k<25&&G.over===null;k++)V('0','0','0');closeModal();go('summary')},[m,o]);
      const t=await E(()=>document.body.innerText),w=await E(()=>!!document.querySelector('.sp-los [data-act=again],.sp-los [data-act=cspause]'));ok(w&&!/undefined|NaN/.test(t),m+': Ergebnisseite ohne undefined/NaN: '+t.slice(0,300).replace(/\s+/g,' '));}
  });
  await run('Halve-It: Halbieren rundet ab, Hinweis nach Fehlrunde',async()=>{
    await E(()=>solo('halve'));let g=await E(()=>V('0','0','0'));eq(g.ps[0].sc,20,'40 -> 20');
    await E(()=>{V();V()});g=await E(()=>snapG());eq(g.ps[0].sc,5,'20 -> 10 -> 5');
    g=await E(()=>TH('0','0','0'));const h=await E(()=>document.getElementById('hint').textContent);ok(/halbiert auf 2/.test(h),'Hinweis zeigt abgerundeten Wert: '+h);
    g=await E(()=>V());eq(g.ps[0].sc,2,'5 -> 2 (abgerundet)');
    await E(()=>{V('T1');V('18');V('25');V('S1')});g=await E(()=>snapG());eq([g.over,g.score],[0,24],'2+3+18+25=48, 19 verfehlt -> 24');
    eq(await E(()=>me().hist[0].res),'24 Punkte','Ergebnistext');
  });
  await run('Cricket Rundenlimit: Gleichstand – wer den Punktestand zuerst hatte, gewinnt',async()=>{
    await cric(2,{rounds:2});
    await E(()=>{V('0','0','0');V('T15','T15','S15');V('T20','T20','S19')});let g=await E(()=>V());
    eq([g.ps[0].sc,g.ps[1].sc,g.ps[0].marks,g.ps[1].marks],[60,60,7,7],'Gleich: 60 Punkte, 7 Marks');eq(g.over,1,'P2 hatte die 60 zuerst');
    await cric(2,{rounds:2});
    await E(()=>{V('T20','T20','S19');V('T15','T15','S15');V()});g=await E(()=>V());eq(g.over,0,'Umgekehrt: P1 zuerst');
  });
  await run('Cricket Rundenlimit: 0 Punkte, gleiche Marks – wer die Marks zuerst hatte',async()=>{
    await cric(2,{rounds:2});
    await E(()=>{V('S20','0','0');V('T19','0','0');V('S18','S17','0')});let g=await E(()=>V());
    eq([g.ps[0].sc,g.ps[1].sc,g.ps[0].marks,g.ps[1].marks],[0,0,3,3],'0:0, 3:3 Marks');eq(g.over,1,'P2 hatte 3 Marks zuerst');
    await cric(3,{rounds:1});g=await E(()=>{V();V();return V()});eq(g.over,0,'Alles 0: Anwurf (P1) gewinnt');
  });
  await run('Cloud: Segment-/Doppel-Wahl in den Spieloptionen',async()=>{
    const r=await E(()=>{const p=me(),was=p.cloud;p.cloud='test-cloud';const out={};
      for(const[m,o]of[['seg',{n:19}],['dfocus',{n:25}],['bull',{}]]){solo(m,o);for(let k=0;k<12&&G.over===null;k++)V();out[m]=CL.queue[CL.queue.length-1]?.opts}
      CL.queue.length=0;store.set('cq',[]);if(was)p.cloud=was;else delete p.cloud;saveP();return out});
    eq([r.seg?.n,r.dfocus?.n,r.bull?.n],[19,25,null],'opts.n mitgeschickt (ohne Wahl null)');
  });
  await run('Spielansicht nach Trainingsende: Texte und Rundenanzeige',async()=>{
    for(const[m,o,rx]of[['bobs',{},/21\/21/],['halve',{},/8\/8/]]){
      await E(([m,o])=>{solo(m,o);for(let k=0;k<25&&G.over===null;k++)V(m==='bobs'?'D'+(G.ps[0].r+1>20?25:G.ps[0].r+1):'0');closeModal();go('game')},[m,o]);
      const t=await E(()=>document.getElementById('play').innerText);ok(/Training beendet/.test(t)&&!/gewinnt/.test(t),m+': Hinweis Training beendet');ok(rx.test(t),m+': Runde begrenzt: '+t.replace(/\s+/g,' ').slice(0,200));}
    await E(()=>{solo('dfocus',{n:16});TH('D16')});eq(await E(()=>document.getElementById('sumL').textContent),'Treffer','Doppel-Fokus Summe heißt Treffer');
    eq(await E(()=>me().hist.find(h=>h.mode==='halve').res),'0 Punkte','Halve-It nur Fehlrunden: 40 abgerundet bis 0');
  });
  ok(errs.length===0,'Keine Seitenfehler: '+errs.join(' | '));
  await br.close();
  console.log(`\n${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
