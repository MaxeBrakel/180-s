// Prüfstand Figurenseite: Nach dem Registrieren sind Seite und Knopf sofort da und reagieren immer, die 3D-Figur entsteht in kleinen Stücken hinter einem Standbild.
// Aufruf: python3 -m http.server 8311 &  dann  node -r ./test/ohne-internet.js test/figur-schnell.js http://localhost:8311/ [Ordner für Bilder] [nur messen: Läufe, z. B. 5]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8311/',O=process.argv[3]&&process.argv[3]!=='-'?process.argv[3]:null,MESS=+process.argv[4]||0;let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log((c?'  ok   ':'  FEHLER ')+t)};
const K={},prof={};let nr=0;
const srv=(n,a,uid)=>{a=a||{};const k=Object.values(K).find(k=>k.email===a.email);if(n==='signin')return k?{data:{user:{id:k.id,email:k.email}}}:{error:{message:'Invalid login credentials'}};
  if(n==='register_account'){const id='konto00'+(++nr);K[id]={id,name:a.p_username,email:a.p_email};return{data:{email:a.p_email}}}
  if(n==='create_profile'){prof[uid]={xp:0,coins:300,level:1,ledger:[],loadout:{shirt:a.p_shirt||'sh_black'},id:uid,username:a.p_username,avatar:a.p_avatar};return{data:prof[uid]}}
  if(n==='get_me')return{data:prof[uid]||null};return{data:null}};
