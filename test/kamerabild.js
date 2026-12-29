// Kamerabild im Spiel, hochkant: Die Seite bleibt genau bildschirmhoch, die Scheibe behält ihre Größe, das Bild verdeckt weder Zahlenring noch Knöpfe.
// Ob die Erkennung dabei weiterläuft, prüft test/camgame.js. Aufruf: node test/kamerabild.js http://localhost:8099/ [Ordner für Bilder]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];if(O)require('fs').mkdirSync(O,{recursive:true});let f=0,g=0;
(async()=>{const b=await pw.chromium.launch();
for(const[w,h]of[[390,844],[320,568],[768,1024],[820,1180]]){const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'});await c.route(/supabase\.co/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('180.settings','{"voice":false,"sfx":false,"mini":true,"cheer":false,"intro":false}');localStorage.setItem('180.tips','{"home":1,"game":1,"play":1,"pad":1}')});
  const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>{f++;console.log('  FEHLER Seite',e.message)});await p.goto(U);await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForFunction(()=>view==='home');
  for(const[m,n,W,H,pad]of[['x01',2,960,720],['x01',2,1280,720],['x01',2,720,960],['x01',4,960,720],['x01',8,960,720],['x01',2,960,720,1],['cricket',2,960,720],['cricket',3,1280,720]]){
    const mess=an=>p.evaluate(async an=>{Cam.on=an;updPlay();if(an)drawMini();updPlay();await new Promise(r=>setTimeout(r,250));const R=e=>e.getBoundingClientRect(),U=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1,k=R($('camMini')),d=R($('board')),zu=[];
      if(an){for(const e of document.querySelectorAll('#play button,#scores .sc,#turn,#hint'))if(e.id!=='camMini'&&!e.contains($('camMini'))&&e.checkVisibility()&&U(k,R(e)))zu.push(e.id||e.dataset.act||e.className);
        if(d.width){const x=d.left+d.width/2,y=d.top+d.height/2,q=Math.hypot(Math.max(k.left-x,0,x-k.right),Math.max(k.top-y,0,y-k.bottom));if(q<d.width/2*225/226)zu.push('Zahlenring')}
        // Schmal mit Zahlenfeld fehlt der Knopf mit Absicht (css/kamzeichen.css), das Auge führt zur Kamera
        if((k.width<44||k.height<44)&&!(innerWidth<375&&SET.pad&&!k.width&&$('kamKl')?.checkVisibility()))zu.push('zu klein zum Tippen');const c=$('mini');if(Math.abs(c.height/c.width-work.height/work.width)>.01)zu.push('Bild abgeschnitten')}
      return{seite:document.documentElement.scrollHeight-innerHeight,kopf:Math.round(R(document.querySelector('.pbar')).height),d:Math.round(d.width),k:[k.width,k.height].map(Math.round),knopf:$('camMini').parentNode.classList.contains('pbar'),zu}},an);
    await p.evaluate(([m,n,W,H,pad])=>{Cam.on=false;Cam.st='ready';work.width=W;work.height=H;const x=work.getContext('2d');x.fillStyle='#8a7a5c';x.fillRect(0,0,W,H);x.fillStyle='#151515';x.beginPath();x.arc(W/2,H/2,Math.min(W,H)*.42,0,7);x.fill();x.fillStyle='#e6d5ac';x.beginPath();x.arc(W/2,H/2,Math.min(W,H)*.3,0,7);x.fill();SET.pad=!!pad;startGame(m,m==='x01'?{start:501,out:2,legs:3}:{rounds:15},['Lena','Tom','Kim','Jo','Mia','Ben','Ida','Max'].slice(0,n).map(name=>({kind:'g',name})));updPlay()},[m,n,W,H,pad]);
    const a=await mess(false),k=await mess(true),gut=k.seite<=Math.max(0,a.seite)&&k.d>=a.d&&k.kopf<=a.kopf+1&&!k.zu.length;g++;if(!gut)f++;
    console.log((gut?'  ok   ':'  FEHLER ')+`${w}x${h} ${m} ${n} ${pad?'Zahlen ':''}Kamera ${W}x${H}: Scheibe ${a.d} -> ${k.d}, Kopf ${a.kopf} -> ${k.kopf}, Seite ${a.seite} -> ${k.seite} über, ${k.knopf?'Knopf':'Bild'} ${k.k.join('x')} ${k.zu.join(', ')}`);
    if(O)await p.screenshot({path:`${O}/${w}-${m}${n}-${W}${pad?'z':''}.png`})}
  await p.click('#camMini');if(!await p.evaluate(()=>!!document.getElementById('miniG'))){f++;console.log('  FEHLER Antippen öffnet das große Bild nicht')}if(O)await p.screenshot({path:`${O}/${w}-gross.png`});await p.click('.cam-g');if(await p.evaluate(()=>!$('modal').hidden)){f++;console.log('  FEHLER Antippen schließt nicht')}
  await p.waitForTimeout(700);await p.click('#camMini');await p.evaluate(()=>{Cam.on=false;Cam.lost=true;Cam.wasOn=true;CamLicht.takt()});if(!await p.waitForFunction(()=>$('modal').hidden&&!!document.getElementById('camAlarm'),null,{timeout:8000}).then(()=>1,()=>0)){f++;console.log('  FEHLER Kamera fällt aus: Warnung nicht frei')}
  await c.close()}
console.log(g+' Stände, '+f+' Fehler');await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message);process.exit(1)});
