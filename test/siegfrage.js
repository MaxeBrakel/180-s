// Sofort feiern: Ist ein Pfeil der Siegaufnahme unsicher erkannt, läuft der Jubel trotzdem. Daneben steht „Stimmt nicht?“, erst oben im Jubel, dann unten statt „Daneben“.
// Gebucht wird erst, wenn der Knopf weg ist: drei Sekunden nach dem Jubel, wenn gezogen ist, oder mit „Weiter“. Bis dahin lässt sich alles zurücknehmen, online auf beiden Geräten.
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
  const N='Stimmt nicht?';
  // Wo steht der Knopf? oben im Jubel, unten statt „Daneben“, sonst null
  const knopf=p=>p.evaluate(()=>{const da=e=>e&&e.getClientRects().length&&!e.disabled&&e.textContent==='Stimmt nicht?';return da($('sgJ'))?'oben':da($('sgN'))?($('bMiss').getClientRects().length?'doppelt':'unten'):null});
  const hat=(p,t)=>p.evaluate(t=>__h.filter(x=>x.startsWith(t)).length,t);
  const feier=async p=>[await hat(p,'say Game shot'),await hat(p,'jubel')];
  const stand=p=>p.evaluate(()=>({turn:G.turn.map(lab).join(' '),legs:G.ps.map(q=>q.legs),over:G.over}));
  const ziehen=p=>p.evaluate(()=>Cam.gezogen()),warte=(p,ms)=>p.waitForTimeout(ms),bis=(p,f,ms=15000,a)=>p.waitForFunction(f,a,{timeout:ms,polling:50}).then(()=>true,()=>false);
  const jubelAn=p=>bis(p,()=>!!$('cheer'),4000),jubelAus=p=>bis(p,()=>!$('cheer')&&!$('sgJ')),vorbei=p=>bis(p,()=>G.over!==null);
  const nein=async p=>{await bis(p,()=>[...document.querySelectorAll('[data-act=sgNein]')].some(e=>e.getClientRects().length),5000);await warte(p,450);await p.evaluate(()=>{const e=[...document.querySelectorAll('[data-act=sgNein]')].find(e=>e.getClientRects().length);if(e)e.click()});await warte(p,80)};
  const tafel=p=>p.evaluate(()=>+(document.querySelector('#scores .ps .lg b')?.textContent??-1));
  // Alles, was ein Sieg verändert: Münzen, Punkte, Bestwerte, Verlauf, Turnier
  const konto=p=>p.evaluate(()=>{const m=me();return JSON.stringify([m.coins,m.xp,m.st,m.ach,m.hist,m.own,localStorage.getItem('180.abend'),typeof T==='undefined'?null:T])});
  const bild=async(p,t)=>{if(BILD)await p.screenshot({path:`${BILD}/${t}.png`})};
  const p=await seite('Maxi',390,844);
  const los=(o,rem,legs=0,bot)=>p.evaluate(([o,rem,legs,bot])=>{jubelAus();startGame('x01',{start:501,out:2,legs:1,...o},[{kind:'p',pid:me().id,name:'Maxi'},bot?{kind:'bot',bot:3,name:'Bot'}:{kind:'g',name:'Tom'}]);G.ps[0].rem=rem;G.ps[0].legs=legs;updPlay();saveG();window.PlayerCard?.close?.();__h.length=0},[o,rem,legs,bot]);

  console.log('1) Letztes Leg, Siegpfeil unsicher: sofort Jubel, Knopf oben');
  await los({legs:2},100,1);const k0=await konto(p);await cam(p,20,3);await cam(p,20,2,.5);await jubelAn(p);await warte(p,300);
  eq(await p.locator('#siegFrage').count(),0,'keine Frage mehr über dem Bild');eq([await feier(p),await knopf(p),await tafel(p)],[[1,1],'oben',2],'Ansage und Jubel sofort, Knopf oben, Legstand zählt mit');
  eq([(await stand(p)).over,await konto(p)===k0],[null,true],'gebucht ist noch nichts');
  // Ohne die Szene mit der goldenen Zahl: Auf einem langsamen Rechner käme die Schrift sonst erst ganz am Ende
  await p.evaluate(()=>{window.__z=window.ZAHLEN;window.ZAHLEN=null});const cdp=await p.context().newCDPSession(p),rand=async t=>cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:t,topMax:t,bottom:t?34:0,bottomMax:t?34:0}});
  await p.evaluate(()=>Promise.all([...document.fonts].map(f=>f.load().catch(()=>{}))));
  for(const[w,h,t,r=0]of[[320,568,'320'],[360,640,'360'],[393,852,'393'],[393,852,'393-insel',59],[844,390,'quer'],[1180,820,'ipad'],[820,1180,'ipadhoch']]){await p.setViewportSize({width:w,height:h});await rand(r);await los({legs:2},120,1);
    // Gemessen wird in der Seite, sobald Knopf und Schrift zusammen da sind, und zwar an der fertigen Schrift. Auf einem langsamen Rechner steht die Seite beim ersten Jubel
    // sekundenlang, während die Bühne entsteht. Eine feste Wartezeit von außen kam dann erst nach dem Jubel dran, und die Schrift war schon wieder weg
    await p.evaluate(r=>{const da=()=>({Knopf:$('sgJ'),Zahl:document.querySelector('#cheer .cap'),Name:document.querySelector('#cheer .cap small')}),t0=performance.now(),weg=[];let war='';
      window.__oben=new Promise(fertig=>{const o=new MutationObserver(()=>{const d=da(),l=Object.keys(d).filter(k=>!d[k]).join(' und ')||'nichts';if(l!==war){war=l;weg.push(Math.round(performance.now()-t0)+' ms: es fehlt '+l)}
        if(l!=='nichts')return;o.disconnect();clearTimeout(u);const b=d.Knopf.getBoundingClientRect(),c=d.Zahl;for(const a of c.getAnimations()){a.pause();a.currentTime=700}
        // Nur die Schrift zählt, nicht der leere Rand der Zeile
        const g=document.createRange();g.selectNodeContents(c.firstChild);const z=g.getBoundingClientRect(),fs=parseFloat(getComputedStyle(c).fontSize),mi=(z.top+z.bottom)/2,f=d.Name.getBoundingClientRect(),trifft=(l,t,r,q)=>b.right>l&&b.left<r&&b.bottom>t&&b.top<q;
        const m={zahl:trifft(z.left,mi-fs*.42,z.right,mi+fs*.42),name:trifft(f.left,f.top,f.right,f.bottom),gross:b.height>=44&&b.width>=100,drin:b.left>=0&&b.top>=r&&b.right<=innerWidth&&b.bottom<=innerHeight,frei:document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2)?.id};
        for(const a of c.getAnimations())a.play();fertig(m)}),u=setTimeout(()=>{o.disconnect();fertig('nie alles zusammen da: '+(weg.join(', ')||'es kam gar kein Jubel'))},12000);o.observe(document.body,{childList:true,subtree:true})})},r);
    await cam(p,20,3);await cam(p,20,1);await cam(p,20,2,.5);const m=await p.evaluate(()=>__oben);if(BILD){await warte(p,700);await bild(p,t+'-oben')}
    eq(m,{zahl:false,name:false,gross:true,drin:true,frei:'sgJ'},`oben bei ${w} x ${h}${r?' mit Kamerainsel':''}: Knopf berührt weder Zahl noch Namen`);
    await jubelAus(p);await warte(p,150);await bild(p,t+'-unten');
    eq(await p.evaluate(()=>{const e=$('sgN'),b=e?.getBoundingClientRect(),w=$('bNext').getBoundingClientRect();return e&&{passt:e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1,hoch:Math.abs(b.height-w.height)<2&&b.height>=44,drin:b.left>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5,neben:b.right<=w.left+.5,weg:!$('bMiss').getClientRects().length}}),{passt:true,hoch:true,drin:true,neben:true,weg:true},`unten bei ${w} x ${h}: Knopf statt „Daneben“`)}
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{window.ZAHLEN=__z});

  console.log('2) Sicherer Pfeil: kein Knopf, alles wie immer');await los({},40);await cam(p,20,2);await jubelAn(p);await warte(p,300);eq([await feier(p),await knopf(p)],[[1,1],null],'Jubel, kein Knopf');await jubelAus(p);eq([await knopf(p),await p.evaluate(()=>$('bMiss').getClientRects().length>0)],[null,true],'auch danach nicht, „Daneben“ steht an seinem Platz');await ziehen(p);eq((await stand(p)).over,0,'Ziehen bucht sofort');

  console.log('3) Gezogen: gebucht wird drei Sekunden nach dem Jubel');await los({},40);const k1=await konto(p);await cam(p,20,2,.5);await jubelAn(p);await ziehen(p);await warte(p,300);
  eq([await stand(p),await konto(p)===k1,await knopf(p)],[{turn:'D20',legs:[0,0],over:null},true,'oben'],'im Jubel gezogen: noch nichts gebucht');
  // In der Seite gemessen: vom Ende des Jubels bis zum Buchen. Von außen kam die Uhr je nach Rechner bis zu gut einer halben Sekunde zu spät in Gang
  const frist=(p,steht)=>p.evaluate(steht=>{window.__fr=new Promise(r=>{let e=0;new MutationObserver((l,o)=>{if($('cheer')||$('nah'))return;o.disconnect();e=performance.now();const i=setInterval(()=>{if(G.over!==null){clearInterval(i);r(Math.round(performance.now()-e))}},10)}).observe(document.body,{childList:true});
    if(steht){const t=performance.now();while(performance.now()-t<steht);jubelAus()}})},steht);
  await frist(p,0);await jubelAus(p);eq(await knopf(p),'unten','nach dem Jubel steht der Knopf unten');await warte(p,1800);eq((await stand(p)).over,null,'zwei Sekunden später noch offen');await vorbei(p);const dt=await p.evaluate(()=>__fr);eq(dt>=2990&&dt<4600||dt,true,'volle drei Sekunden Zeit, dann gebucht: '+dt+' ms');
  eq([(await stand(p)).over,await feier(p),await knopf(p),await konto(p)!==k1],[0,[1,1],null,true],'Sieg gebucht, Jubel genau einmal, Knopf weg');
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await ziehen(p);await warte(p,300);await frist(p,900);await vorbei(p);const ds=await p.evaluate(()=>__fr);eq(ds>=2990&&ds<4600||ds,true,'die Seite hängt am Ende des Jubels: trotzdem volle drei Sekunden, '+ds+' ms');
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await jubelAus(p);await warte(p,4500);eq([(await stand(p)).over,await knopf(p)],[null,'unten'],'nicht gezogen: der Knopf bleibt, nichts wird gebucht');await ziehen(p);await warte(p,1500);eq((await stand(p)).over,null,'dann gezogen: noch drei Sekunden Zeit');await vorbei(p);eq((await stand(p)).over,0,'danach gebucht');

  console.log('4) „Stimmt nicht?“ nimmt alles zurück');
  for(const[w,vor]of[['im Jubel',0],['nach dem Jubel',1]]){await los({legs:2},100,1);const k=await konto(p);await cam(p,20,3);await cam(p,20,2,.5);await jubelAn(p);if(vor)await jubelAus(p);await nein(p);
    eq([await p.locator('#cheer').count(),await p.locator('#legBild').count(),await p.locator('#fixSheet').count(),await p.evaluate(()=>sel),await knopf(p),await tafel(p)],[0,0,1,1,null,1],w+': Jubel aus, Berichtigen offen, Legstand zurück');
    await warte(p,500);await p.keyboard.press('Enter');eq([await p.evaluate(()=>$('bNext').disabled),(await stand(p)).turn,await konto(p)===k],[true,'T20 D20',true],w+': „Weiter“ bucht nichts, solange die Auswahl offen ist');
    if(!vor)await bild(p,'berichtigen');eq(await p.evaluate(()=>[...document.querySelectorAll('#play button')].filter(e=>e.textContent.trim()==='Daneben'&&e.checkVisibility({visibilityProperty:true})).length),1,'„Daneben“ steht genau einmal da');
    await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(p,400);eq([await stand(p),await konto(p)===k,await tafel(p),await feier(p),await knopf(p)],[{turn:'T20 20',legs:[1,0],over:null},true,1,[1,1],null],w+': einfache 20 eingetragen, nichts bleibt vom Sieg');
    await cam(p,10,2);await warte(p,400);eq((await feier(p))[0],2,w+': mit dem nächsten Pfeil wirklich gewonnen, neue Ansage')}
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await nein(p);await p.evaluate(()=>ACT.sel({dataset:{i:0}}));await warte(p,200);eq([await knopf(p),await feier(p)],['unten',[1,1]],'Berichtigen abgebrochen: der Knopf ist wieder da, kein zweiter Jubel');
  await nein(p);await p.click('#fixSheet [data-act=okDart]');await warte(p,700);eq([await knopf(p),await feier(p),await p.evaluate(()=>G.turn[0].conf)],[null,[1,1],1],'doch bestätigt: Knopf weg, Pfeil geprüft, kein zweiter Jubel');await ziehen(p);eq((await stand(p)).over,0,'dann bucht das Ziehen sofort');
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await ziehen(p);await nein(p);await warte(p,4500);eq((await stand(p)).over,null,'gezogen und Berichtigen offen: es wird nicht gebucht');await p.click('#fixSheet [data-act=okDart]');await vorbei(p);eq((await stand(p)).over,0,'bestätigt: von selbst gebucht');
  await los({},40);await cam(p,20,2,.5);await ziehen(p);await nein(p);await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(p,2500);eq([await stand(p),await p.evaluate(()=>G.cur)],[{turn:'20',legs:[0,0],over:null},0],'gezogen, dann geändert: wartet auf die übrigen Pfeile');
  await los({},100);await cam(p,20,1);await cam(p,20,2);await cam(p,20,2,.5);await ziehen(p);await nein(p);await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await bis(p,()=>G.cur===1,6000);eq(await p.evaluate(()=>[G.cur,G.ps[0].rem]),[1,20],'alle drei Pfeile da: es geht von selbst weiter');

  // Berichtigen bleibt liegen: Das Spiel wartet höchstens 45 Sekunden und sagt so lange, was sonst zählt. Die Uhr läuft im Test schneller
  await p.evaluate(()=>{const d=Date.now.bind(Date);let v=0;Date.now=()=>d()+v;window.__vor=ms=>{v+=ms}});const satz=()=>p.evaluate(()=>$('fixSheet')?.querySelector('p').textContent||'');
  for(const legs of[1,2]){const t=legs===1?'Match':'Leg';await los({legs},40);await cam(p,20,2,.5);await jubelAn(p);await nein(p);await ziehen(p);await warte(p,1300);const x=await satz();eq(/^Ohne Antwort zählt D20 in 4[34] s\.$/.test(x)||x,true,t+': die Auswahl sagt, was gleich zählt');
    await p.evaluate(()=>__vor(38000));await warte(p,600);eq([(await stand(p)).legs,(await stand(p)).over,await p.evaluate(()=>sel)],[[0,0],null,0],t+': nach 40 Sekunden wartet es noch');for(let i=0;i<3;i++){await p.evaluate(()=>__vor(2000));await warte(p,350)}eq([await p.evaluate(()=>sel),(await stand(p)).legs,await knopf(p)],[null,[0,0],'unten'],t+': nach 45 Sekunden ist die Auswahl zu, „Stimmt nicht?“ ist noch da');
    eq(await bis(p,()=>G.ps[0].legs===1,6000),true,t+': dann von selbst gebucht');await warte(p,1200);eq((await stand(p)).legs,[1,0],t+': genau einmal')}
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await nein(p);await p.evaluate(()=>__vor(46000));await warte(p,4500);eq([await p.evaluate(()=>sel),(await stand(p)).over,await knopf(p)],[null,null,'unten'],'nicht gezogen: nur die Auswahl geht zu, gebucht wird erst nach dem Ziehen');
  {const xy=await p.evaluate(()=>{const r=$('board').getBoundingClientRect(),[x,y]=aimPoint({n:5,m:1});return[r.left+(x+226)/452*r.width,r.top+(226-y)/452*r.height]});await los({legs:2},40);await cam(p,20,2,.5);await jubelAn(p);await nein(p);await ziehen(p);await warte(p,500);// Vorstellen nur, bis die App selbst „in 2 s“ sagt, den Rest läuft die echte Uhr: Ein Sprung nach dem Ablauf zählte auf einem langsamen Rechner schon als Zeit zum Antworten
    for(let i=0;i<60;i++){const r=+(/in (\d+) s/.exec(await satz())||[])[1];if(!(r>2))break;await p.evaluate(ms=>__vor(ms),Math.min(2000,(r-2)*1000));await warte(p,340)}
    await p.waitForFunction(()=>sel===null,null,{timeout:5000,polling:20});await p.mouse.click(...xy);await warte(p,100);await p.click('#bNext');await warte(p,100);eq([await stand(p),await p.evaluate(()=>cur().name)],[{turn:'D20',legs:[0,0],over:null},'Maxi'],'Tipp genau beim Ablauf der 45 Sekunden: ändert nichts und bucht nichts');await los({},40);await cam(p,20,2,.5);await jubelAn(p);await jubelAus(p)}
  await nein(p);await warte(p,700);eq(/in 4[45] s/.test(await satz())||await satz(),true,'neu geöffnet: wieder 45 Sekunden');await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await p.evaluate(()=>__vor(50000));await warte(p,600);eq(await stand(p),{turn:'20',legs:[0,0],over:null},'berichtigt: die Frist ist vorbei, nichts wird gebucht');
  await los({legs:2},40);await cam(p,20,2,.5);await jubelAn(p);await nein(p);await ziehen(p);await p.evaluate(()=>__vor(3000));await p.evaluate(()=>{const[x,y]=aimPoint({n:19,m:1});camDart({n:19,m:1,x,y,conf:.9},true,{})});await warte(p,400);eq([await stand(p),await p.evaluate(()=>[cur().name,sel])],[{turn:'19',legs:[1,0],over:null},['Tom',null]],'Auswahl offen, Tom wirft schon: Leg gebucht, sein Pfeil zählt');

  console.log('5) Weiter, Tippen auf den Jubel, Tasten');
  const ohneMerk=()=>p.evaluate(()=>{window.__rec=0;if(!window.__r0){window.__r0=recMark;recMark=function(){__rec++;return __r0.apply(this,arguments)}}});await ohneMerk();
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await warte(p,500);const w=await p.evaluate(()=>{const b=$('bNext').getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]});await p.mouse.click(...w);await warte(p,200);eq([await p.locator('#cheer').count(),(await stand(p)).over,await knopf(p)!==null],[0,null,true],'Tipp auf den Jubel über „Weiter“: nur der Jubel endet');
  await p.mouse.click(...w);await warte(p,100);eq((await stand(p)).over,null,'der Doppeltipp bucht auch nicht');await warte(p,700);await p.evaluate(()=>{window.__rec=0});await p.mouse.click(...w);await warte(p,150);eq([(await stand(p)).over,await p.evaluate(()=>[__rec,G.log.at(-1).src])],[0,[0,'cam']],'danach bucht „Weiter“ sofort, der Pfeil gilt aber nicht als geprüft');
  await los({},40);await cam(p,20,2,.5);await p.evaluate(()=>ACT.next());eq((await stand(p)).over,null,'„Weiter“ in den ersten 0,4 Sekunden zählt nicht');await jubelAn(p);await warte(p,500);await p.keyboard.press('Enter');await warte(p,150);eq([await p.locator('#cheer').count(),(await stand(p)).over],[0,null],'Enter im Jubel beendet nur den Jubel');await warte(p,700);await p.keyboard.press('Enter');await warte(p,150);eq((await stand(p)).over,0,'danach gilt Enter als „Weiter“');
  await p.evaluate(()=>{SET.pad=true});await los({},40);await cam(p,20,2,.5);await jubelAn(p);await p.keyboard.press('1');await p.keyboard.press('Enter');await warte(p,150);eq(await stand(p),{turn:'D20',legs:[0,0],over:null},'mit Zahlenfeld: Zahl und Enter buchen im Jubel nichts');await p.evaluate(()=>{SET.pad=false});
  await los({},40);await cam(p,20,2,.5);await jubelAn(p);await warte(p,500);const s=await p.evaluate(()=>{const b=$('sgJ')?.getBoundingClientRect();return b?[b.left+b.width/2,b.top+b.height/2]:[380,10]});await p.mouse.click(...s);await warte(p,200);eq([await p.locator('#fixSheet').count(),await p.locator('#cheer').count()],[1,0],'echter Tipp auf den Knopf im Jubel öffnet das Berichtigen');
  await los({},40);await cam(p,20,2,.5);await ziehen(p);await p.evaluate(()=>ACT.undo());eq([await stand(p),await knopf(p)],[{turn:'',legs:[0,0],over:null},null],'Rückgängig nimmt den Pfeil weg');await cam(p,20,2,.5);await jubelAn(p);await jubelAus(p);await warte(p,4200);eq((await stand(p)).over,null,'neuer Pfeil: das alte Ziehen gilt nicht mehr');

  console.log('6) App geschlossen, andere Legs, früherer Pfeil, Bot, Turnier');
  // Ein Pfeil direkt nach dem Sieg verändert nichts, danach geht es normal weiter
  const nachwurf=()=>p.evaluate(()=>{const[x,y]=aimPoint({n:19,m:1});camDart({n:19,m:1,x,y,conf:.9},true,{})});
  for(const legs of[1,2]){await los({legs},40);const k0=await konto(p);await cam(p,20,2,.5);await nachwurf();await warte(p,300);const s0=await stand(p);eq([s0.turn,s0.legs,s0.over,await konto(p)===k0],['D20',[0,0],null,true],`${legs} Leg: Pfeil direkt nach dem Sieg verändert nichts`);
    if(legs===1){await ziehen(p);eq(await vorbei(p),true,'und der Sieg wird danach gebucht')}else{await warte(p,3200);await nachwurf();await warte(p,400);const s1=await stand(p);eq([s1.legs,s1.turn,await p.evaluate(()=>cur().name)],[[1,0],'19','Tom'],'später geworfen: Leg gebucht, der Pfeil zählt für Tom')}}
  const auf=async()=>{await p.reload();await p.waitForFunction(()=>typeof G!=='undefined'&&window.SiegFrage);await warte(p,300);if(await p.locator('[data-act=resume]').count())await p.click('[data-act=resume]');await p.waitForFunction(()=>view==='game');await warte(p,400)};
  // Ab dem zehnten Match merkt sich der Coach beim Neuladen einen Ausgangswert (js/coach.js, f0). Mit dem Buchen hat das nichts zu tun
  const ohneCoach=k=>{const l=JSON.parse(k);delete l[2].coach;return JSON.stringify(l)};
  await los({},40);const k2=await konto(p);await cam(p,20,2,.5);await jubelAn(p);await auf();eq([await knopf(p),await p.locator('#cheer').count(),ohneCoach(await konto(p))===ohneCoach(k2)],['unten',0,true],'im Jubel geschlossen: Knopf da, kein neuer Jubel, nichts gebucht');await warte(p,4000);eq((await stand(p)).over,null,'nicht gezogen: es wartet');
  await ziehen(p);await auf();eq([(await stand(p)).over,await knopf(p)],[null,'unten'],'gezogen und geschlossen: noch drei Sekunden Zeit');await vorbei(p);eq([(await stand(p)).over,await konto(p)!==k2],[0,true],'dann einmal gebucht');
  await los({legs:2},40);await cam(p,20,2,.5);await warte(p,500);eq([await knopf(p),await tafel(p)],['unten',1],'erstes von zwei Legs auf einem Gerät: Knopf da');await ziehen(p);eq([(await stand(p)).legs,await knopf(p)],[[1,0],null],'dort bucht das Ziehen sofort, sonst ginge der nächste Pfeil verloren');
  await los({legs:2},40);await cam(p,20,2,.5);await nein(p);await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(p,300);eq([await stand(p),await tafel(p)],[{turn:'20',legs:[0,0],over:null},0],'zurückgenommen: kein Leg');
  // In den ersten 0,7 Sekunden ist der Jubel noch unterwegs: Wer da schon berichtigt oder zurücknimmt, bekommt keinen mehr
  await los({},100);await cam(p,20,3);await cam(p,20,2,.5);await warte(p,450);const frueh=await p.evaluate(()=>{const b=$("sgN")||$('sgJ');b?.click();return[!!b,sel,!!$('cheer')]});await warte(p,1200);eq([frueh,(await feier(p))[1],await p.locator('#cheer').count()],[[true,1,false],0,0],'berichtigt, bevor die Bühne da ist: kein Jubel');
  await los({},100);await cam(p,20,3);await cam(p,20,2);await warte(p,300);await p.evaluate(()=>undo());await warte(p,1200);eq([(await feier(p))[1],await p.locator('#cheer').count()],[0,0],'zurückgenommen, bevor die Bühne da ist: kein Jubel');
  await los({legs:2},100);await cam(p,20,3);await cam(p,20,2,.5);await nein(p);await p.evaluate(()=>Cam.gezogen({n:1,hand:500,rest:false}));await warte(p,1500);eq([await stand(p),await p.evaluate(()=>[G.cur,sel])],[{turn:'T20 D20',legs:[0,0],over:null},[0,1]],'gezogen, während die Auswahl offen ist: das Leg wartet');
  await p.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(p,300);eq([await stand(p),await p.evaluate(()=>G.cur)],[{turn:'T20 20',legs:[0,0],over:null},0],'der Tipp auf das richtige Feld zählt für den Werfer, nicht für den Nächsten');
  await los({},100);await cam(p,20,3,.5);await cam(p,20,2);await nein(p);eq(await p.evaluate(()=>sel),0,'früherer Pfeil unsicher: genau dieser wird berichtigt');
  await los({},40,0,true);await p.evaluate(()=>{clearTimeout(botTimer);G.cur=1;G.ps[1].rem=40;updPlay();clearTimeout(botTimer);const[x,y]=aimPoint({n:20,m:2});throwDart({n:20,m:2,x,y,conf:.3},'bot')});await warte(p,200);eq(await knopf(p),null,'Bot gewinnt: kein Knopf');
  await los({},40,0,true);const k3=await konto(p);await cam(p,20,2,.5);await jubelAn(p);await ziehen(p);await nein(p);await p.evaluate(()=>throwDart({n:5,m:1},'tap'));await warte(p,300);eq([(await stand(p)).over,await konto(p)===k3],[null,true],'gegen den Bot zurückgenommen: keine Bilanz, keine Münzen');
  // Turnier: tourResult schreibt in den Baum. Gezählt wird, wie oft und wann es gerufen wird
  await los({},40);await p.evaluate(()=>{window.__tour=0;tourResult=()=>{__tour++};G.tag='probe';T={};saveG()});await cam(p,20,2,.5);await jubelAn(p);await ziehen(p);await jubelAus(p);eq(await p.evaluate(()=>__tour),0,'Turnierbaum: solange der Knopf steht, kein Eintrag');await vorbei(p);eq(await p.evaluate(()=>__tour),1,'danach genau einer');await p.evaluate(()=>{T=null});

  console.log('7) Online');const a=await seite('Lena',390,844),c=await seite('Ben',1180,820);
  await a.evaluate(()=>go('online'));await a.click('[data-act=onCreate]');await a.waitForFunction(()=>Online.state().conn==='on');const code=await a.evaluate(()=>Online.state().code);await c.goto(U+'?join='+code);await a.waitForFunction(()=>Online.state().room.order.length===2,null,{timeout:15000});
  for(const[k,v]of[['start','301'],['first','list'],['clock','30'],['legs','2']])await a.click(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`);
  await a.click('[data-act=onStart]');for(const q of[a,c])await q.waitForFunction(()=>view==='game'&&G?.online);
  const setz=async r=>{for(const q of[a,c])await q.evaluate(r=>{jubelAus();G.ps[0].rem=r;updPlay();__h.length=0},r)};
  const uhrzeit=q=>q.evaluate(()=>{const d=Date.now.bind(Date);let v=0;Date.now=()=>d()+v;window.__vor=ms=>{v+=ms}});for(const q of[a,c])await uhrzeit(q);
  const vor=async ms=>{for(let i=0;i<ms/4000;i++){await Promise.all([a,c].map(q=>q.evaluate(()=>__vor(4000))));await warte(a,1100)}};
  await setz(100);await cam(a,20,3);await cam(a,20,2,.5);await jubelAn(a);const oben=await knopf(a);await jubelAn(c);await warte(c,300);
  eq([await feier(a),await feier(c),oben,await knopf(c),await tafel(a),await tafel(c)],[[1,1],[1,1],'oben',null,1,1],'beide feiern sofort, der Knopf steht nur beim Werfer');await bild(c,'gegner');
  await ziehen(a);await warte(a,400);eq([(await stand(a)).legs,(await stand(c)).legs],[[0,0],[0,0]],'gezogen: solange der Knopf steht, ist nichts abgeschickt');
  await nein(a);await bis(c,()=>!$('cheer'),3000);await warte(c,200);eq([await c.locator('#cheer').count(),await tafel(c),await c.evaluate(()=>$('hint').textContent)],[0,0,'Lena berichtigt den letzten Pfeil'],'zurückgenommen: auch beim Gegner endet der Jubel, das Leg ist weg');await bild(c,'gegner-zurueck');
  await a.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(c,700);eq([await c.evaluate(()=>G.turn.map(lab).join(' ')),await feier(c),(await stand(c)).legs],['T20 20',[1,1],[0,0]],'berichtigt: der Gegner sieht das neue Feld, kein zweiter Jubel');
  await cam(a,10,2,.5);await jubelAn(c);await ziehen(a);const ok1=await bis(c,()=>G.ps[0].legs===1,20000);eq([ok1,(await stand(a)).legs,(await stand(c)).legs],[true,[1,0],[1,0]],'danach wirklich gewonnen: auf beiden Geräten einmal gebucht');
  // Neues Leg: Ben wirft an, Lena gewinnt es unsicher und wirft sofort weiter
  const benWirft=async()=>{await bis(c,()=>Online.state().mine,10000);await warte(c,500);for(let i=0;i<3;i++)await cam(c,1,1);await warte(c,900);await c.click('#bNext');await bis(a,()=>Online.state().mine,10000);await warte(a,300)};
  await benWirft();
  console.log(' Wurfuhr und Überspringen');await setz(40);await cam(a,20,2,.5);await jubelAn(a);await jubelAus(a);await nein(a);await vor(24000);eq([(await stand(a)).legs,await a.locator('#fixSheet').count(),await c.locator('[data-act=onSkip]').count()],[[1,0],1,0],'Berichtigen offen, Uhr bei null: nichts eingetragen, noch kein Überspringen');
  await a.evaluate(()=>throwDart({n:20,m:1},'tap'));await warte(c,700);eq(await a.evaluate(()=>Online.state().mine&&G.turn.length),1,'nach dem Berichtigen darf Lena weiterwerfen');await a.evaluate(()=>ACT.undo());await warte(a,400);
  // Ohne Wurfuhr: Wer nur feiert, dem darf niemand den Sieg wegnehmen. Bleibt das Berichtigen liegen, geht es weiter
  const uhr=async s=>{for(const q of[a,c])await q.evaluate(s=>{Online.state().room.o.clock=s},s)},skips=()=>c.locator('[data-act=onSkip]').count();
  await uhr(0);await cam(a,20,2,.5);await jubelAn(a);await jubelAus(a);await vor(60000);eq([await skips(),await knopf(a)],[0,'unten'],'ohne Uhr, nach einer Minute: kein Überspringen, solange nur der Knopf dasteht');
  await nein(a);await warte(a,1300);await a.evaluate(()=>{ACT.sel({dataset:{i:sel}})});await warte(a,1300);eq(await a.evaluate(()=>sel),null,'Auswahl wieder zu');await vor(56000);
  await nein(a);await warte(c,500);await vor(24000);eq(await skips(),0,'erst jetzt berichtigt: die Frist beginnt von vorn');await vor(28000);eq(await skips(),1,'Berichtigen bleibt liegen: der Gegner kann überspringen');
  await a.evaluate(()=>{sel=null;ACT.undo()});await warte(a,400);await uhr(30);await a.evaluate(()=>Online.state());await vor(0);
  await cam(a,20,2,.5);await jubelAn(a);await jubelAus(a);await vor(28000);const ok2=await bis(c,()=>G.over!==null,15000);eq([ok2,(await stand(a)).over,(await stand(c)).over],[true,0,0],'Uhr läuft ab, ohne dass jemand widerspricht: der Sieg zählt auf beiden Geräten');
  for(const q of[a,c])await q.waitForSelector('.be-knopf:not([disabled])',{timeout:40000}).catch(()=>{});eq(await Promise.all([a,c].map(q=>q.evaluate(()=>[G.over,!!window.Bericht?.passt(G)]))),[[0,true],[0,true]],'beide können das Bild teilen');
  eq(errs,[],'keine Seitenfehler');console.log(`${n} ok, ${f} Fehler`);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,600));process.exit(1)});
