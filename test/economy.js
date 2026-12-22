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
      const over=G.over,vis=G.visits.length;
      undo();clearTimeout(botTimer);const p2=snapP();const still=G.over===over&&G.visits.length===vis&&G.rec;updPlay();const btn=document.getElementById('bUndo')?.disabled;
      visit([{n:20,m:2}]);const p3=snapP();
      return{p0,p1,p2,p3,titled,still,btn}});
    ok(r.p1.coins>r.p0.coins&&r.p1.xp>0,'Sieg bringt Münzen und XP',[r.p0.coins,r.p1.coins,r.p1.xp]);
    ok(r.p1.own.includes('ti_max')&&r.titled==='ti_max','Maximum-Titel freigeschaltet und anlegbar');
    // js/play.js sperrt „Rückgängig“, sobald ein Spiel gewertet ist
    ok(r.still&&r.btn===true,'Gewertetes Spiel lässt sich nicht wieder öffnen, Knopf gesperrt',[r.still,r.btn]);
    const same=(a,b)=>['coins','xp','st','ach','own','botMax','streak','hist'].every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]));
    ok(same(r.p1,r.p2)&&r.p2.eq.title==='ti_max','Zurück nach Spielende ändert Münzen, XP, Statistik und Titel nicht');
    ok(same(r.p1,r.p3)&&r.p3.st.m===1&&r.p3.st.w===1,'Weitere Pfeile nach Spielende werten nicht nochmal',[r.p3.coins,r.p3.xp,r.p3.st.m]);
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
      startGame('bobs',{},[{kind:'p',pid:p.id,name:p.name}]);throwDart({n:1,m:2},'tap');n=0;while(G.over===null&&n++<30)next();const h=p.st.coach.plan.items[0].done;
      startGame('bobs',{},[{kind:'p',pid:p.id,name:p.name}]);n=0;while(G.over===null&&n++<30){for(let k=0;k<3;k++)throwDart(n===1?{n:1,m:2}:{n:5,m:1},'tap');next()}return{a,h,b:[p.st.coach.plan.items[0].done,p.st.coach.days]}});
    ok(!c.a[0]&&c.a[1]===0,'Coach-Tagesplan: leeres Training hakt nichts ab',c.a);
    ok(!c.h,'Coach-Tagesplan: ein Pfeil und dann nur „Weiter“ hakt nichts ab');
    ok(c.b[0]&&c.b[1]===1,'Coach-Tagesplan: schwaches, aber geworfenes Training zählt',c.b);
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
    const q=await pg.evaluate(()=>{const valOf=s=>s.trim().split(' · ').reduce((a,t)=>a+(t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t),0);const p=me(),st=window.setTimeout,res=[];p.ach.quiz10=1;p.st.coach.plan={d:dayKey(),items:[{id:'quiz',mode:'quiz',o:{},done:false}],paid:false};p.ach.plan1=1;window.setTimeout=(f,t,...a)=>t===650||t===1300?(f(),0):st(f,t,...a);
      try{for(let k=0;k<4;k++){const c0=p.coins,x0=p.xp;ACT.quiz();for(let i=0;i<10;i++){const b=[...document.querySelectorAll('.qopt')].find(b=>valOf(b.textContent)===+document.querySelector('.qrem').textContent)||document.querySelector('.qopt');ACT.qans(b)}
        res.push([p.coins-c0,p.xp-x0]);p.ach.quiz10=1}}finally{window.setTimeout=st;closeModal()}return res});
    ok(q[0][0]===100&&q.slice(1).every(x=>x[0]===0)&&q.every(x=>x[1]===0),'Quiz: zählt einmal für den Tagesplan, sonst keine Münzen und XP',q);
    await pg.close()}

  console.log('Münz-Regeln: Beträge, Kamera, Serie, Tageslimit');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me(),clean=()=>{p.ach=Object.fromEntries(ACH.map(a=>[a.id,1]));quests(p);p.q.l.forEach(q=>q.done=true);p.streak={d:dayKey(),n:0};p.xp=1e6;p.cday=null;p.botMax=20;p.st.recDay=null};
      const L=()=>Object.fromEntries(lastRes[0].brk),paid=f=>{const c=p.coins;f();return p.coins-c};
      o.fin=[2,40,41,80,81,100,101,130,131,160,161,170].map(coinFin);
      // 301: 180, 81, 40 aus: 50 + Finish 5 + Leg 10 + Sieg 25
      clean();o.win=paid(()=>{vsBot(1);win301()});o.winL=L();
      clean();p.streak.n=3;o.st3=paid(()=>{vsBot(1);win301()});clean();p.streak.n=20;o.st20=paid(()=>{vsBot(1);win301()});
      const vt=window.visit;clean();window.visit=ds=>{for(const d of ds)throwDart(d,'cam');next();clearTimeout(botTimer)};o.cam=paid(()=>{vsBot(1);win301()});o.camS=lastRes[0].s.cam;o.camM=p.st.camM;window.visit=vt;
      clean();p.botMax=4;o.bot6=paid(()=>{vsBot(6);win301()});o.bot6b=paid(()=>{vsBot(6);win301()});o.bot5=paid(()=>{vsBot(5);win301()});
      // Neun-Darter: nur mit Kamera
      const nine=src=>{startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name}]);for(const v of[[T3,T3,T3],[T3,T3,T3],[T3,{n:19,m:3},{n:12,m:2}]]){v.forEach(d=>throwDart(d,src));next()}};
      clean();o.nineTap=paid(()=>nine('tap'));clean();o.nineCam=paid(()=>nine('cam'));
      // Tageslimit
      clean();o.day=[dayCoins(p,1900),dayCoins(p,300),dayCoins(p,1000),dayCoins(p,99999),dayCoins(p,50)];const t=p.cday.d;p.cday.d='2020-01-01';o.nextDay=dayCoins(p,100);o.t=t===dayKey();
      // Summe der Aufstellung = gutgeschrieben (ohne Aufgaben und Erfolge)
      clean();p.xp=need(1)-5;p.streak.n=2;p.botMax=0;const c=paid(()=>{vsBot(3);win301()});o.sum=[c,lastRes[0].brk.reduce((a,x)=>a+x[1],0),lastRes[0].coins];
      go('summary');o.sumTxt=/Bot Stufe 3 zum ersten Mal/.test(document.body.textContent);
      return o});
    ok(r.fin.join()==='5,5,10,10,20,20,40,40,80,80,150,300','Finish-Staffel 5 bis 300',r.fin);
    ok(r.win===90,'Sieg mit 180 und Finish 40: 50 + 5 + 10 + 25',[r.win,r.winL]);
    ok(r.st3===117&&r.st20===135,'Serie: +30 % am dritten Tag, höchstens +50 %',[r.st3,r.st20]);
    ok(r.cam===135&&r.camS&&r.camM===1,'Kamera: 1,5-fach',[r.cam,r.camM]);
    ok(r.bot6===390&&r.bot6b===90&&r.bot5===90,'Bot-Stufe zahlt nur beim ersten Mal (6 × 50)',[r.bot6,r.bot6b,r.bot5]);
    ok(r.nineTap===205&&r.nineCam===5308,'Neun-Darter: 5000 nur mit Kamera',[r.nineTap,r.nineCam]);
    ok(r.day.join()==='1900,200,500,3400,0'&&r.nextDay===100,'Ab 2000 am Tag die Hälfte, bei 6000 Schluss, am nächsten Tag von vorn',[r.day,r.nextDay]);
    ok(r.sum[0]===r.sum[1]&&r.sum[1]===r.sum[2]&&r.sumTxt,'Aufstellung auf der Ergebnisseite passt zur Gutschrift',r.sum);
    await pg.close()}

  console.log('Training: Mindestwert, Bestwert-Bonus');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me();p.ach=Object.fromEntries(ACH.map(a=>[a.id,1]));quests(p);p.q.l.forEach(q=>q.done=true);p.xp=1e6;p.streak={d:dayKey(),n:0};
      const sc=ds=>{const c=p.coins;startGame('scoring',{},[{kind:'p',pid:p.id,name:p.name}]);for(let k=0;k<10;k++){ds.forEach(d=>throwDart(d,'tap'));next()}return p.coins-c};
      const S=(a,b,c)=>[a,b,c].map(n=>({n,m:n?1:0}));
      o.tiny=sc(S(1,1,0));go('summary');o.txt=/ab Ø 10/.test(document.body.textContent);o.beginner=sc(S(5,1,5));
      o.best1=sc(S(5,5,5));o.best2=sc(S(6,5,5));o.saved=p.st.prac.scoring;
      const seg=(n,m)=>{const c=p.coins;startGame('seg',{n},[{kind:'p',pid:p.id,name:p.name}]);for(let k=0;k<10;k++){for(let q=0;q<3;q++)throwDart({n,m},'tap');next()}return p.coins-c};
      o.more=[20,19,18].map(n=>{seg(n,1);return seg(n,2)});return o});
    ok(r.tiny===0&&r.txt,'Scoring mit Ø 2: kein Bonus, Hinweis auf der Ergebnisseite',[r.tiny,r.txt]);
    ok(r.beginner===140,'Scoring mit Ø 11 zählt für Einsteiger voll: 40 + 100',r.beginner);
    ok(r.best1===40&&r.best2===40&&r.saved===16,'Zweiter Bestwert derselben Übung am Tag: gespeichert, aber ohne Bonus',[r.best1,r.best2,r.saved]);
    ok(r.more.join()==='140,140,40','Höchstens drei bezahlte Bestwerte am Tag',r.more);
    await pg.close()}

  console.log('Coach: Verbesserung nicht erzeugbar, ehrlich erreichbar');
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{const o={},p=me(),RD=Date;let off=0;window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}};
      const solo=(m,x)=>startGame(m,x,[{kind:'p',pid:p.id,name:p.name}]);
      // n Aufnahmen auf die T20, hit von 10 Pfeilen ins Triple, der Rest in die 5
      let q=0;const t20=(rounds,hit)=>{for(let i=0;i<rounds;i++){solo('scoring',{});for(let k=0;k<10;k++){for(let z=0;z<3;z++)throwDart(q++%10<hit?{n:20,m:3,x:0,y:103}:{n:5,m:1,x:-40,y:95},'tap');next()}}};
      const day=()=>{off+=864e5;coachPlan(p)},fx=()=>Object.keys(p.st.coach.fixed).sort().join();
      coachPlan(p);t20(1,0);day();o.early=p.st.coach.base.tr20==null;t20(2,0);day();o.base=p.st.coach.base.tr20;
      t20(6,9);o.sameDay=fx();day();t20(1,9);day();o.two=fx();t20(1,9);o.three=fx();
      const c0=p.st.coach;for(let i=0;i<5;i++){day();t20(1,9)}o.week=fx();for(let i=0;i<4;i++){day();t20(1,9)}o.next=fx();
      o.ach=[!!p.ach.fixtr,!!p.ach.fix45];
      // Schon erreichte Erfolge bleiben, alter Speicherstand ohne neue Felder läuft
      p.st.coach={base:{db:.1,co:.1},fixed:{db:5},days:3,plan:null};t20(1,3);o.old=fx();
      return o});
    ok(r.early&&r.base===0,'Startwert erst ab genug Würfen',[r.early,r.base]);
    ok(r.sameDay===''&&r.two==='','Erst daneben, dann sauber am selben Tag: nichts',[r.sameDay,r.two]);
    ok(r.three.split(',').length===1&&r.three!=='','Verbesserung über drei Tage: ein Erfolg',r.three);
    ok(r.week===r.three,'In derselben Woche kein zweiter',r.week);
    ok(r.next==='nb20,tr20'&&r.ach.every(Boolean),'Eine Woche später zählt der nächste',[r.next,r.ach]);
    ok(r.old==='db','Alter Speicherstand: Erreichtes bleibt',r.old);
    await pg.close()}

  console.log('Client und Server-Katalog: gleiche Beträge und Preise');
  {const pg=await fresh(b),src=require('fs').readFileSync(require('path').join(__dirname,'..','js','catalog.js'),'utf8'),C=new Function(src+';return{ITEMS,ACH,QUESTS}')();
    const r=await pg.evaluate(()=>({I:ITEMS.map(i=>[i.id,i.p]),A:ACH.map(a=>[a.id,a.c]),S:ACH_SRV,Q:QPOOL.map(q=>[q.id,q.c]),h:[0,1].map(k=>{const p=me();p.cloud=k?'x':undefined;ACT.coinhelp();const t=document.getElementById('modal').textContent;closeModal();delete p.cloud;return t})}));
    const I=Object.fromEntries(r.I),A=Object.fromEntries(r.A),Q=Object.fromEntries(r.Q);
    ok(C.ITEMS.every(i=>I[i.id]===undefined||I[i.id]===i.p),'Shop-Preise gleich',C.ITEMS.filter(i=>I[i.id]!==undefined&&I[i.id]!==i.p).map(i=>i.id));
    ok(C.ACH.every(a=>a.id==='wm'||A[r.S[a.id]||a.id]===a.c),'Erfolge vollständig und gleich hoch',C.ACH.filter(a=>A[r.S[a.id]||a.id]!==a.c).map(a=>a.id));
    ok(C.QUESTS.every(q=>Q[q.id]===undefined||Q[q.id]===q.c),'Tagesaufgaben gleich hoch');
    ok(r.h.every(t=>/2000/.test(t)&&!/undefined|NaN|[–—]/.test(t))&&/161 bis 169: 150/.test(r.h[0])&&/6000/.test(r.h[0])&&!/6000/.test(r.h[1]),'Münz-Hilfe nennt die echten Beträge',r.h);
    await pg.close()}

  await b.close();
  console.log(`\n${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
