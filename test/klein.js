// Prüfstand kleine Handys: Kamera-Leiste verdeckt keinen Ziehpunkt, Cricket bis vier Spieler passt samt Scheibe
// auf den Schirm, Zahlenfeld ohne Scrollen bis OK, kein seitlicher Überlauf, Tippflächen mindestens 40 px,
// abgeschnittene Texte, Ränder mit Aussparung im Querformat.
// Aufruf: python3 -m http.server 8112 &  dann  node test/klein.js [http://localhost:8112/] [Ordner für Screenshots]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8112/',SHOTS=process.argv[3]||null;
let fails=0,passes=0;
const ok=(c,msg,x)=>{if(c)passes++;else{fails++;console.log('  FEHLER:',msg,x!==undefined?JSON.stringify(x):'')}};
const SIZES=[[320,568],[360,640],[375,553],[375,667],[390,844],[740,360]];
const NAMES=['Bernhard','Christopher','Dominik'];

// Künstliche Kamera: gemalte Scheibe von vorn, Bildformat folgt der Lage des Handys wie bei echten Geräten
const CAM=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');
  const draw=()=>{const p=innerHeight>innerWidth,w=p?1080:1440,h=p?1440:1080;if(c.width!==w){c.width=w;c.height=h}
    x.fillStyle='#96897a';x.fillRect(0,0,w,h);x.save();x.translate(w/2,h/2);const s=Math.min(w,h)*.47/225;x.scale(s,s);
    x.fillStyle='#161412';x.beginPath();x.arc(0,0,225,0,7);x.fill();x.strokeStyle='#bebeb9';
    for(let i=0;i<20;i++){const a=(i*18-99)*Math.PI/180;for(const[r,ring]of[[170,1],[162,0],[107,1],[99,0]]){
      x.fillStyle=ring?(i%2?'#1e8246':'#c82823'):(i%2?'#ebdcb4':'#191714');x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a,a+Math.PI/10);x.fill();x.stroke()}}
    for(const[r,f]of[[15.9,'#1e8246'],[6.35,'#c82823']]){x.fillStyle=f;x.beginPath();x.arc(0,0,r,0,7);x.fill()}x.restore()};
  draw();setInterval(draw,100);
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>c.captureStream(15),enumerateDevices:async()=>[],addEventListener(){}}})};

// Läuft im Browser: Überlauf, zu kleine Knöpfe, aus dem Knopf laufender Text
const LAYOUT=()=>{const r=[],W=innerWidth,m=document.getElementById('modal'),root=m.hidden?document:m;
  if(document.documentElement.scrollWidth>W)r.push('Seite breiter als der Schirm: '+document.documentElement.scrollWidth);
  for(const e of root.querySelectorAll('button,a[href],input,select')){if(!e.checkVisibility())continue;const b=e.getBoundingClientRect();if(!b.width)continue;
    const n=(e.id||e.dataset.act||e.className)+' '+(e.textContent||'').trim().slice(0,20);
    // Die neun Schnelltasten im Zahlenfeld stehen nebeneinander: 44 px hoch, je nach Handy schmaler als 40
    if((b.height<39.5||b.width<39.5)&&!e.closest('.quick'))r.push(`Tippfläche ${Math.round(b.width)}x${Math.round(b.height)}: ${n}`);
    if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1)r.push('Text läuft aus dem Knopf: '+n)}
  return r};

