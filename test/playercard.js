// Prüfstand Spielerkarte: Setup speichern, Werte nach einem 501 gegen Bot über die Zahleneingabe,
// Die Spielerkarte liegt im Profil in einer Klappzeile, darum klappt der Test sie vorher auf (AUF).
// Einlauf mit Überspringen, altes Profil ohne Setup, Escaping von Namen.
// Aufruf: python3 -m http.server 8135 &  dann  node test/playercard.js [url] [screenshot-ordner]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8135/';
const SHOTS=process.argv[3]||null;
let fails=0,passes=0;
const ok=(c,msg)=>{if(c)passes++;else{fails++;console.log('  FEHLER:',msg)}};
const eq=(a,b,msg)=>ok(JSON.stringify(a)===JSON.stringify(b),`${msg}: erwartet ${JSON.stringify(b)}, bekommen ${JSON.stringify(a)}`);

(async()=>{
  const br=await pw.chromium.launch();
  const ctx=await br.newContext({viewport:{width:375,height:812},deviceScaleFactor:1});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  const pg=await ctx.newPage();pg.setDefaultTimeout(180000);pg.setDefaultNavigationTimeout(180000);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::/.test(m.text()))errs.push(m.text())});
  await pg.addInitScript(()=>{if(!localStorage.getItem('180.settings')){localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
    localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:true,cheer:false}))}});
  const E=(f,...a)=>pg.evaluate(f,...a);
  const shot=async n=>{if(SHOTS)await pg.screenshot({path:`${SHOTS}/${n}.png`})};
  const run=async(name,fn)=>{const f0=fails;try{await fn()}catch(e){fails++;console.log('  AUSNAHME:',e.message)}console.log((fails===f0?'ok   ':'FAIL ')+name)};

  await pg.goto(URL,{waitUntil:'domcontentloaded'});await pg.waitForSelector('#eName');
  await pg.fill('#eName','Tester');await pg.click('[data-act=esave]');
  await pg.waitForFunction(()=>typeof me==='function'&&me());

  await run('Setup eintragen, neu laden, Daten bleiben',async()=>{
    await E(()=>{closeModal();(AUF.add('karte'),go('profile'))});
    ok(await pg.isVisible('#pcSlot .pc'),'Karte oben im Profil');
    await pg.click('#pcSlot [data-act=pcEdit]');
    await pg.fill('#pcNick','Der Kalibrierer');await pg.fill('#pcModel','Eigenbau Nr. 7');await pg.fill('#pcW','23');
    await pg.selectOption('#pcMat','w90');await pg.selectOption('#pcForm','torpedo');await pg.selectOption('#pcShaft','medium');
    await pg.fill('#pcShaftMat','Alu');await pg.selectOption('#pcFlight','kite');await pg.selectOption('#pcHand','l');await pg.fill('#pcMusic','Unser Lied vom Board');
    await shot('setup-form');
    await pg.click('.pc-form [type=submit]');
    await pg.reload({waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>typeof me==='function'&&me());await E(()=>(AUF.add('karte'),go('profile')));
    const g=await E(()=>me().gear);
    eq(g,{model:'Eigenbau Nr. 7',w:23,mat:'w90',form:'torpedo',shaft:'medium',shaftMat:'Alu',flight:'kite',nick:'Der Kalibrierer',hand:'l',music:'Unser Lied vom Board'},'gespeichertes Setup');
    const t=await pg.textContent('#pcSlot');
    ok(t.includes('23 g · Tungsten 90 % · Torpedo'),'Pfeilzeile: '+t);ok(t.includes('Der Kalibrierer'),'Spitzname auf der Karte');ok(!/[–—]/.test(t),'keine Gedankenstriche');
    ok((await pg.$$eval('#pcSlot .pc-figs .none',l=>l.length))===6,'ohne Spiele sechsmal noch keins');
    // Gewicht außerhalb wird abgelehnt
    await pg.click('#pcSlot [data-act=pcEdit]');await pg.fill('#pcW','60');await pg.click('.pc-form [type=submit]');
    ok((await pg.textContent('#pcMsg')).includes('12 und 50'),'Gewicht 60 abgelehnt');eq(await E(()=>me().gear.w),23,'Gewicht unverändert');
    await E(()=>closeModal());
  });

  await run('Einlauf vor 501 gegen Bot erscheint und lässt sich überspringen',async()=>{
    const r=await E(()=>{const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},botPart(1)]);
      const s=document.getElementById('pcStage');const o={vis:!!s&&s.classList.contains('duel'),cards:s?s.querySelectorAll('.pc').length:0,game:!!G&&G.mode==='x01'&&view==='game'};s&&s.click();return o});
    eq(r,{vis:true,cards:2,game:true},'Einlauf sichtbar mit zwei Karten, Spiel läuft schon darunter');
    eq(await pg.waitForSelector('#pcStage',{state:'detached',timeout:5000}).then(()=>true,()=>false),true,'Einlauf nach Tippen weg');
    await E(()=>PlayerCard.intro(G,0));await pg.waitForTimeout(800);await shot('intro-375');ok(await pg.isVisible('#pcStage .pc-skip'),'Hinweis zum Überspringen');await E(()=>PlayerCard.close());await pg.waitForTimeout(400);
  });

  await run('501 über die Zahleneingabe: 180, 180, 141 Check, Karte zeigt Finish und 180er',async()=>{
    const myTurn=()=>pg.waitForFunction(()=>G&&G.over===null&&cur().kind!=='bot'&&!G.turn.length&&document.querySelector('#pad [data-act=padk]:not([disabled])'));
    const type=async s=>{for(const c of s)await pg.click(`#pad [data-act=padk][data-v="${c}"]`);await pg.click('#pad [data-act=padok]')};
    await myTurn();await type('180');
    await myTurn();await type('180');
    await myTurn();await type('141');
    await pg.waitForFunction(()=>view==='summary',null,{timeout:10000});
    const st=await E(()=>me().st);eq(st.hiCo,141,'höchstes Finish im Profil');eq(st.v180,2,'180er im Profil');eq(st.best,9,'bestes Leg');
    await E(()=>(AUF.add('karte'),go('profile')));
    const figs=await pg.$$eval('#pcSlot .pc-figs>div',l=>l.map(d=>[d.querySelector('dt').textContent,d.querySelector('dd').textContent]));
    const F=Object.fromEntries(figs);
    eq(F['Höchstes Finish'],'141','Karte: höchstes Finish');eq(F['180er'],'2','Karte: 180er');eq(F['Bestes Leg'],'9 Pfeile','Karte: bestes Leg');
    eq(F['Matches'],'1 1 Sieg','Karte: Matches');eq(F['Bester Schnitt'],'167,0','Karte: bester Schnitt');
    ok(/^\d+,\d %$/.test(F['Checkout-Quote']),'Karte: Checkout-Quote '+F['Checkout-Quote']);
    await pg.waitForTimeout(1500);await E(()=>{fxP=[];document.querySelectorAll('.flash').forEach(e=>e.remove())});await pg.waitForTimeout(300);
    await shot('profile-card-375');
    await pg.click('#pcSlot [data-act=pcShow]');ok(await pg.isVisible('#pcStage.solo'),'Großansicht');await pg.waitForTimeout(700);await shot('solo-375');
    await pg.click('#pcStage');await pg.waitForTimeout(400);
  });

  await run('Einlauf abschaltbar, Solo-Training ohne Einlauf',async()=>{
    await E(()=>{SET.intro=false;saveS();const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},botPart(2)])});
    eq(await pg.$('#pcStage'),null,'kein Einlauf wenn aus');
    await E(()=>{SET.intro=true;saveS();G=null;const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name}])});
    eq(await pg.$('#pcStage'),null,'kein Einlauf allein');
    await E(()=>{settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});ok(await pg.isVisible('#modal [data-act=toggle][data-k=intro]'),'Schalter in den Einstellungen');
    await E(()=>{closeModal();G=null;saveG()});
  });

  await run('Altes Profil ohne Setup lädt',async()=>{
    await E(()=>{const ps=JSON.parse(localStorage.getItem('180.profiles'));delete ps[0].gear;localStorage.setItem('180.profiles',JSON.stringify(ps))});
    await pg.reload({waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>typeof me==='function'&&me());await E(()=>(AUF.add('karte'),go('profile')));
    ok(await pg.isVisible('#pcSlot .pc'),'Karte ohne gear');eq(await E(()=>me().gear),undefined,'kein gear angelegt');
    ok((await pg.textContent('#pcSlot')).includes('Trag deine Pfeile ein'),'Hinweis zum Eintragen');
  });

  await run('Name mit <script> wird als Text gezeigt',async()=>{
    const bad='<script>window.__pwn=1</script><img src=x onerror="window.__pwn=2">';
    await E(b=>{const p=newProfile(b,{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},'sh_red');p.gear={nick:'<b>fett</b>',model:'<i>x</i>',music:'"><svg onload=window.__pwn=3>'};P.push(p);active=p.id;saveP();(AUF.add('karte'),go('profile'))},bad);
    await pg.waitForTimeout(200);
    eq(await E(()=>window.__pwn),undefined,'kein Code ausgeführt');
    eq(await pg.textContent('#pcSlot .pc-name'),bad,'Name als Text');
    eq(await pg.$$('#pcSlot .pc-id *:not(.pc-nick):not(.pc-name), #pcSlot .pc-kit * *, #pcSlot script, #pcSlot [onerror], #pcSlot [onload]').then(l=>l.length),0,'keine eingeschleusten Elemente');
    await E(()=>{const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},{kind:'g',name:'<u>Gast</u>'}])});
    eq(await E(()=>window.__pwn),undefined,'Einlauf führt nichts aus');ok((await pg.textContent('#pcStage')).includes('<u>Gast</u>'),'Gastname als Text');
    await E(()=>{switchModal()});ok(await pg.isVisible('#modal [data-act=pcShow]'),'Karte im Spielerwechsel');
    await E(()=>{closeModal();PlayerCard.close();active=P[0].id;saveP()});
  });

  await run('Kein Überlauf der Einlauf-Karten auf kleinen und quer liegenden Schirmen',async()=>{
    await E(()=>{const p=P[0];G=null;startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:p.id,name:p.name},botPart(12)]);PlayerCard.close()});
    for(const [w,h] of [[320,640],[844,390],[375,812]]){
      await pg.setViewportSize({width:w,height:h});
      await E(()=>{closeModal();document.getElementById('pcStage')?.remove();PlayerCard.intro(G,0)});await pg.waitForTimeout(800);
      // Auf vollem Rechner schieben sich die Karten nach 0,8 s noch herein: erst messen, wenn sie stehen
      await pg.waitForFunction(()=>document.getElementById('pcStage').getAnimations({subtree:true}).every(a=>a.playState==='finished'),null,{timeout:15000});
      const o=await E(()=>{const s=document.getElementById('pcStage');return[s.scrollWidth,s.clientWidth,document.documentElement.scrollWidth,innerWidth]});
      ok(o[0]<=o[1]&&o[2]<=o[3],`kein waagerechter Überlauf bei ${w}x${h}: ${o}`);
      await shot(`intro-${w}x${h}`);
      await E(()=>{PlayerCard.close();(AUF.add('karte'),go('profile'))});await pg.waitForTimeout(300);
      const p=await E(()=>{const c=document.querySelector('#pcSlot .pc');return[c.scrollWidth,c.clientWidth,c.getBoundingClientRect().right,innerWidth]});ok(p[0]<=p[1]&&p[2]<=p[3],`Profilkarte ohne Überlauf bei ${w}x${h}: ${p}`);
      await shot(`profile-${w}x${h}`);
    }
  });

  eq(errs,[],'keine Fehler in der Konsole');
  console.log(`\n${passes} ok, ${fails} Fehler`);await br.close();process.exit(fails?1:0);
})();
