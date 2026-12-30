// Der Moment, in dem die Scheibe erkannt wird (js/scan.js): nur Anzeige, die Erkennung bleibt Punkt für Punkt gleich.
// Dieselben künstlichen Scheiben laufen einmal mit und einmal ohne js/scan.js durch den echten Ablauf.
// Aufruf: python3 -m http.server 8107 &  dann  node -r ./test/ohne-internet.js test/scan.js http://localhost:8107/   (BILD=Ordner legt Bilder ab, NUR=lesen|schau|maße)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8107/',B=process.env.BILD,NUR=process.env.NUR;
const lies=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),src=lies('../index.html'),V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
// Szene, Pfeile und Kamera-Nachbildung aus test/camgame.js, hier mit wählbarem Blickwinkel
const cg=lies('camgame.js'),teil=cg.slice(cg.indexOf('/* --- Szene rendern'),cg.indexOf('let fails=0')),welt=w=>new Function('V','W','H',teil.replace('camera(35,10,1000)',`camera(${w})`)+';return{scene,scenes,at,MOCK}')(V,960,540);
// Bild drehen oder verschieben (Handy schief, Scheibe am Rand)
const dreh=(b,grad,dx)=>{const o=Buffer.alloc(b.length,120),c=Math.cos(grad*Math.PI/180),s=Math.sin(grad*Math.PI/180);for(let y=0;y<540;y++)for(let x=0;x<960;x++){const u=x-480,v=y-270,a=Math.round(480+u*c+v*s-dx),q=Math.round(270-u*s+v*c),i=(y*960+x)*4;if(a>=0&&q>=0&&a<960&&q<540)b.copy(o,i,(q*960+a)*4,(q*960+a)*4+4);o[i+3]=255}return o};
const a=welt('35,10,1000'),w2=welt('-20,6,1050'),SZ={};a.scene([]);w2.scene([]);
SZ.a=a.scenes.leer;SZ.b=w2.scenes.leer;SZ.schief=dreh(a.scenes.leer,16,0);SZ.rand=dreh(a.scenes.leer,0,-330);
const PF=[a.at(20,3),a.at(5,1),a.at(11,2)];for(let i=1;i<=3;i++)SZ['p'+i]=a.scenes[a.scene(PF.slice(0,i))];
let f=0,n=0;const err=[],ok=(c,t)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
(async()=>{const b=await chromium.launch();
const neu=async({mit=true,w=390,h=844,q='',...o}={})=>{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',...o});if(!mit)await c.route(/js\/scan\.js/,r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
  await c.route('**/__f/*',r=>r.fulfill({status:200,body:SZ[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));await c.addInitScript(a.MOCK);
  await c.addInitScript(()=>{localStorage.setItem('180.tips','{"home":1,"game":1,"play":1,"pad":1,"cam":1}');localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}));
    document.addEventListener('DOMContentLoaded',()=>{if(!window.Scan)return;window.LOG=[];const d=Scan.da;Scan.da=function(x){const r=d.apply(this,arguments);LOG.push([x,Scan.gross(),!!document.getElementById('scanFx')]);return r}})});
  const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());await p.goto(U+q);if(!q){await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForFunction(()=>view==='home')}return p};
const zeig=(p,k)=>p.evaluate(k=>__cam.show(k),k),start=async(p,k)=>{await zeig(p,k);await p.waitForTimeout(500);await p.evaluate(()=>{camFrom='home';go('camera')});await p.click('[data-act=camOn]')};
const gefunden=p=>p.waitForFunction(()=>/^(Scheibe (?!gefunden)|Die Scheibe ist .* abgeschnitten|Die Scheibe ragt)/.test($('camMsg').textContent));