(async()=>{
  const br=await pw.chromium.launch();
  for(const[w,h]of SIZES){const f0=fails,K=w+'x'+h,quer=w>h;
    const ctx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|supabase\.co/,r=>r.abort());
    const pg=await ctx.newPage();pg.setDefaultTimeout(60000);const errs=[];pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(CAM);
    await pg.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
      if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:false,cheer:false,intro:false}))});
    const E=(f,a)=>pg.evaluate(f,a),shot=async n=>{if(SHOTS)await pg.screenshot({path:`${SHOTS}/${K}_${n}.png`})};
    const layout=async n=>{const r=await E(LAYOUT);ok(!r.length,`${K} ${n}: Layout`,r)};
    try{
      await pg.goto(URL,{waitUntil:'domcontentloaded'});await pg.waitForSelector('#eName');await layout('Erstanlage');
      await pg.fill('#eName','Maximiliane');await pg.click('[data-act=esave]');await pg.waitForFunction(()=>typeof me==='function'&&me());await E(()=>closeModal());
      for(const v of['home','play','train','shop','profile','online']){await E(v=>go(v),v);await layout(v)}
      for(const[n,f]of[['Einstellungen zu',()=>settingsModal()],['Einstellungen',()=>{settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)}],['Gegner',()=>botModal()],['Figur',()=>ACT.edit()]]){await E(f);await layout('Dialog '+n);await E(()=>closeModal())}

      // Alles Wichtige im Spiel gleichzeitig zu sehen: jedes Element ganz im Schirm und über den Knöpfen
      const start=(mode,o,n)=>E(([mode,o,names])=>{const p=me();G=null;startGame(mode,o,[{kind:'p',pid:p.id,name:p.name},...names.map(name=>({kind:'g',name}))]);scrollTo(0,0)},[mode,o,NAMES.slice(0,n-1)]);
      const sicht=sel=>E(([sel,quer])=>{const ctl=document.querySelector('#play .ctl').getBoundingClientRect(),r=[];
        for(const s of sel){const e=document.querySelector(s);if(!e){r.push(s+' fehlt');continue}const b=e.getBoundingClientRect();
          const bottom=quer&&/^#(board|pad)/.test(s)?innerHeight:getComputedStyle(document.querySelector('#play .ctl')).position==='sticky'?ctl.top:innerHeight;
          if(!b.width||b.top<-1||b.bottom>bottom+1)r.push(`${s} ${Math.round(b.top)} bis ${Math.round(b.bottom)}, Platz bis ${Math.round(bottom)}`)}return r},[sel,quer]);
      for(const n of[2,3,4]){await start('cricket',{rounds:20},n);
        await E(n=>{for(let i=0;i<n;i++){throwDart({n:20,m:3},'pad');throwDart({n:19,m:3},'pad');throwDart({n:18,m:1},'pad');next()}throwDart({n:18,m:3},'pad')},n);
        await shot('cricket'+n);await layout('Cricket '+n);
        const r=await sicht(['#extra .crk','#hint','#turn','#board']);ok(!r.length,`${K} Cricket ${n} Spieler: alles sichtbar`,r);
        const d=await E(()=>{const b=document.getElementById('board').getBoundingClientRect(),P=[...document.querySelectorAll('#extra .crk>.p:not(.h)')];
          return{board:Math.round(b.width),punkte:P.map(e=>e.checkVisibility()?e.textContent:null),soll:G.ps.map((p,i)=>String(MODES.cricket.tile(G,p,i,judge()).big))}});
        ok(d.board>=180,`${K} Cricket ${n} Spieler: Scheibe groß genug`,d.board);
        ok(JSON.stringify(d.punkte)===JSON.stringify(d.soll),`${K} Cricket ${n} Spieler: Punkte aller Spieler in der Tabelle`,d)}
      for(const n of[1,2]){await start('x01',{start:501,out:2,legs:3},n);await E(()=>{throwDart({n:20,m:3},'pad')});
        const r=await sicht(['#scores','#hint','#turn','#board']);ok(!r.length,`${K} X01 ${n} Spieler: alles sichtbar`,r);await layout('X01 '+n)}
      ok(await E(()=>{const s=document.querySelector('#turn .sum'),a=s.getBoundingClientRect(),b=s.querySelector('.num').getBoundingClientRect(),c=s.querySelector('small').getBoundingClientRect();return b.top>=a.top-.5&&c.bottom<=a.bottom+.5}),K+' Summe nicht angeschnitten');
      await start('x01',{start:501,out:2,legs:3},2);await E(()=>{SET.pad=true;updPlay()});
      const z=await sicht(['#pad .pdisp','#pad [data-act=padok]']);ok(!z.length,K+' Zahlenfeld: OK ohne Scrollen',z);await layout('Zahlenfeld');
      await shot('zahlenfeld');await E(()=>{SET.pad=false;G=null});

      // Kamera: jeder der vier Punkte ist frei, und Ziehen verschiebt genau ihn
      await E(()=>{camFrom='home';go('camera')});await layout('Kamera aus');await E(()=>ACT.camOn());
      await pg.waitForFunction(()=>/Scheibe .*erkannt/.test($('camMsg').textContent),null,{timeout:30000});await pg.waitForTimeout(200);
      await shot('kamera');await layout('Kamera an');
      const pts=()=>E(()=>{const r=$('camView').getBoundingClientRect();return{p:Cam.pts.map(([a,b])=>{const x=r.left+a/work.width*r.width,y=r.top+b/work.height*r.height,e=document.elementFromPoint(x,y);return{x,y,frei:!!e&&e.id==='camView'}})}});
      const vor=await pts();ok(vor.p.every(p=>p.frei),K+' Kamera: alle vier Ziehpunkte frei',vor.p);
      // Auch der längste Hinweis darf die Leiste nicht über einen Punkt schieben
      await E(()=>drawCam('Scheibe erkannt, aber sie ist klein im Bild. Geh mit dem Handy näher ran oder zoome, bis die Scheibe das Bild fast ausfüllt. Dann erkennt die Kamera die Pfeilspitzen deutlich genauer.'));
      ok((await pts()).p.every(p=>p.frei),K+' Kamera: Ziehpunkte frei bei langem Hinweis');
      for(let i=0;i<4;i++){const a=(await pts()).p[i],b0=await E(()=>Cam.pts.map(p=>p.slice()));
        await pg.mouse.move(a.x,a.y);await pg.mouse.down();await pg.mouse.move(a.x+6,a.y-5,{steps:3});await pg.mouse.up();
        const b1=await E(()=>Cam.pts);ok(b1.every((p,k)=>(Math.hypot(p[0]-b0[k][0],p[1]-b0[k][1])>2)===(k===i)),`${K} Kamera: Punkt ${i+1} lässt sich ziehen`,[b0,b1])}
      ok(await E(()=>{const b=document.querySelector('[data-act=camOk]').getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight}),K+' Kamera: Übernehmen ohne Scrollen erreichbar');
      // Am Kreis zieht der Finger den Punkt und scrollt nicht. Daneben scrollt er die Seite, das Netz bleibt liegen
      ok(await E(()=>{const c=$('camView'),r=c.getBoundingClientRect(),k=r.width/work.width,tipp=(x,y)=>{const e=new TouchEvent('touchstart',{cancelable:true,bubbles:true,touches:[new Touch({identifier:1,target:c,clientX:x,clientY:y})]});c.dispatchEvent(e);return e.defaultPrevented};
        return Cam.pts.every(([x,y])=>tipp(r.left+x*k,r.top+y*k))&&!tipp(r.left+4,r.top+4)&&getComputedStyle(c).touchAction==='pan-y'&&getComputedStyle(c).userSelect==='none'}),K+' Kamera: Ziehen am Kreis scrollt und markiert nicht, daneben schon');
      await E(()=>Cam.stop());

      // Aussparung im Querformat (falls der Browser sie nachstellen kann)
      if(quer)try{const cdp=await ctx.newCDPSession(pg);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,right:44}});
        await start('x01',{start:501,out:2,legs:1},2);const l=await E(()=>document.querySelector('#play .pbar').getBoundingClientRect().left);ok(l>=44,K+' Aussparung: Spielanzeige bleibt frei',l);
        await E(()=>go('home'));const t=await E(()=>document.querySelector('#logo svg').getBoundingClientRect().left);ok(t>=44,K+' Aussparung: Kopfzeile bleibt frei',t)}
        catch(e){console.log('  übersprungen: Aussparung ('+e.message.split('\n')[0]+')')}
    }catch(e){fails++;console.log('  AUSNAHME:',e.message)}
    ok(!errs.length,K+' keine Skriptfehler',errs);console.log((fails===f0?'ok   ':'FAIL ')+K);await ctx.close()}
  await br.close();console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);process.exit(fails?1:0)})();
