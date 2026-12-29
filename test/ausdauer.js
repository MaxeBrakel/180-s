// Dauerprobe: Spiele nur über die Kamera, und mittendrin geht zufällig etwas schief, wie an einem echten Abend.
// Künstliche Kamera wie in test/camgame.js, wahlweise mit einem Handy oder mit zweitem Kamera-Handy. Die Verbindung der beiden wird nachgebildet, nichts geht ins Internet.
// Ein eigenes Modell zählt mit. Nach jedem Schritt müssen Pfeile, Reste, Spieler und Kamera-Schild stimmen, sonst steht das Ereignis mit Verlauf in der Ausgabe.
// Aufruf: node test/ausdauer.js http://localhost:8102/ [eins|zwei] [Startzahl] [Minuten] [Ordner für Bilder]
// OHNEBOT=1: nur Spiele gegen einen Gast, damit NUR=... öfter drankommt
const fs=require('fs'),path=require('path');let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8102/',ZWEI=process.argv[3]==='zwei',MIN=+process.argv[5]||4,OUT=process.argv[6];let seed=+process.argv[4]||1;
const NUR=(process.env.NUR||'').split(',').filter(Boolean);   // nur diese Ereignisse, zum Nachstellen
const cg=fs.readFileSync(path.join(__dirname,'camgame.js'),'utf8'),src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
const {scene,scenes,at,truth,MOCK}=new Function('V','W','H',cg.slice(cg.indexOf('/* --- Szene rendern'),cg.indexOf('let fails=0'))+';return{scene,scenes,at,truth,MOCK}')(V,960,540);
const R=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},ri=n=>Math.floor(R()*n),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const val=d=>d.n*d.m,lab=d=>!d.m?'0':d.n===25?(d.m===2?'Bull':'25'):['','','D','T'][d.m]+d.n;
// Nachgebildeter Kanal zwischen den Testseiten, Nachrichten brauchen wie echt ein paar Millisekunden
const NETZ=`(()=>{__netzNeu();const f=()=>({createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:async()=>({data:null,error:{message:'Test'}}),from:()=>new Proxy(()=>{},{get:(t,k)=>k==='then'?r=>r({data:[],error:null}):()=>new Proxy(()=>{},{get:(t,k)=>k==='then'?r=>r({data:[],error:null}):()=>f2()})}),
  removeChannel(c){c.zu=true;__netzAb(c.id)},channel:(name)=>{const c={id:Math.random().toString(36).slice(2),b:null,p:null,l:{},on(k,o,g){if(k==='broadcast')c.b=g;else if(k==='presence')c.p=g;return c},
    subscribe(g){window.__kan=window.__kan||{};__kan[c.id]=c;__netzAuf(c.id,name).then(()=>{if(!c.zu)g&&g('SUBSCRIBED')});return c},track:async m=>__netzDa(c.id,m),presenceState:()=>c.l,send:m=>{__netzRaus(c.id,m.payload)}};return c}})});
  const f2=()=>({then:r=>r({data:[],error:null})});window.supabase=f()})()`;
