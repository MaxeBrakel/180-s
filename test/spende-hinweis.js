// Würfe spenden: Wer schon vor den Helligkeitswerten gespendet hat, erfährt es genau einmal, nie im Spiel und nie über einem Fenster. Server nachgestellt.
// Aufruf: node test/spende-hinweis.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)bad++};
(async()=>{const b=await chromium.launch(),err=[],T='11111111-2222-3333-4444-555555555555',ALT={token:T,an:true,n:12,zu:[],wer:'u1'};
const auf=async(sammel,vp={width:393,height:852},q='')=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'});await c.addInitScript(s=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1}));if(s&&!localStorage.getItem('180.sammel'))localStorage.setItem('180.sammel',JSON.stringify(s))},sammel);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await lade(p,q);return p};
const lade=async(p,q='')=>{await p.goto(U+q);await p.waitForFunction(()=>window.Sammel&&window.__sb);await p.evaluate(T=>{window.__up=[];__sb.rpc=(f,a)=>{__up.push([f,a]);return Promise.resolve({data:f==='sammel_an'?T:null})};CL.user={id:'u1'};if($('eName')){$('eName').value='Maxtest';ACT.esave();closeModal()}},T)};
const da=p=>p.evaluate(()=>/Neu beim Spenden/.test($('modal').textContent)),kommt=(p,ms=6000)=>p.waitForFunction(()=>/Neu beim Spenden/.test($('modal').textContent),null,{timeout:ms}).then(()=>true,()=>false),nie=async(p,ms=3500)=>!await kommt(p,ms);
const p=await auf(ALT);
// Im Spiel, mit offenem Spiel auf der Startseite und bei offenem Fenster kommt nichts
await p.evaluate(()=>{startGame('x01',{start:501,out:2,legs:1},[{kind:'g',name:'A'},{kind:'g',name:'B'}])});await p.waitForFunction(()=>view==='game');ok(await nie(p),'mitten im Spiel: nichts');
await p.evaluate(()=>{document.getElementById('pcStage')?.remove();go('home')});ok(await p.evaluate(()=>view==='home')&&await nie(p),'Spiel noch offen, nur kurz auf der Startseite: nichts');
await p.evaluate(()=>{G=null;saveG();openModal('<h2>Anderes Fenster</h2>')});ok(await nie(p)&&/Anderes/.test(await p.textContent('#modal')),'über einem anderen Fenster: nichts, das andere bleibt');
await p.evaluate(()=>{closeModal();go('play')});ok(await nie(p),'auf anderen Seiten: nichts');
await p.evaluate(()=>go('home'));ok(await kommt(p),'Startseite, alles ruhig: Hinweis ist da');
const t=await p.evaluate(()=>$('modal').innerText);ok(/wie hell und körnig/.test(t)&&!/[–—]|\p{Extended_Pictographic}/u.test(t),'sagt, was neu ist, ohne Gedankenstrich und Emoji');
await p.waitForTimeout(600);ok(await p.evaluate(()=>[...document.querySelectorAll('#modal button')].every(e=>{const r=e.getBoundingClientRect();return r.height>=43.5&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})),'alle Knöpfe groß genug und im Bild');
if(O){await p.waitForTimeout(500);await p.screenshot({path:O+'/hinweis-393.png'})}
await p.click('[data-act=saGenau]').catch(()=>0);ok(await p.evaluate(()=>{const d=document.getElementById('saWas');return!!d?.open&&/hell und körnig/.test(d.textContent)&&!!document.querySelector('#modal [data-act=saAus]')}),'Was genau: Liste ist aufgeklappt, Ausschalten liegt darunter');
if(O){await p.waitForTimeout(500);await p.screenshot({path:O+'/details-393.png'})};await p.evaluate(()=>closeModal());ok(await nie(p),'danach nicht noch einmal');
await lade(p);await p.evaluate(()=>go('home'));ok(await nie(p),'auch nach dem Neustart nicht');ok(await p.evaluate(()=>Sammel.on&&Sammel.stand().n===12),'die Spende läuft unverändert weiter');await p.context().close();
// Ausschalten direkt im Hinweis, am PC. Wieder einschalten bringt ihn nicht zurück
const q=await auf(ALT,{width:1440,height:900});await q.evaluate(()=>go('home'));ok(await kommt(q),'PC: Hinweis ist da');if(O){await q.waitForTimeout(500);await q.screenshot({path:O+'/hinweis-pc.png'})}
await q.click('#modal [data-act=saAus]').catch(()=>0);ok(await q.evaluate(()=>!Sammel.on&&$('modal').hidden&&__up.some(u=>u[0]==='sammel_an'&&u[1].p_an===false)),'Ausschalten wirkt sofort und geht an den Server');
await q.evaluate(()=>ACT.saAn());ok(await q.evaluate(()=>Sammel.on)&&await nie(q),'wieder eingeschaltet: kein Hinweis');await q.context().close();
// Wer erst jetzt einschaltet oder gar nicht spendet
const n=await auf(null);await n.evaluate(()=>go('home'));ok(await nie(n),'spendet nicht: nichts');await n.evaluate(()=>ACT.saAn());ok(await n.evaluate(()=>Sammel.on)&&await nie(n),'schaltet erst jetzt ein: nichts');await n.context().close();
const a=await auf({...ALT,an:false});await a.evaluate(()=>go('home'));ok(await nie(a),'früher einmal ausgeschaltet: nichts');await a.context().close();
ok(!err.length,'keine Seitenfehler '+err.slice(0,3));await b.close();console.log(bad?bad+' Fehler':'alles in Ordnung');process.exit(bad?1:0)})().catch(e=>{console.log('  FEHLER  Abbruch',e.message.slice(0,300));process.exit(1)});
