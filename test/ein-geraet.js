// Gemerkte Kopplung, zweites Handy nicht da: Mit einem Tipp geht es am eigenen Gerät weiter. Aufruf: node test/ein-geraet.js URL [Bilderordner]
const{chromium}=require('/opt/node22/lib/node_modules/playwright');const U=process.argv[2],B=process.argv[3];let f=0;const ok=(n,x)=>{console.log((x?'ok   ':'FEHLT ')+n);if(!x)f++};
(async()=>{const b=await chromium.launch();
for(const[w,h]of[[393,700],[320,568],[844,390],[820,1180]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
await p.route(/supabase\.co/,r=>r.abort());await p.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,pad:1})));
await p.goto(U);await p.fill('#eName','Max');await p.evaluate(()=>ACT.esave());await p.waitForTimeout(600);
await p.evaluate(()=>{localStorage.setItem('180.camlink',JSON.stringify({room:true,cid:null,last:0}));localStorage.setItem('180.kamPaar',JSON.stringify({v:2,a:'A'.repeat(43),w:[],l:[]}))});await p.reload();await p.waitForTimeout(1200);
await p.locator('#camPill').tap();const k=p.locator('#clSolo');ok(`${w}x${h}: Knopf ist da`,await k.isVisible());
await k.scrollIntoViewIfNeeded();const r=await k.boundingBox();ok(`${w}x${h}: groß genug und im Bild (${Math.round(r.width)}x${Math.round(r.height)})`,r.height>=44&&r.x>=0&&r.x+r.width<=w);
if(B)await p.screenshot({path:`${B}/solo-${w}.png`});
await k.tap();await p.waitForTimeout(500);
ok(`${w}x${h}: eigene Kameraseite offen, Fenster zu`,await p.evaluate(()=>view==='camera'&&!!document.querySelector('[data-act=camOn]')&&!document.querySelector('#clModal')));
ok(`${w}x${h}: Kopplung vergessen, oben steht Kamera aus`,await p.evaluate(()=>!JSON.parse(localStorage.getItem('180.camlink')||'null')&&!localStorage.getItem('180.kamPaar')&&document.querySelector('#camPill').textContent==='Kamera aus'));
await p.reload();await p.waitForTimeout(800);await p.locator('#camPill').tap();await p.waitForTimeout(300);ok(`${w}x${h}: nach Neuladen kommt das Fenster nicht wieder`,!await p.locator('#clModal').count());
ok(`${w}x${h}: keine Fehler`,!err.length);await c.close()}
await b.close();console.log(f?f+' FEHLER':'ALLES GUT');process.exit(f?1:0)})()
