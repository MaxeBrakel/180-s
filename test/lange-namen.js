// Lange Spielernamen: bleiben im Spiel und im Ergebnis in einer Zeile, werden höchstens bis 14 px kleiner, danach mit Punkten gekürzt.
// Beim Wechsel des Werfers wird Bild für Bild gemessen, ob ein Name über „Legs“, dem Punktestand oder der Nachbarkarte liegt.
// Aufruf: node -r ./test/ohne-internet.js test/lange-namen.js http://localhost:8099/ [Bildordner] [Größen]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3]==='-'?'':process.argv[3];
const GR=(process.argv[4]||'320x568,393x852,820x1180,1180x820,1440x900').split(',').map(x=>x.split('x').map(Number));
let f=0,n=0;const ok=(c,t,x)=>{n++;if(!c){f++;console.log('  FEHLER '+t+(x===undefined?'':' '+JSON.stringify(x)))}else console.log('  ok   '+t)},err=[];
const NAMEN={kurz:['Lena','Tom','Mia','Jo'],lang:['Maximilian Lang','Christopher Wamm','Bernadette Moorhuhn','Wolfgang Schmidtke'],'ohne Leerzeichen':['Maximilianchristopher','Bernadettemagdalena','Wolfgangamadeusalexander','Annegretkunigundewilma']};
(async()=>{const b=await chromium.launch();
for(const[w,h]of GR){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000,serviceWorkers:'block'});await c.route(/supabase\.co/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1,zahlen:1,vorgabe:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,intro:false,cheer:false}))});
 await p.goto(U);await p.fill('#eName','Ich');await p.click('[data-act=esave]');await p.waitForFunction(()=>window.Abend&&me());
 await p.evaluate(()=>{window.zug=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};
  // Gemessen wird die Höhe der Buchstaben, nicht die der Zeile
  // Die sichtbare Schrift eines Namens: so breit wie der Text, aber nie breiter als das Feld, wenn es abschneidet
  window.schrift=e=>{const R=document.createRange();R.selectNodeContents(e);const r=R.getBoundingClientRect(),k=e.getBoundingClientRect(),zu=getComputedStyle(e).overflowX!=='visible';return{l:zu?Math.max(r.left,k.left):r.left,r:zu?Math.min(r.right,k.right):r.right,t:r.top,b:r.bottom}};
  const deckt=(a,b)=>Math.min(a.r,b.right)-Math.max(a.l,b.left)>1&&Math.min(a.b,b.bottom)-Math.max(a.t,b.top)>3;
  window.mess=(wo,F)=>{for(const P of document.querySelectorAll('#scores .ps')){const e=P.querySelector('.who>b');if(!e||!e.offsetWidth)continue;const s=schrift(e),my=(s.t+s.b)/2,mg=parseFloat(getComputedStyle(e).fontSize)*.42,K=P.getBoundingClientRect(),_=(s.t=my-mg,s.b=my+mg);
    for(const x of P.querySelectorAll('.lg b,.lg small,.sc')){const r=x.getBoundingClientRect(),R=document.createRange();R.selectNodeContents(x);const Q=R.getBoundingClientRect(),g=parseFloat(getComputedStyle(x).fontSize)*.42,y=(Q.top+Q.bottom)/2,q={left:Q.left,right:Q.right,top:y-g,bottom:y+g};if(r.width&&deckt(s,q))F.push(wo+': '+e.textContent+' auf '+(x.className||x.parentNode.className+' '+x.tagName)+' '+Math.round(Math.min(s.r,q.right)-Math.max(s.l,q.left))+' px')}
    if(e.clientWidth<34&&e.scrollWidth>e.clientWidth)F.push(wo+': '+e.textContent+' ist kaum noch da');if(s.r>K.right+1)F.push(wo+': '+e.textContent+' ragt aus der Karte')}}});
 for(const[art,N]of Object.entries(NAMEN))for(const k of[1,2,3,4]){const t=`${w}x${h}, ${k} Spieler, ${art}`;
  await p.evaluate(([N])=>startGame('x01',{start:101,out:1,legs:2},N.map(name=>({kind:'g',name}))),[N.slice(0,k)]);await p.waitForTimeout(500);
  const m=await p.evaluate(async k=>{const F=[];let an=1,t0=performance.now(),b=0;const los=()=>{if(!an)return;mess('nach '+Math.round(performance.now()-t0)+' ms',F);b++;requestAnimationFrame(los)};mess('Start',F);requestAnimationFrame(los);
   for(let i=0;i<k*2;i++){t0=performance.now();zug([[1,1],[1,1],[1,1]]);await new Promise(r=>setTimeout(r,650))}an=0;
   const G2=[...document.querySelectorAll('#scores .who>b')].filter(e=>e.offsetWidth).map(e=>[e.textContent,parseFloat(getComputedStyle(e).fontSize)]);return{F,b,G2}},k);
  ok(!m.F.length,`${t}: beim Wechsel liegt kein Name über etwas anderem (${m.b} Bilder)`,[m.F.length,m.F.slice(0,3)]);
  ok(m.G2.every(x=>x[1]>=13),`${t}: Schrift im Spiel nicht zu klein`,m.G2);
  if(O&&(k===2||k===4))await p.screenshot({path:`${O}/spiel-${w}-${k}-${art.split(' ')[0]}.png`});
  await p.evaluate(()=>{G.ps[0].rem=101;let i=0;while(G.over===null&&i++<60)zug(G.cur?[[1,1],[1,1],[1,1]]:G.ps[0].rem===101?[[20,3],[1,1],[1,1]]:G.ps[0].rem===39?[[19,2],[1,1]]:[[1,1],[1,1],[1,1]])});await p.waitForTimeout(200);
  await p.evaluate(()=>{if(view!=='summary')go('summary')});await p.waitForTimeout(500);
  const e=await p.evaluate(()=>[...document.querySelectorAll('table.ms th[scope=col]')].map(e=>{const R=document.createRange(),L=new Set;const W=document.createTreeWalker(e,4);while(W.nextNode()){if(!W.currentNode.data.trim())continue;R.selectNodeContents(W.currentNode);for(const r of R.getClientRects())if(r.width>1)L.add(Math.round(r.top))}const x=e.querySelector('.nm')||e,s=getComputedStyle(x);return{t:e.textContent.trim(),z:L.size,px:parseFloat(s.fontSize),punkte:x.scrollWidth<=x.clientWidth||s.textOverflow==='ellipsis'&&s.overflowX!=='visible',b:Math.round(e.getBoundingClientRect().width)}}));
  ok(e.length===k&&e.every(x=>x.z===1&&x.px>=14&&x.punkte),`${t}: im Ergebnis eine Zeile, mindestens 14 px`,e);
  const breit=await p.evaluate(()=>{const e=document.querySelector('.mstat');return[e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth]});ok(breit[0]<=1&&breit[1]<=0,`${t}: die Tabelle passt in die Breite`,breit);
  if(O&&k===4){await p.evaluate(()=>scrollBy(0,document.querySelector('.mstat').getBoundingClientRect().top-90));await p.screenshot({path:`${O}/ergebnis-${w}-${art.split(' ')[0]}.png`})}}
 // Mit Sätzen stehen links und rechts noch „Sätze“ und „Legs“. Am PC kippt das Feld je nach Fenster in eine andere Anordnung, auch mitten im Wechsel
 for(const[art,N]of Object.entries(NAMEN).slice(1)){await p.evaluate(N=>startGame('x01',{start:501,out:2,legs:2,sets:2},N.map(name=>({kind:'g',name}))),N.slice(0,2));
  for(const[W,H]of w===1180?[[w,h],[1000,580],[1000,660],[1024,600],[1100,720],[1280,720],[1366,660],[1536,720]]:[[w,h]]){await p.setViewportSize({width:W,height:H});await p.waitForTimeout(500);
   const F=await p.evaluate(async()=>{const F=[];for(let i=0;i<2;i++){const t0=performance.now();zug([[1,1],[1,1],[1,1]]);while(performance.now()-t0<520){await new Promise(r=>requestAnimationFrame(r));mess('nach '+Math.round(performance.now()-t0)+' ms',F)}}return F});
   ok(!F.length,`${W}x${H}, mit Sätzen, ${art}: beim Wechsel liegt kein Name über etwas anderem`,[F.length,F[0],F.at(-1)]);if(O&&art==='lang')await p.screenshot({path:`${O}/saetze-${W}x${H}.png`})}}
 await c.close()}
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(f?`${f} von ${n} FEHLER`:`Alles in Ordnung (${n} Prüfungen)`);process.exit(f?1:0)})();
