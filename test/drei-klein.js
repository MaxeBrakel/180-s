// Zwei bis vier Spieler auf kleinen Handys: Die Scheibe bleibt über den Knöpfen, auch wenn der Hinweis „Etwas dunkel“ offen ist, die letzte Aufnahme ist zu sehen, kein Hinweis ist abgeschnitten.
// Aufruf: python3 -m http.server 8112 &  dann  node -r ./test/ohne-internet.js test/drei-klein.js [http://localhost:8112/]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const U=process.argv[2]||'http://localhost:8112/';let f=0,n=0;const ok=(c,t,x)=>{c?n++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await pw.chromium.launch();for(const[w,h]of[[320,568],[360,640],[360,740],[375,667],[393,852]])for(const z of[2,3,4]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.addInitScript(()=>{localStorage.setItem('180.tips','{"home":1,"play":1,"game":1,"pad":1,"vorgabe":1}');localStorage.setItem('180.settings','{"voice":false,"sfx":false,"mini":true,"cheer":false,"nah":false}')});
  const p=await c.newPage();await p.goto(U);await p.fill('#eName','Maxi');await p.tap('[data-act=esave]');
  await p.evaluate(z=>{startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:'Maxi'},...['Tom','Franziska','Ommo'].slice(0,z-1).map(name=>({kind:'g',name}))]);document.getElementById('pcStage')?.remove();document.body.classList.remove('intro');
    window.licht=l=>{Object.assign(CamLink.main,{room:'123456',conn:'on',peer:true,ruf:true,stT:Date.now()+1e7,link:{send(){return true},wake(){},close(){}},st:{k:'st',armed:true,w:'ready',darts:[],licht:l,dunkel:0}});CamLicht.takt()};licht([0,1]);
    for(const[n,m,conf]of[[20,3,.9],[20,1,.5],[19,1,.9]]){const[x,y]=aimPoint({n,m});throwDart({n,m,x,y,conf},'cam')}},z);
  const mess=()=>p.evaluate(()=>{const r=s=>{const e=$(s);if(!e||!e.checkVisibility({visibilityProperty:true}))return null;const q=e.getBoundingClientRect();return[Math.round(q.top),Math.round(q.bottom)]},l=$('hint');return{brett:r('board'),knoepfe:Math.round(document.querySelector('.ctl').getBoundingClientRect().top),letzte:r('letzte'),alarm:r('camAlarm'),hinweis:[l.scrollHeight,l.clientHeight],text:l.textContent}}),t=`${w} x ${h}, ${z} Spieler: `;
  await p.waitForTimeout(400);let m=await mess();ok(m.hinweis[0]<=m.hinweis[1]+1&&/prüfen, dann ziehen/.test(m.text),t+'Fragezeichen in voller Aufnahme, Hinweis ganz lesbar',m);
  await p.evaluate(()=>next());await p.waitForTimeout(500);m=await mess();ok(m.letzte&&m.letzte[1]-m.letzte[0]>=40&&m.brett[1]<=m.knoepfe,t+'letzte Aufnahme steht da, Scheibe frei',m);
  if(w===320)ok(m.brett[1]-m.brett[0]>=(z===2?216:200),t+'die Scheibe ist nicht kleiner geworden',m);
  await p.evaluate(()=>licht([1,.45]));await p.waitForTimeout(700);m=await mess();ok(m.alarm&&m.brett[1]<=m.knoepfe,t+'mit „Etwas dunkel“ bleibt die Scheibe über den Knöpfen',m);await c.close()}
  await b.close();console.log(`${n} ok, ${f} Fehler`);process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,300));process.exit(1)});
