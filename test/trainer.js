// Coach als Person: Trainingsseite, Doppel-Fokus mit Bühne, drei Stufen, zwei Typen, gleiche Scheibengröße, Wertung unverändert.
// Aufruf: python3 -m http.server 8104 &  dann  node test/trainer.js [url]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8104/';let gut=0,schlecht=0;const ok=(c,t)=>{if(c)gut++;else{schlecht++;console.log('  FEHLER:',t)}};
(async()=>{const b=await pw.chromium.launch(),fehler=[];
const seite=async(w,h,o={},ruhig)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,reducedMotion:ruhig?'reduce':'no-preference'}),p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>fehler.push(e.message));p.on('console',m=>/^Coach/.test(m.text())&&fehler.push(m.text()));
  await c.addInitScript(o=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,...o}))},o);
  await p.goto(URL);await p.waitForFunction(()=>window.Trainer);if(await p.$('#eName')){await p.fill('#eName','Lena');await p.evaluate(()=>ACT.esave())}await p.waitForFunction(()=>me());return p};
const start=(p,n=16)=>p.evaluate(n=>{const q=me();startGame('dfocus',{n},[{kind:'p',pid:q.id,name:q.name}])},n);
const wirf=(p,...l)=>p.evaluate(l=>{for(const k of l)throwDart(k?{n:G.o.n,m:2}:{n:8,m:1},'tap')},l);
const txt=p=>p.evaluate(()=>document.querySelector('.tr-txt')?.innerText.replace(/\s+/g,' ').trim());
const board=p=>p.evaluate(()=>{const r=$('board').getBoundingClientRect();return[r.x,r.y,r.width].map(Math.round).join()});

{const p=await seite(390,844);await p.evaluate(()=>go('train'));
  ok(await p.$('.tr-gruss img')&&/Heute die Doppel 16/.test(await p.innerText('.tr-blase')),'Begrüßung');
  ok(/Noch 40 Pfeile auf Doppel im Spiel/.test(await p.innerText('.tr-neben')),'Ohne Daten keine Quote');
  const q=await p.evaluate(()=>{const f=(n,h)=>{me().st.dbl={16:[n,h]};return Trainer.quote(me())};return[f(39,9),f(40,8),f(200,3)]});
  ok(/Noch 1 Pfeil auf/.test(q[0])&&/etwa 2 von 10/.test(q[1])&&/weniger als 1 von 10/.test(q[2]),'Quote: '+q.join(' | '));
  await p.evaluate(()=>{me().st.dbl={16:[60,30],20:[60,3]};me().st.coach=undefined;go('train')});ok(/Doppel 20/.test(await p.innerText('.tr-blase')),'Schwächstes Doppel mit genug Würfen');
  // Der Finger liegt für jedes Feld auf dem Ziel
  for(const n of[20,6,3,11,16,25]){const d=await p.evaluate(n=>{coachPlan(me()).items=[{id:'dfocus',mode:'dfocus',o:{n},name:'x',why:'x'}];go('train');const z=document.querySelector('.tr-gruss .tr-ziel').getBoundingClientRect(),i=document.querySelector('.tr-gruss img');return new Promise(ja=>{const f=()=>{const r=i.getBoundingClientRect();ja(Math.hypot(r.right-z.x-z.width/2,r.y+r.height*.5-z.y-z.height/2))};i.complete&&i.naturalWidth?f():i.onload=f})},n);ok(d<22,'Finger auf '+n+': '+d.toFixed(0)+' px')}
  ok(await p.evaluate(()=>[...document.querySelectorAll('.tr-sw button,.tr-name,.tr-los,.tr-plan summary')].every(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.width>=44})),'Tippflächen 44');
  await p.click('.tr-plan summary');ok(await p.isVisible('.tr-plan .coachplan .li'),'Plan klappt auf');
  await p.click('.tr-name');ok(/jette-gruss/.test(await p.getAttribute('.tr-gruss img','src')),'Wechsel zu Jette');
  await p.click('.tr-sw [data-v=leise]');ok(!(await p.$('.tr-blase'))&&await p.$('.tr-gruss'),'Leise: Figur ohne Worte');
  await p.click('.tr-sw [data-v=aus]');ok(!(await p.$('.tr-gruss'))&&await p.isVisible('.coachplan'),'Aus: Seite wie bisher');
  await p.reload();await p.waitForFunction(()=>window.Trainer&&me());ok(await p.evaluate(()=>Trainer.stufe()==='aus'&&Trainer.typ()==='jette'),'Wahl bleibt nach dem Neuladen');
  await p.evaluate(()=>go('train'));await p.click('.tr-sw [data-v=an]');await p.click('.tr-los');ok(await p.evaluate(()=>G.mode==='dfocus'&&view==='game'),'Los startet den Doppel-Fokus');await p.context().close()}

