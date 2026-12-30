// Weg eines Neulings: Name eingetippt und gleich angeworfen, und beim Ändern eines Pfeils geht das Fenster „Was war es?“ ganz sichtbar auf, jeder Knopf ist zu treffen und wirkt.
// Aufruf: node -r ./test/ohne-internet.js test/gast-weg.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
(async()=>{const b=await chromium.launch();
for(const[w,h]of[[320,568],[360,640],[393,852],[768,1024],[1180,820],[844,390]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.route(/supabase\.co\//,r=>r.abort());
  await c.addInitScript(()=>localStorage.setItem('180.tips','{"home":1,"play":1,"game":1,"pad":1,"vorgabe":1}'));const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>ok(false,'Seitenfehler '+e.message));console.log(w+'x'+h);
  await p.goto(U);await p.fill('#eName','Ben');await p.tap('[data-act=esave]');await p.evaluate(()=>go('play'));
  const los=async n=>{await p.fill('#guest',n);await p.tap('[data-act=start]');await p.waitForTimeout(300);return p.evaluate(()=>[view,...(G?.ps||[]).map(q=>q.name)].join(' '))};
  ok(await los('ben')==='play','schon vergebener Name: das Spiel startet nicht ohne den Gast');await p.evaluate(()=>{if(view!=='play'){G=null;go('play')}});let s=await los('Tom');ok(s==='game Ben Tom','Name eingetippt und angeworfen: beide spielen ('+s+')');
  await p.evaluate(()=>{closeModal();document.getElementById('pcStage')?.click()});await p.waitForFunction(()=>!document.getElementById('pcStage')&&!document.body.classList.contains('intro'));
  await p.evaluate(()=>{for(const[n,m]of[[20,1],[20,3],[1,1]])throwDart({n,m},'tap')});await p.waitForTimeout(500);await p.tap('#turn [data-i="1"]');await p.waitForTimeout(300);
  // Der alte Hinweis (#hint) liegt unsichtbar darunter. Geprüft wird, was man sieht und trifft
  const r=await p.evaluate(()=>{const S=q=>!!q&&q.checkVisibility({opacityProperty:true,visibilityProperty:true}),R=q=>q.getBoundingClientRect(),e=$('fixSheet');if(!S(e))return{fenster:false};const m=[],a=R(e),auf=(x,y)=>Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1;
    if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)m.push('ragt aus dem Bild');for(const i of['turn','board','bNext'])if(auf(a,R($(i))))m.push('liegt auf '+i);if(S($('hint')))m.push('alter Hinweis ist auch zu sehen');
    const k=[...e.querySelectorAll('button')].filter(S);for(const q of k){const b=R(q),t=q.innerText.trim();if(b.width<43.5||b.height<43.5)m.push(t+' zu klein: '+Math.round(b.width)+'x'+Math.round(b.height));if(q.scrollWidth>q.clientWidth+1||q.scrollHeight>q.clientHeight+1)m.push(t+' abgeschnitten');if(!q.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))m.push(t+' verdeckt')}
    const W=document.createTreeWalker(e,4),z=document.createRange();while(W.nextNode()){if(!W.currentNode.data.trim()||!S(W.currentNode.parentElement))continue;z.selectNodeContents(W.currentNode);const b=z.getBoundingClientRect();if(b.left<a.left-1||b.right>a.right+1||b.top<a.top-1||b.bottom>a.bottom+1)m.push('Text ragt heraus: '+W.currentNode.data)}
    return{fenster:true,m,knoepfe:k.map(q=>q.innerText.trim()),text:e.innerText}});
  ok(r.fenster&&!r.m.length,'Ändern: Fenster ganz im Bild, nichts verdeckt oder abgeschnitten '+JSON.stringify(r.m||'kein Fenster'));// „Daneben“ und die Zahlen stehen vorgewählt auf dem Tastenfeld (js/feldwahl.js), die Scheibe ist einen Tipp entfernt
  ok(r.fenster&&['20','T20 stimmt','Kein Pfeil','Scheibe'].every(t=>r.knoepfe.includes(t))&&/mit den Tasten/.test(r.text)&&await p.evaluate(()=>!!document.querySelector('#feldwahl [data-fw="0"]')?.checkVisibility()),'Auswahl vollständig '+JSON.stringify(r.knoepfe));
  if(O)await p.screenshot({path:`${O}/${w}-aendern.png`});
  if(r.fenster){await p.locator('#fixSheet button',{hasText:/^\s*20\s*$/}).first().tap();await p.waitForTimeout(400);const t=await p.evaluate(()=>[G.turn.map(lab).join(),!!document.getElementById('fixSheet')?.checkVisibility()]);ok(t[0]==='20,20,1'&&!t[1],'Tipp auf 20: aus T20 wird 20, Fenster ist zu '+JSON.stringify(t))}
  await c.close()}
await b.close();console.log(f?f+' Fehler':'Alles gut');process.exit(f?1:0)})();
