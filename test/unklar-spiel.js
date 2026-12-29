// Leere Scheibe, das Handy wackelte beim Merken nach (wie Fall 31 in test/watcher.js), diesmal in der echten App: Die Kamera darf nichts melden. Ein falsches „unklar“ ließ im Spiel
// einen von Hand eingetragenen Pfeil doppelt zählen und beendete eine Aufnahme ohne Rückfrage, wenn ein einzelner Pfeil herausfiel. Beim Üben und Einwerfen belegte es einen Platz.
// Aufruf: python3 -m http.server 8111 & node -r ./test/ohne-internet.js test/unklar-spiel.js [http://localhost:8111/]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8111/';let fails=0;const ok=(c,m)=>{console.log((c?'  ok   ':'  FAIL ')+m);if(!c)fails++};
(async()=>{const b=await pw.chromium.launch(),c=await b.newContext({viewport:{width:393,height:852}}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await c.route(/googleapis|gstatic/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1,zahlen:1,vorgabe:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  await p.goto(URL);await p.waitForFunction(()=>window.Fehlt&&window.Nachtrag&&window.CamLog&&typeof Leer!=='undefined'&&typeof startGame!=='undefined',null,{timeout:60000});
  await p.evaluate(()=>{
    const W=480,H=360,S=150/170,cx=240,cy=180,nap=window.__nap=m=>new Promise(r=>setTimeout(r,m));
    const base=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=(x-cx)/S,Y=(cy-y)/S,r=Math.hypot(X,Y),i=(y*W+x)*4;let f=[150,140,125];
      if(r<=170){const k=Math.floor(((Math.atan2(X,Y)*180/Math.PI+369)%360)/18)%2;f=r>=99&&r<=107||r>=162?(k?[30,130,70]:[200,40,35]):(k?[235,220,180]:[25,23,20])}base.set([...f,255],i)}
    const kr=base.slice();let q=22;const z=()=>(q=(q*48271)%2147483647)/2147483647;for(let i=0;i<20;i++){const a=z()*6.283,R=[99,107,162][i%3]*S,x0=Math.round(cx+Math.cos(a)*R)-2,y0=Math.round(cy+Math.sin(a)*R)-2;
      for(let y=0;y<5;y++)for(let x=0;x<5;x++)for(let c=0;c<3;c++){const j=((y0+y)*W+x0+x)*4+c;kr[j]=base[j]>120?base[j]-70:base[j]+70}}
    const ra=d=>{const o=d.slice();for(let i=0;i<o.length;i++)if(i%4<3)o[i]+=(z()-.5)*6;return o};
    // Die Kamera der App mit ihren eigenen Rückmeldungen, nur die Bilder sind gemalt
    window.__kamera=()=>{work.width=W;work.height=H;Cam.pts=Vision.ref.map(([x,y])=>[cx+x*S,cy-y*S]);Cam.sure=false;Cam.arm();clearTimeout(Cam.timer);Cam.timer=null;const L=[],w=Cam.w,n=w.note;w.note=function(k){L.push(k);return n.apply(this,arguments)};let t=Date.now()-9000;
      const s=(d,k)=>{for(let i=0;i<k;i++)w.feed(ra(d),null,t+=77)};s(kr,6);const da=!!w.empty;w.empty=w.refI=base.slice();w.softE=w.softR=true;s(kr,60);return{da,st:Cam.st,L:L.filter(k=>/unklar|pfeil/.test(k)),blind:Cam.blindN}};
    window.__neu=async()=>{try{closeModal()}catch{}startGame('x01',{start:501,out:2,legs:1},[{kind:'g',name:'Maxi'},{kind:'g',name:'Tom'}]);await nap(400);const r=__kamera();CamLog.hand=()=>{};return r}});
  const E=f=>p.evaluate(f),T20='{n:20,m:3,x:0,y:103,conf:.95}';
  let r=await E(()=>__neu());ok(r.da&&r.st==='ready','Kamera hat die leere Scheibe gemerkt '+JSON.stringify(r));ok(!r.L.length&&!r.blind,'leere Scheibe: keine Meldung '+JSON.stringify([r.L,r.blind]));
  await p.evaluate(`camDart(${T20},true)`);await p.waitForTimeout(200);await E(()=>Cam.gezogen({n:1,hand:0}));await p.waitForTimeout(700);
  let g=await E(()=>[cur().name,G.turn.map(lab).join(' '),G.log.length]);ok(g.join('|')==='Maxi|T20|0','ein einzelner Pfeil fällt ohne Hand heraus: Die Aufnahme geht nicht still zu Ende '+JSON.stringify(g));
  await E(()=>__neu());
  g=await p.evaluate(`(async()=>{Cam.stream=Cam.stream||{getTracks(){return[]},getVideoTracks(){return[]}};const t=Date.now();throwDart(${T20},'tap');await __nap(50);const d=Cam.dupe(${T20},{p:t-3000,on:t-200,of:[],r:null,vor:0});return[d,G.turn.length]})()`);
  ok(g[0]===true&&g[1]===1,'von Hand eingetragen, dann liest ihn auch die Kamera: zählt einmal '+JSON.stringify(g));
  ok(!errs.length,'keine Fehler in der Konsole '+errs.slice(0,3).join(' | '));await b.close();console.log(fails?fails+' Fehler':'alles ok');process.exit(fails?1:0)})();
