// Ohne Zustimmung oder nach dem Abschalten muss das Online-Spiel genauso laufen wie ohne js/gegner.js.
// Gespielt wird immer dasselbe Spiel bis zum Sieg, verglichen werden nach jedem Pfeil Spielstand und sichtbare Bedienung auf beiden Geräten.
// Aufruf: node test/gegner-ohne.js http://localhost:PORT/ [http://localhost:PORT/ des Standes ohne die Funktion]
const{chromium}=require('playwright'),U=process.argv[2]||'http://localhost:8101/',ALT=process.argv[3];
const CAM=require('fs').readFileSync(__dirname+'/gegner.js','utf8').match(/const CAM=(\(\)=>\{[\s\S]*?\n  Object\.defineProperty[^\n]*\}\);?\};?)\n/)[1].replace(/;$/,'');
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});let f=0;const ok=(x,t)=>{console.log((x?'  ok    ':'  FEHLER  ')+t);if(!x)f++};
// Ein ganzes Spiel 301. art: heute | nie | abgelehnt | aus (erst gezeigt, dann abgeschaltet) | zuschauer (nur Ben lehnt ab)
async function spiel(art,url){const netz=require('./online-nachbildung')(),fehler=[],post=[],spur=[],dauer=[];netz.filter=m=>{post.push(m.t+(m.a?'/'+m.a:''));return true};
  const auf=async(name,vp)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'});await netz.anschliessen(c);await c.route('**/livebild.json*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"an": true}'}));await c.addInitScript('('+CAM+')()');
    await c.addInitScript(()=>{window.GegnerEis=[];localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,online:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,nah:false}))});
    const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>fehler.push(name+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(url);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online);return p};
  const A=await auf('Anna',{width:393,height:852}),B=await auf('Ben',{width:393,height:852});
  await A.evaluate(()=>go('online'));await A.click('[data-act=onCreate]');await A.waitForFunction(()=>Online.state().conn==='on');await B.evaluate(c=>Online.join(c),await A.evaluate(()=>Online.state().code));await A.waitForFunction(()=>Online.state().room?.order?.length===2);
  for(const[k,v]of[['first','list'],['clock','0'],['start','301']])await A.click(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`);
  // Beide haben eine Kamera, die zählt
  for(const p of[A,B]){await p.evaluate(async()=>{await Cam.start();Cam.pts=Vision.ref.map(([a,b])=>[(960+a*2)*work.width/1920,(540-b*2)*work.height/1080]);const k=Cam.pts.map(q=>q.slice());Cam.arm();Cam.pts=k;const w=throwDart;throwDart=function(d,q){if(q==='cam'&&!window.__ich)return;return w.apply(this,arguments)};go('online')})}
  await A.click('[data-act=onStart]');for(const p of[A,B])await p.waitForFunction(()=>view==='game'&&G?.online);
  const frage=async(p,knopf)=>{await p.evaluate(()=>ACT.quitGame());await p.click('[data-act=ggFrage]');await p.waitForTimeout(700);await p.click(knopf)};
  if(art==='abgelehnt')await frage(A,'#modal [data-act=closeM]');
  if(art==='aus'||art==='zuschauer')await frage(A,'[data-act=ggJa]');
  if(art==='zuschauer'){await B.waitForSelector('#ggSeh:not([hidden])');await B.click('#ggSeh');await B.waitForTimeout(700);await B.click('#modal [data-act=closeM]')}
  if(art==='aus'){await B.waitForSelector('#ggSeh:not([hidden])');await B.click('#ggSeh');await B.waitForTimeout(700);await B.click('[data-act=ggSehenJa]');await B.waitForFunction(()=>$('pRight').classList.contains('live'));await A.click('#ggAn');await A.waitForTimeout(1200)}
  const ab=post.length;
  const bild=(p)=>p.evaluate(()=>({st:G&&{cur:G.cur,over:G.over,leg:G.leg,rem:G.ps.map(q=>q.rem),turn:G.turn.map(d=>[d.n,d.m])},mine:Online.state().mine,view,
    sicht:[...document.querySelectorAll('#play button,#board,#turn,#hint,#scores')].filter(e=>e.checkVisibility()).map(e=>{const q=e.getBoundingClientRect();return[e.id||e.dataset.act||e.className,q.x,q.y,q.width,q.height,e.disabled?1:0].map(v=>typeof v==='number'?Math.round(v):v).join(' ')})}));
  // Beim Wechsel gleitet die Anzeige: warten, bis drei Blicke nacheinander gleich sind
  const merk=async(wer,t)=>{let l='',n=0,x;for(let i=0;i<40&&n<3;i++){await A.waitForTimeout(200);x=[await bild(A),await bild(B)];const j=JSON.stringify(x);n=j===l?n+1:0;l=j}spur.push([t,...x])};
  const L=[[A,'cam',[[20,3],[20,3],[20,3]]],[B,'cam',[[20,1],[5,1],[1,1]]],[A,'cam',[[20,3],[19,1],[2,1]]],[B,'tap',[[19,3],[0,0],[7,1]]],[A,'tap',[[20,2]]]];   // 180, 81, dann Doppel 20 zum Sieg
  let nr=0;for(const[p,q,w]of L){nr++;const o=p===A?B:A;await p.waitForFunction(()=>Online.state().mine);
    for(const[i,[n,m]]of w.entries()){const d=[n,m],t0=Date.now();await p.evaluate(([[n,m],q])=>{const[x,y]=n?aimPoint({n,m}):[0,0];window.__ich=1;try{throwDart(q==='cam'?{n,m,x,y}:{n,m},q)}finally{window.__ich=0}},[d,q]);
      await o.waitForFunction(k=>!G||G.over!==null||G.turn.length>=k,i+1);dauer.push(Date.now()-t0);await merk(p,`Aufnahme ${nr}, Pfeil ${i+1}`)}
    await p.evaluate(()=>{if(G&&G.over===null&&G.turn.length)next()});
    // Nach dem Sieg kommt nach dem Jubel die Ergebnisseite. Erst dort vergleichen, sonst entscheidet die Uhr
    if(nr===L.length)for(const x of[A,B])await x.waitForFunction(()=>!document.querySelector('#play')?.checkVisibility(),null,{timeout:30000});
    await merk(p,`nach Aufnahme ${nr}`)}
  const r={spur,fehler,post:post.slice(ab),dauer:dauer.sort((a,b)=>a-b)[dauer.length>>1],rest:await A.evaluate(()=>!!document.querySelector('#ggLive')),gg:await A.evaluate(()=>window.Gegner?Gegner.geber.zahl:0)};await A.context().close();await B.context().close();return r}
const heute=await spiel('heute',ALT||U);console.log(`  Vergleich: ${ALT?'Stand ohne die Funktion':'nie gefragt'}, ${heute.spur.length} Punkte, letzter Stand ${JSON.stringify(heute.spur.at(-1)[1].st)}, Pfeil drüben nach ${heute.dauer} ms`);
ok(heute.spur.at(-1)[1].st?.over!=null,'das Vergleichsspiel geht bis zum Sieg');
for(const art of['nie','abgelehnt','aus','zuschauer']){const r=await spiel(art,U),T={nie:'nie gefragt',abgelehnt:'abgelehnt',aus:'gezeigt, dann abgeschaltet',zuschauer:'Zuschauer lehnt live ab'}[art];
  // Wer nur live ablehnt, sieht weiter Fotos: Dort zählt der Spielstand, nicht die Aufteilung der Seite
  const kern=x=>JSON.stringify(art==='zuschauer'?[x[1].st,x[1].mine,x[2].st,x[2].mine]:x),i=heute.spur.findIndex((x,i)=>kern(x)!==kern(r.spur[i]));
  ok(i<0&&r.spur.length===heute.spur.length,`${T}: Spielstand${art==='zuschauer'?'':' und Bedienung'} an allen ${heute.spur.length} Punkten wie sonst`);if(i>=0){const x=heute.spur[i],y=r.spur[i];for(const k of[1,2]){console.log('   ',x[0],k===1?'Anna':'Ben',JSON.stringify(x[k].st)===JSON.stringify(y[k].st)?'Stand gleich':JSON.stringify([x[k].st,y[k].st]),'nur sonst:',x[k].sicht.filter(v=>!y[k].sicht.includes(v)).join(' | '),'nur jetzt:',y[k].sicht.filter(v=>!x[k].sicht.includes(v)).join(' | '))}}
  if(art!=='zuschauer')ok(!r.post.some(m=>m==='bild'||/^gg\/(offer|answer|will)$/.test(m)),`${T}: kein Bild und kein Verbindungsversuch`);else ok(!r.post.some(m=>/^gg\/(offer|answer|will)$/.test(m)),`${T}: keine direkte Verbindung`);
  ok(!r.fehler.length&&!r.rest&&r.gg===0,`${T}: keine Fehler, nichts läuft weiter ${r.fehler.join('; ')}`);console.log(`  MESSUNG ${T}: Pfeil drüben nach ${r.dauer} ms`)}
await b.close();console.log(f?f+' Fehler':'Alles in Ordnung');process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER  Abbruch',e.stack.slice(0,900));process.exit(1)});