if(!NUR||NUR==='lesen'){console.log('Erkennung mit und ohne Schau');
const erg={};for(const k of['a','b','schief','rand'])for(const mit of[false,true]){const p=await neu({mit});await start(p,k);await gefunden(p);const r=await p.evaluate(()=>({pts:JSON.stringify(Cam.pts),msg:$('camMsg').textContent,log:window.LOG,gross:window.Scan?.gross()}));
  if(k==='a'){await p.click('[data-act=camOk]');await p.waitForFunction(()=>Cam.on);r.cal=await p.evaluate(()=>JSON.stringify([Cam.pts,store.get('cal',null).pts]));
    await p.evaluate(()=>startGame('x01',{start:301,out:2,legs:1},[{kind:'g',name:'Tom'},{kind:'g',name:'Mia'}]));await p.waitForFunction(()=>Cam.st==='ready');
    for(let i=1;i<=3;i++){await zeig(p,'p'+i);await p.waitForFunction(i=>G.turn.length>=i,i);await p.waitForTimeout(1300)}r.pf=await p.evaluate(()=>G.turn.map(d=>lab(d)+' '+d.src).join(', '));r.ebene=await p.evaluate(()=>!!$('scanFx')||!!$('scanSuch'))}
  erg[k+mit]=r;await p.context().close()}
for(const k of['a','b','schief','rand'])ok(erg[k+true].pts===erg[k+false].pts&&erg[k+true].msg===erg[k+false].msg,`Szene ${k}: dieselben vier Punkte, derselbe Hinweis ${erg[k+true].pts}`);
ok(erg.atrue.cal===erg.afalse.cal,'nach „Übernehmen“ dieselbe Einrichtung');ok(erg.atrue.pf===erg.afalse.pf,`dieselben drei Pfeile gelesen: mit ${erg.atrue.pf}, ohne ${erg.afalse.pf}`);ok(!erg.atrue.ebene,'im Spiel liegt nichts von der Schau');
for(const k of['a','b'])ok(erg[k+true].log[0]?.[0]==='voll'&&erg[k+true].log[0][1],`Szene ${k}: große Schau`);
for(const k of['schief','rand'])ok(!(erg[k+true].log||[]).some(l=>l[1]||l[2]),`Szene ${k}: kein Jubel (${erg[k+true].msg.slice(0,60)})`)}

