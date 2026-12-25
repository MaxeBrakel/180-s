// Im Spiel sind Rückgängig, Daneben und Weiter auf Tablet und PC ohne Scrollen ganz zu sehen: 501 und Cricket, zwei bis acht Spieler, viele Fenstergrößen.
// Anlass: Cricket zu viert bei 1440x900, dort lag Weiter unter dem Rand. Aufruf: node test/knoepfe.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/';
const G=[[1024,700],[1366,650],[1536,730],[1133,744],[1024,768],[1440,789],[1280,800],[1180,820],[1194,834],[1440,860],[1440,899],[1366,900],[1440,900],[1440,940],[1440,980],[1366,1024],[1680,1050],[1920,1080],[2560,1300],[744,1133],[820,1180],[1024,1366]];
(async()=>{let n=0,f=0;const b=await chromium.launch(),c=await b.newContext({serviceWorkers:'block'});await c.route(/supabase\.co/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>{f++;console.log('  FEHLER Seite:',e.message)});
  await p.addInitScript(()=>{localStorage.setItem('180.settings','{"voice":false,"sfx":false,"mini":false,"cheer":false,"intro":false}');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,pad:1}))});
  await p.goto(U);await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForFunction(()=>view==='home');
  for(const mode of['cricket','x01'])for(let N=2;N<9;N++){await p.evaluate(([mode,N])=>startGame(mode,mode==='x01'?{start:501,out:2,legs:3}:{rounds:20},['Lena','Tom','Maximilian','Kim','Uli','Ben','Anna','Jo'].slice(0,N).map(name=>({kind:'g',name}))),[mode,N]);
    for(const[w,h]of G){await p.setViewportSize({width:w,height:h});
      // Kurz warten, bis die Seite für diese Größe fertig gerechnet ist
      // Ausgeblendet zählt als Fehler: Der Knopf muss eine Fläche haben und auf allen vier Seiten im Fenster liegen
      const zu=()=>p.evaluate(()=>['bUndo','bMiss','bNext'].map(i=>{const e=$(i),r=e?.getBoundingClientRect();if(!r||r.width<1||r.height<1||!e.checkVisibility({visibilityProperty:true}))return i+' ist nicht zu sehen';
        const raus=Math.round(Math.max(r.bottom-innerHeight,-r.top,r.right-innerWidth,-r.left));return raus>0?`${i} liegt ${raus} px neben dem Fenster`:''}).filter(Boolean).join(', '));
      let u='?';for(const t=Date.now();Date.now()-t<1500&&u;){await p.waitForTimeout(90);u=await zu()}
      n++;if(u){f++;console.log(`  FEHLER ${mode} zu ${N}, ${w}x${h}: ${u}`)}}}
  console.log(`${n} Stände geprüft, ${f} Fehler`);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message);process.exit(1)});
