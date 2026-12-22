// Prüfstand Wirtschaft & Fortschritt: Shop, Münzen/XP pro Spiel, Exploits (Zurück nach Spielende, nur „Weiter“,
// Vorgabe gegen Bots, Quiz-Spam), Erfolge/Aufgaben genau einmal, Levelkurve, Serie.
// Aufruf: python3 -m http.server 8110 &  dann  node test/economy.js [http://localhost:8110/index.html]
const {chromium}=require('playwright');
const URL_=process.argv[2]||'http://localhost:8110/index.html';
let fails=0,passes=0;
const ok=(c,m,x)=>{if(c){passes++;console.log('  ok  ',m)}else{fails++;console.log('  FAIL',m,x!==undefined?JSON.stringify(x):'')}};

async function fresh(b){
  const pg=await b.newPage();pg.setDefaultTimeout(180000);
  // 3D-Figuren und Online-Bibliothek werden für die Wirtschaftslogik nicht gebraucht (SVG-Ersatz greift) – spart viel Zeit
  await pg.route(/three\.min\.js|supabase\.js|huggingface|cdn\./,r=>r.abort());
  pg.on('pageerror',e=>{fails++;console.log('  FAIL pageerror',e.message)});
  await pg.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  await pg.goto(URL_);await pg.waitForSelector('#eName');await pg.fill('#eName','Tester');await pg.click('[data-act=esave]');
  await pg.waitForFunction(()=>typeof me==='function'&&me());
  // Hilfsfunktionen im Seitenkontext: Spiele ohne Wartezeiten durchspielen
  await pg.evaluate(()=>{
    window.T3={n:20,m:3};
    window.botTurn=(d={n:1,m:1})=>{while(G&&G.over===null&&cur().kind==='bot'){clearTimeout(botTimer);for(let k=0;k<3;k++)throwDart(d,'bot');next();clearTimeout(botTimer)}};
    window.visit=ds=>{for(const d of ds)throwDart(d,'tap');next();clearTimeout(botTimer)};
    window.vsBot=(lv,start=301,hc=0,botHc=0)=>{const p=me();startGame('x01',{start,out:1,legs:1},[{kind:'p',pid:p.id,name:p.name,hc},{kind:'bot',bot:lv,name:'Bot',hc:botHc}]);clearTimeout(botTimer)};
    // 301 Single Out: 180, 81, 40 -> Sieg
    window.win301=()=>{visit([T3,T3,T3]);botTurn();visit([T3,{n:1,m:1},{n:20,m:1}]);botTurn();visit([{n:20,m:2}])};
    window.snapP=()=>JSON.parse(JSON.stringify(me()));
  });
  return pg;
}

