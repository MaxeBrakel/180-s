// Prüfstand Navigation: Browser-Zurück (page.goBack) in allen Lagen.
// Tabs ersetzen sich, Unterseiten stapeln, Dialoge schließen zuerst, im Spiel Pausenmenü statt Verlassen,
// kein Wurf geht verloren, nach Spielende zum Ergebnis, Schutz an der Startseite, Neuladen in Unterseite,
// Turnier, Kamera, Spielerkarte, Links ?join und ?cam, Hinweis in den Einstellungen.
// Aufruf: python3 -m http.server 8144 &  dann  node test/nav.js [http://localhost:8144/] [Ordner für Screenshots]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8144/';
const SHOTS=process.argv[3]||null;
let fails=0,passes=0;
const ok=(c,msg,x)=>{if(c)passes++;else{fails++;console.log('  FEHLER:',msg,x!==undefined?JSON.stringify(x):'')}};
const eq=(a,b,msg)=>ok(JSON.stringify(a)===JSON.stringify(b),`${msg}: erwartet ${JSON.stringify(b)}, bekommen ${JSON.stringify(a)}`);

(async()=>{
  const br=await pw.chromium.launch();
  const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|supabase\.co/,r=>r.abort());
  const pg=await ctx.newPage();pg.setDefaultTimeout(60000);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::|supabase|WebSocket|fetch/i.test(m.text()))errs.push(m.text())});
  await pg.addInitScript(()=>{try{if(!localStorage.getItem('180.settings')){localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
    localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:false,cheer:false}))}}catch{}});
  const E=(f,...a)=>pg.evaluate(f,...a);
  const shot=async n=>{if(SHOTS)await pg.screenshot({path:`${SHOTS}/${n}.png`})};
  const run=async(name,fn)=>{const f0=fails;try{await fn()}catch(e){fails++;console.log('  AUSNAHME:',e.message)}console.log((fails===f0?'ok   ':'FAIL ')+name)};
  const V=()=>E(()=>view);
  const back=async()=>{await pg.goBack({waitUntil:'commit'}).catch(()=>{});await pg.waitForTimeout(250)};
  const modalOpen=()=>E(()=>!document.getElementById('modal').hidden);
  const tab=async v=>{await pg.click(v==='shop'?'#muenz':`#nav [data-v=${v}]`);await pg.waitForTimeout(120)};
  const solo=()=>E(()=>{const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name}])});

  await pg.goto(URL,{waitUntil:'domcontentloaded'});await pg.waitForSelector('#eName');
  await run('Neues Profil: Onboarding, danach Startseite als unterste Ebene',async()=>{
    await pg.fill('#eName','Navi');await pg.click('[data-act=esave]');await pg.waitForFunction(()=>typeof me==='function'&&me());
    await E(()=>closeModal());await pg.waitForTimeout(200);
    eq(await V(),'home','Startseite nach Onboarding');
    const s=await E(()=>Nav.state());eq(s.I,1,'Startseite liegt auf Ebene 1 (über dem Schutz-Eintrag)');
  });

  await run('Tabs ersetzen sich, Zurück führt zur Startseite',async()=>{
    for(const v of['play','train','shop','profile','shop'])await tab(v);
    eq(await V(),'shop','Shop offen');eq((await E(()=>Nav.state())).I,2,'Tabs stapeln nicht');
    await back();eq(await V(),'home','Zurück aus einem Tab: Startseite');
    await tab('profile');await pg.click('#logo');await pg.waitForTimeout(150);eq(await V(),'home','Logo führt zur Startseite');
    eq((await E(()=>Nav.state())).I,1,'Logo räumt den Tab-Eintrag ab');
  });

  await run('Dialog offen: Zurück schließt nur den Dialog',async()=>{
    await tab('profile');await E(()=>settingsModal());ok(await modalOpen(),'Einstellungen offen');
    await shot('01-einstellungen');
    await back();ok(!(await modalOpen()),'Dialog zu');eq(await V(),'profile','Ansicht bleibt Profil');
    await back();eq(await V(),'home','zweites Zurück: Startseite');
    await E(()=>settingsModal());await back();ok(!(await modalOpen()),'Dialog auf der Startseite zu');eq(await V(),'home','App bleibt offen');
  });

  await run('Spielerkarte: Zurück schließt die Karte',async()=>{
    await E(()=>PlayerCard.showCard(me().id));ok(await E(()=>!!document.getElementById('pcStage')),'Karte offen');
    await back();await pg.waitForTimeout(300);ok(await E(()=>!document.getElementById('pcStage')),'Karte zu');eq(await V(),'home','Startseite bleibt');
  });

  await run('Hinweis „Als App auf den Startbildschirm“ in den Einstellungen',async()=>{
    await E(()=>{settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});const b=await pg.$('#modal [data-act=navHow]');ok(!!b,'Eintrag vorhanden');
    await b.click();await pg.waitForTimeout(150);const t=await pg.textContent('#modal');
    ok(/Zum Home-Bildschirm/.test(t)&&/drei Punkte/.test(t),'Anleitung iPhone und Android',t.slice(0,80));ok(!/[–—]/.test(t),'keine Gedankenstriche');
    ok(/Rückgängig/.test(t),'erklärt Rückgängig');
    await shot('02-anleitung-startbildschirm');
    await back();ok(!(await modalOpen()),'Zurück schließt Anleitung');
  });

  await run('Im Spiel: Zurück öffnet das Pausenmenü, kein Wurf geht verloren',async()=>{
    await tab('play');await solo();await pg.waitForTimeout(300);eq(await V(),'game','Spiel läuft');
    eq((await pg.textContent('#bUndo')).trim(),'Rückgängig','Spielknopf heißt Rückgängig');
    await pg.click('#board',{position:{x:200,y:60}});await pg.click('#board',{position:{x:200,y:70}});await pg.waitForTimeout(100);
    const t0=await E(()=>JSON.stringify([G.turn,G.ps[0].rem]));eq(await E(()=>G.turn.length),2,'zwei Pfeile eingetragen');
    await back();eq(await V(),'game','Zurück verlässt das Spiel nicht');ok(await modalOpen(),'Pausenmenü offen');
    ok(/Spiel unterbrechen\?/.test(await pg.textContent('#modal')),'fragt „Spiel unterbrechen?“');
    eq(await E(()=>JSON.stringify([G.turn,G.ps[0].rem])),t0,'Würfe unverändert');
    await shot('03-pause-per-zurueck');
    await back();ok(!(await modalOpen()),'zweites Zurück schließt das Pausenmenü');eq(await V(),'game','weiter im Spiel');
    await back();await back();eq(await V(),'game','auch mehrfach Zurück: Spiel bleibt');eq(await E(()=>JSON.stringify([G.turn,G.ps[0].rem])),t0,'Würfe weiterhin unverändert');
    await E(()=>closeModal());
  });

  await run('Kamera aus dem Spiel: Zurück führt ins Spiel',async()=>{
    await E(()=>ACT.camera());await pg.waitForTimeout(200);eq(await V(),'camera','Kamera offen');
    await back();eq(await V(),'game','Zurück aus der Kamera: Spiel');ok(!(await modalOpen()),'kein Pausenmenü dabei');
    await E(()=>{ACT.camera()});await pg.waitForTimeout(150);await E(()=>ACT.camBack());await pg.waitForTimeout(400);
    eq(await V(),'game','Knopf in der Kamera: Spiel');
    const s=await E(()=>Nav.state());ok(s.S.filter(v=>v==='game').length===1,'Spiel nicht doppelt im Verlauf',s.S);
  });

  await run('Pausenmenü „Zur Startseite“, dann Zurück an der Startseite: App bleibt',async()=>{
    await E(()=>ACT.quitGame());await pg.click('#modal [data-act=tab][data-v=home]');await pg.waitForTimeout(400);
    eq(await V(),'home','Startseite');eq((await E(()=>Nav.state())).I,1,'Verlauf auf Startseite zurückgesetzt');
    await back();eq(await V(),'home','Zurück auf der Startseite bleibt in der App');
    ok(/Nochmal Zurück/.test(await pg.textContent('#toast')),'Hinweis „Nochmal Zurück zum Verlassen“');
    eq(await E(()=>G&&G.over===null&&G.turn.length),2,'Spiel bleibt gespeichert');
    await shot('04-startseite-schutz');
    await pg.click('[data-act=resume]');await pg.waitForTimeout(250);eq(await V(),'game','Weiterspielen geht');
    eq((await E(()=>Nav.state())).I,2,'Spiel liegt wieder über der Startseite');
  });

  await run('Neuladen in Unterseite: Spiel bleibt offen, Zurück öffnet Pause',async()=>{
    await pg.reload({waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>window.Nav&&Nav.state().ready);await pg.waitForTimeout(300);
    eq(await V(),'game','nach Neuladen wieder im Spiel');eq(await E(()=>G.turn.length),2,'Würfe nach Neuladen da');
    await back();ok(await modalOpen(),'Pausenmenü nach Neuladen');await E(()=>closeModal());
  });

  await run('Spielende: Zurück führt zum Ergebnis, nicht ins beendete Spiel',async()=>{
    await E(()=>{G.turn=[];G.ps[0].rem=40;HIST=[];saveG();updPlay()});
    await E(()=>{throwDart({n:20,m:2,x:0,y:166},'tap');next()});await pg.waitForTimeout(50);
    ok(await E(()=>G.over!==null),'Spiel beendet');eq(await V(),'game','kurz noch Spielansicht');
    await back();eq(await V(),'summary','Zurück direkt nach Spielende: Ergebnis');
    await pg.waitForTimeout(1200);eq(await V(),'summary','bleibt beim Ergebnis');
    await shot('05-ergebnis');
    await back();const v=await V();ok(v==='play'||v==='home','Zurück vom Ergebnis: vorige Seite ('+v+')');
    await pg.goForward({waitUntil:'commit'}).catch(()=>{});await pg.waitForTimeout(250);
    ok(await V()!=='game','Vorwärts führt nie in ein beendetes Spiel ('+await V()+')');
  });

  await run('Ergebnis: Nochmal startet neues Spiel, Zurück führt nicht ins alte Ergebnis',async()=>{
    await tab('play');await solo();await pg.waitForTimeout(150);
    await E(()=>{G.ps[0].rem=40;throwDart({n:20,m:2,x:0,y:166},'tap');next()});await pg.waitForTimeout(1300);
    eq(await V(),'summary','Ergebnis');await pg.click('[data-act=again]');await pg.waitForTimeout(250);
    eq(await V(),'game','neues Spiel');await back();ok(await modalOpen(),'Zurück im neuen Spiel: Pause');await E(()=>closeModal());
    eq((await E(()=>Nav.state())).S.filter(v=>v==='summary'||v==='game').length,1,'Ergebnis und Spiel ersetzen sich');
    await E(()=>ACT.abort());await pg.waitForTimeout(200);
  });

  await run('Turnier: Spiel, Pause „Zum Turnier“, Zurück zur Spielauswahl',async()=>{
    await tab('play');
    await E(()=>{const p=me();SETUP={...defSetup(),mode:'x01',fmt:'rr',parts:[{kind:'p',pid:p.id,name:p.name},botPart(1),botPart(2)]};startSetup()});await pg.waitForTimeout(200);
    eq(await V(),'tour','Turnier offen');await pg.click('[data-act=tplay]');await pg.waitForTimeout(250);eq(await V(),'game','Turnierspiel');
    // Das eigene Spiel steht vorn, also läuft erst der Einlauf: Zurück schließt ihn, das nächste Zurück öffnet die Pause
    ok(await E(()=>!!document.getElementById('pcStage')),'Einlauf im eigenen Turnierspiel');await back();await pg.waitForTimeout(300);
    ok(await E(()=>!document.getElementById('pcStage')),'Zurück schließt den Einlauf');eq(await V(),'game','Spiel bleibt offen');
    await back();ok(await modalOpen(),'Pause im Turnierspiel');await pg.click('#modal [data-act=tour]');await pg.waitForTimeout(400);
    eq(await V(),'tour','zurück im Turnier');const s=await E(()=>Nav.state());eq(s.S.slice(1),['home','play','tour'],'Verlauf ohne Doppelungen');
    await back();eq(await V(),'play','Zurück aus dem Turnier: Spielen');
    await pg.goForward({waitUntil:'commit'}).catch(()=>{});await pg.waitForTimeout(250);eq(await V(),'tour','Vorwärts: Turnier');
    await E(()=>{T=null;G=null;saveG()});await tab('home');
  });

  await run('Neuladen auf einem Tab und auf dem Ergebnis ohne Spiel',async()=>{
    await tab('shop');await pg.reload({waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>window.Nav&&Nav.state().ready);await pg.waitForTimeout(200);
    eq(await V(),'shop','Shop nach Neuladen');await back();eq(await V(),'home','Zurück: Startseite');
  });

  await run('Ohne laufendes Spiel: Zurück auf der Startseite verlässt die App',async()=>{
    await pg.goto('about:blank');await pg.goto(URL,{waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>window.Nav&&Nav.state().ready);
    eq(await V(),'home','Startseite');eq(await E(()=>G),null,'kein Spiel');await pg.goBack({waitUntil:'commit'}).catch(()=>{});
    await pg.waitForURL('about:blank',{timeout:5000}).catch(()=>{});
    ok(pg.url()==='about:blank','verlässt die App zur vorigen Seite: '+pg.url());
  });

  await run('Online-Link ?join und Kopplungslink ?cam funktionieren weiter',async()=>{
    await pg.goto(URL+'?join=ABC123',{waitUntil:'domcontentloaded'});await pg.waitForTimeout(1200);
    const v=await V();ok(v==='online','?join öffnet den Online-Warteraum ('+v+')');ok(!/join=/.test(pg.url()),'Adresse aufgeräumt');
    ok(await E(()=>history.state&&history.state.nav===1),'Verlauf aktiv');
    await back();ok(await V()!=='online'||await modalOpen(),'Zurück verlässt den Warteraum');
    const p2=await ctx.newPage();await p2.goto(URL+'?cam=123456#k=AAAAAAAAAAAAAAAAAAAAAA',{waitUntil:'domcontentloaded'});await p2.waitForTimeout(1000);
    eq(await p2.evaluate(()=>view),'camlink','?cam öffnet die Kamera-Ansicht');ok(/\?cam=123456$/.test(p2.url()),'die Zahl bleibt in der Adresse, das Geheimnis nicht');
    await p2.evaluate(()=>{document.body.dispatchEvent(new MouseEvent('click'))});
    await p2.close();
  });

  await run('Speichern beim Verlassen (pagehide, visibilitychange)',async()=>{
    await pg.goto(URL,{waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>window.Nav&&Nav.state().ready);
    await solo();await E(()=>{throwDart({n:20,m:1,x:0,y:120},'tap');localStorage.removeItem('180.game');G.turn[0].src='tap';G.ps[0].nav=1;dispatchEvent(new PageTransitionEvent('pagehide'))});
    ok(await E(()=>{const g=store.get('game',null);return!!g&&g.turn.length===1}),'pagehide sichert den Spielstand');
    await E(()=>{localStorage.removeItem('180.game');G.ps[0].nav=2;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden});
    ok(await E(()=>store.get('game',null)?.ps?.[0]?.nav===2),'visibilitychange sichert den Spielstand');
    await E(()=>{localStorage.setItem('180.game','"extern"');dispatchEvent(new PageTransitionEvent('pagehide'))});
    eq(await E(()=>localStorage.getItem('180.game')),'"extern"','ohne Änderung im Speicher wird nichts überschrieben');
    await E(()=>{G=null;saveG()});
  });

  await run('CSS: kein Pull-to-refresh im Spiel, Doppeltipp-Zoom aus, Eingaben ab 16 px',async()=>{
    await solo();await pg.waitForTimeout(150);
    eq(await E(()=>getComputedStyle(document.documentElement).overscrollBehaviorY),'none','overscroll im Spiel');
    eq(await E(()=>getComputedStyle(document.documentElement).touchAction),'manipulation','touch-action');
    await E(()=>{G=null;saveG();go('home')});eq(await E(()=>getComputedStyle(document.documentElement).overscrollBehaviorY),'auto','außerhalb des Spiels normal');
    await E(()=>{settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});await pg.click('#modal [data-act=navHow]').catch(()=>{});await E(()=>closeModal());
    await tab('profile');await E(()=>ACT.edit());await pg.waitForTimeout(150);
    const fs=await E(()=>[...document.querySelectorAll('input:not([type=range]):not([type=color]),select')].filter(i=>i.offsetParent).map(i=>parseFloat(getComputedStyle(i).fontSize)));
    ok(fs.length&&fs.every(x=>x>=16),'sichtbare Eingabefelder mindestens 16 px',fs);
  });

  ok(!errs.length,'keine Fehler in der Konsole',errs.slice(0,5));
  console.log(`\n${passes} ok, ${fails} Fehler`);await br.close();process.exit(fails?1:0);
})();