{const p=await seite(390,844);await start(p);ok(await txt(p)==='D16 Noch 10 Aufnahmen','Anfang: '+await txt(p));const b0=await board(p);
  await wirf(p,1,0);ok(await txt(p)==='D16 Noch 10 Aufnahmen'&&/schau/.test(await p.getAttribute('.tr-wurf img','src')),'Beim Werfen still');
  await wirf(p,1);ok(await txt(p)==='Zwei von drei. Noch 9 Aufnahmen','Zwei: '+await txt(p));ok(await p.$('.tr-wurf img.nickt[src*=nick]'),'Er nickt');ok(await board(p)===b0,'Scheibe springt nicht');
  ok(/2.Treffer/.test(await p.innerText('#pInfo')),'Treffer oben');
  await p.evaluate(()=>{sel=1;updPlay()});ok(await p.evaluate(()=>getComputedStyle($('hint')).visibility==='visible'&&/korrigieren/.test($('hint').textContent)&&document.querySelector('.tr-txt').getBoundingClientRect().bottom<=$('hint').getBoundingClientRect().top+1),'Korrektur sichtbar, verdeckt keine Worte');
  await p.evaluate(()=>throwDart({n:16,m:2},'tap'));ok(/^Alle drei/.test(await txt(p)),'Korrigiert: '+await txt(p));
  await p.evaluate(()=>next());ok(await txt(p)==='D16 Noch 9 Aufnahmen'&&!(await p.$('.nickt')),'Nächste Aufnahme');
  await p.evaluate(()=>ACT.undo());ok(/^Alle drei|^D16/.test(await txt(p)),'Rückgängig');await p.evaluate(()=>{if(G.turn.length)next()});
  await wirf(p,0,0,0);ok(/^Weiter geht es/.test(await txt(p))&&!(await p.$('.nickt')),'Ohne Treffer kein Nicken');await p.evaluate(()=>next());
  for(let i=0;i<7;i++){await wirf(p,1,0,0);await p.evaluate(()=>next())}ok(/Letzte Aufnahme/.test(await txt(p)),'Letzte Aufnahme');
  await wirf(p,1,0,0);ok(/^Einer drin. Geschafft/.test(await txt(p)),'Schluss');await p.evaluate(()=>next());ok(await txt(p)==='11 von 30 Geschafft','Ende: '+await txt(p));
  await p.waitForFunction(()=>view==='summary');ok(await p.evaluate(()=>G.score===11&&me().st.prac.df16===11),'Wertung wie bisher');
  await p.evaluate(()=>{const q=me();startGame('seg',{n:20},[{kind:'p',pid:q.id,name:q.name}])});ok(!(await p.$('.tr-wurf'))&&!(await p.$('#board .tr-ziel'))&&!(await p.$('.mit-coach')),'Andere Übung ohne Bühne');
  await start(p,25);ok(/^Bull/.test(await txt(p))&&await p.$('#board .tr-ziel circle'),'Bull');await p.context().close()}

// Gleiche Scheibe mit und ohne Coach, nichts läuft über
for(const[w,h]of[[320,568],[390,664],[390,844],[844,390],[820,1180],[1180,820],[1440,900]]){const l=[];for(const coach of['an','leise','aus']){const p=await seite(w,h,{coach},w===844);await start(p);for(const t of[[0,0,0],[1,0,1]]){await wirf(p,...t);if(coach==='aus')break;
      const x=await p.evaluate(()=>{const s=document.querySelector('.tr-wurf').getBoundingClientRect();return[...document.querySelectorAll('.tr-txt>*')].map(e=>{const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect();return q.right<=s.right&&q.bottom<=s.bottom+2&&q.top>=s.top-2}).every(Boolean)&&document.documentElement.scrollWidth<=innerWidth});ok(x,`${w}x${h} ${coach}: Text in der Bühne`);if(t[0]===0)await p.evaluate(()=>next())}
    if(coach==='aus'){await p.evaluate(()=>next());await wirf(p,1,0,1)}
    if(coach==='leise')ok(/^D16/.test(await txt(p)),'Leise ohne Worte im Spiel');if(coach==='aus')ok(!(await p.$('.tr-wurf')),'Aus: Tafel wie bisher');l.push((await board(p)).split(',')[2]);
    if(w===844&&coach==='an')ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.tr-wurf img')).animationName==='none'),'Weniger Bewegung: kein Nicken');
    await p.evaluate(()=>{G=null;go('train')});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${w}x${h} Trainingsseite Breite`);
    if(coach==='an'&&h>w)ok(await p.evaluate(()=>document.querySelector('.tr-los').getBoundingClientRect().bottom<=$('nav').getBoundingClientRect().top),`${w}x${h} Los ist ohne Schieben zu sehen`);await p.context().close()}
  ok(Math.max(...l)-Math.min(...l)<=2,`${w}x${h} Scheibe gleich groß: ${l}`)}
ok(!fehler.length,'Fehler in der Seite: '+[...new Set(fehler)].join(' | '));console.log(`${gut} ok, ${schlecht} Fehler`);await b.close();process.exit(schlecht?1:0)})();