if(!NUR||NUR==='schau'){console.log('Schau');
// Der Fächer steht nur gut eine Sekunde. Auf einem langsamen Rechner ist er vorbei, bevor der Test nachsieht. Darum schreibt die Seite selbst mit
{const p=await neu();await p.evaluate(()=>{new MutationObserver(()=>{const s=$('scanSuch');if(s)window.FAECHER={pe:getComputedStyle(s).pointerEvents,y:$('camView').getBoundingClientRect().top}}).observe(document.body,{childList:true,subtree:true,characterData:true})});
  await start(p,'a');await p.waitForTimeout(+process.env.WARTE||0);await gefunden(p);const F=await p.evaluate(()=>window.FAECHER),y0=F?.y;ok(F?.pe==='none','Suche sichtbar und nicht im Weg');
  const y1=await p.evaluate(()=>$('camView').getBoundingClientRect().top);ok(Math.abs(y1-y0)<1,`Bild springt nicht (${y0} ${y1})`);
  await p.evaluate(()=>{window.OKS=0;const o=ACT.camOk;ACT.camOk=function(){OKS++;OKG=Scan.gross();return o.apply(this,arguments)}});await p.evaluate(()=>Scan.neu());await p.evaluate(()=>Scan.da('voll'));await p.click('[data-act=camOk]');ok(await p.evaluate(()=>OKS===1&&!Scan.gross()),'„Leere Scheibe übernehmen“ geht mitten in der Schau, sie endet');await p.waitForFunction(()=>Cam.on);
  await p.evaluate(()=>{if(view!=='camera')go('camera');Scan.neu();Scan.da('voll')});ok(await p.evaluate(()=>Scan.gross()),'Schau läuft');await p.locator('#camView').click({position:{x:10,y:10}});ok(await p.evaluate(()=>!Scan.gross()&&!$('scanFx')),'Tipp ins Bild beendet sie');
  await p.evaluate(()=>{Scan.neu();Scan.da('voll')});await p.keyboard.press('Shift');ok(await p.evaluate(()=>!Scan.gross()),'Taste beendet sie');
  await p.evaluate(()=>{Cam.on=false;LOG.length=0});await p.evaluate(()=>CamAuto.find(true));ok(await p.evaluate(()=>LOG.length&&LOG.every(l=>!l[1])),'zweites Finden: nur kurzes Aufleuchten');
  ok(await p.evaluate(async()=>{const o=Vision.auto;Vision.auto=function(){return{...o.apply(this,arguments),fine:false}};Scan.neu();LOG.length=0;await CamAuto.find(true);Vision.auto=o;return LOG[0][0]==='fast'&&!LOG[0][2]&&/grob erkannt/.test($('camMsg').textContent)}),'grob erkannt: kein Jubel');
  await p.evaluate(()=>CamAuto.find(true));
  await p.waitForFunction(()=>!Scan.gross()&&!$('scanFx'));ok(true,'danach ist die Ebene weg');
  {const l=await p.evaluate(async()=>{Scan.neu();LOG.length=0;await CamAuto.find(true);Scan.weg();const r=[];for(const d of[0,40]){Cam.pts.forEach(q=>q[0]+=d);Scan.da('voll');r.push(!!$('scanFx'));Scan.weg()}Cam.pts.forEach(q=>q[0]-=40);return r});ok(!l[0]&&l[1],'stilles Nachsuchen: leuchtet nur, wenn das Netz gewandert ist')}
  // Kamera meldet Zoom, verstellt ihn aber nicht, und die Scheibe fehlt: Der Fächer darf das Netz nicht auf Dauer verdecken
  {await p.evaluate(async()=>{window.ZA=Vision.auto;window.ZS=CamZoom.scan;CamZoom.scan=async()=>true;Vision.auto=()=>({ok:false,why:'Ellipse'});Scan.neu();Scan.nichts();await CamAuto.find(true);Scan.such(true)});const an=await p.evaluate(()=>!!$('scanSuch'));await p.waitForTimeout(6500);
    const aus=await p.evaluate(()=>{Vision.auto=ZA;CamZoom.scan=ZS;return!$('scanSuch')});ok(an&&aus,'Suche ohne Antwort: der Fächer hört von selbst auf');await p.evaluate(()=>CamAuto.find(true));await p.evaluate(()=>Scan.weg())}
  {const zeit=async ms=>p.evaluate(async ms=>{let an=true;const raf=()=>{if(!an)return;const t=performance.now();while(performance.now()-t<ms);requestAnimationFrame(raf)};raf();Scan.neu();Scan.da('voll');await new Promise(r=>setTimeout(r,1000));an=false;const s=Scan.stufe(),g=Scan.gross();Scan.weg();Scan.neu();return{s,g}},ms);
    const l=await zeit(70);ok(l.s===2&&l.g,'sehr langsames Gerät: nur noch Netz und Schild')}
  ok(await p.evaluate(()=>{const bild=()=>{const d=wx.getImageData(0,0,work.width,work.height).data;let h=0;for(let i=0;i<d.length;i++)h=(h*31+d[i])|0;return h},pts=JSON.stringify(Cam.pts),v=bild();for(let t=0;t<2100;t+=70){Scan.probe('gross',t);if(bild()!==v)return false}Scan.weg();return JSON.stringify(Cam.pts)===pts}),'gelesenes Bild und Cam.pts bleiben während der ganzen Schau unverändert');
  await p.evaluate(()=>{Scan.neu();const o=Vision.homog;let z=0;Vision.homog=function(){if(++z>2)throw Error('Probe');return o.apply(this,arguments)};Scan.da('voll');setTimeout(()=>Vision.homog=o,100)});await p.waitForTimeout(300);ok(await p.evaluate(()=>!Scan.gross()&&view==='camera'),'Fehler beim Zeichnen beendet nur die Schau');await p.context().close()}
{const p=await neu({reducedMotion:'reduce'});await start(p,'a');await p.waitForFunction(()=>window.LOG.length);const r=await p.evaluate(()=>({l:LOG[0],i:!!$('scanSuch')}));ok(r.l[1]&&!r.i,'reduzierte Bewegung: ruhige Fassung');if(B){await p.evaluate(()=>{Scan.probe('ruhe',900);overlay()});await p.screenshot({path:B+'/ruhig.png'})}await p.context().close()}}

