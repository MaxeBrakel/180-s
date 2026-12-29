// Weg eines Neulings: Name eingetippt und gleich angeworfen, und der Hinweis beim Ändern eines Pfeils steht ganz da.
// Aufruf: node -r ./test/ohne-internet.js test/gast-weg.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
(async()=>{const b=await chromium.launch();
for(const[w,h]of[[320,568],[360,640],[393,852],[768,1024],[1180,820],[844,390]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.route(/supabase\.co\//,r=>r.abort());
  await c.addInitScript(()=>localStorage.setItem('180.tips','{"home":1,"play":1,"game":1,"pad":1,"vorgabe":1}'));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(false,'Seitenfehler '+e.message));console.log(w+'x'+h);
  await p.goto(U);await p.fill('#eName','Ben');await p.tap('[data-act=esave]');await p.evaluate(()=>go('play'));
  const los=async n=>{await p.fill('#guest',n);await p.tap('[data-act=start]');await p.waitForTimeout(300);return p.evaluate(()=>[view,...(G?.ps||[]).map(q=>q.name)].join(' '))};
  ok(await los('ben')==='play','schon vergebener Name: das Spiel startet nicht ohne den Gast');await p.evaluate(()=>{if(view!=='play'){G=null;go('play')}});let s=await los('Tom');ok(s==='game Ben Tom','Name eingetippt und angeworfen: beide spielen ('+s+')');
  await p.evaluate(()=>{closeModal();document.getElementById('pcStage')?.click()});await p.waitForFunction(()=>!document.getElementById('pcStage')&&!document.body.classList.contains('intro'));
  await p.evaluate(()=>{for(const[n,m]of[[20,1],[20,3],[1,1]])throwDart({n,m},'tap')});await p.waitForTimeout(500);await p.tap('#turn [data-i="1"]');await p.waitForTimeout(300);
  // 2 Pixel Luft: Die Zeilenhöhe ist größer als die Buchstaben
  const r=await p.evaluate(()=>{const h=$('hint'),e=h.checkVisibility({visibilityProperty:true})?h:$('fixSheet'),t=e===h?e.firstElementChild:e.querySelector(':scope>:last-child'),a=e.getBoundingClientRect(),q=document.createRange();q.selectNodeContents(t);const z=q.getBoundingClientRect();return{da:e.checkVisibility(),x:t.innerText,oben:z.top-a.top,unten:a.bottom-z.bottom}});
  ok(r.da&&(r.oben>=-2&&r.unten>=-2&&/Feld/.test(r.x)),'Hinweis beim Ändern steht ganz im Kasten '+JSON.stringify(r));if(O)await p.screenshot({path:`${O}/${w}-aendern.png`});await c.close()}
await b.close();console.log(f?f+' Fehler':'Alles gut');process.exit(f?1:0)})();
