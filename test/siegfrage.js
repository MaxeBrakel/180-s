// Siegfrage: Ist der Siegpfeil unsicher erkannt, fragt die App, bevor etwas zählt (letztes Leg und online jedes Leg).
// Ziehen ohne Antwort zählt nicht, Neuladen bringt die Frage zurück, der Gegner feiert erst nach der Antwort, die Uhr trägt nichts ein.
// Aufruf: node test/siegfrage.js http://localhost:8099/ [Ordner für Bilder]
const{chromium}=require('playwright'),netz=require('./online-nachbildung.js')();const U=process.argv[2]||'http://localhost:8099/',BILD=process.argv[3];
let f=0,n=0;const eq=(a,b,t)=>{const g=JSON.stringify(a)===JSON.stringify(b);g?n++:f++;console.log((g?'  ok   ':'  FEHLER ')+t+(g?'':`: ist ${JSON.stringify(a)}, soll ${JSON.stringify(b)}`))};
(async()=>{const b=await chromium.launch(),errs=[];
  const seite=async(name,w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',reducedMotion:'reduce'});await netz.anschliessen(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());
    await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:true,nah:false}));
      // Mitschreiben, was gesagt, gefragt und gefeiert wird
      window.__h=[];addEventListener('DOMContentLoaded',()=>{const s=say,x=sfx,c=window.cheer;say=function(t){__h.push('say '+t);return s.apply(this,arguments)};sfx=function(k){if(k==='frage')__h.push('ton');return x.apply(this,arguments)};if(c)window.cheer=function(a,t){__h.push('jubel');return c.apply(this,arguments)}})});
    await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online);return p};
  const cam=(p,n,m,conf=.9)=>p.evaluate(([n,m,conf])=>{const[x,y]=m?aimPoint({n,m}):[0,200];throwDart({n,m,x,y,conf},'cam')},[n,m,conf]);
  const frage=p=>p.evaluate(()=>{const e=$('siegFrage');return e?[e.querySelector('strong').textContent,e.querySelector('p').textContent]:null});
  const hat=(p,t)=>p.evaluate(t=>__h.filter(x=>x.startsWith(t)).length,t),leer=p=>p.evaluate(()=>{__h.length=0});
  const feier=async p=>[await hat(p,'say Game shot'),await hat(p,'jubel')];
  const stand=p=>p.evaluate(()=>({turn:G.turn.map(lab).join(' '),legs:G.ps.map(q=>q.legs),over:G.over}));
  const muenz=p=>p.evaluate(()=>me().coins),ziehen=p=>p.evaluate(()=>Cam.gezogen()),warte=(p,ms)=>p.waitForTimeout(ms);
  const klick=async(p,a)=>{await p.waitForSelector(`[data-act=${a}]`);await warte(p,450);await p.click(`[data-act=${a}]`)};
  const tafel=p=>p.evaluate(()=>+(document.querySelector('#scores .ps .lg b')?.textContent??-1));
  const bild=async(p,t)=>{if(BILD)await p.screenshot({path:`${BILD}/${t}.png`})};
  const p=await seite('Maxi',390,844);
  const los=(o,rem,legs=0)=>p.evaluate(([o,rem,legs])=>{startGame('x01',{start:501,out:2,legs:1,...o},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]);G.ps[0].rem=rem;G.ps[0].legs=legs;updPlay();saveG();window.PlayerCard?.close?.();__h.length=0},[o,rem,legs]);
  const F='D20?',M='Damit ist das Match gewonnen.',L='Damit ist das Leg gewonnen.';

  console.log('1) Letztes Leg, Siegpfeil unsicher');
  await los({legs:2},100,1);const m0=await muenz(p);await cam(p,20,3);await cam(p,20,2,.5);await warte(p,600);
  eq(await frage(p),[F,M],'die Frage steht da');eq(await feier(p),[0,0],'keine Ansage, kein Jubel');eq(await hat(p,'ton'),1,'ein Ton');eq(await tafel(p),1,'der Legstand bleibt');
  for(const[w,h,t]of[[320,568,'320'],[390,844,'390'],[844,390,'quer'],[1180,820,'ipad'],[820,1180,'ipadhoch']]){await p.setViewportSize({width:w,height:h});await bild(p,t);
    const m=await p.evaluate(()=>{const r=e=>e.getBoundingClientRect(),e=$('siegFrage'),k=[...e.querySelectorAll('button')].map(r),s=e.querySelector('strong');return{drin:[...e.querySelectorAll('strong,p,button')].every(x=>{const q=r(x);return q.left>=0&&q.top>=0&&q.right<=innerWidth+.5&&q.bottom<=innerHeight+.5}),text:s.scrollWidth<=e.clientWidth,hoch:k[0].height>=72&&Math.abs(k[0].height-k[1].height)<1,gross:parseFloat(getComputedStyle(s).fontSize)>=120}});
    eq(m,{drin:true,text:true,hoch:true,gross:true},`Maße bei ${w} x ${h}`)}
  await p.setViewportSize({width:390,height:844});
  await ziehen(p);await warte(p,400);eq([await stand(p),await frage(p),await muenz(p)],[{turn:'T20 D20',legs:[1,0],over:null},[F,M],m0],'ziehen ohne Antwort: nichts zählt, die Frage bleibt');
  await p.reload();await p.waitForFunction(()=>typeof G!=='undefined'&&window.SiegFrage);if(await p.locator('[data-act=resume]').count())await p.click('[data-act=resume]');await p.waitForFunction(()=>view==='game');await warte(p,300);
  eq([await frage(p),await hat(p,'ton'),await muenz(p)],[[F,M],0,m0],'neu geladen: Frage wieder da, ohne Ton, nichts gebucht');
  await klick(p,'sfJa');eq(await frage(p),null,'Ja: die Frage ist weg');await p.waitForFunction(()=>G.over!==null,null,{timeout:20000}).catch(()=>{});
  eq([(await stand(p)).over,await feier(p),await muenz(p)>m0],[0,[1,1],true],'schon gezogen: Ansage und Jubel einmal, dann ist das Match gebucht');

  console.log('2) Ja, bevor gezogen wird');await los({},40);await cam(p,20,2,.5);await klick(p,'sfJa');await warte(p,2500);
  eq([(await stand(p)).over,await feier(p)],[null,[1,1]],'Ansage kommt, gebucht wird erst beim Ziehen');await warte(p,3000);await ziehen(p);eq((await stand(p)).over,0,'Ziehen bucht den Sieg');

  console.log('3) Nein, ändern');await los({},40);await cam(p,20,2,.5);await klick(p,'sfNein');eq([await frage(p),await p.locator('#fixSheet').count()],[null,1],'die Korrektur ist offen, die Frage weg');
  await p.evaluate(()=>{ACT.sel({dataset:{i:0}})});eq(await frage(p),[F,M],'Korrektur abgebrochen: die Frage kommt wieder');
  await klick(p,'sfNein');await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(p,300);eq([await stand(p),await frage(p),await feier(p)],[{turn:'20',legs:[0,0],over:null},null,[0,0]],'einfache 20 eingetragen: kein Sieg, keine Ansage');
  await cam(p,10,2);eq((await feier(p))[0],1,'mit dem nächsten sicheren Pfeil gewonnen: Ansage wie immer');eq(await frage(p),null,'sicherer Siegpfeil: keine Frage');
  await los({},40);await cam(p,20,2,.5);await klick(p,'sfNein');await p.click('#fixSheet [data-act=okDart]');await warte(p,300);eq([await frage(p),(await feier(p))[0],(await stand(p)).over],[null,1,null],'in der Korrektur doch bestätigt: Ansage kommt, gebucht ist nichts');

  console.log('4) Gezogen, dann Nein');await los({},40);await cam(p,20,2,.5);await ziehen(p);await klick(p,'sfNein');await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(p,2500);
  eq([await stand(p),await p.evaluate(()=>G.cur)],[{turn:'20',legs:[0,0],over:null},0],'nicht fertig: wartet auf die übrigen Pfeile');
  await los({},100);await cam(p,20,1);await cam(p,20,2);await cam(p,20,2,.5);await ziehen(p);await klick(p,'sfNein');await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await p.waitForFunction(()=>G.cur===1,null,{timeout:6000}).catch(()=>{});
  eq(await p.evaluate(()=>[G.cur,G.ps[0].rem]),[1,20],'alle drei Pfeile da: es geht von selbst weiter');

  console.log('5) Weiter von Hand, Rückgängig, andere Fälle');await los({},40);await cam(p,20,2,.5);await warte(p,900);await p.evaluate(()=>ACT.next());eq((await stand(p)).over,0,'Weiter gilt als Ja');
  await los({},40);await cam(p,20,2,.5);await p.keyboard.press('Enter');eq([await frage(p),(await stand(p)).over],[[F,M],null],'Enter in den ersten 0,4 Sekunden zählt nicht');await warte(p,500);await p.keyboard.press('Enter');await warte(p,200);eq((await stand(p)).over,0,'danach gilt Enter als Ja');
  await los({},40);await cam(p,20,2,.5);await p.keyboard.press('Space');await p.focus('[data-act=sfJa]');await p.keyboard.press('Space');eq(await frage(p),[F,M],'Leertaste in den ersten 0,4 Sekunden zählt nicht');await warte(p,500);await p.keyboard.press('Space');eq(await frage(p),null,'danach gilt sie auf dem Knopf als Ja');
  await p.evaluate(()=>{SET.pad=true});await los({},40);await cam(p,20,2,.5);await p.keyboard.press('1');await p.keyboard.press('Enter');eq([await frage(p),await stand(p)],[[F,M],{turn:'D20',legs:[0,0],over:null}],'mit Zahlenfeld: Zahl und Enter gehen nicht an der Frage vorbei');await warte(p,500);await p.keyboard.press('Enter');await warte(p,200);eq((await stand(p)).over,0,'mit Zahlenfeld: danach gilt Enter als Ja');await p.evaluate(()=>{SET.pad=false});
  await los({},40);await cam(p,20,2,.5);await ziehen(p);await p.evaluate(()=>ACT.undo());eq([await stand(p),await frage(p)],[{turn:'',legs:[0,0],over:null},null],'Rückgängig nimmt den Pfeil weg');
  await cam(p,20,2,.5);await klick(p,'sfJa');await warte(p,2500);eq((await stand(p)).over,null,'neuer Pfeil: das alte Ziehen gilt nicht mehr');
  await los({legs:2},40);await cam(p,20,2,.5);await warte(p,300);eq(await frage(p),null,'erstes von zwei Legs auf einem Gerät: keine Frage, Rückgängig bleibt möglich');
  await los({},100);await cam(p,20,3,.5);await cam(p,20,2);await warte(p,300);eq(await frage(p),['T20?',M],'früherer Pfeil unsicher: gefragt wird nach diesem');
  await los({},40);await cam(p,20,2,.5);await p.evaluate(()=>ACT.sfJa());eq(await frage(p),[F,M],'ein Tipp in den ersten 0,4 Sekunden zählt nicht');

  console.log('6) Online');const a=await seite('Lena',390,844),c=await seite('Ben',1180,820);
  await a.evaluate(()=>go('online'));await a.click('[data-act=onCreate]');await a.waitForFunction(()=>Online.state().conn==='on');const code=await a.evaluate(()=>Online.state().code);await c.goto(U+'?join='+code);await a.waitForFunction(()=>Online.state().room.order.length===2,null,{timeout:15000});
  for(const[k,v]of[['start','301'],['first','list'],['clock','30'],['legs','2']])await a.click(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`);
  await a.click('[data-act=onStart]');for(const q of[a,c])await q.waitForFunction(()=>view==='game'&&G?.online);
  const setz=async r=>{for(const q of[a,c])await q.evaluate(r=>{G.ps[0].rem=r;updPlay();__h.length=0},r)};
  await setz(40);await cam(a,20,2,.5);await warte(c,900);
  eq(await frage(a),[F,L],'Werfer: Frage nach dem Leg');eq([await c.evaluate(()=>$('hint').textContent),await frage(c),await feier(c),await tafel(c)],['Lena prüft den letzten Pfeil',null,[0,0],0],'Gegner: Hinweis statt Jubel, Legstand bleibt');await bild(c,'gegner');
  await a.evaluate(()=>Cam.gezogen());await warte(a,400);eq((await stand(a)).legs,[0,0],'Ziehen ohne Antwort schickt nichts ab');
  // Die Uhr läuft ab, während die Frage offen ist: Zeit im Browser vorstellen
  for(const q of[a,c])await q.evaluate(()=>{const d=Date.now.bind(Date);let v=0;Date.now=()=>d()+v;window.__vor=ms=>{v+=ms}});
  const vor=async ms=>{for(let i=0;i<ms/4000;i++){await Promise.all([a,c].map(q=>q.evaluate(()=>__vor(4000))));await warte(a,1100)}};
  await vor(32000);eq([(await stand(a)).legs,await frage(a),await a.evaluate(()=>document.querySelector('.on-clock')?.textContent),await c.locator('[data-act=onSkip]').count()],[[0,0],[F,L],'0:00',0],'Uhr bei null: nichts eingetragen, Anzeige steht auf 0:00, noch kein Überspringen');
  await vor(16000);eq(await c.locator('[data-act=onSkip]').count(),1,'nach 45 Sekunden darf der Gegner überspringen');
  await klick(a,'sfJa');await c.waitForFunction(()=>G.ps[0].legs===1,null,{timeout:20000}).catch(()=>{});eq([(await stand(a)).legs,(await stand(c)).legs,(await feier(c))[0]],[[1,0],[1,0],1],'Ja: Ansage beim Gegner einmal, das Leg ist auf beiden Geräten gebucht');
  await c.evaluate(()=>Online.state().mine)||await warte(c,500);await cam(c,1,1);await cam(c,1,1);await cam(c,1,1);await warte(c,900);await c.click('#bNext');await a.waitForFunction(()=>Online.state().mine,null,{timeout:10000}).catch(()=>{});
  await setz(40);await cam(a,20,2,.5);await klick(a,'sfNein');await a.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(c,700);
  eq([await c.evaluate(()=>[G.turn.map(lab).join(' '),$('hint').textContent.includes('prüft')]),await feier(c)],[['20',false],[0,0]],'Nein und geändert: der Gegner sieht das neue Feld, kein Jubel');
  await cam(a,10,2,.5);await warte(c,500);await vor(48000);await c.waitForSelector('[data-act=onSkip]',{timeout:4000}).catch(()=>{});await c.click('[data-act=onSkip]').catch(()=>{});await warte(a,1200);
  eq([await frage(a),(await stand(a)).legs,(await stand(c)).legs,await c.evaluate(()=>Online.state().mine)],[null,[1,0],[1,0],true],'übersprungen: die Aufnahme zählt nicht, der Gegner ist dran');
  // Nach jeder Antwort erst die Nachricht ankommen lassen, dann die Uhren vorstellen, sonst laufen sie nur im Test auseinander.
  // Die Frage frisst die Wurfuhr auf: Danach darf der Gegner einen bestätigten Sieg nicht überspringen. Erst wirft der Gast, dann der Gastgeber
  const passt=()=>Promise.all([a,c].map(q=>q.evaluate(()=>[G.over,!!window.Bericht?.passt(G)])));
  for(const wer of['Gast','Gastgeber']){for(const q of[a,c])await q.waitForFunction(()=>G.turn.length===0&&!document.getElementById('cheer'),null,{timeout:15000}).catch(()=>{});
    const w=await a.evaluate(()=>Online.state().mine)?a:c,g=w===a?c:a,i=await w.evaluate(()=>G.cur),uhr=q=>q.evaluate(()=>{const[m,s]=document.querySelector('.on-clock').textContent.split(':');return m*60+ +s}),kein=()=>g.locator('[data-act=onSkip]').count();
    eq(w===(wer==='Gast'?c:a),true,wer+' ist dran');for(const q of[a,c])await q.evaluate(i=>{G.ps[i].rem=40;updPlay()},i);await vor(20000);await cam(w,20,2,.5);await warte(g,500);await vor(24000);
    await klick(w,'sfNein');await w.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(g,700);await vor(8000);eq(await kein(),0,`${wer}: nach „Nein, ändern“ kein Überspringen`);
    // Nach dem Ja nur 4 Sekunden vorstellen: Auf einem langsamen Rechner wäre die Frist von 15 Sekunden sonst um, das Match vorbei und die Uhr weg
    await cam(w,10,2,.5);await warte(g,500);await vor(32000);if(wer==='Gastgeber')eq(await passt(),[[null,false],[null,false]],'Letztes Leg, Frage offen: auf beiden Geräten kein Bild zum Teilen');await klick(w,'sfJa');await warte(g,700);await vor(4000);const u=await Promise.all([uhr(w),uhr(g)]);eq([await kein(),Math.abs(u[0]-u[1])<=2||u],[0,true],`${wer}: nach dem Ja kein Überspringen, beide Uhren gleich`);
    const l=(await stand(w)).legs[i];await ziehen(w);await warte(g,900);eq([(await stand(w)).legs[i],(await stand(g)).legs[i]],[l+1,l+1],`${wer}: das Leg ist auf beiden Geräten gebucht`);
    if(wer==='Gastgeber'){for(const q of[a,c])await q.waitForSelector('.be-knopf:not([disabled])',{timeout:40000}).catch(()=>{});
      eq([await passt(),await a.locator('.be-knopf:not([disabled])').count(),await c.locator('.be-knopf:not([disabled])').count()],[[[0,true],[0,true]],1,1],'nach dem Ja: beide können das Bild teilen')}
    if(wer==='Gast'){await warte(c,1500);if(await c.evaluate(()=>Online.state().mine)){for(let k=0;k<3;k++)await cam(c,1,1);await warte(c,900);await c.click('#bNext');await warte(c,900)}}}
  eq(errs,[],'keine Seitenfehler');console.log(`${n} ok, ${f} Fehler`);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,600));process.exit(1)});