if(!NUR||NUR==='maße'){console.log('Größen und Geräte');
for(const[w,h,q]of[[390,844],[320,568],[844,390],[820,1180],[1180,820],[1440,900],[390,844,'?cam=123456#k=AAAAAAAAAAAAAAAAAAAAAA'],[844,390,'?cam=123456#k=AAAAAAAAAAAAAAAAAAAAAA']]){const p=await neu({w,h,q:q||'',hasTouch:w<1200});
  if(q){await zeig(p,'a');await p.waitForFunction(()=>view==='camlink');await p.waitForTimeout(500);await p.evaluate(()=>ACT.clDStart())}else await start(p,'a');
  await p.waitForFunction(()=>window.LOG.length);const g=await p.evaluate(()=>LOG[0][1]);
  const r=await p.evaluate(()=>{Scan.probe('gross',1650);overlay();const a=$('scanFx').getBoundingClientRect(),c=$('camView').getBoundingClientRect();return[a.x-c.x,a.y-c.y,a.width-c.width,a.height-c.height,document.documentElement.scrollWidth-innerWidth].map(Math.round)});
  // Das Schild ist die größte gelbe Fläche: ganz sichtbar und auf keiner Zahl
  const sch=await p.evaluate(()=>{const c=$('scanFx'),q=c.width/c.clientWidth,x=c.getContext('2d'),o=CanvasRenderingContext2D.prototype,alt=o.roundRect;let k=null;o.roundRect=function(X,Y,W,H){const m=this.getTransform(),a=m.transformPoint({x:X,y:Y}),b=m.transformPoint({x:X+W,y:Y+H});k=[a.x/q,a.y/q,b.x/q,b.y/q];return alt.apply(this,arguments)};Scan.probe('gross',1650);o.roundRect=alt;
    const v=$('camView').getBoundingClientRect(),t=$('cTools').getBoundingClientRect(),M=Vision.homog(Vision.ref,Cam.pts),z=v.width/work.width,zu=ORDER.filter((n,i)=>{const a=i*Math.PI/10,p=Vision.map(M,199*Math.sin(a),199*Math.cos(a)).map(u=>u*z);return p[0]>k[0]-4&&p[0]<k[2]+4&&p[1]>k[1]-4&&p[1]<k[3]+4});
    const u=v.top+k[3],leiste=t.left<v.right&&t.right>v.left;return{zu,sicht:v.top+k[1]>=0&&u<=innerHeight&&(!leiste||u<=t.top),h:Math.round(k[3]-k[1])}});
  ok(!sch.zu.length&&sch.sicht&&sch.h>=30,`${w}x${h}${q?' Kamera-Handy':''}: Schild ganz sichtbar, keine Zahl verdeckt, ${sch.h} px hoch ${sch.zu}`);
  ok(g&&r.slice(0,4).every(v=>Math.abs(v)<=1)&&r[4]<=0,`${w}x${h}${q?' Kamera-Handy':''}: Schau läuft und liegt genau auf dem Bild ${r}`);if(B)await p.screenshot({path:`${B}/m-${w}${q?'-kam':''}.png`});await p.context().close()}}
ok(!err.length,'keine Fehler auf der Seite '+err.slice(0,2).join(' | '));
await b.close();console.log(f?`${f} von ${n} FEHLER`:`alles ok (${n})`);process.exit(f?1:0)})().catch(e=>{console.log('ABBRUCH',String(e).slice(0,600));process.exit(1)});