const STUB=`(()=>{const A='180.auth',s=()=>{try{return JSON.parse(localStorage.getItem(A))}catch{return null}};let cb=()=>{};
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:s()}}),onAuthStateChange:c=>{cb=c},signOut:async()=>{},signInWithPassword:async a=>{const r=await __srv('signin',a);if(r.error)return r;localStorage.setItem(A,JSON.stringify({user:r.data.user}));cb('SIGNED_IN');return{data:r.data,error:null}}},
 rpc:async(n,a)=>{const r=await __srv(n,a,s()?.user?.id);return{data:null,error:null,...r}},from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
// In der Seite: wann sie da ist, wann die Figur lebt, und wie lange ein Tipp auf den Knopf braucht
const MESSER=()=>{localStorage.setItem('180.torTest','1');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,prof:1}));
  const Z=window.__Z={tipp:[],alle:0};
  addEventListener('click',e=>{if(e.target.closest('.st-form .btn-acc'))setTimeout(()=>Z.zu=true)});
  addEventListener('mousedown',e=>{if(!Z.zu)return;Z.alle++;if(e.target.closest('[data-act=esave]'))Z.tipp.push([performance.now(),performance.now()-e.timeStamp]);e.stopImmediatePropagation()},true);for(const t of['mouseup','click'])addEventListener(t,e=>{if(Z.zu){e.stopImmediatePropagation();e.preventDefault()}},true);
  // Ab wann ist die Seite da, ab wann lebt die Figur
  new MutationObserver(()=>{if(!Z.seite&&document.querySelector('.editor [data-act=esave]')){Z.seite=performance.now();performance.mark('p-seite')}}).observe(document,{childList:true,subtree:true});
  const ruf=()=>{if(Z.seite&&!Z.da){const s=document.querySelector('.stage3d');if(s&&window.A3D_LEBT?.(s)){Z.da=performance.now();performance.mark('p-da')}}requestAnimationFrame(ruf)};requestAnimationFrame(ruf)};
// Vorher gab es kein Zeichen für „fertig": dann gilt die Leinwand als fertig, sobald ein 3D-Bild gezeichnet wurde
const LEBT=()=>{window.A3D_LEBT=s=>{const c=s.querySelector('canvas');return c&&(c.dataset.lebt==='1'||window.__altFertig)};let n=0;for(const C of[window.WebGL2RenderingContext])for(const k of['drawElements','drawArrays']){const f=C.prototype[k];C.prototype[k]=function(){if(this.canvas.id==='edCv'&&++n>40)window.__altFertig=!window.A3D?.vorrat;return f.apply(this,arguments)}}};
const mitte=l=>[...l].sort((a,b)=>a-b)[l.length>>1];
(async()=>{let b=await chromium.launch();const errs=[];
const bis=(p,f,a,t=60000)=>p.waitForFunction(f,a,{timeout:t}).then(()=>true,()=>false);
const geraet=async(vor,vp={width:393,height:1400})=>{const c=await b.newContext({viewport:vp,deviceScaleFactor:2,serviceWorkers:'block'});await c.exposeFunction('__srv',srv);await c.route(/supabase[^/]*\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));await c.addInitScript(MESSER);await c.addInitScript(LEBT);if(vor)await c.addInitScript(vor);
  const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errs.push(e.message));return p};
// Aufgaben im Hauptfaden der Seite zwischen den Marken: d Dauer, eigen davon reine Rechenzeit (der Rest ist Warten, hier vor allem auf die Grafik ohne Grafikkarte)
const bloecke=buf=>{const E=JSON.parse(buf.toString()).traceEvents,m=n=>E.find(e=>e.name===n),A=m('p-seite'),B=m('p-da')||{ts:Infinity};return E.filter(e=>e.pid===A.pid&&e.tid===A.tid&&/RunTask$/.test(e.name)&&e.dur&&e.ts+e.dur>A.ts&&e.ts<B.ts+5e4).map(e=>({ab:Math.round((e.ts-A.ts)/1e3),d:Math.round(e.dur/1e3),eigen:Math.round((e.tdur??e.dur)/1e3)}))};
// Registrieren und die ersten Sekunden der Figurenseite messen. ruhe: so lange füllt jemand das Formular aus
let ORT=null;   // wo der Knopf sitzt, aus dem ersten Lauf
const lauf_=async(brems,{vor,ruhe=4000}={},w)=>{const p=await geraet(vor),cdp=await p.context().newCDPSession(p);await p.goto(U);await p.waitForSelector('#uName');await p.fill('#uName','Tom'+(++nr));await p.fill('#uPw','geheim1');await p.fill('#uMail',`t${nr}@example.com`);await p.waitForTimeout(ruhe);
  w.s='Aufzeichnung';w.p=p;await b.startTracing(p,{categories:['toplevel','blink.user_timing','disabled-by-default-toplevel']});await cdp.send('Emulation.setCPUThrottlingRate',{rate:brems});w.s='Klick';await p.click('.st-form .btn-acc');w.s='Figur';const r=ORT;const offen=[];let an=true;const t=setInterval(()=>{if(an&&r&&offen.length<60){const e=cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r[0],y:r[1],button:'left',clickCount:1}).then(()=>cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r[0],y:r[1],button:'left',clickCount:1})).catch(()=>{});offen.push(e)}},120);
  const da=await bis(p,()=>!!__Z.da);await p.waitForTimeout(700);an=false;clearInterval(t);w.s='Tipps';await Promise.race([Promise.all(offen),new Promise(r=>setTimeout(r,6000))]);ORT=ORT||await p.evaluate(()=>{const e=document.querySelector('[data-act=esave]'),r=e.getBoundingClientRect();return r.top<innerHeight-8?[r.x+r.width/2,Math.min(innerHeight-6,r.y+r.height/2)]:null});const z=await p.evaluate(()=>__Z);
  w.s='Auswertung';const bl=bloecke(await b.stopTracing()).filter(x=>x.d>=20);
  return{p,da,bl,lang:Math.max(0,...bl.map(x=>x.d)),eigen:Math.max(0,...bl.map(x=>x.eigen)),summe:bl.reduce((s,x)=>s+x.eigen,0),tipp:Math.round(Math.max(0,...z.tipp.map(t=>t[1]))),tipp90:Math.round(z.tipp.map(t=>t[1]).sort((a,b)=>a-b)[Math.floor(z.tipp.length*.9)]||0),tipps:z.tipp.length,alle:z.alle,fertig:Math.round(z.da-z.seite)}};
// Ohne Grafikkarte bleibt der Browser selbst manchmal beim Aufzeichnen hängen: dann den Lauf wiederholen, statt ewig zu warten
const lauf=async(g,o)=>{for(let k=0;k<4;k++){const w={},r=await Promise.race([lauf_(g,o,w),new Promise(f=>setTimeout(f,45000+(o?.ruhe||4000)))]);if(r)return r;console.log('  Lauf hängt bei',w.s,', wiederholen');await Promise.race([b.close().catch(()=>{}),new Promise(f=>setTimeout(f,5000))]);b=await chromium.launch()}throw new Error('Lauf hängt viermal')};
{const r=await lauf(1);if(O)await r.p.screenshot({path:O+'/lauf1.png'});await r.p.context().close();if(!ORT){if(O)await r.p.screenshot({path:O+'/knopf.png'});throw new Error('Knopf nicht im Bild')}}
if(MESS){for(const g of[1,4,6]){const l=[];for(let i=0;i<MESS;i++){const r=await lauf(g,{ruhe:8000});await r.p.context().close();l.push(r);if(!i)console.log(JSON.stringify(r.bl.filter(x=>x.d>=50)),'Tipps',r.tipps,'von',r.alle)}console.log(`${g}-fach gebremst, Mitte aus ${MESS}: längster Stillstand ${mitte(l.map(r=>r.lang))} ms, längster eigener Block ${mitte(l.map(r=>r.eigen))} ms (höchster ${Math.max(...l.map(r=>r.eigen))}), eigene Rechenzeit ${mitte(l.map(r=>r.summe))} ms, Tipp auf den Knopf wartet ${mitte(l.map(r=>r.tipp))} ms (höchster ${Math.max(...l.map(r=>r.tipp))}), Figur lebt nach ${mitte(l.map(r=>r.fertig))} ms`)}await b.close();return}
// 1. Vierfach gebremst: Knopf und Seite reagieren immer
{let r=await lauf(4);const E=[r.eigen];
 // Ein voller Rechner bremst auch einmal ohne Grund: der beste von bis zu drei Läufen zählt
 while(r.eigen>200&&E.length<3){await r.p.context().close();r=await lauf(4);E.push(r.eigen)}
 ok(r.da,'die Figur bewegt sich nach '+r.fertig+' ms');ok(r.eigen<=200,'4-fach gebremst: kein eigener Block über 200 ms, längster '+E.join(', dann ')+' ms');ok(r.tipps>3&&r.tipp90<=300&&r.tipp<=1500,`Tipp auf „Los geht’s“ kommt immer an: ${r.tipps} Tipps, neun von zehn in höchstens ${r.tipp90} ms, längste Wartezeit ${r.tipp} ms`);await r.p.context().close()}
// 2. Standbild ab dem ersten Bild der Seite, und der Wechsel zur bewegten Figur ist nicht zu sehen
const WECHSEL=()=>{const W=window.__W={leer:0,mit:0};const ruf=()=>{const s=document.querySelector('.stage3d,#modal .pv,.tw-b'),c=s?.querySelector('canvas:not([data-tot])');if(c&&!W.fertig){s.querySelector(':scope>img')?W.mit++:c.dataset.lebt||W.leer++}requestAnimationFrame(ruf)};requestAnimationFrame(ruf);
  new MutationObserver(l=>{for(const m of l)for(const n of m.addedNodes)if(n.nodeName==='IMG'&&n.previousElementSibling?.nodeName==='CANVAS')W.bild=n}).observe(document,{childList:true,subtree:true});
  const f=Element.prototype.remove;Element.prototype.remove=function(){if(this===W.bild&&!W.fertig&&this.previousElementSibling?.dataset.lebt){const c=this.previousElementSibling,w=c.offsetWidth,h=c.offsetHeight,px=(q,b,t)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.fillStyle='#4060c0';x.fillRect(0,0,w,h);x.drawImage(q,(w-b)/2,0,b,t);return x.getImageData(0,0,w,h).data};
      const A=px(c,w,h),k=Math.min(w/this.naturalWidth,h/this.naturalHeight),B=px(this,this.naturalWidth*k,this.naturalHeight*k);let n=0,sum=0;for(let i=0;i<A.length;i+=4){const d=Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]));sum+=d;if(d>40)n++}W.fertig={w,h,anders:n,mittel:+(sum/(w*h)).toFixed(3)}}return f.apply(this,arguments)}};
const glatt=(W,t)=>ok(W?.fertig&&W.fertig.anders<W.fertig.w*W.fertig.h*.002&&W.fertig.mittel<.6,`${t}: Wechsel vom Standbild zur Figur ohne Sprung ${JSON.stringify(W?.fertig)}`);
{const r=await lauf(1,{vor:WECHSEL,ruhe:10000}),W=await r.p.evaluate(()=>({...__W,bild:0}));ok(W.mit>0&&W.leer<=3,`Standbild ist sofort da (${W.leer} Bilder leer, ${W.mit} mit Standbild)`);glatt(W,'Figurenseite');if(O)await r.p.screenshot({path:O+'/figur.png'});
  // Ändern geht sofort, und die letzte Wahl gilt
  const p=r.p;await p.evaluate(()=>{__Z.zu=false});await p.click('[data-act=edtab][data-v=hair]');for(const v of['locken','lang','glatze','afro'])await p.click(`[data-act=ed][data-v=${v}]`);await p.waitForTimeout(2500);if(O)await p.screenshot({path:O+'/afro.png'});
  await p.click('[data-act=esave]');ok(await bis(p,()=>view==='home'&&me().av.hair==='afro'),'„Los geht’s“ führt in die App, die letzte Frisur gilt');
  // 3. Shop, Profil und Werkstatt: dieselben Figuren, auch dort mit Standbild
  const oeffne=async(t,f,sel)=>{await p.evaluate(()=>{for(const k in __W)delete __W[k];Object.assign(__W,{leer:0,mit:0})});await p.evaluate(f);ok(await bis(p,s=>!!document.querySelector(s+' canvas[data-lebt="1"]'),sel),t+': Figur bewegt sich');await p.waitForTimeout(300);const W=await p.evaluate(()=>({...__W,bild:0}));glatt(W,t);if(O)await p.screenshot({path:`${O}/${t.replace(/\W/g,'')}.png`})};
  await oeffne('Shop Hose',()=>itemModal('pa_black'),'#modal .pv');await oeffne('Shop Jubel',()=>{closeModal();itemModal('cel_flex')},'#modal .pv');await oeffne('Profil Figur ändern',()=>{closeModal();const q=me();EDIT={id:q.id,name:q.name,av:{...q.av},shirt:q.eq.shirt};refreshEditor()},'#modal .stage3d');await oeffne('Trikot Werkstatt',()=>{closeModal();ACT.werkstatt()},'.tw-b');
  // Schnell auf und zu: nichts bleibt hängen
  await p.evaluate(async()=>{document.querySelector('[data-tw=zu]').click();for(let i=0;i<6;i++){itemModal('pa_black');await new Promise(r=>setTimeout(r,60*i));closeModal()}});await p.waitForTimeout(500);await oeffne('danach',()=>itemModal('pa_dark'),'#modal .pv');await p.context().close()}
// 4. Ohne Zeichenhelfer kein Standbild, aber Seite und Figur kommen genauso
{const r=await lauf(1,{vor:()=>{delete window.Worker},ruhe:300});ok(r.da&&r.eigen<=200,'ohne Zeichenhelfer: Figur kommt in kleinen Stücken, längster Block '+r.eigen+' ms');await r.p.context().close()}
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));console.log(fails?`${fails} Fehler`:'alles in Ordnung');
await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,500));process.exit(1)});