(async()=>{
  const b=await chromium.launch();

  console.log('Zurück nach Spielende (doppelte Wertung)');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p0=snapP();vsBot(1);win301();const p1=snapP();
      ACT.equip({dataset:{id:'ti_max'}});const titled=me().eq.title;
      undo();clearTimeout(botTimer);const p2=snapP();
      visit([{n:20,m:2}]);const p3=snapP();
      return{p0,p1,p2,p3,titled,rec:G.rec}});
    ok(r.p1.coins>r.p0.coins&&r.p1.xp>0,'Sieg bringt Münzen und XP',[r.p0.coins,r.p1.coins,r.p1.xp]);
    ok(r.p1.own.includes('ti_max')&&r.titled==='ti_max','Maximum-Titel freigeschaltet und anlegbar');
    ok(r.p2.coins===r.p0.coins&&r.p2.xp===r.p0.xp,'Zurück nimmt Münzen und XP zurück',[r.p2.coins,r.p2.xp]);
    ok(r.p2.st.m===0&&r.p2.st.w===0&&r.p2.st.v180===0&&!r.p2.ach.m180&&r.p2.botMax===r.p0.botMax,'Zurück nimmt Statistik, Erfolge, Bot-Bestwert zurück',r.p2.st);
    ok(!r.p2.own.includes('ti_max')&&r.p2.eq.title==null,'Titel aus dem Erfolg wird wieder entfernt und abgelegt',[r.p2.own,r.p2.eq.title]);
    ok(r.p3.coins===r.p1.coins&&r.p3.xp===r.p1.xp&&r.p3.st.m===1&&r.p3.st.w===1,'Erneutes Beenden wertet genau einmal',[r.p3.coins,r.p3.xp,r.p3.st.m]);
    // Kauf zwischen Spielende und Zurück bleibt, Münzen werden korrekt verrechnet
    const k=await pg.evaluate(()=>{undo();clearTimeout(botTimer);const c0=me().coins;visit([{n:20,m:2}]);const c1=me().coins,earned=c1-c0;
      const it=ITEMS.find(i=>i.t==='flight'&&i.p>0&&i.p<=c1&&!i.lv&&collOpen(i.c)&&!me().own.includes(i.id));
      ACT.buy({dataset:{id:it.id}});const afterBuy=me().coins;undo();clearTimeout(botTimer);
      return{c0,earned,price:it.p,afterBuy,after:me().coins,own:me().own.includes(it.id)}});
    ok(k.own&&k.after===k.afterBuy-k.earned,'Gekaufter Artikel bleibt, nur der Spielgewinn wird abgezogen',k);
    await pg.close()}

  console.log('Nur „Weiter“ drücken / leere Trainings');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p=me(),p0=snapP();
      startGame('bobs',{},[{kind:'p',pid:p.id,name:p.name}]);let n=0;while(G.over===null&&n++<30)next();
      const p1=snapP(),r1=lastRes[0];
      startGame('bobs',{},[{kind:'p',pid:p.id,name:p.name}]);throwDart({n:1,m:2},'tap');n=0;while(G.over===null&&n++<30)next();
      const r2=lastRes[0];
      startGame('scoring',{},[{kind:'p',pid:p.id,name:p.name}]);n=0;while(G.over===null&&n++<30)next();const r3=lastRes[0];
      return{p0,p1,r1,r2:{xp:r2.xp,thrown:r2.s.thrown,res:r2.res},r3:{xp:r3.xp,coins:r3.coins},q:p.q.l}});
    ok(r.r1.xp===0&&r.p1.coins===r.p0.coins,'Bob\'s 27 ohne Treffer: keine XP, keine Münzen',[r.r1.xp,r.p1.coins]);
    ok(r.p1.streak.n===0,'Leeres Training startet keine Serie',r.p1.streak);
    ok(r.p1.st.prN===1,'Training zählt trotzdem in der Statistik');
    ok(r.r2.res.v===0&&r.r2.xp===r.r2.thrown,'Verhungertes Bob\'s 27: kein Abschluss-Bonus, nur XP pro Pfeil',r.r2);
    ok(r.r3.xp===0&&r.r3.coins===0,'Scoring 30 nur mit „Weiter“: nichts',r.r3);
    const c=await pg.evaluate(()=>{const p=me();p.st.coach=p.st.coach||{base:{},fixed:{},days:0};p.st.coach.plan={d:dayKey(),items:[{id:'bobs',mode:'bobs',o:{},done:false}],paid:false};
      startGame('bobs',{},[{kind:'p',pid:p.id,name:p.name}]);let n=0;while(G.over===null&&n++<30)next();const a=[p.st.coach.plan.items[0].done,p.st.coach.days];
      startGame('bobs',{},[{kind:'p',pid:p.id,name:p.name}]);throwDart({n:1,m:2},'tap');n=0;while(G.over===null&&n++<30)next();return{a,b:[p.st.coach.plan.items[0].done,p.st.coach.days]}});
    ok(!c.a[0]&&c.a[1]===0,'Coach-Tagesplan: leeres Training hakt nichts ab',c.a);
    ok(c.b[0]&&c.b[1]===1,'Coach-Tagesplan: Training mit Treffern zählt',c.b);
    await pg.close()}

  console.log('Siegbonus nur bei echtem Spiel');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p=me();
      quests(p);p.q.l=[{id:'win',v:0,done:false},{id:'darts',v:0,done:false},{id:'bot3',v:0,done:false}];
      startGame('x01',{start:301,out:1,legs:1},[{kind:'p',pid:p.id,name:p.name},{kind:'g',name:'Gast'}]);
      visit([T3,T3,T3]);next();visit([T3,{n:1,m:1},{n:20,m:1}]);next();visit([{n:20,m:2}]);
      const g=lastRes[0],q1=JSON.parse(JSON.stringify(p.q.l));go('summary');const sumTxt=document.getElementById('app')?.textContent||document.body.textContent;
      vsBot(3,301,200);visit([T3,{n:1,m:1},{n:20,m:2}]);const h=G.over===0?lastRes[0]:{},bm1=p.botMax;
      vsBot(10);win301();const n=lastRes[0];
      return{sumTxt:sumTxt.includes('Kein Siegbonus'),g:{xp:g.xp,coins:g.coins,fair:g.fair,win:g.win},q1,h:{fair:h.fair,win:h.win},bm1,n:{fair:n.fair,xp:n.xp},bm2:p.botMax,q2:p.q.l,w:p.st.w}});
    ok(r.g.win&&r.g.fair===false,'Sieg gegen Gast, der nur „Weiter“ drückte: kein Siegbonus',r.g);
    ok(r.sumTxt,'Ergebnisseite erklärt den fehlenden Siegbonus');
    ok(r.q1[0].v===0,'Aufgabe „Gewinne ein Match“ zählt dabei nicht',r.q1[0]);
    ok(r.h.win&&r.h.fair===false&&r.bm1===0,'Eigene Vorgabe gegen Bot: kein Bot-Bestwert, kein Bonus',[r.h,r.bm1]);
    ok(r.n.fair&&r.bm2===10,'Fairer Sieg gegen Bot Stufe 10 zählt',[r.n,r.bm2]);
    ok(r.q2[0].done&&r.q2[0].v===1&&r.q2[2].done,'Aufgaben Sieg und Bot ab Stufe 9 erledigt',r.q2);
    ok(r.w===3,'Siege erscheinen trotzdem in der Statistik',r.w);
    await pg.close()}

  console.log('Erfolge und Aufgaben genau einmal');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p=me();quests(p);p.q.l=[{id:'ton',v:0,done:false},{id:'t140',v:0,done:false},{id:'darts',v:0,done:false}];
      vsBot(1);win301();const a1=lastRes[0].newA.map(a=>a.id),q1=lastRes[0].qDone.map(q=>q.id),c1=p.coins;
      vsBot(1);win301();const a2=lastRes[0].newA.map(a=>a.id),q2=lastRes[0].qDone.map(q=>q.id),r2=lastRes[0];
      const view=quests(p).map(q=>[q.id,q.v,q.g,q.done]);
      return{a1,q1,a2,q2,coins2:r2.coins,xp2:r2.xp,view,ach:Object.keys(p.ach)}});
    ok(['first','win1','t100','t140','m180'].every(x=>r.a1.includes(x)),'Erstes Spiel: Erstes Match, Sieg, Ton, Ton-Forty, Maximum',r.a1);
    ok(!r.a1.includes('co100')&&!r.a1.includes('avg60'),'Keine Erfolge ohne Bedingung (40er-Finish, unter 15 Pfeilen)',r.a1);
    ok(r.a2.length===0,'Zweites gleiches Spiel: kein Erfolg doppelt',r.a2);
    ok(r.q1.includes('t140')&&!r.q2.includes('t140'),'Aufgabe 140+ einmal erledigt, nicht doppelt bezahlt',[r.q1,r.q2]);
    ok(r.view.every(([id,v,g])=>v<=g),'Aufgaben-Fortschritt nie über dem Ziel',r.view);
    await pg.close()}

  console.log('Shop: Kaufen, Anlegen, Ablegen, Vorschau');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const p=me(),o={};
      const cheap=ITEMS.find(i=>i.t==='shirt'&&i.p>0&&i.p<=200&&collOpen(i.c))||ITEMS.find(i=>i.t==='flight'&&i.p>0&&i.p<=300);
      const dear=ITEMS.find(i=>i.p>p.coins&&!i.lv&&collOpen(i.c));
      const locked=ITEMS.find(i=>i.lv&&collOpen(i.c));const achOnly=ITEMS.find(i=>i.p==null);
      let c=p.coins;ACT.buy({dataset:{id:dear.id}});o.dear=p.coins===c&&!p.own.includes(dear.id);
      p.coins=99999;c=p.coins;ACT.buy({dataset:{id:locked.id}});o.locked=p.coins===c&&!p.own.includes(locked.id);
      ACT.buy({dataset:{id:achOnly.id}});o.achOnly=p.coins===c&&!p.own.includes(achOnly.id);
      const closed=ITEMS.find(i=>i.p!=null&&!collOpen(i.c));if(closed){ACT.buy({dataset:{id:closed.id}});o.closed=!p.own.includes(closed.id)}else o.closed=true;
      ACT.buy({dataset:{id:cheap.id}});ACT.buy({dataset:{id:cheap.id}});o.double=p.coins===c-cheap.p&&p.own.filter(x=>x===cheap.id).length===1;
      o.equipped=p.eq[cheap.t]===cheap.id;
      const other=ITEMS.find(i=>i.t==='flight'&&!p.own.includes(i.id)&&i.p);ACT.equip({dataset:{id:other.id}});o.noEquipForeign=p.eq.flight!==other.id;
      const ti=ITEMS.find(i=>i.t==='title'&&i.p!=null&&!i.lv&&collOpen(i.c));ACT.buy({dataset:{id:ti.id}});o.titleOn=p.eq.title===ti.id;ACT.equip({dataset:{id:ti.id}});o.titleOff=p.eq.title==null;
      const hd=ITEMS.find(i=>i.t==='head'&&i.p!=null&&!i.lv&&collOpen(i.c));ACT.buy({dataset:{id:hd.id}});o.headOn=p.eq.head===hd.id;ACT.equip({dataset:{id:hd.id}});o.headOff=p.eq.head==null;
      ACT.equip({dataset:{id:'sh_white'}});ACT.equip({dataset:{id:'sh_white'}});o.shirtStays=p.eq.shirt==='sh_white';
      let bad=[];for(const i of ITEMS){try{const h=itemPreview(i,p);if(!h||typeof h!=='string')bad.push(i.id)}catch(e){bad.push(i.id+':'+e.message)}}o.bad=bad;
      p.coins=50;go('shop');const lvItem=locked;itemModal(lvItem.id);o.lvWhy=document.querySelector('#modal').textContent.includes('Ab Level')||document.querySelector('#modal').textContent.includes('Münzen');
      o.btnDisabled=document.querySelector('#modal [data-act=buy]')?.disabled;closeModal();
      return o});
    for(const[k,m]of[['dear','Zu teuer: kein Kauf'],['locked','Level-Sperre gilt auch beim Kauf'],['achOnly','Erfolgs-Artikel nicht kaufbar'],['closed','Kollektion außerhalb des Zeitraums nicht kaufbar'],['double','Doppelkauf zieht nur einmal ab'],['equipped','Gekauftes wird angelegt'],['noEquipForeign','Fremde Artikel lassen sich nicht anlegen'],['titleOn','Titel angelegt'],['titleOff','Titel ablegen'],['headOn','Kopfbedeckung angelegt'],['headOff','Kopfbedeckung ablegen'],['shirtStays','Shirt bleibt beim erneuten Antippen angelegt'],['btnDisabled','Kaufknopf gesperrt, wenn es nicht geht']])ok(r[k],m);
    ok(r.bad.length===0,'Vorschau für jeden Artikel',r.bad);
    await pg.close()}

  console.log('Levelkurve, Serie, Quiz');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={};let prev=0,mono=true,tot=0;for(let x=0;x<60000;x+=37){const L=lvl(x);if(L.l<prev||L.cur<0||L.cur>=L.need)mono=false;prev=L.l}
      o.mono=mono;for(let l=1;l<60;l++)tot+=need(l);o.to60=tot;o.l1=lvl(0).l===1&&lvl(149).l===1&&lvl(150).l===2;
      const p=me();p.xp=need(1)-5;vsBot(1);win301();o.lvBonus=lastRes[0].lv1>lastRes[0].lv0;
      const d=new Date();d.setDate(d.getDate()-1);p.streak={d:dayKey(d),n:4};vsBot(1);win301();o.st1=[p.streak.n,lastRes[0].streak];
      vsBot(1);win301();o.st2=[p.streak.n,lastRes[0].streak];
      d.setDate(d.getDate()-2);p.streak={d:dayKey(d),n:9};vsBot(1);win301();o.st3=p.streak.n;
      p.streak={d:dayKey(d),n:9};go('home');o.home=[...document.querySelectorAll('.ticker div, .hub-stats > div')].find(e=>e.textContent.includes('Serie'))?.querySelector('b').textContent;
      return o});
    ok(r.mono,'Levelkurve monoton und konsistent');ok(r.l1,'Level 2 ab 150 XP');
    ok(r.to60>30000&&r.to60<60000,'Level 60 braucht '+r.to60+' XP (rund 250+ Spiele)');
    ok(r.lvBonus,'Level-Aufstieg erkannt');
    ok(r.st1[0]===5&&r.st1[1]===5,'Serie: gestern gespielt -> +1',r.st1);
    ok(r.st2[0]===5&&r.st2[1]===0,'Serie: zweites Spiel am selben Tag ohne Bonus',r.st2);
    ok(r.st3===1,'Serie: Lücke setzt auf 1 zurück',r.st3);
    ok(r.home==='0','Startseite zeigt abgerissene Serie als 0',r.home);
    const q=await pg.evaluate(()=>{const valOf=s=>s.trim().split(' · ').reduce((a,t)=>a+(t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t),0);const p=me(),st=window.setTimeout,res=[];window.setTimeout=(f,t,...a)=>t===650||t===1300?(f(),0):st(f,t,...a);
      try{for(let k=0;k<4;k++){const c0=p.coins,x0=p.xp;ACT.quiz();for(let i=0;i<10;i++){const b=[...document.querySelectorAll('.qopt')].find(b=>valOf(b.textContent)===+document.querySelector('.qrem').textContent)||document.querySelector('.qopt');ACT.qans(b)}
        res.push([p.coins-c0,p.xp-x0])}}finally{window.setTimeout=st;closeModal()}return res});
    ok(q[0][0]>0&&q[2][0]>0&&q[3][0]===0&&q[3][1]===0,'Quiz: drei bezahlte Runden pro Tag, danach keine Münzen/XP',q);
    await pg.close()}

  await b.close();
  console.log(`\n${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
