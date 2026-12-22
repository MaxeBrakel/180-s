// Unsichere Kamera-Pfeile: Markierung mit „?“, Bestätigen, Nachbarfeld wählen, Hinweistext.
// Aufruf: python3 -m http.server 8104 (im Repo-Wurzelverzeichnis), dann: node test/unsure.js [url] [screenshot.png]
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8104/',SHOT=process.argv[3];
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FEHLER ')+m);if(!c)fail++};
(async()=>{
  const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844}});const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));
  await pg.route(u=>!/^https?:\/\/localhost/.test(u.href),r=>r.abort());
  await pg.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  await pg.goto(URL);await pg.waitForLoadState('networkidle');await pg.waitForTimeout(800);
  await pg.locator('#eName').fill('Tester',{timeout:60000});await pg.click('[data-act=esave]');await pg.waitForTimeout(400);
  const E=(f,...a)=>pg.evaluate(f,...a);
  await E(()=>{startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name}])});await pg.waitForTimeout(300);
  // Pfeil 1 sicher (T20 Mitte), Pfeil 2 unsicher an der Grenze 20/1 (x=+0.6mm neben dem Draht bei 9°)
  const r1=await E(()=>{const a=9*Math.PI/180,r=103;
    throwDart({...hitAt(0,103),edge:edgeDist(0,103),conf:.99},'cam');
    const x=r*Math.sin(a)-.6*Math.cos(a),y=r*Math.cos(a)+.6*Math.sin(a);throwDart({...hitAt(x,y),edge:edgeDist(x,y),conf:.55},'cam');
    const b=[...document.querySelectorAll('#turn button')];return{t:b.map(x=>x.textContent),c:b.map(x=>x.className),hint:$('hint').textContent,rem:G.ps[0].rem,sum:judge().sum}});
  ok(r1.t[0]==='T20'&&!/unsure/.test(r1.c[0]),'sicherer Pfeil ohne Markierung ('+r1.t[0]+')');
  ok(r1.t[1]==='T20?'&&/unsure/.test(r1.c[1]),'unsicherer Pfeil mit ? markiert ('+r1.t[1]+')');
  ok(/antippen und prüfen/.test(r1.hint),'Hinweis auf Prüfen');
  await pg.click('#turn button[data-i="1"]');await pg.waitForTimeout(150);
  const r2=await E(()=>({hint:$('hint').textContent,ok:!!document.querySelector('[data-act=okDart]'),alt:document.querySelector('[data-act=altDart]')?.textContent}));
  ok(/Unsicher erkannt/.test(r2.hint)&&r2.ok,'Antippen fragt nach ('+r2.hint.trim().slice(0,60)+')');
  ok(r2.alt==='T1','Nachbarfeld T1 angeboten ('+r2.alt+')');
  if(SHOT)await pg.screenshot({path:SHOT});
  await pg.click('[data-act=altDart]');await pg.waitForTimeout(150);
  const r3=await E(()=>{const b=[...document.querySelectorAll('#turn button')];return{t:b.map(x=>x.textContent),sel,sum:judge().sum,src:G.turn[1].src}});
  ok(r3.t[1]==='T1'&&r3.sel===null&&r3.sum===63&&r3.src==='fix','Nachbarfeld übernommen (Summe '+r3.sum+')');
  // Pfeil 3 unsicher, bestätigen
  await E(()=>{throwDart({n:5,m:1,x:-20,y:60,edge:.4,conf:.6},'cam')});await pg.waitForTimeout(100);
  await pg.click('#turn button[data-i="2"]');await pg.waitForTimeout(100);await pg.click('[data-act=okDart]');await pg.waitForTimeout(100);
  const r4=await E(()=>{const b=[...document.querySelectorAll('#turn button')];return{t:b[2].textContent,c:b[2].className,sum:judge().sum,sel}});
  ok(r4.t==='5'&&!/unsure/.test(r4.c)&&r4.sum===68&&r4.sel===null,'bestätigt: Markierung weg, Wert bleibt');
  // getippte Pfeile werden nie markiert
  await E(()=>{next();throwDart({n:20,m:1,conf:.1},'pad')});const r5=await E(()=>document.querySelector('#turn button').className);
  ok(!/unsure/.test(r5),'getippter Pfeil nie unsicher');
  ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
  await br.close();console.log(fail?fail+' Fehler':'alles ok');process.exit(fail?1:0);
})();
