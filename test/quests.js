// Prüfstand Tagesaufgaben & Coach-Tagesplan: jede Aufgabenart im echten Spiel erfüllbar, genau einmal gezählt und bezahlt,
// keine Wertung für Gäste/Bots/ohne eigenen Treffer, Zahleneingabe, Schwierigkeit nach Spielstärke, Texte, Tageswechsel (Mitternacht, Sommerzeit),
// Coach-Plan (jede Übung startbar, Abhaken einmal, +100 einmal pro Tag).
// Aufruf: python3 -m http.server 8136 &  dann  node test/quests.js [http://localhost:8136/index.html]
const {chromium}=require('playwright');
const URL_=process.argv[2]||'http://localhost:8136/index.html';
let fails=0,passes=0;
const ok=(c,m,x)=>{if(c){passes++;console.log('  ok  ',m)}else{fails++;console.log('  FAIL',m,x!==undefined?JSON.stringify(x):'')}};

async function fresh(b,start){
  const ctx=await b.newContext({timezoneId:'Europe/Berlin',locale:'de-DE'});
  const pg=await ctx.newPage();pg.setDefaultTimeout(240000);
  await pg.route(/three\.min\.js|supabase\.js|huggingface|cdn\./,r=>r.abort());
  pg.on('pageerror',e=>{fails++;console.log('  FAIL pageerror',e.message)});
  // Uhr der Seite steuerbar: __setNow(ms) verschiebt Date/Date.now für die ganze App
  await pg.addInitScript(t0=>{const RD=Date;let off=t0?t0-RD.now():0;
    window.__setNow=t=>{off=t-RD.now()};
    class FD extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}
    window.Date=FD;
    localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))},start||0);
  await pg.goto(URL_);await pg.waitForSelector('#eName');await pg.fill('#eName','Tester');await pg.click('[data-act=esave]');
  await pg.waitForFunction(()=>typeof me==='function'&&me());
  await pg.evaluate(()=>{
    window.T3={n:20,m:3};
    window.botTurn=(d={n:1,m:1})=>{while(G&&G.over===null&&cur().kind==='bot'){clearTimeout(botTimer);for(let k=0;k<3;k++)throwDart(d,'bot');next();clearTimeout(botTimer)}};
    window.visit=ds=>{for(const d of ds)throwDart(d,'tap');next();clearTimeout(botTimer)};
    window.solo=(m,o={})=>{const p=me();startGame(m,o,[{kind:'p',pid:p.id,name:p.name}])};
    window.vsBot=(lv,start=301,hc=0)=>{const p=me();startGame('x01',{start,out:1,legs:1},[{kind:'p',pid:p.id,name:p.name,hc},{kind:'bot',bot:lv,name:'Bot'}]);clearTimeout(botTimer)};
    window.win301=()=>{visit([T3,T3,T3]);botTurn();visit([T3,{n:1,m:1},{n:20,m:1}]);botTurn();visit([{n:20,m:2}])};
    // Training „normal“ durchspielen: wirft jeweils auf das Ziel der Übung
    window.play=()=>{let n=0;while(G.over===null&&n++<400){const m=G.mode,p=G.ps[0];let d;
      if(m==='scoring')d=[T3,T3,T3];else if(m==='bull')d=[{n:25,m:2},{n:25,m:1},{n:25,m:2}];
      else if(m==='bobs'){const t=p.r<20?p.r+1:25;d=[{n:t,m:2},{n:t,m:2},{n:t,m:2}]}
      else if(m==='seg')d=[{n:G.o.n,m:3},{n:G.o.n,m:3},{n:G.o.n,m:1}];else if(m==='dfocus')d=[{n:G.o.n,m:2},{n:G.o.n,m:2},{n:G.o.n,m:2}];
      else if(m==='atc'){const t=SEQ[p.t];d=[{n:t,m:G.o.v==='dbl'||t===25?2:G.o.v==='trp'?3:1}]}
      else if(m==='cotrain'||m==='co121')d=finish(p.rem,3,2)||[{n:0,m:0}];
      else d=[{n:20,m:1}];visit(d)}return G.over!==null};
    window.setQ=l=>{const p=me();quests(p);p.q.l=l.map(x=>typeof x==='string'?{id:x,v:0,done:false}:{v:0,done:false,...x})};
    window.qv=()=>quests(me()).map(q=>({id:q.id,v:q.v,g:q.g,done:q.done,t:q.t}));
    window.snap=()=>JSON.parse(JSON.stringify(me()));
  });
  pg.ctx=ctx;return pg;
}
const close=pg=>pg.ctx.close();

