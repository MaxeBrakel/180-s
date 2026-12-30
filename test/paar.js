// Vergleich lebt (js/paar.js): Die zwei Figuren begrüßen sich und reagieren aufeinander, ohne dass sich etwas verschiebt.
// Aufruf: node test/paar.js http://localhost:8099/ [Ordner für Bilder]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))};
const L='aaaaaaaa-0000-4000-8000-000000000001',W={m:{x:64,p:93312,d:5760,da:310,dh:87,v:3,h:116,s:52,g:29}};W.t=W.m;let bil=[3,1],mitProfil=false;
const AV={skin:'#efb488',hair:'zopf',hc:'#8a3f1c',g:'f',w:.45,h:.5},F={id:'f1',name:'Mika',av:{skin:'#f1c7a0',hair:'afro',hc:'#5b3a1e',g:'m',w:1,h:.3,glasses:'brille'},eq:{shirt:'sh_konfetti'}};
const srv=n=>({data:n==='freund_profil'?{level:7,eq:{},ach:['first'],own:[]}:n==='freunde_liste'?{...(mitProfil?{zeig:true}:{}),ich:W,freunde:[{...F,...W,bil,...(mitProfil?{zeigt:true,du:null}:{})}],ein:[],aus:[],block:[]}:n==='get_me'?{id:L,username:'Juna',avatar:AV,xp:500,coins:300,ledger:[],has_pin:true}:{error:'nein'},error:null,status:200});
const STUB=`(()=>{const q=()=>{const o=new Proxy(function(){},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve({data:[],error:null}).then(a,b):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'${L}',email:'x@spieler.invalid'}}}}),onAuthStateChange(){},signOut:async()=>{}},rpc:n=>window.__srv(n),from:q,channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){},track(){},send(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const start=async(ruhig,karte)=>{const c=await b.newContext({viewport:{width:390,height:664},serviceWorkers:'block',reducedMotion:ruhig?'reduce':'no-preference'});await c.route(/supabase\.co\//,r=>r.abort());await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));
  await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  await c.exposeFunction('__srv',srv);const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(U);await p.waitForFunction(()=>window.CL?.ready&&!CL.busy,null,{timeout:60000});
  // Testrechner haben keine Grafikkarte und wären sonst zu langsam
  if(karte)await p.evaluate(()=>{Paar.ohneKarte=()=>false;Paar.grenze=1e9});await p.evaluate(()=>Freunde.holen(true));return p};
const auf=async p=>{await p.evaluate(()=>{ACT.frAuf();document.querySelector('[data-act=frWer]').click()});await p.waitForFunction(()=>document.querySelectorAll('.fr-duell i>img:not([data-a3p])').length===2,null,{timeout:120000})};
const steht=p=>p.evaluate(()=>!document.querySelector('.fr-lebt')&&!Paar.lebt&&[...document.querySelectorAll('.fr-duell i>img')].every(i=>getComputedStyle(i).visibility==='visible'));
const lebt=p=>p.waitForFunction(()=>Paar.lebt?.da,null,{timeout:120000}).then(()=>true,()=>false);
const plaetze=p=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('.fr-vs *')].filter(e=>e.tagName!=='CANVAS').map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10))})));
// Eigene Uhr: Schleife anhalten und Bilder von Hand rechnen
const halt=p=>p.evaluate(()=>{const X=Paar.lebt;clearTimeout(X.uhr);cancelAnimationFrame(X.raf);X.lauf=true;X.vor=null});
const bis=(p,t)=>p.evaluate(t=>{const X=Paar.lebt;if(X.vor==null)Paar.takt(0);while(X.t<t&&Paar.lebt===X)Paar.takt(X.vor+Math.min(100,(t-X.t)*1000+.01));return X.fig.map(f=>f.g)},t);

console.log('Stehendes Bild, wo nichts laufen soll');
{const p=await start(true,true);await auf(p);await p.waitForTimeout(1500);ok(await steht(p),'Weniger Bewegung: das Bild steht');await p.context().close()}
{const p=await start(false,false);await auf(p);await p.waitForTimeout(4000);ok(await steht(p),'Rechner ohne Grafikkarte: das Bild steht');await p.context().close()}
{const p=await start(false,true);await p.evaluate(()=>{Paar.grenze=0});await auf(p);await p.waitForFunction(()=>Paar.lebt,null,{timeout:120000});await p.waitForFunction(()=>!Paar.lebt,null,{timeout:60000}).catch(()=>{});ok(await steht(p),'zu langsam: zurück zum Bild');
 await p.evaluate(()=>ACT.frZeit({dataset:{v:'t'}}));await p.waitForTimeout(2500);ok(await steht(p),'und es versucht es nicht noch einmal');await p.context().close()}

console.log('Begrüßung und Stand');
const p=await start(false,true);await auf(p);const vor=await plaetze(p),kreise=await p.evaluate(()=>[...document.querySelectorAll('.fr-duell i')].map(i=>i.getBoundingClientRect().toJSON()));
const foto=async()=>{const o=[];for(const k of kreise)o.push((await p.screenshot({clip:{x:k.x+8,y:k.y+8,width:k.width-16,height:k.height-16}})).toString('base64'));return o};
await p.evaluate(()=>{const s=document.createElement('style');s.id='aus';s.textContent='.fr-lebt{display:none!important}.fr-duell i>img{visibility:visible!important}';document.head.append(s)});const alt=await foto();await p.evaluate(()=>document.getElementById('aus').remove());
ok(await lebt(p),'die Figuren leben');await halt(p);
await p.evaluate(()=>{const X=Paar.lebt;X.t=0;X.vor=null;for(const q of X.fig){q.g=null;q.alt=null;q.rig.ruhe()}Paar.takt(0)});await p.waitForTimeout(150);const neu=await foto();
const abst=await p.evaluate(async([a,b])=>{const l=async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height).data};
  const o=[];for(let k=0;k<2;k++){const A=await l(a[k]),B=await l(b[k]);let s=0;for(let i=0;i<A.length;i++)s+=Math.abs(A[i]-B[i]);o.push(s/A.length*4/3)}return o},[alt,neu]);
ok(abst.every(d=>d<6),'das erste 3D-Bild ist das stehende Bild, kein Sprung',abst);console.log('       Abweichung',abst.map(d=>d.toFixed(1)).join(' und '),'von 255');ok(await p.locator('.fr-lebt').count()===1,'eine Fläche für beide');
await p.evaluate(()=>{Paar.lebt.plan=[[.25,0,'winken'],[1.15,1,'nicken'],[4,0,'stolz'],[4.9,1,'genervt']]});
ok((await bis(p,1))[0]==='winken'&&await p.evaluate(()=>{const[a,b]=Paar.lebt.fig;return a.rig.root.rotation.y>.2&&Math.abs(b.rig.root.rotation.y)<.12}),'links dreht sich hin und winkt');
ok((await bis(p,1.8))[1]==='nicken'&&await p.evaluate(()=>Paar.lebt.fig[1].rig.root.rotation.y<-.2),'rechts antwortet und dreht sich hin');ok(await plaetze(p)===vor,'in Bewegung verschiebt sich nichts, auch keine Höhe');
if(O)await p.locator('.fr-duell').screenshot({path:O+'/gruss.png'});
{const r=await bis(p,5.6);ok(r[0]==='stolz'&&r[1]==='genervt','wer führt, ist stolz, der andere genervt',r);if(O)await p.locator('.fr-duell').screenshot({path:O+'/fuehrt.png'})}
{const r=await p.evaluate(()=>{const X=Paar.lebt,o=[];let war=X.fig.map(q=>q.t0);while(X.t<60){Paar.takt(X.vor+100);X.fig.forEach((q,i)=>{if(q.g&&q.t0!==war[i]){o.push([+q.t0.toFixed(1),i,q.g]);war[i]=q.t0}})}return o});
 const erste=r.filter((x,i)=>!i||x[0]-r[i-1][0]>2),ab=erste.slice(1).map((x,i)=>x[0]-erste[i][0]);ok(ab.length>3&&ab.every(d=>d>=6&&d<=14.5),'danach nur ab und zu eine Geste, mit 6 bis 10 Sekunden Ruhe',erste);
 ok(erste.every((x,i)=>!i||x[1]!==erste[i-1][1]),'abwechselnd',erste)}
for(const[z,n]of[[[1,3],'er'],[[2,2],'gleich'],[[0,0],'neu']]){bil=z;await p.evaluate(()=>Freunde.holen(true));await p.waitForTimeout(300);ok(await p.evaluate(()=>Paar.lebt?.st)===n,`Stand ${z.join(' zu ')}: ${n}`)}

console.log('Antippen');
await halt(p);await p.evaluate(()=>{for(const q of Paar.lebt.fig)q.g=null;Paar.lebt.plan=[];Paar.lebt.vor=null;Paar.takt(0)});
await p.evaluate(()=>document.querySelectorAll('.fr-duell i')[1].dispatchEvent(new MouseEvent('click',{bubbles:true})));ok(await p.evaluate(()=>Paar.lebt.fig[1].g)!=='huch','der Tipp auf den Freund bleibt frei für sein Profil');
await p.locator('.fr-duell i').first().click();ok(await p.evaluate(()=>Paar.lebt.fig[0].g)==='huch','die eigene Figur reagiert einmal');
{const ms=await p.evaluate(()=>{const t=performance.now();return Paar.tipp(1).then(()=>performance.now()-t)});ok(ms>=400&&ms<2500,'vor dem Profil bleibt ein kurzer Moment',ms)}

console.log('Nichts steckt ineinander');
{const r=await p.evaluate(()=>{const schlecht=[],V=new THREE.Vector3(),K=A3D.teile;let n=0;
 for(const[av,sh]of[[{g:'m',hair:'afro',w:1,h:0,jaw:1},'sh_konfetti'],[{g:'f',hair:'maehne',w:1,h:1},'sh_garde'],[{g:'m',hair:'lang',beard:'voll',w:0,h:0,jaw:1},'sh_black'],[{g:'f',hair:'bob',w:.5,h:.5},'sh_beach']])for(const s of[1,-1]){
  const rig=A3D.build({skin:'#efb488',hc:'#333',...av},{shirt:sh,head:'hd_phones'}),q={rig,s,tempo:1,mi:{},cam:new THREE.PerspectiveCamera(24,1,.1,100),y:3,h:1.5,z:0};rig.own=true;
  for(const k in Paar.GE)for(let t=0;t<Paar.GE[k].T;t+=.15){q.g=k;q.t0=3;q.alt=null;Paar.stelle(q,3+t,0);rig.root.updateMatrixWorld(true);n++;const P=['L','R'].map(a=>rig['hand'+a].getWorldPosition(new THREE.Vector3()));
    for(const h of P){V.copy(h);rig.teile.kopf.worldToLocal(V);const d=Math.hypot(V.x/1.12,V.y/1.05,V.z/1.0);if(d<1.04)schlecht.push([av.hair,s,k,+t.toFixed(1),+d.toFixed(2)])}
    if(P[0].distanceTo(P[1])<.38)schlecht.push([av.hair,s,k,+t.toFixed(1),'Hände',+P[0].distanceTo(P[1]).toFixed(2)])}
  K.dispose(rig.root)}return{n,schlecht:schlecht.slice(0,12),z:schlecht.length}});ok(r.n>800&&!r.z,'Hände bleiben weg vom Kopf und voneinander, bei jeder Geste und Figur',r)}

console.log('Akku und Aufräumen');
await p.evaluate(()=>{const X=Paar.lebt;clearTimeout(X.uhr);cancelAnimationFrame(X.raf);X.plan=[];X.naechste=1e9;for(const q of X.fig){q.g=null;q.alt=null}X.lauf=false;X.vor=null;X.an=false;window.__n=0;const r=X.r.render;X.r.render=function(){window.__n++;return r.apply(this,arguments)};document.dispatchEvent(new Event('visibilitychange'))});
await p.waitForTimeout(3000);{const n=await p.evaluate(()=>window.__n/2/3);ok(n>1&&n<=14,'in Ruhe höchstens 14 Bilder je Sekunde',n)}
{const c=await p.evaluate(()=>{const c=Paar.lebt.cv;window.__cv=c;ACT.frZeit({dataset:{v:'t'}});return new Promise(r=>queueMicrotask(()=>r([Paar.lebt?.cv===c,c.isConnected,!!c.parentNode?.classList.contains('lebt')])))});ok(c.every(Boolean),'neu gezeichnet: dieselbe Fläche, ohne Flackern',c)}
await p.evaluate(()=>{document.querySelector('.fr-duell').style.marginTop='3000px'});await p.waitForTimeout(900);const z=()=>p.evaluate(()=>window.__n),n1=await z();await p.waitForTimeout(900);ok(await z()===n1,'weggescrollt: Pause');
await p.evaluate(()=>{document.querySelector('.fr-duell').style.marginTop=''});await p.waitForTimeout(1500);ok(await z()>n1,'wieder da: läuft weiter');
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(300);const n2=await z();await p.waitForTimeout(700);ok(await z()===n2,'Seite nicht sichtbar: Pause');
await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await p.evaluate(()=>go('home'));await p.waitForTimeout(900);ok(await p.evaluate(()=>!Paar.lebt&&!window.__cv.isConnected),'Seite verlassen: aufgeräumt');
await auf(p);ok(await lebt(p),'beim nächsten Öffnen wieder da');await p.evaluate(()=>go('home'));
{const q=await p.evaluate(async()=>{ACT.frWer({dataset:{id:'f1'}});await new Promise(r=>setTimeout(r,450));go('home');await new Promise(r=>setTimeout(r,2500));return!Paar.lebt&&!document.querySelector('.fr-lebt')});ok(q,'schnell wieder weg: nichts bleibt liegen')}
await auf(p);await lebt(p);await p.evaluate(()=>{document.querySelector('.fr-duell').style.marginTop='3000px'});await p.waitForTimeout(900);
{const q=await p.evaluate(async()=>{const X=Paar.lebt,steht=!!X&&!X.an;go('home');await new Promise(r=>setTimeout(r,300));return[steht,!Paar.lebt,X&&!X.cv.isConnected]});ok(q.every(Boolean),'weggescrollt und dann weg: auch aufgeräumt',q)}
// Abbruch mitten im Bauen: Der Renderer geht so zurück, wie ihn der nächste Jubel braucht
{const q=await p.evaluate(async()=>{Paar.ende();const K=A3D.teile,alt=K.leinwand;let r=null;K.leinwand=function(){return r=alt.apply(this,arguments)};ACT.frWer({dataset:{id:'f1'}});for(let i=0;i<500&&!r;i++)await new Promise(f=>setTimeout(f,10));const mitten=!Paar.lebt;go('home');await new Promise(f=>setTimeout(f,2500));K.leinwand=alt;return[!!r&&mitten,r?.autoClear===true,r?.getScissorTest()===false,!Paar.lebt]});ok(q.every(Boolean),'Abbruch beim Bauen gibt die Fläche sauber zurück',q)}
// Mit Profil: Der Freund steckt in einem Knopf, die Fläche liegt weiter genau auf den Kreisen
{mitProfil=true;await p.evaluate(()=>Freunde.holen(true));await auf(p);ok(await lebt(p)&&await p.locator('.fr-duell .fr-prof').count()===1,'mit Profil leben die beiden auch');
 const r=await p.evaluate(()=>{const q=e=>e.getBoundingClientRect(),[a,b]=[...document.querySelectorAll('.fr-duell i')].map(q),c=q(document.querySelector('.fr-lebt'));return[c.left-a.left,c.right-b.right,c.top-a.top,c.top-b.top].map(v=>Math.abs(Math.round(v*10)/10))});ok(r.every(v=>v<=.6),'die Fläche sitzt auf beiden Kreisen',r);
 if(O)await p.locator('.fr-duell').screenshot({path:`${O}/profil-knopf.png`});
 await p.locator('.fr-duell i').first().click();ok(await p.evaluate(()=>Paar.lebt.fig[0].g==='huch'&&view==='freund'),'Tipp auf die eigene Figur: sie freut sich, die Seite bleibt');
 await p.waitForTimeout(1800);await p.locator('.fr-prof').click();const h=await p.evaluate(()=>[Paar.lebt?.fig[1].g,view]);ok(h[0]==='huch'&&h[1]==='freund','Tipp auf den Freund: erst reagiert er',h);
 ok(await p.waitForFunction(()=>view==='freundprofil'&&/Level 7/.test($('app').innerText),null,{timeout:15000}).then(()=>true,()=>false),'dann geht sein Profil auf');await p.waitForTimeout(900);ok(await p.evaluate(()=>!Paar.lebt),'die Fläche vom Vergleich ist aufgeräumt');
 await p.locator('.fr-zur').click();ok(await lebt(p),'zurück im Vergleich leben sie wieder')}
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})();
