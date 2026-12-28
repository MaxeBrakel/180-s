// Gegenlesen vom Paket: Gast nach abgebrochenem Start, Text im Pausenfenster, Titel beim Koppeln bleibt oben, Kamera verrutscht.
// Aufruf: node -r ./test/ohne-internet.js test/karl-funde.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
(async()=>{const b=await chromium.launch();
for(const[w,h]of[[320,568],[393,460],[844,390],[1180,820]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.route(/supabase\.co\//,r=>r.abort());
  await c.addInitScript(()=>localStorage.setItem('180.tips','{"home":1,"play":1,"game":1,"pad":1,"vorgabe":1}'));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(false,'Seitenfehler '+e.message));console.log(w+'x'+h);
  let ja=false;p.on('dialog',d=>ja?d.accept():d.dismiss());
  await p.goto(U);await p.fill('#eName','Ben');await p.tap('[data-act=esave]');await p.evaluate(()=>{go('play');startGame('x01',{start:501,out:'double',legs:1},[{kind:'p',pid:me().id,name:me().name}]);G.over=null;go('play')});
  // 1. Start abgebrochen: Tom steht in der Liste, das Feld ist leer, der zweite Versuch startet
  await p.fill('#guest','Tom');await p.tap('[data-act=start]');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>view==='play'&&$('guest').value===''&&SETUP.parts.some(q=>q.name==='Tom')&&$('app').innerText.includes('Tom')),'abgebrochen: Tom steht in der Liste, das Feld ist frei');
  ja=true;await p.tap('[data-act=start]');await p.waitForTimeout(300);ok(await p.evaluate(()=>view==='game'&&G.ps.map(q=>q.name).join()==='Ben,Tom'),'zweiter Versuch: Ben und Tom spielen');
  // 2. Zu wenige für K.-o.: Die Meldung bleibt stehen
  await p.evaluate(()=>{G=null;go('play');SETUP.parts=SETUP.parts.slice(0,1);SETUP.mode='x01';SETUP.fmt='ko';go('play')});await p.fill('#guest','Tom');await p.tap('[data-act=start]');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>/mindestens drei/.test($('setMsg').textContent)&&$('app').innerText.includes('Tom')),'K.-o. zu zweit: Meldung steht da, Tom in der Liste');
  // 3. Pausenfenster über Zurück
  await p.evaluate(()=>{SETUP.fmt='single';startGame('x01',{start:501,out:'double',legs:1},[{kind:'p',pid:me().id,name:me().name}])});await p.waitForTimeout(700);await p.evaluate(()=>document.getElementById('pcStage')?.click());await p.waitForTimeout(300);
  await p.goBack().catch(()=>{});await p.waitForTimeout(500);ok(await p.evaluate(()=>/Spiel unterbrechen/.test($('modal').innerText.replace(/\s+/g,' ').replace(/SPIEL UNTERBRECHEN/i,'Spiel unterbrechen'))&&$('modal').innerText.includes('Dein Spielstand bleibt gespeichert')),'Zurück im Spiel: Titel und Text passen zusammen');
  // 4. Koppeln: Titel bleibt beim Scrollen oben
  await p.evaluate(()=>{closeModal();ACT.clPair()});await p.waitForTimeout(500);await p.evaluate(()=>{const d=$('modal').firstElementChild;d.scrollTop=200});await p.waitForTimeout(150);
  const t=await p.evaluate(()=>{const d=$('modal').firstElementChild,a=d.getBoundingClientRect(),h=d.querySelector('h2').getBoundingClientRect(),x=d.querySelector('.mo-x').getBoundingClientRect();return{oben:Math.round(h.top-a.top),h:h.height,frei:h.right<=x.left+1,quer:d.scrollWidth-d.clientWidth,s:d.scrollTop}});
  ok(t.oben>=-1&&t.oben<40&&t.h>0&&t.frei&&t.quer<=0,'Koppeln: Titel und × bleiben oben '+JSON.stringify(t));if(O)await p.screenshot({path:`${O}/${w}-koppeln.png`});await c.close()}
{const p=await b.newPage();await p.goto(U);await p.waitForFunction(()=>window.KamZ);const z=await p.evaluate(()=>{const f=(gate,ms)=>KamZ.handy({armed:true,netz:true,w:'shift',gate,ms});return[f('',3000),f('play',3000),f('',500)]});
  ok(z.join()==='hilfe,hilfe,bereit','Kamera-Handy: verrutscht wird auch ohne Spiel groß gesagt, ein kurzer Ruck nicht '+z)}
await b.close();console.log(f?f+' Fehler':'Alles gut');process.exit(f?1:0)})();