(async()=>{const br=await pw.chromium.launch(),err=[],kan=new Map();
  const liste=name=>{const l={};for(const[i,k]of kan)if(k.name===name&&k.m)l[i]=[k.m];return l};
  const an=(k,fn,...a)=>k.page.evaluate(fn,...a).catch(()=>{}),wer=name=>{const l=liste(name);for(const[i,k]of kan)if(k.name===name)an(k,([i,l])=>{const c=window.__kan?.[i];if(c&&!c.zu){c.l=l;c.p?.()}},[i,l])};
  const ab=i=>{const k=kan.get(i);if(k){kan.delete(i);wer(k.name)}};
  async function neu(w,h,cam){const c=await br.newContext({locale:'de-DE',viewport:{width:w,height:h},serviceWorkers:'block'});
    await c.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());await c.route(/three\.min\.js/,r=>r.abort());
    await c.route('**/__f/*',r=>{const k=decodeURIComponent(r.request().url().split('/__f/')[1]);r.fulfill({status:200,body:scenes[k],contentType:'application/octet-stream'})});
    await c.exposeBinding('__netzNeu',({page})=>{for(const[i,k]of[...kan])if(k.page===page)ab(i)});await c.exposeBinding('__netzAuf',({page},i,name)=>{kan.set(i,{page,name})});await c.exposeBinding('__netzAb',(_,i)=>ab(i));await c.exposeBinding('__netzDa',(_,i,m)=>{const k=kan.get(i);if(k){k.m=m;wer(k.name)}});
    await c.exposeBinding('__netzRaus',(_,i,p)=>{const k=kan.get(i);if(!k)return;const t=JSON.stringify(p);for(const[j,q]of kan)if(j!==i&&q.name===k.name)an(q,([j,t])=>{const c=window.__kan?.[j];if(c&&!c.zu)c.b?.({payload:JSON.parse(t)})},[j,t])});
    await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:NETZ}));if(cam)await c.addInitScript(MOCK);
    await c.addInitScript(t=>{if(localStorage.getItem('180.__i'))return;localStorage.setItem('180.__i','1');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
      localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:false,cheer:false,intro:false}))},truth);
    const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>{err.push(e.message);console.log('  SEITENFEHLER',e.message,(e.stack||'').split('\n')[1]||'')});p.on('dialog',d=>d.accept());
    return p}
  const p=await neu(390,844,!ZWEI),k=ZWEI?await neu(844,390,true):p;
  const until=async(q,f,ms=20000,a)=>{const t=Date.now();while(Date.now()-t<ms){if(await q.evaluate(f,a).catch(()=>false))return Date.now()-t+1;await sleep(120)}return 0};
  let brett=[],fehl=0,n=0;const V_=[];const log=t=>{V_.push(t);if(process.env.LAUT)console.log('   ',t)};
  const zeig=async(d,ohne)=>{brett=d;await k.evaluate(([s,o])=>__cam.show(s,o),[scene(d),ohne])};   // ohne: kein Arm und kein Schatten beim Wechsel
  const st=()=>p.evaluate(()=>({cur:G.cur,turn:G.turn.map(lab),src:G.turn.map(d=>d.src),rem:G.ps.map(q=>q.rem),legs:G.ps.map(q=>q.legs),over:G.over,view,n:G.log.length,sel,frage:document.querySelector('#leerFrage')?.textContent||'',toast:$('toast').textContent.slice(0,160),modal:$('modal').hidden?'':$('modal').textContent.slice(0,80),schild:$('camPill').textContent,f:$('camPill').dataset.f,alarm:document.getElementById('camAlarm')?.textContent||'',cam:Cam.on?Cam.st:Cam.lost?'lost':Cam.stream?'an':'aus',bot:G.ps[G.cur].kind==='bot'}));
  const kst=()=>ZWEI?k.evaluate(()=>({w:CamLink.devState.wst,gate:CamLink.devState.gate,view,on:Cam.on,out:CamLink.devState.out.length,d:CamLink.devState.w?.darts,voll:CamLink.devState.w?.voll})).catch(()=>null):k.evaluate(()=>({w:Cam.st,on:Cam.on,d:Cam.w?.darts,voll:Cam.w?.voll})).catch(()=>null);
  const melde=async t=>{fehl++;console.log('FEHLER',t,'\n   Spiel',JSON.stringify(await st().catch(()=>0)),'\n   Kamera',JSON.stringify(await kst()),'\n   Verlauf',V_.slice(-14).join(' | '));if(OUT){fs.mkdirSync(OUT,{recursive:true});await p.screenshot({path:path.join(OUT,`f${fehl}.png`)}).catch(()=>{});if(ZWEI)await k.screenshot({path:path.join(OUT,`f${fehl}k.png`)}).catch(()=>{})}};
  const bereit=ms=>until(k,ZWEI?()=>CamLink.devState.gate==='play'&&CamLink.devState.wst==='ready'&&!!CamLink.devState.w?.empty&&!CamLink.devState.w.darts:()=>Cam.on&&Cam.st==='ready'&&!!Cam.w?.empty&&!Cam.w.darts,ms);
  /* Kamera einrichten: wie ein Mensch über die Knöpfe */
  const einrichten=async()=>{if(brett.length){log('zieht vor dem Einrichten');await zeig([])}if(ZWEI){await k.waitForSelector('[data-act=clDStart],[data-act=clDSetup]',{state:'attached'});if(await k.locator('[data-act=clDStart]').count())await k.click('[data-act=clDStart]');else if(!await k.evaluate(()=>Cam.on))await k.evaluate(()=>ACT.clDSetup())}
    else{await k.evaluate(()=>{camFrom=view==='game'?'game':'home';go('camera')});if(await k.locator('#cOn').isVisible())await k.click('#cOn')}
    await until(k,()=>view==='camera'&&!!Cam.stream&&!!Cam.pts);await sleep(1500);if(await k.evaluate(()=>!Cam.on))await k.click('[data-act=camOk]');
    await until(k,()=>Cam.on)};
  await p.goto(URL);await p.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await p.fill('#eName','Maxi');await p.click('[data-act=esave]');await p.waitForFunction(()=>typeof me==='function'&&me());
  if(ZWEI){const code=await p.evaluate(()=>{CamLink.open();return CamLink.main.room});await k.goto(URL+'?cam='+code)}
  await zeig([]);await einrichten();
  /* ---------- Modell ---------- */
  const run=(rem,ds)=>{let r=rem;for(let i=0;i<ds.length;i++){r-=val(ds[i]);if(!r&&ds[i].m===2)return{win:1,u:i+1,rem:0,done:1};if(r<2)return{u:i+1,rem,done:1,bust:1}}return{rem:r,u:ds.length,done:ds.length>2}};
  let m;const neuesSpiel=async()=>{const bot=!process.env.OHNEBOT&&R()<.5;m={bot,cur:0,turn:[],rem:[101,101],legs:[0,0],leg:0};log('neues Spiel gegen '+(bot?'Bot':'Tom'));brett=[];await zeig([]);
    await p.evaluate(b=>{closeModal();startGame('x01',{start:101,out:2,legs:3},[{kind:'p',pid:me().id,name:me().name},b?botPart(2):{kind:'g',name:'Tom'}])},bot)};
  const soll=async(t)=>{const s=await st();if(s.over!==null)return m.over||(await melde(t+': Spiel vorbei, laut Modell nicht'),false);
    if(m.bot&&s.bot){return true}const a=JSON.stringify([s.cur,s.turn,s.rem[m.cur]]),b=JSON.stringify([m.cur,m.turn.map(lab),m.rem[m.cur]]);if(a!==b){await melde(`${t}: ist ${a}, soll ${b}`);return false}return true};
  // Aufnahme ist vorbei: Modell weiterschalten, Bot-Stand aus dem Spiel übernehmen
  const wechsel=()=>{const j=run(m.rem[m.cur],m.turn);const auto=m.auto||0;m.auto=0;m.alt=JSON.stringify({...m,alt:0,turn:m.turn.slice(0,m.turn.length-auto)});if(j.win){m.legs[m.cur]++;if(m.legs[m.cur]===3)m.over=1;else{m.leg++;m.rem=[101,101];m.cur=m.leg%2}}else{m.rem[m.cur]=j.rem;m.cur=1-m.cur}m.turn=[]};
  const nachBot=async()=>{if(!m.bot||m.over)return true;if(!await until(p,()=>G.over!==null||G.cur===0&&!G.turn.length&&!botTimer||G.cur===0,60000)){await melde('Bot hängt');return false}
    const s=await st();if(s.over!==null){m.over=1;return true}m.rem=s.rem.slice();m.legs=s.legs.slice();m.leg=s.legs[0]+s.legs[1];m.cur=0;return true};
  const ziel=()=>{const j=run(m.rem[m.cur],m.turn),f=j.rem,r=R();if(r<.75){if(f<=40&&f%2===0)return{n:f/2,m:2};if(f<=40)return{n:1,m:1};if(f<=60)return{n:f-40,m:1};return{n:[20,19,18][ri(3)],m:R()<.4?3:1}}return{n:1+ri(20),m:1+ri(3)}};
  // Hat sich vorher ungeklärt etwas bewegt, zählt die App im Zweifel beide, aber nie still. Der Spieler nimmt den zweiten zurück
  let rueck=0;const nimmZurueck=async()=>{const z=await p.evaluate(()=>[G.turn.length,G.turn.at(-1)?.src,$('toast').textContent]);if(z[0]===m.turn.length+1&&z[1]==='cam'&&/zweimal gezählt|Zu viel/.test(z[2])){rueck++;log('nimmt den doppelten zurück');await p.click('#bUndo');await sleep(400)}};
  const klick=async d=>{await until(p,()=>!document.getElementById('nah')&&!document.getElementById('cheer'),8000);const auf=p.locator('#fixSheet [data-fx=board]');if(await auf.count()){if(await p.locator('#legBild').count())await melde('Leg-Balken verdeckt die Korrektur');await auf.click()}if(!await until(p,()=>$('board')?.getBoundingClientRect().width>50,3000)){await melde('Scheibe zum Antippen fehlt');throw 0}const B=await p.locator('#board').boundingBox(),[x,y]=at(d.n,d.m);await p.mouse.click(B.x+B.width*(x+226)/452,B.y+B.height*(226-y)/452)};
  const frei=(d)=>{for(let i=0;i<30;i++){const q=at(d.n,d.m,(R()-.5)*10);if(brett.every(b=>Math.hypot(b[0]-q[0],b[1]-q[1])>14))return q}return at(d.n,d.m)};
  const steck=async d=>{const q=frei(d);await zeig([...brett,q])};
  // Ein Pfeil, die Kamera muss ihn melden
  const wurf=async(d,t='Pfeil')=>{const v=m.turn.length;log(`wirft ${lab(d)}`);await steck(d);const ok=await until(p,v=>G.turn.length>v||G.over!==null,14000,v);if(!ok){await melde(`${t} ${lab(d)} kam nicht an`);return false}
    if(R()<.5){await sleep(900);if(await p.locator('#prallFrage').count()){falsch++;log('falsche Frage')}}m.turn.push(d);await sleep(250);const s=await st();if(s.turn[v]!==lab(d)&&s.turn.length===v+1){log(`Kamera las ${s.turn[v]} statt ${lab(d)}`);lese++;m.turn[v]=await p.evaluate(i=>({n:G.turn[i].n,m:G.turn[i].m}),v)}n++;return soll('nach dem Wurf')};
  let lese=0,knapp=0,prall=0,gefragt=0,falsch=0;
  const zieh=async(ms=9000)=>{log('zieht');const g=await p.evaluate(()=>G.log.length+'|'+G.leg);await zeig([]);return until(p,g=>G.over!==null||G.log.length+'|'+G.leg!==g,ms,g)};
  const schild=async(was)=>{const ok=await until(p,()=>($('camPill').dataset.f==='gruen'||judge().done&&/ziehen/.test($('camPill').textContent))&&!document.querySelector('#camAlarm:not(.gut)'),12000);if(!ok)await melde('Kamera-Schild nach '+was+' nicht grün')};
  /* ---------- Zwischenfälle ---------- */
  const E={
    async korrektur(){if(!m.turn.length)return;const i=ri(m.turn.length),d={n:1+ri(20),m:1+ri(3)};log(`korrigiert Pfeil ${i+1} auf ${lab(d)}`);await p.click(`#turn [data-i="${i}"]`);await klick(d);m.turn[i]=d;m.turn.length=run(m.rem[m.cur],m.turn).u;return soll('nach Korrektur')},
    async drehen(){log('dreht das Spielhandy');await p.setViewportSize({width:844,height:390});await sleep(700);const r=await soll('gedreht');await p.setViewportSize({width:390,height:844});await sleep(400);return r},
    async spielNeu(){log('lädt das Spielhandy neu');const dav=JSON.stringify(m.turn.map(lab));await p.reload();await p.waitForFunction(()=>typeof G!=='undefined'&&document.querySelector('[data-act=resume],#bNext'),null,{timeout:40000});if(await p.locator('[data-act=resume]').count())await p.click('[data-act=resume]');await p.waitForFunction(()=>view==='game');
      if(!await soll('nach dem Neuladen'))return false;if(!ZWEI){const offen=brett.length>0;await zeig(brett);await einrichten();await p.evaluate(()=>{if(view!=='game')ACT.camBack()});await p.waitForFunction(()=>view==='game');
        await bereit(20000);if(offen&&m.turn.length)m.gezogen=true}else await schild('Neuladen');return true},
    async kameraWeg(){log('Kamera fällt aus');await k.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));if(!await until(p,()=>$('camPill').dataset.f==='rot'&&!!document.getElementById('camAlarm'),9000)){await melde('Ausfall wird nicht gemeldet');return false}
      const tipp=!run(m.rem[m.cur],m.turn).done&&R()<.5;if(tipp){const d=ziel();log(`trägt ${lab(d)} von Hand ein`);await klick(d);m.turn.push(d);brett=[...brett,frei(d)];await zeig(brett);if(!await soll('von Hand'))return false}
      log('startet die Kamera neu');await p.click('#camAlarm button[data-act]:not(.x)');if(!await until(k,()=>Cam.on,15000)){await melde('Kamera startet nicht');return false}
      await sleep(1500);if(tipp)await nimmZurueck();await schild('Neustart');return soll('nach dem Neustart')},
    // Kamera weg, die Aufnahme wird von Hand zu Ende gebracht, der Nächste ist schon dran, erst dann läuft sie wieder
    async kameraLange(){if(m.bot||run(m.rem[m.cur],m.turn).done)return true;log('Kamera fällt länger aus');await k.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));if(!await until(p,()=>$('camPill').dataset.f==='rot'&&!!document.getElementById('camAlarm'),9000)){await melde('Ausfall wird nicht gemeldet');return false}
      while(!run(m.rem[m.cur],m.turn).done){const d=ziel();log(`trägt ${lab(d)} von Hand ein`);await klick(d);m.turn.push(d);if(!await soll('von Hand'))return false}
      if(run(m.rem[m.cur],m.turn).win)await sleep(6000);await p.click('#bNext');wechsel();log('Weiter von Hand');await zeig([]);if(m.over){await k.evaluate(()=>0);await p.evaluate(()=>0)}
      else if(R()<.6){const d=ziel(),q=frei(d);log(`trägt ${lab(d)} für den Nächsten ein`);await klick(d);m.turn.push(d);await zeig([q]);if(!await soll('von Hand, Nächster'))return false}
      log('startet die Kamera neu');if(ZWEI)await k.evaluate(()=>ACT.clDRestart());else await p.evaluate(()=>Cam.revive());if(!await until(k,()=>Cam.on,15000)){await melde('Kamera startet nicht');return false}
      await sleep(4000);if(m.over)return false;await nimmZurueck();await schild('langem Ausfall');return soll('nach langem Ausfall')},
    // Wie eben, aber die alten Pfeile stecken noch, wenn die Kamera wieder läuft. Sie gehören nicht dem Nächsten
    async kameraSteckt(){if(m.bot||run(m.rem[m.cur],m.turn).done)return true;log('Kamera fällt aus, Pfeile bleiben stecken');await k.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));if(!await until(p,()=>$('camPill').dataset.f==='rot'&&!!document.getElementById('camAlarm'),9000)){await melde('Ausfall wird nicht gemeldet');return false}
      while(!run(m.rem[m.cur],m.turn).done){const d=ziel();log(`trägt ${lab(d)} von Hand ein`);await klick(d);m.turn.push(d);await zeig([...brett,frei(d)]);if(!await soll('von Hand'))return false}
      if(run(m.rem[m.cur],m.turn).win)await sleep(6000);await p.click('#bNext');wechsel();log('Weiter von Hand, Pfeile stecken noch');await sleep(1500);
      log('startet die Kamera neu');if(ZWEI)await k.evaluate(()=>ACT.clDRestart());else await p.evaluate(()=>Cam.revive());if(!await until(k,()=>Cam.on,15000)){await melde('Kamera startet nicht');return false}
      if(m.over)return false;await sleep(5000);if(!await soll('alte Pfeile stecken noch'))return false;log('zieht die alten Pfeile');await zeig([]);await sleep(4000);if(!await soll('alte Pfeile gezogen'))return false;await schild('Ziehen der alten Pfeile');return wurf(ziel(),'erster Pfeil danach')},
    // Handy mit eigener Kamera kurz gedreht: Das Bildformat wechselt, danach muss es mit steckenden Pfeilen genau da weitergehen
    async kameraDrehen(){if(ZWEI)return true;log('dreht das Handy mit der Kamera hin und zurück');await k.evaluate(()=>__cam.rotate(true));await sleep(1500);await k.evaluate(()=>__cam.rotate(false));if(!await until(k,()=>Cam.on&&Cam.st==='ready',15000)){await melde('nach dem Drehen nicht bereit');return false}await sleep(1500);return soll('nach dem Drehen')},
    // Ein Pfeil prallt ab und fällt: Die Frage darf kommen, eingetragen wird nur auf Tipp. Mal antworten, mal einfach weiterwerfen
    async abpraller(){if(m.bot&&m.cur||run(m.rem[m.cur],m.turn).done)return true;log('Pfeil prallt ab');const alt=brett,q=frei({n:1+ri(20),m:1});let t0=Date.now();await zeig([...alt,q],1);await sleep(90);const tv=Date.now();await zeig([...alt,[q[0]+8,q[1]-55]],1);const t1=Date.now();await sleep(100);await zeig([...alt,[q[0]+14,q[1]-150]],1);await sleep(90);await zeig(alt,1);prall++;log(`  stand höchstens ${t1-t0} ms, Flug insgesamt ${Date.now()-t0} ms`);
      const da=await until(p,()=>!!document.getElementById('prallFrage'),3500);if(da)gefragt++;if(!await soll('nach dem Abpraller'))return false;if(da&&R()<.6){log('antwortet: zählt 0');const alle=m.turn.every(d=>!d.m);await sleep(450);await p.click('[data-act=prallJa]');m.turn.push({n:0,m:0});if(m.turn.length>2&&alle){wechsel();return false}return soll('nach der Antwort')}return true},
    // Knapp am Draht: Die Kamera fragt nach, der Spieler zieht aber einfach
    async knapp(){if(run(m.rem[m.cur],m.turn).done)return true;const d={n:1+ri(20),m:1},q=at(d.n,1,R()<.5?8.5:-8.5);if(brett.some(b=>Math.hypot(b[0]-q[0],b[1]-q[1])<14))return true;log(`wirft ${lab(d)} knapp am Draht`);const v=m.turn.length;await zeig([...brett,q]);
      if(!await until(p,v=>G.turn.length>v||G.over!==null,14000,v)){await melde('Pfeil am Draht kam nicht an');return false}m.turn.push(await p.evaluate(i=>({n:G.turn[i].n,m:G.turn[i].m}),v));knapp++;return true},
    async funkloch(){if(!ZWEI)return true;const ms=1500+ri(9000);log(`Funkloch ${ms} ms`);await k.evaluate(()=>CamLink.devState.link.drop(true));setTimeout(()=>k.evaluate(()=>CamLink.devState.link.drop(false)).catch(()=>{}),ms);
      if(!run(m.rem[m.cur],m.turn).done){const d=ziel();log(`wirft ${lab(d)} im Funkloch`);const v=m.turn.length;await steck(d);if(!await until(p,v=>G.turn.length>v||G.over!==null,ms+14000,v)){await melde('Pfeil aus dem Funkloch fehlt');return false}m.turn.push(d);await sleep(250);const g=await st();if(g.turn[v]!==lab(d)&&g.turn.length===v+1){log(`Kamera las ${g.turn[v]} statt ${lab(d)}`);lese++;m.turn[v]=await p.evaluate(i=>({n:G.turn[i].n,m:G.turn[i].m}),v)}return soll('nach dem Funkloch')}await sleep(ms+500);return true},
    async kameraNeu(){if(!ZWEI)return true;log('lädt das Kamera-Handy neu');await k.reload();await zeig(brett);const h=brett.length>0;await einrichten();await bereit(20000);if(h)m.gezogen=true;return true},
    // Umgekehrt: Erst wird getippt, dann fliegt einer ins selbe Feld. Das ist ein neuer Pfeil, beide zählen
    async tippFrueh(){const d=ziel();if(m.turn.length>1||run(m.rem[m.cur],[...m.turn,d]).done)return true;const q=frei(d);log(`tippt ${lab(d)}, dann trifft noch eine`);await klick(d);await sleep(300);const v=m.turn.push(d);await zeig([...brett,q]);
      if(!await until(p,v=>G.turn.length>v||G.over!==null,9000,v)){await melde('Pfeil nach dem Antippen fehlt');return false}m.log=1;await sleep(300);const g=await p.evaluate(v=>G.turn[v]&&{n:G.turn[v].n,m:G.turn[v].m},v);if(g&&lab(g)!==lab(d)){log(`Kamera las ${lab(g)} statt ${lab(d)}`);lese++}m.turn.push(g||d);return soll('Getippt, dann trifft noch einer')},
    async tippDoppelt(){if(run(m.rem[m.cur],m.turn).done)return true;const d=ziel(),q=frei(d);log(`tippt ${lab(d)} und die Kamera sieht ihn auch`);const v=m.turn.length;
      // Wie im Spiel: Erst steckt er, dann tippt jemand, noch bevor die Kamera ihn gezählt hat. Trifft nach dem Tippen einer, ist das ein neuer Pfeil und zählt eigens
      await zeig([...brett,q]);await sleep(250);
      m.turn.push(d);
      // In einem Zug nachsehen und eintragen: Hat die Kamera schon gezählt, tippt niemand mehr
      if(!await p.evaluate(([v,a])=>G.turn.length===v&&(throwDart(hitAt(a[0],a[1]),'tap'),true),[v,at(d.n,d.m)]))return soll('Kamera war schneller als der Finger');await sleep(3000);
      // Erster Pfeil im Spiel und davor hat sich ungeklärt etwas bewegt: Im Zweifel zählt die App beide, aber nie still. Der Spieler nimmt den zweiten zurück
      if(!m.log&&v===0){const z=await p.evaluate(()=>[G.turn.length,$('toast').textContent]);if(z[0]===2&&/zweimal gezählt|Zu viel/.test(z[1])){rueck++;m.log=1;log('nimmt den doppelten zurück');await p.click('#bUndo');await sleep(400)}}m.log=1;return soll('Antippen und Kamera')}};
  const ende=Date.now()+MIN*60000;await neuesSpiel();process.on('unhandledRejection',()=>{});let spiele=1;
  while(Date.now()<ende&&fehl<6){try{
    if(m.over){if(!await until(p,()=>G.over!==null,12000))await melde('Sieg nicht gewertet');await sleep(1200);await neuesSpiel();spiele++;continue}
    if(m.bot&&m.cur===1){ // Bot wirft, manchmal nimmt der Spieler in dieser Zeit seine Aufnahme zurück und korrigiert sie
      if(m.alt&&R()<(NUR.length?NUR.includes('botKorrektur')?1:0:.35)&&await p.evaluate(()=>G.cur===1&&G.over===null)){const a=JSON.parse(m.alt);await sleep(ri(1500));if(await p.evaluate(()=>{if(G.cur!==1||G.over!==null)return 0;undo();return 1})){log('korrigiert, während der Bot wirft');delete a.alt;const b=m.bot;m={...a,bot:b,turn:a.turn};
          if(!await soll('zurück in die eigene Aufnahme')){await neuesSpiel();continue}if(!await E.korrektur()){await neuesSpiel();continue}
          if(run(m.rem[m.cur],m.turn).done||R()<.5){while(!run(m.rem[0],m.turn).done){m.turn.push({n:0,m:0});m.auto=(m.auto||0)+1}await p.click('#bNext');wechsel();if(!await nachBot())await neuesSpiel();continue}m.gezogen=false}else{await nachBot();continue}}
      else{if(!await nachBot())await neuesSpiel();continue}}
    if(!await bereit(20000)){await melde('Kamera wird nicht bereit');await zeig([]);await sleep(3000);await neuesSpiel();continue}
    if(!await soll('Beginn der Aufnahme')){await neuesSpiel();continue}
    if(R()<.3)await schild('Beginn');
    let gut=true,vor=m.turn.length;
    while(gut&&!run(m.rem[m.cur],m.turn).done&&!m.gezogen){
      if(R()<.3||NUR.length){const l=NUR.length?NUR.filter(x=>E[x]):Object.keys(E);if(l.length){gut=await E[l[ri(l.length)]]()!==false;if(!gut||m.gezogen||run(m.rem[m.cur],m.turn).done)break}}
      gut=await wurf(ziel())}
    if(!gut){await neuesSpiel();continue}
    const j=run(m.rem[m.cur],m.turn);
    if(j.win&&!m.gezogen&&R()<.4){log('Siegpfeil war falsch');const d={n:j.rem===0?1:1,m:1},i=m.turn.length-1;await p.click(`#turn [data-i="${i}"]`);await klick(d);m.turn[i]=d;m.turn.length=run(m.rem[m.cur],m.turn).u;if(!await soll('Siegpfeil korrigiert')){await neuesSpiel();continue}if(!run(m.rem[m.cur],m.turn).done)if(!await wurf(ziel())){await neuesSpiel();continue}}
    if(R()<.15&&m.turn.length&&!m.gezogen)if(!await E.korrektur()){await neuesSpiel();continue}
    while(!m.gezogen&&!run(m.rem[m.cur],m.turn).done)if(!await wurf(ziel())){gut=false;break}if(!gut){await neuesSpiel();continue}
    if(R()<.3)await sleep(ri(2500));
    if(m.gezogen){ // Kamera wurde neu gestartet, während Pfeile steckten: erst ziehen, dann geht es mit „Weiter“ von Hand weiter
      m.gezogen=false;await zeig([]);await bereit(15000);await sleep(800);const s=await st();if(s.n===0&&0)continue;
      const da=await p.evaluate(()=>G.turn.length);if(da||!m.turn.length){while(!run(m.rem[m.cur],m.turn).done){m.turn.push({n:0,m:0});m.auto=(m.auto||0)+1}await p.click('#bNext')}else log('Spiel hat selbst weitergeschaltet');wechsel()}
    else{if(!await zieh()){await melde('Ziehen schaltet nicht weiter');await neuesSpiel();continue}wechsel()}
    if(!m.over&&!m.bot)if(!await soll('nach dem Wechsel'))await neuesSpiel()
    }catch(e){if(e)await melde('Abbruch '+String(e.message||e).slice(0,160));await neuesSpiel()}}
  console.log(`${spiele} Spiele, ${n} Kamera-Pfeile, ${lese} anders gelesen, ${knapp} am Draht, ${gefragt} von ${prall} Abprallern gefragt, ${falsch} falsche Fragen, ${rueck} doppelt mit Hinweis, ${fehl} Fehler, ${err.length} Seitenfehler`);await br.close();process.exit(fehl||err.length?1:0)})().catch(e=>{console.error(e);process.exit(2)});
