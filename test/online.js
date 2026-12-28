// Online-Spiel: drei Spieler in getrennten Browsern, über den nachgebildeten Kanal aus test/online-nachbildung.js.
// Raum erstellen, Beitritt per Link und per Code, Einstellungen, Anwurf, Zug für Zug, Live-Pfeile,
// Neuladen mitten im Spiel, Revanche mit gedrehter Reihenfolge, Verbindungsabbruch mit Überspringen,
// Wiedereinstieg, Schiedsrichterwechsel, Aufgeben bis zum Sieger.
// Aufruf: python3 -m http.server 8140 &  dann  node test/online.js [url] [screenshot-ordner]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8140/';
const SHOTS=process.argv[3]||null;
// Nichts geht an den echten Server. Nur mit ECHT=1 läuft der Test wirklich über Supabase Realtime.
const netz=process.env.ECHT==='1'?null:require('./online-nachbildung.js')();
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++}else{fails++;console.log('  FEHLER:',msg)}};
const eq=(a,b,msg)=>ok(JSON.stringify(a)===JSON.stringify(b),`${msg}: erwartet ${JSON.stringify(b)}, bekommen ${JSON.stringify(a)}`);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const px=process.env.HTTPS_PROXY||process.env.https_proxy;
  const br=await pw.chromium.launch({args:px?[`--proxy-server=${px}`,'--proxy-bypass-list=localhost;127.0.0.1']:[]});
  const errs=[];
  const ctxs={};
  async function open(name,url){
    const neu=!ctxs[name],c=ctxs[name]||(ctxs[name]=await br.newContext({viewport:{width:375,height:812},deviceScaleFactor:2,...(netz?{serviceWorkers:'block'}:{})}));if(neu&&netz)await netz.anschliessen(c);
    const pg=await c.newPage();pg.setDefaultTimeout(30000);
    pg.on('pageerror',e=>errs.push(name+': '+e.message));pg.on('dialog',d=>d.accept());
    await pg.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
      window.D=s=>{s=String(s);if(s==='0')return{n:0,m:0};if(s==='Bull')return{n:25,m:2};const m=s[0]==='T'?3:s[0]==='D'?2:1;return{n:+(m>1?s.slice(1):s),m}};
      if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
    await pg.goto(url||URL);
    if(await pg.$('#eName')){await pg.evaluate(n=>{document.getElementById('eName').value=n;document.querySelector('[data-act=esave]').click()},name)}
    await pg.waitForFunction(()=>typeof me==='function'&&me()&&window.Online);
    return pg}
  const E=(pg,f,a)=>pg.evaluate(f,a);
  const until=async(pg,f,a,ms=15000,what='Bedingung')=>{try{await pg.waitForFunction(f,a,{timeout:ms,polling:100});return true}catch{ok(false,'Zeitüberschreitung: '+what);return false}};
  const snap=pg=>E(pg,()=>G&&G.online?JSON.stringify({gid:G.online.gid,cur:G.cur,over:G.over,leg:G.leg,ps:G.ps.map(p=>[p.name,p.rem??p.sc,p.legs]),n:G.log.length,out:G.online.out,pend:Online.state().pend}):null);
  const shot=async(pg,f)=>{if(SHOTS)await pg.screenshot({path:SHOTS+'/'+f})};
  // Aufnahme auf dem Gerät des Werfenden: Pfeile eintragen, Weiter
  const visit=async(pg,ds)=>{await until(pg,()=>Online.state().mine,null,10000,'eigener Zug');await E(pg,ds=>{for(const s of ds)throwDart(D(s),'tap')},ds);await sleep(150);await E(pg,()=>next())};
  const same=async(pgs,what)=>{const ref=await snap(pgs[0]);let good=true;
    for(let i=0;i<80;i++){const all=await Promise.all(pgs.map(snap));if(all.every(x=>x===all[0]&&x)){ok(true);return JSON.parse(all[0])}await sleep(150)}
    const all=await Promise.all(pgs.map(snap));ok(false,`${what}: Stände weichen ab\n    `+all.join('\n    '));return ref?JSON.parse(ref):null};
  const run=async(name,fn)=>{const f0=fails;try{await fn()}catch(e){fails++;console.log('  AUSNAHME:',e.message)}console.log((fails===f0?'ok   ':'FAIL ')+name)};

  let A,B,C,code;
  await run('Raum erstellen, Beitritt per Link und per Code',async()=>{
    A=await open('Anna');B=await open('Ben');C=await open('Cem');
    await E(A,()=>go('online'));await shot(A,'1-lobby.png');
    await A.click('[data-act=onCreate]');
    await until(A,()=>Online.state().conn==='on',null,15000,'Anna verbunden');
    code=await E(A,()=>Online.state().code);ok(/^[A-Z2-9]{6}$/.test(code),'Code hat 6 Zeichen: '+code);
    await shot(A,'2-einladung.png');
    await B.goto(URL+'?join='+code);await B.waitForFunction(()=>window.Online);
    await until(B,c=>Online.state().code===c&&Online.state().room,code,15000,'Ben per Link im Raum');
    await E(C,()=>go('online'));await C.fill('#onCode',code.toLowerCase());await C.click('.on-join button');
    await until(C,c=>Online.state().room&&Online.state().room.order.length===3,code,15000,'Cem per Code im Raum');
    await until(A,()=>Online.state().room.order.length===3&&document.querySelectorAll('.on-p:not(.off)').length===3,null,15000,'Anna sieht 3 Spieler');
    eq(await E(B,()=>location.search),'','Join-Parameter aus der Adresse entfernt');
    eq(await E(B,()=>view),'online','Ben landet im Warteraum');
    ok(await E(B,()=>document.querySelector('[data-act=onOpt]').disabled),'Ben kann Einstellungen nicht ändern');
    ok(!(await B.$('[data-act=onStart]')),'Nur der Gastgeber startet');
  });
  await run('Falscher Code und voller Raum werden gemeldet',async()=>{
    const X=await open('Xaver');await E(X,()=>go('online'));await X.fill('#onCode','ZZZZZZ');await X.click('.on-join button');
    await until(X,()=>!Online.state().code&&/Kein Raum/.test(document.body.innerText),null,14000,'Meldung „Kein Raum“');
    await X.close();
  });
  await run('Einstellungen kommen bei allen an',async()=>{
    await A.click('[data-act=onOpt][data-k=start][data-v="301"]');
    await A.click('[data-act=onOpt][data-k=first][data-v=list]');
    await A.click('[data-act=onOpt][data-k=clock][data-v="0"]');
    await until(B,()=>Online.state().room.o.start===301&&Online.state().room.o.first==='list'&&Online.state().room.o.clock===0,null,8000,'Ben sieht 301/Liste');
    await until(C,()=>Online.state().room.o.start===301,null,8000,'Cem sieht 301');
    await sleep(300);await shot(A,'3-warteraum-3-spieler.png');
  });
  let g;
  await run('Anwurf: alle im Spiel, gleiche Reihenfolge',async()=>{
    await A.click('[data-act=onStart]');
    for(const p of [A,B,C])await until(p,()=>view==='game'&&G&&G.online,null,10000,'im Spiel');
    g=await same([A,B,C],'Start');
    eq(g.ps.map(p=>p[0]),['Anna','Ben','Cem'],'Reihenfolge wie Liste');eq(g.ps.map(p=>p[1]),[301,301,301],'301');
    ok(await E(B,()=>document.getElementById('bNext').disabled),'Ben kann bei Anna nicht weiterdrücken');
    await E(B,()=>throwDart(D('T20'),'tap'));eq(await E(B,()=>G.turn.length),0,'Ben kann bei Anna keine Pfeile eintragen');
  });
  await run('Live-Pfeile und Aufnahme werden übertragen',async()=>{
    await E(A,()=>{throwDart(D('T20'),'tap');throwDart(D('T20'),'tap')});
    await until(B,()=>G.turn.length===2&&G.turn[1].n===20,null,6000,'Ben sieht Annas Pfeile live');
    await until(C,()=>G.turn.length===2,null,6000,'Cem sieht Annas Pfeile live');
    await E(A,()=>throwDart(D('T20'),'tap'));await sleep(200);await E(A,()=>next());
    g=await same([A,B,C],'nach 180');eq(g.ps[0][1],121,'Anna Rest 121');eq(g.cur,1,'Ben ist dran');
  });
  await run('Ben zählt, Cem lädt neu und hat den gleichen Stand',async()=>{
    await until(B,()=>Online.state().mine,null,10000,'Ben am Zug');
    await E(B,()=>{throwDart(D('20'),'tap');throwDart(D('20'),'tap')});
    await until(A,()=>G.turn.length===2,null,6000,'Anna sieht Bens Pfeile live');await sleep(2500);await shot(A,'4-online-spiel.png');
    await E(B,()=>throwDart(D('20'),'tap'));await sleep(150);await E(B,()=>next());
    await same([A,B,C],'nach Ben');
    await C.reload();await C.waitForFunction(()=>window.Online&&G&&G.online);
    await until(C,()=>Online.state().conn==='on',null,15000,'Cem wieder verbunden');
    g=await same([A,B,C],'nach Neuladen');eq(g.cur,2,'Cem ist dran');eq(await E(C,()=>view),'game','Cem landet nach dem Neuladen im Spiel');
    await visit(C,['T19','T19','0']);
    g=await same([A,B,C],'nach Cem');eq(g.ps[2][1],187,'Cem Rest 187');
  });
  await run('Überworfen und Checkout: Sieger bei allen gleich',async()=>{
    await visit(A,['T20','T20','0']);g=await same([A,B,C],'Überworfen');eq(g.ps[0][1],121,'Überworfen: Rest bleibt 121');
    // Kein Gegner darf einen Stand sehen, der danach zurückspringt: Jede Änderung auf dem Schirm wird mitgeschrieben
    for(const q of[A,B,C])await E(q,()=>{window.__w=[];const o=updPlay;updPlay=function(){const r=o.apply(this,arguments);if(G&&!window.__still){const z=JSON.stringify([G.log.length,G.turn.filter(d=>d.src!=='auto').length,G.ps.map(p=>p.rem),G.cur,G.over]);if(z!==__w[__w.length-1])__w.push(z)}return r}});
    // Gezogen mit zwei Pfeilen: Abgeschickt wird erst nach „Stimmt so“, dem fehlenden Pfeil oder kurzer Zeit (js/nachtrag.js)
    const karte=p=>E(p,()=>document.getElementById('nachtrag')?.textContent||'');
    await until(B,()=>Online.state().mine,null,10000,'Ben am Zug');await E(B,()=>{throwDart(D('1'),'tap');throwDart(D('1'),'tap');Cam.gezogen({n:2,hand:900})});await sleep(600);
    ok(/Nur 2 Pfeile gezählt/.test(await karte(B)),'Online: Hinweis steht '+await karte(B));eq(await E(A,()=>G.cur),1,'noch nicht abgeschickt');await B.click('[data-act=ntRein]');await E(B,()=>throwDart(D('1'),'tap'));
    await until(A,()=>G.cur===2,null,6000,'dritter Pfeil eingetragen, dann von selbst abgeschickt');g=await same([A,B,C],'nach dem Nachtragen');eq(g.ps[1][1],238,'alle drei Pfeile zählen');
    await until(C,()=>Online.state().mine,null,10000,'Cem am Zug');await E(C,()=>{throwDart(D('0'),'tap');Cam.gezogen({n:1,hand:900})});await sleep(400);await C.click('[data-act=ntPasst]');await until(A,()=>G.cur===0,null,6000,'„Stimmt so“ schickt sofort ab');
    // Eine volle Aufnahme wartet nicht
    await until(A,()=>Online.state().mine,null,10000,'Anna am Zug');await E(A,()=>{for(const l of['1','1','0'])throwDart(D(l),'tap');Cam.gezogen({n:3,hand:900})});await sleep(50);ok(!await karte(A)&&await E(A,()=>G.cur!==0||Online.state().pend),'volle Aufnahme: sofort abgeschickt, kein Hinweis');
    g=await same([A,B,C],'volle Aufnahme');eq(g.ps[0][1],119,'Anna Rest 119');await visit(B,['0','0','0']);await visit(C,['0','0','0']);
    // Der Siegpfeil wird nachgetragen: 119 = T19, T10, D16
    await until(A,()=>Online.state().mine,null,10000,'Anna am Zug');await E(A,()=>{throwDart(D('T19'),'tap');throwDart(D('T10'),'tap');Cam.gezogen({n:2,hand:900})});await sleep(400);ok(/Nur 2 Pfeile/.test(await karte(A)),'Hinweis bei Anna '+await karte(A));
    await A.click('[data-act=ntRein]');await E(A,()=>throwDart(D('D16'),'tap'));for(const q of[A,B,C])await until(q,()=>G.over===0,null,8000,'nachgetragener Siegpfeil gewinnt bei allen');
    g=await same([A,B,C],'Checkout');eq(g.over,0,'Anna gewinnt');
    for(const[q,n]of[[A,'Anna'],[B,'Ben'],[C,'Cem']]){const w=(await E(q,()=>__w)).map(z=>JSON.parse(z)),rueck=w.filter((z,i)=>i&&(z[0]<w[i-1][0]||z[0]===w[i-1][0]&&(z[1]<w[i-1][1]||z[2].some((r,k)=>r!==w[i-1][2][k]))));ok(w.length>15&&!rueck.length,`${n}: Stand springt nie zurück (${w.length} Stände, ${JSON.stringify(rueck)})`)}
    for(const p of [A,B,C])await until(p,()=>view==='summary',null,6000,'Ergebnis-Seite');
    const st=await E(A,()=>({m:me().st.m,w:me().st.w}));eq(st,{m:1,w:1},'Annas Statistik zählt das Online-Spiel');
    eq(await E(B,()=>me().st.m),1,'Ben hat ein Spiel mehr');
  });
  await run('Revanche: Reihenfolge rückt weiter, Verbindungsabbruch, Überspringen, Wiedereinstieg',async()=>{
    for(const p of [B,C])await E(p,()=>again());
    await E(A,()=>again());await until(A,()=>view==='online'&&document.querySelector('[data-act=onStart]'),null,5000,'Revanche-Knopf');
    await A.click('[data-act=onStart]');
    for(const p of [A,B,C])await until(p,()=>view==='game'&&G.over===null&&G.log.length===0,null,10000,'Revanche läuft');
    g=await same([A,B,C],'Revanche');eq(g.ps.map(p=>p[0]),['Ben','Cem','Anna'],'Ben beginnt die Revanche');
    await visit(B,['T20','20','5']);await same([A,B,C],'Revanche 1');
    await C.close();
    await until(A,()=>document.querySelector('.ps.on-gone')!==null,null,20000,'Anna sieht Cem als getrennt');
    await until(A,()=>document.querySelector('[data-act=onSkip]'),null,40000,'Überspringen-Knopf nach 20 s');
    await A.click('[data-act=onSkip]');
    await until(A,()=>G.cur===2,null,6000,'Anna ist nach dem Überspringen dran');
    C=await open('Cem');
    await until(C,()=>G&&G.online&&Online.state().conn==='on'&&G.cur===2,null,20000,'Cem wieder drin');
    g=await same([A,B,C],'Wiedereinstieg');eq(g.ps[1][1],301,'Cem hat 0 Punkte durch Überspringen');eq(g.n,6,'6 Pfeile im Protokoll');
  });
  await run('Schiedsrichter fällt aus: nächster anwesender Spieler vergibt die Nummern',async()=>{
    // Sitzordnung Ben, Cem, Anna: Ben entscheidet. Ben geht, Cem übernimmt, Annas Aufnahme wird gezählt.
    eq(await E(B,()=>Online.state().auth),true,'Ben ist Schiedsrichter');
    await B.close();
    await until(C,()=>Online.state().auth,null,20000,'Cem wird Schiedsrichter');
    await visit(A,['20','20','20']);
    g=await same([A,C],'ohne Ben');eq(g.ps[2][1],241,'Annas Aufnahme gezählt');eq(g.cur,0,'Ben ist dran');
    B=await open('Ben');
    await until(B,()=>G&&G.online&&G.log.length===9&&Online.state().conn==='on',null,20000,'Ben holt verpasste Aufnahme nach');
    await until(B,()=>Online.state().auth,null,10000,'Ben ist wieder Schiedsrichter');
    await visit(B,['T20','T20','T20']);
    g=await same([A,B,C],'Ben zurück');eq(g.ps[0][1],301-85-180,'Bens Aufnahme gezählt');
  });
  await run('Aufgeben bis zum Sieger (3 Spieler)',async()=>{
    // Cem ist dran und gibt auf, dann gibt Ben auf: Anna gewinnt
    await E(C,()=>ACT.quitGame());await C.click('[data-act=onResign]');
    g=await same([A,B,C],'Cem gibt auf');eq(g.out.length,1,'einer raus');eq(g.cur,2,'Anna ist nach dem Aufgeben dran');
    await visit(A,['0']);g=await same([A,B,C],'nach Anna');eq(g.cur,0,'Ben ist dran, Cem wird übersprungen');
    await E(B,()=>ACT.quitGame());await B.click('[data-act=onResign]');
    g=await same([A,B,C],'Ben gibt auf');eq(g.over,2,'Anna gewinnt durch Aufgabe');
  });
  await run('Raum verlassen',async()=>{
    await E(C,()=>go('online'));await C.click('[data-act=onLeave]');
    eq(await E(C,()=>Online.state().code),null,'Cem hat den Raum verlassen');
    await until(A,()=>Online.state().room.order.length===2,null,8000,'Anna sieht Cem nicht mehr in der Liste');
  });
  ok(!errs.length,'Keine JS-Fehler: '+errs.join(' | '));
  console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);
  await br.close();process.exit(fails?1:0);
})();