(async()=>{
  const b=await chromium.launch();

  console.log('Jede Aufgabenart im normalen Spiel');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me();
      // Scoring 30 mit T20: 100+, 140+, Triples, T20, Pfeile, Training
      setQ(['ton','t140','trip']);solo('scoring');play();o.a=qv();o.aPaid=lastRes[0].qDone.map(q=>q.id);
      setQ(['t20','darts','prac']);solo('scoring');play();o.b=qv();solo('scoring');play();o.b2=qv();o.b2Paid=lastRes[0].qDone.map(q=>q.id);
      setQ(['bull','dbl','co60']);solo('bobs');play();o.c1=qv();solo('bull');play();o.c2=qv();solo('cotrain');play();o.c3=qv();o.hiCo=lastRes[0].s.hiCo;
      setQ(['win','co',{id:'bot3',lv:1}]);vsBot(1);win301();o.d1=qv();vsBot(1);win301();o.d2=qv();
      return o});
    const done=(l,ids)=>ids.every(id=>l.find(q=>q.id===id)?.done);
    ok(done(r.a,['ton','t140','trip']),'Scoring: 3× 100+, 140+ und 20 Triples erledigt',r.a);
    ok(r.aPaid.length===3,'Alle drei im selben Spiel genau einmal bezahlt',r.aPaid);
    ok(done(r.b,['t20'])&&r.b.find(q=>q.id==='darts').v===30&&r.b.find(q=>q.id==='prac').v===1,'10× T20 erledigt, 30 von 150 Pfeilen, Training 1/2',r.b);
    ok(done(r.b2,['prac'])&&r.b2Paid.join()==='prac','Zweites Training: „Spiele 2 Trainings“ fertig, nur diese bezahlt',r.b2Paid);
    ok(r.b2.every(q=>q.v<=q.g),'Fortschritt nie über dem Ziel',r.b2);
    ok(done(r.c1,['dbl'])&&r.c1.find(q=>q.id==='bull').v<5,'Bob\'s 27: 15 Doppel',r.c1);
    ok(done(r.c2,['bull']),'Bull-Training: 5× Bull',r.c2);
    ok(r.hiCo>60===done(r.c3,['co60']),'Finish-Training: Finish über 60 zählt genau dann, wenn eins gecheckt wurde',[r.hiCo,r.c3]);
    ok(r.d1.find(q=>q.id==='win').done&&r.d1.find(q=>q.id==='bot3').done&&r.d1.find(q=>q.id==='co').v===1,'Bot-Match: Sieg, Bot-Aufgabe, 1 von 2 Legs',r.d1);
    ok(r.d2.find(q=>q.id==='co').done,'Zweites Leg: „Checke 2 Legs“ erledigt',r.d2);
    await close(pg)}

  console.log('Belohnung genau einmal, keine Wertung ohne eigenen Treffer / für Gäste / Bots');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me();
      setQ(['win','darts','t140']);const c0=p.coins;vsBot(1);win301();const g=lastRes[0];o.paid=g.qDone.map(q=>q.c).reduce((a,b)=>a+b,0);o.qd=g.qDone.map(q=>q.id);
      const c1=p.coins;vsBot(1);win301();o.second=lastRes[0].qDone.length;o.winAgain=qv().find(q=>q.id==='win');
      // Nur „Weiter“: der Bot gewinnt, eigene Pfeile sind alle automatisch daneben
      setQ(['darts','prac','dbl']);vsBot(20,101);let n=0;while(G.over===null&&n++<60){if(cur().kind==='bot'){clearTimeout(botTimer);for(const d of[T3,{n:20,m:1},{n:7,m:3}])throwDart(d,'bot');next();clearTimeout(botTimer);continue}next();clearTimeout(botTimer)}
      o.noHit=qv();o.noHitMine=lastRes[0].played;
      solo('scoring');n=0;while(G.over===null&&n++<30)next();o.emptyTrain=qv();
      // Gast und Bot bekommen nie etwas, Mitspieler-Profil nur für eigene Treffer
      setQ(['win','dbl','ton']);startGame('x01',{start:301,out:1,legs:1},[{kind:'g',name:'Gast'},{kind:'p',pid:p.id,name:p.name}]);
      visit([T3,T3,T3]);visit([T3,T3,T3]);visit([T3,{n:1,m:1},{n:20,m:1}]);next();clearTimeout(botTimer);visit([{n:20,m:2}]);
      o.guestWon=G.over===0;o.mineAfterGuest=qv();o.guestRes=lastRes[0].qDone===undefined&&lastRes[0].xp===undefined;
      return o});
    ok(r.qd.join()==='win,darts,t140'||r.qd.length===2,'Erstes Match bezahlt die erfüllten Aufgaben',r.qd);
    ok(r.second===0&&r.winAgain.v===1,'Zweites Match: keine Aufgabe doppelt bezahlt, Fortschritt bleibt 1/1',[r.second,r.winAgain]);
    ok(!r.noHitMine&&r.noHit.every(q=>q.v===0),'Ohne eigenen Treffer: kein Fortschritt (auch nicht für automatische Fehlpfeile)',r.noHit);
    ok(r.emptyTrain.every(q=>q.v===0),'Leeres Training zählt nicht als Training',r.emptyTrain);
    ok(r.guestWon&&r.guestRes,'Gast gewinnt: Gast bekommt keine Wertung',r.guestRes);
    ok(r.mineAfterGuest.find(q=>q.id==='win').v===0&&r.mineAfterGuest.find(q=>q.id==='ton').v===1,'Eigenes Profil: kein Sieg gezählt, eigene 180 zählt',r.mineAfterGuest);
    await close(pg)}

  console.log('Bot-Aufgabe: Stufe, Name, alte Einträge');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me();
      setQ([{id:'bot3',lv:5}]);o.t5=qv()[0].t;vsBot(4);win301();o.after4=qv()[0].v;vsBot(5);win301();o.after5=qv()[0].done;
      setQ(['bot3']);o.legacyT=qv()[0].t;vsBot(8);win301();o.leg8=qv()[0].v;vsBot(9);win301();o.leg9=qv()[0].done;
      setQ([{id:'bot3',lv:20}]);o.t20=qv()[0].t;
      // Erzeugte Stufe = eigener Bot-Bestwert, Text passt zum Namen
      p.botMax=7;p.st.avgs=[];const ls=[];const d=new Date(2026,0,1);for(let i=0;i<120;i++){delete p.q;__setNow(+d);const q=quests(p).find(q=>q.id==='bot3');if(q)ls.push([q.lv,q.t]);d.setDate(d.getDate()+1)}
      o.gen=ls;o.names=BOTS.slice(1).map(B=>B.n);__setNow(Date.UTC(2026,11,21,12));return o});
    ok(r.t5==='Schlage einen Bot ab Stufe 5','Text nennt die Stufe, Namen wechseln',r.t5);
    ok(r.after4===0&&r.after5,'Sieg gegen Stufe 4 zählt nicht, Stufe 5 zählt',[r.after4,r.after5]);
    ok(r.legacyT.includes('Stufe 9')&&r.leg8===0&&r.leg9,'Alter Eintrag ohne Stufe: weiterhin Stufe 9',[r.legacyT,r.leg8,r.leg9]);
    ok(r.t20==='Schlage den Bot der Stufe 20','Stufe 20 sprachlich korrekt',r.t20);
    ok(r.gen.length>0&&r.gen.every(([lv,t])=>lv===7&&t.endsWith('Stufe 7')),'Erzeugte Bot-Aufgabe zielt auf den Bestwert (Stufe 7)',r.gen.slice(0,3));
    await close(pg)}

  console.log('Zahleneingabe: keine geratenen Triples/Bulls, Check-Doppel zählt');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me();SET.pad=true;
      setQ(['trip','t20','dbl']);const st=window.setTimeout;
      const padVisit=v=>{ACT.padq({dataset:{v:String(v)}});if(G.turn.length&&G.over===null)next();clearTimeout(botTimer)};
      startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},{kind:'bot',bot:1,name:'Bot'}]);clearTimeout(botTimer);
      padVisit(140);botTurn();padVisit(121);botTurn();
      // Rest 40: Gecheckt (ein Pfeil)
      ACT.padcheck();if(!document.getElementById('modal').hidden&&document.querySelector('[data-act=padco]')){ACT.padco({dataset:{n:'1'}})}if(G.turn.length&&G.over===null)next();clearTimeout(botTimer);
      o.over=G.over;o.q=qv();o.s=lastRes&&lastRes[0].s;SET.pad=false;return o});
    ok(r.over===0,'Match per Zahleneingabe gewonnen',r.over);
    ok(r.q.find(q=>q.id==='trip').v===0&&r.q.find(q=>q.id==='t20').v===0,'Aus Summen geratene Triples/T20 zählen nicht',r.q);
    ok(r.q.find(q=>q.id==='dbl').v===1,'Das Check-Doppel zählt',r.q);
    await close(pg)}

  console.log('Schwierigkeit und Texte');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p=me(),o={beg:{},pro:{},texts:new Set()};const d=new Date(2026,0,1);
      for(const[k,setup]of[['beg',()=>{p.st.avgs=[];p.botMax=0}],['pro',()=>{p.st.avgs=Array.from({length:10},()=>[0,82]);p.botMax=14}]]){setup();const dd=new Date(+d);
        for(let i=0;i<200;i++){__setNow(+dd);delete p.q;for(const q of quests(p)){o[k][q.id]=o[k][q.id]||{n:0,g:q.g,t:q.t,lv:q.lv};o[k][q.id].n++;o.texts.add(q.t)}dd.setDate(dd.getDate()+1)}}
      o.texts=[...o.texts];__setNow(Date.UTC(2026,11,21,12));
      p.st.avgs=[];p.botMax=0;delete p.q;quests(p);go('home');o.home=[...document.querySelectorAll('.quest b, .hub-task b')].map(e=>e.textContent);o.qt=quests(p).map(q=>q.t);return o});
    ok(['t140','t20','co60'].every(id=>!r.beg[id]),'Einsteiger: keine 140+, kein 10× T20, kein Finish über 60',Object.keys(r.beg));
    ok(r.beg.ton.g===1&&r.beg.ton.t==='Wirf 100 oder mehr'&&r.beg.dbl.g===8&&r.beg.trip.g===10&&r.beg.bull.g===3,'Einsteiger: kleinere Ziele mit passendem Text',r.beg);
    ok(r.beg.bot3.lv===1,'Einsteiger: Bot-Aufgabe ab Stufe 1',r.beg.bot3);
    ok(Object.keys(r.pro).length===12&&r.pro.t140.g===1&&r.pro.dbl.g===15&&r.pro.bot3.lv===14,'Starker Spieler: voller Pool, Bot ab Bestwert 14',r.pro);
    ok(Object.values(r.beg).every(x=>x.n>20)&&Object.values(r.pro).every(x=>x.n>20),'Jede Aufgabe kommt regelmäßig vor');
    ok(r.texts.every(t=>!/[–—]|[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(t)),'Keine Gedankenstriche/Emojis in Aufgabentexten',r.texts.filter(t=>/[–—]/.test(t)));
    ok(r.texts.every(t=>!/\b1 (Doppel|Triples|Legs|Pfeile|Trainings)\b|\b1×/.test(t)),'Einzahl/Mehrzahl stimmt',r.texts);
    ok(r.home.length===3&&r.home.join()===r.qt.join(),'Startseite zeigt die drei Aufgaben',r.home);
    await close(pg)}

  console.log('Tageswechsel, Mitternacht, Sommerzeit, Determinismus');
  {const pg=await fresh(b,Date.UTC(2026,2,28,22,59,0)); // 28.03.2026 23:59 MEZ, Nacht der Zeitumstellung
    const r=await pg.evaluate(()=>{const o={},p=me();
      // Feste Aufgaben: In rund 12 von 100 Fällen zieht ein Einsteiger drei, die Würfe auf die 20 nicht füllen (Checkout, Doppel, Bull, Sieg, Bot)
      o.k1=dayKey();setQ(['darts','prac','trip']);solo('scoring');play();o.prog1=qv().map(q=>q.v);
      __setNow(Date.UTC(2026,2,28,23,0,30));o.k2=dayKey();o.y2=yday();const q2=qv();o.q2=q2;
      __setNow(Date.UTC(2026,2,29,0,59,0));o.k3=dayKey();o.same3=qv().map(q=>q.id).join()===q2.map(q=>q.id).join(); // 01:59 MEZ
      __setNow(Date.UTC(2026,2,29,1,1,0));o.k4=dayKey();o.same4=qv().map(q=>q.id).join()===q2.map(q=>q.id).join(); // 03:01 MESZ
      __setNow(Date.UTC(2026,2,29,21,59,0));o.k5=dayKey();o.same5=qv().map(q=>q.id).join()===q2.map(q=>q.id).join();
      __setNow(Date.UTC(2026,2,29,22,0,30));o.k6=dayKey();o.y6=yday();o.new6=qv();
      // Gleicher Tag = gleiche Auswahl (auch neu erzeugt), verschiedene Tage nicht immer gleich
      const a=qv().map(q=>q.id).join();delete p.q;o.det=qv().map(q=>q.id).join()===a;
      // 40 feste Spieler: Ein einzelner liegt auch bei fairer Auslosung in 18 von 100 Fällen unter 25 (im Mittel 26 von 31)
      const pid=p.id;let summe=0;o.je={};for(let k=0;k<40;k++){p.id='spieler'+k;const sets=new Set();const d=new Date(2026,9,1);for(let i=0;i<31;i++){__setNow(+d+12*36e5);delete p.q;const l=quests(p).map(q=>q.id);l.forEach(q=>o.je[q]=(o.je[q]||0)+1);sets.add(l.sort().join());d.setDate(d.getDate()+1)}summe+=sets.size}
      p.id=pid;delete p.q;o.distinct=summe/40;o.anteil=Object.values(o.je).map(v=>v/1240);
      // Herbst-Umstellung (25.10.): Vortag korrekt
      __setNow(Date.UTC(2026,9,25,23,30));o.k7=dayKey();o.y7=yday();
      return o});
    ok(r.k1==='2026-03-28'&&r.prog1.every(v=>v>0),'Tag 1: Fortschritt gesammelt',[r.k1,r.prog1]);
    ok(r.k2==='2026-03-29'&&r.y2==='2026-03-28'&&r.q2.every(q=>q.v===0&&!q.done),'Nach Mitternacht: neue Aufgaben, Fortschritt nicht übernommen',r.q2);
    ok(r.k3===r.k2&&r.k4===r.k2&&r.k5===r.k2&&r.same3&&r.same4&&r.same5,'Zeitumstellung (02:00 -> 03:00): gleicher Tag, gleiche Aufgaben',[r.k3,r.k4,r.k5]);
    ok(r.k6==='2026-03-30'&&r.y6==='2026-03-29'&&r.new6.every(q=>q.v===0),'Nächster Tag nach der Umstellung erkannt',[r.k6,r.y6]);
    ok(r.det,'Gleicher Tag liefert dieselbe Auswahl');
    ok(r.distinct>=25,'Verschiedene Tage, verschiedene Auswahl (im Mittel '+r.distinct+' von 31)');
    ok(r.anteil.length===9&&r.anteil.every(v=>v>.28&&v<.39),'Jede Aufgabe kommt gleich oft dran, etwa an jedem dritten Tag',r.je);
    ok(r.k7==='2026-10-26'&&r.y7==='2026-10-25','Herbst-Umstellung: Tag und Vortag korrekt',[r.k7,r.y7]);
    await close(pg)}

  console.log('Coach-Tagesplan');
  {const pg=await fresh(b,Date.UTC(2026,11,21,11));
    const r=await pg.evaluate(async()=>{const o={},p=me();const st=window.setTimeout;
      const pl=coachPlan(p);o.items=pl.items.map(i=>i.id);o.n=pl.items.length;const c0=p.coins;o.started=[];o.ticks=[];
      // Analyse-Übungen erzwingen: Plan mit allen Übungsarten nacheinander prüfen
      const runItem=k=>{const it=coachPlan(p).items[k];if(it.mode==='quiz'){window.setTimeout=(f,t,...a)=>t===650||t===1300?(f(),0):st(f,t,...a);
          try{ACT.cgo({dataset:{k:String(k)}});for(let i=0;i<10;i++){const right=[...document.querySelectorAll('.qopt')].find(b=>b.textContent.trim().split(' · ').reduce((a,t)=>a+(t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t),0)===+document.querySelector('.qrem').textContent);ACT.qans(right||document.querySelector('.qopt'))}}finally{window.setTimeout=st;closeModal()}
          o.started.push('quiz')}
        else{ACT.cgo({dataset:{k:String(k)}});o.started.push(G.mode+(G.o.n?':'+G.o.n:'')+(G.o.v?':'+G.o.v:''));play()}
        o.ticks.push(coachPlan(p).items.map(i=>i.done?1:0).join(''))};
      for(let k=0;k<pl.items.length;k++){const c=p.coins;runItem(k)}
      o.paid=p.coins-c0;o.days=p.st.coach.days;o.planPaid=coachPlan(p).paid;
      // Nochmal alle spielen: kein zweites Mal +100
      const before=p.st.coach.days;for(let k=0;k<3;k++){const it=coachPlan(p).items[k];if(it.mode!=='quiz'){startGame(it.mode,{...it.o},[{kind:'p',pid:p.id,name:p.name}]);play()}}
      o.days2=p.st.coach.days===before;
      // Home-Karte
      go('home');o.ring=document.querySelector('.coachcard .cring b')?.textContent;
      // Neuer Tag: neuer Plan, nicht bezahlt, deterministisch je Tag
      __setNow(Date.UTC(2026,11,22,11));const n2=coachPlan(p);o.newDay=[n2.d,n2.paid,n2.items.every(i=>!i.done)];
      // Alle Übungsarten aus Plan startbar (künstlicher Plan mit Analyse-Übungen)
      const all=[{id:'seg20',mode:'seg',o:{n:20},name:'Segment-Training 20'},{id:'dfocus',mode:'dfocus',o:{n:8},name:'Doppel-Fokus D8'},{id:'atctrp',mode:'atc',o:{v:'trp'},name:'Rund um die Uhr · Triples'},
        {id:'bull',mode:'bull',o:{},name:'Bull-Training'},{id:'scoring',mode:'scoring',o:{},name:'Scoring 30'},{id:'bobs',mode:'bobs',o:{},name:"Bob's 27"},{id:'cotrain',mode:'cotrain',o:{},name:'Finish-Training'},{id:'atc',mode:'atc',o:{v:'any'},name:'Rund um die Uhr'},{id:'quiz',mode:'quiz',o:{},name:'Checkout-Quiz'}];
      o.each=[];for(const it of all){p.st.coach.plan={d:dayKey(),items:[{...it,why:'x',done:false},{id:'z1',mode:'halve',o:{},done:false},{id:'z2',mode:'co121',o:{},done:false}],paid:false};
        const c=p.coins;runItem(0);const pl2=coachPlan(p);o.each.push([it.id,pl2.items[0].done,pl2.items.filter(i=>i.done).length,p.coins-c>=0])}
      // Falsche Variante hakt nicht ab (Segment 19 statt 20)
      p.st.coach.plan={d:dayKey(),items:[{id:'seg20',mode:'seg',o:{n:20},done:false},{id:'z1',mode:'halve',o:{},done:false},{id:'z2',mode:'co121',o:{},done:false}],paid:false};
      solo('seg',{n:19});play();o.wrongVar=coachPlan(p).items[0].done;
      // Gleicher Tag -> gleicher Plan
      __setNow(Date.UTC(2026,11,22,23,30));delete p.st.coach.plan;const a=coachPlan(p).items.map(i=>i.id).join();__setNow(Date.UTC(2026,11,23,20));delete p.st.coach.plan;o.planDet=[a,coachPlan(p).items.map(i=>i.id).join()];
      return o});
    ok(r.n===3,'Plan hat drei Übungen',r.items);
    ok(r.ticks.slice(0,3).join('|')==='100|110|111','Jede Übung aus dem Plan gestartet und genau einmal abgehakt',[r.started.slice(0,3),r.ticks.slice(0,3)]);
    ok(r.days===1&&r.planPaid,'Plan geschafft: einmal gezählt',r.days);
    ok(r.days2,'Nochmal spielen: kein zweiter Plan-Bonus');
    ok(r.ring==='3/3','Startseite zeigt 3/3',r.ring);
    ok(r.newDay[0]==='2026-12-22'&&!r.newDay[1]&&r.newDay[2],'Neuer Tag: neuer, offener Plan',r.newDay);
    ok(r.each.every(e=>e[1]&&e[2]===1),'Jede Übungsart (Segment, Doppel-Fokus, ATC, Bull, Scoring, Bob\'s, Finish, Quiz) startbar und hakt ab',r.each);
    ok(!r.wrongVar,'Andere Variante (Segment 19) hakt Segment 20 nicht ab');
    ok(r.planDet[0]===r.planDet[1],'Plan am selben Tag gleich, auch kurz nach Mitternacht',r.planDet);
    await close(pg)}

  console.log('Coach-Bonus +100 genau einmal');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p=me();p.ach.plan1=Date.now();p.st.coach=p.st.coach||{base:{},fixed:{},days:0};
      p.st.coach.plan={d:dayKey(),items:['scoring','bull','bobs'].map(m=>({id:m,mode:m,o:{},done:false})),paid:false};const out=[];
      for(const m of['scoring','bull','bobs','scoring']){const c0=p.coins;solo(m);play();out.push(p.coins-c0-lastRes[0].coins)}return{out,days:p.st.coach.days}});
    ok(r.out[0]===0&&r.out[1]===0&&r.out[2]===100&&r.out[3]===0,'+100 erst mit der dritten Übung, danach nie wieder',r.out);
    ok(r.days===1,'Plan-Tage zählen einmal',r.days);
    await close(pg)}

  await b.close();
  console.log(`\n${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
