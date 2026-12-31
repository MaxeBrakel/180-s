/* 180's – Kamera-Einrichtung: Scheibe automatisch finden, dann fein nachjustieren (Punkt wählen, Pfeile, Zahlen drehen, Einrasten) */
(()=>{
let busy=false,sel=-1,soonT=0,rep=0,edits=0,located=false,prev=null;
const NAMES=['20|1','6|10','3|19','11|14'];
const TIP={'keine Scheibe gefunden':'Keine Scheibe gefunden. Die ganze Scheibe muss ins Bild und gut beleuchtet sein. Du kannst die vier Punkte auch von Hand ziehen.',
  'Rand unklar':'Die Scheibe ist nur teilweise zu sehen. Ganze Scheibe ins Bild bringen (Zoom „Weiter weg“) oder Punkte von Hand ziehen.',
  'Ellipse':'Die Scheibe ist schwer zu erkennen. Mehr Licht, weniger schräg oder Punkte von Hand ziehen.',
  'Muster unklar':'Scheibe gefunden, aber die Zahlen sind unklar. Lampe nah ans Handy oder Punkte von Hand ziehen.'};
// Auf welchen Seiten ist die Scheibe abgeschnitten (o: Vision.cut)? '' wenn sie ganz im Bild ist
const where=o=>o&&o.n>.02?['oben','unten','links','rechts'].filter(k=>o[k]>.004).join(' und '):'';
const turn=k=>`Dreh das Handy ein Stück nach ${k}, bis die ganze Scheibe im Bild ist.`;
// Hinweis zur abgeschnittenen Scheibe: passt sie in das Bild, hilft Drehen, sonst mehr Abstand. f: Ergebnis von CamZoom.fit
function hint(f){const o=f.ab,s=['oben','unten','links','rechts'].filter(k=>o[k]>.004);
  if(!s.length)return'';const both=o.oben>.004&&o.unten>.004||o.links>.004&&o.rechts>.004;
  return`Die Scheibe ist ${s.join(' und ')} abgeschnitten. `+(!both&&f.mid>=.93?turn(s.join(' und ')):f.own?'Tippe auf „Weiter weg“, bis die ganze Scheibe im Bild ist.':'Stell das Handy weiter weg, bis die ganze Scheibe im Bild ist.')}
async function find(manual){
  if(!Cam.stream||busy||!work.width||view!=='camera')return;
  // Nach Zoom aus dem Bild gerutschte Punkte wurden mittig neu angelegt: dann ganz neu suchen
  if(edits&&Cam.pts){const g=Cam.guess();if(Cam.pts.every((p,i)=>Math.hypot(p[0]-g[i][0],p[1]-g[i][1])<1))edits=0}
  // Von Hand gesetzte Punkte nicht ungefragt überschreiben
  if(!manual&&edits){drawCam('Deine Punkte bleiben. Liegt das Netz noch auf den Drähten? Sonst „Einrasten“ oder „Automatisch finden“ tippen.');return}
  // Stilles Nachsuchen lässt den Hinweis stehen, sonst wechselte er alle paar Sekunden hin und her
  busy=true;haendisch=false;const e0=edits;clearTimeout(reT);if(manual||!located&&!vergeblich)drawCam('Suche die Scheibe …');if(manual||!located)window.Scan?.such(true,manual);
  await new Promise(r=>setTimeout(r,40));
  let r;try{r=Vision.auto(wx.getImageData(0,0,work.width,work.height).data,work.width,work.height)}catch(e){r={ok:false,why:'Ellipse'}}
  busy=false;if(view!=='camera')return;
  if(!manual&&edits!==e0){window.Scan?.such(false);drawCam();return}// Während der Suche wurde von Hand geschoben
  if(r.ok){prev=manual&&Cam.pts?Cam.pts.map(p=>p.slice()):null;Cam.pts=r.pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]);if(Cam.on){Cam.on=false;drawPill()}sel=-1;located=true;edits=0;vergeblich=false;fehl=0;hatte=true;
    window.CamZoom?.found();const f=await(window.CamZoom?.fit(Cam.pts,manual)||{s:'ok'});if(view!=='camera')return;
    if(f.s==='zoom'){located=false;drawCam('Scheibe gefunden. Ich stelle den Zoom ein …');return r}
    drawCam(f.s==='raus'&&hint(f)||(Math.abs(r.roll)>12?'Scheibe erkannt, aber das Handy steht schief. Steht die 20 im Netz auf der echten 20? Sonst unten die Zahlen drehen.':'')||(f.s==='mitte'?`Scheibe erkannt, sie sitzt aber zu weit ${seite(f)} im Bild. Dreh das Handy ein Stück nach ${seite(f)}, dann liest die Kamera genauer.`
      :f.s==='max'?'Scheibe erkannt, sie ist aber klein im Bild. Stell das Handy näher heran, dann liest die Kamera genauer.':r.fine?`Scheibe erkannt. Liegt das gelbe Netz auf den Drähten und steht die 20 oben? Dann ${window.CamLink?.dev?'übernimm sie, hier oder am Spielgerät.':'„Leere Scheibe übernehmen“ tippen.'}`:'Scheibe grob erkannt. Bitte die vier Punkte prüfen und genau auf den äußeren Doppeldraht setzen.'));
    window.Scan?.da(!r.fine||Math.abs(r.roll)>12||f.s==='raus'||f.s==='mitte'?'fast':'voll');
    wache()}
  // Eben war sie noch zu sehen: Ein verwackeltes Bild verstellt den Zoom nicht, erst noch zweimal hinsehen
  else if(!manual&&hatte&&++fehl<3)soon(700);
  else if(hatte=false,await(window.CamZoom?.scan(manual,r.side)||false)){if(view==='camera')drawCam('Suche die Scheibe mit anderem Zoom …')}
  else if(view==='camera'){window.Scan?.nichts();if(r.side)drawCam(`Die Scheibe ragt ${r.side} aus dem Bild. ${turn(r.side)}`);else if(manual)drawCam(TIP[r.why]||TIP['Ellipse']);
  else sag(dunkel()?'Ich finde die Scheibe noch nicht, es ist zu dunkel. Mach mehr Licht an, ich suche weiter.':'Ich finde die Scheibe noch nicht und suche weiter. Sie muss ganz im Bild sein. Die vier Punkte kannst du auch ziehen.');
    vergeblich=true;wache()}
  return r}
// Nach Zoom/Linsenwechsel kurz warten, bis das Bild ruhig ist, dann neu suchen
const soon=(ms=900)=>{clearTimeout(soonT);soonT=setTimeout(()=>find(false),ms)};
window.CamAuto={find,soon,where};
// Nach dem Finden still weiter hinsehen: Solange das Netz auf der Scheibe liegt, ändert sich nichts, auch nicht bei Wackeln oder einer Hand davor. Neu gesucht wird erst, wenn die Scheibe wirklich woanders steht
let reT=0,vergeblich=false,haendisch=false,hatte=false,fehl=0,daneben=0,wegT=0,wort='',folgt=null;
const FARBE=.6;   // so viele Farbfelder müssen unter dem Netz stimmen, wie beim Übernehmen (Cam.check)
const seite=f=>Math.abs(f.dx)>Math.abs(f.dy)?f.dx<0?'links':'rechts':f.dy<0?'oben':'unten';
const sag=t=>{if(view==='camera'&&$('camMsg')?.textContent!==t)drawCam(t)};
const bild=()=>wx.getImageData(0,0,work.width,work.height).data;
const abstand=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(p[0]-b[i][0],p[1]-b[i][1])));
const passt=(P,d)=>Vision.verify(Vision.calibrate(P,work.width,work.height),d);
const rund=P=>P.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]);
const mitte=L=>L[0].map((_,i)=>[0,1].map(k=>L.reduce((a,q)=>a+q[i][k],0)/L.length));let schwung=[];
const eng=()=>Math.max(3,work.width/400);   // so viele Bildpunkte darf das Netz neben den Drähten liegen
function dunkel(){try{const d=bild();let s=0,n=0;for(let i=0;i<d.length;i+=4*997){s+=d[i]*.3+d[i+1]*.6+d[i+2]*.1;n++}return s/n<45}catch{return false}}
function genau(P,d){try{const r=Vision.refine(P,d,work.width,work.height);return r&&r.ok?r.pts:null}catch{return null}}
function wache(ms=located?1200:3500){clearTimeout(reT);reT=setTimeout(schau,ms)}
function schau(){if(view!=='camera'||!Cam.stream||Cam.on)return;if(Cam.waitT||warteT||edits||busy||sel>=0||drag>=0||document.hidden)return wache();
  if(!located)return find(false);
  let v=null,d,P,r;try{d=bild();v=passt(Cam.pts,d)}catch{}
  if(v==null&&!daneben&&!dunkel()&&!hatFarbe)return wache();   // Scheibe ohne erkennbare Farben: nicht zu prüfen
  if(v>=FARBE){hatFarbe=true;daneben=0;schwung=[];wegT=0;if(wort){const w=wort;wort='';sag(w)}
    // Etwas verrutscht und jetzt ruhig: Netz still nachziehen. Nicht mit einer Hand davor, sonst rastet es an ihrer Kante ein
    P=genau(Cam.pts,d);if(P&&abstand(P,Cam.pts)>2*eng()&&frei(P,d)){if(folgt&&abstand(P,folgt)<eng()){Cam.pts=rund(P);folgt=null}else folgt=P}else folgt=null;return wache(folgt?400:1200)}
  if(++daneben<2)return wache(500);
  try{r=Vision.auto(d,work.width,work.height)}catch{}
  // Nur ein Stück daneben, wie bei einem Handy, das schwingt: das Netz still in die Mitte legen, Hinweis und Zoom bleiben
  if(r&&r.ok&&(passt(r.pts,d)??0)>=FARBE&&abstand(r.pts,Cam.pts)<work.width*.05){schwung=[...schwung,r.pts].slice(-5);folgt=null;wegT=0;if(schwung.length>2){Cam.pts=rund(mitte(schwung));daneben=0;return wache()}return wache(350)}
  // Zweimal an derselben Stelle gesehen: Dort steht sie jetzt. Der alte Hinweis gilt nicht mehr
  if(r&&r.ok&&(passt(r.pts,d)??0)>=FARBE){if(folgt&&abstand(r.pts,folgt)<2*eng()||daneben>12){folgt=null;daneben=0;wegT=0;wort='';located=false;return find(false)}folgt=r.pts;return wache(400)}
  folgt=null;wegT=wegT||Date.now();const t=Date.now()-wegT;
  if(t>10000||r?.side&&t>1500){daneben=0;wegT=0;wort='';located=false;return find(false)}
  if(t>1500){wort=wort||$('camMsg')?.textContent;sag(dunkel()?'Jetzt ist es zu dunkel. Mach mehr Licht an, dann geht es weiter.':'Die Scheibe ist gerade nicht frei zu sehen. Geh kurz aus dem Bild, dann geht es weiter.')}
  wache(700)}

/* Antippen bringt das Handy zum Wackeln. Sitzt das Netz im Bild vom Tipp genau, geht es sofort weiter. Sonst wartet die Kamera, bis es ruhig ist:
   Die gefundene Lage bleibt, übernommen wird erst ein ruhiges Bild. Steht das Handy danach wirklich anders, wird die Scheibe dort neu gesucht.
   Schwingt es dauernd, zählt nach 2,5 Sekunden ein Bild aus der Mitte der Schwingung, das Mitschwingen gleicht danach der Wächter aus.
   Ohne erkennbare Farben (sehr dunkel) zählt nur, ob die Drähte passen. Ist gar nichts zu prüfen, geht es wie bisher weiter.
   true: kann übernommen werden, false: wird nicht ruhig, null: abgebrochen */
let warteT=0,hatFarbe=false;
function sitzt(){try{const d=bild(),v=passt(Cam.pts,d);if(v!=null&&v<FARBE)return false;const P=genau(Cam.pts,d);return P?abstand(P,Cam.pts)<=eng():v==null}catch{return true}}
function ruhig(halt){return new Promise(fertig=>{const t0=Date.now(),ort=view,alt=Cam.pts.map(p=>p.slice());let L=[],base=alt,suchT=t0;
  const ende=x=>{clearInterval(warteT);warteT=0;fertig(x)};
  warteT=setInterval(()=>{if(view!==ort||!Cam.stream||!work.width||drag>=0)return ende(null);const n=Date.now(),t=n-t0;let d,P;
    try{d=bild();P=genau(base,d)||L.length&&genau(L[L.length-1],d);if(P&&(passt(P,d)??1)<FARBE)P=null}catch{}
    if(P)L=[...L,P].slice(-12);
    // Zu weit weg für den Feinabgleich: ganz suchen. Steht das Handy jetzt woanders, gilt nur noch die neue Lage
    else if(n-suchT>300){suchT=n;const q=Watcher.relocate(d,Vision.calibrate(base,work.width,work.height));if(q&&(passt(q,d)??0)>=FARBE){if(abstand(q,base)>work.width*.05){base=q;L=[]}P=q;L=[...L,q].slice(-12)}}
    if(P&&t>=500){const l=L.slice(-4);let gut=l.length>3&&l.every(q=>abstand(q,P)<=eng());
      if(!gut&&t>2500&&L.length>5)gut=abstand(P,mitte(L))<=(t>5000?3:t>4000?2:1)*eng();
      if(gut){   // Verdeckt etwas die Scheibe und die alte Lage passt noch zu den Farben, bleibt sie: Eine Handkante sieht genauso ruhig aus wie ein Draht
        try{if(halt&&!edits&&(passt(alt,d)??0)>=FARBE&&!frei(P,d)&&!frei(fein(P,d),d))P=alt}catch{}
        Cam.pts=rund(P);return ende(true)}}
    if(t>9000){Cam.pts=alt;ende(false)}},150)})}
// Was die Kamera beim Hinweis „Es stecken noch Pfeile“ sah. Heißt es danach „Scheibe ist leer“ und dauert das Warten, kann inzwischen ein Pfeil dazugekommen sein:
// Das „leer“ gilt nur, solange die Scheibe noch so aussieht wie beim Hinweis. Sonst kommt der Hinweis noch einmal
let fund=null;
function muster(){try{const d=bild(),c=Vision.calibrate(Cam.pts,work.width,work.height),L=[];for(let Y=-168;Y<=168;Y+=3)for(let X=-168;X<=168;X+=3){let v=-1;if(Math.hypot(X,Y)<168){const p=Vision.map(c.H,X,Y),x=Math.round(p[0]),y=Math.round(p[1]);if(x>0&&y>0&&x<c.w-1&&y<c.h-1){v=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const i=((y+b)*c.w+x+a)*4;v+=d[i]+d[i+1]+d[i+2]}v/=27}}L.push(v)}return L}catch{return null}}
function anders(A,B){const N=113,med=L=>{const s=L.filter(v=>v>=0).sort((a,b)=>a-b);return s[s.length*.7|0]||1},k=med(A)/med(B);let n=0;const neu=B.map((v,i)=>{if(v<0||A[i]<0)return 0;let lo=999,hi=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=A[i+b*N+a];if(q>=0){lo=Math.min(lo,q);hi=Math.max(hi,q)}}return v*k<lo-30||v*k>hi+30?1:0});
  // Zusammenhängende Stelle, so groß wie ein Pfeil. Die Grenze nicht anheben: Dünne Pfeile ändern oft nur 5 bis 8 Punkte (gemessen)
  for(let i=0;i<neu.length;i++){if(neu[i]!==1)continue;const q=[i];neu[i]=2;for(const p of q)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const e=p+b*N+a;if(neu[e]===1){neu[e]=2;q.push(e)}}n=Math.max(n,q.length)}return n>4}
const merk=()=>{fund=muster()},gleich=()=>{const m=fund&&muster();return!!m&&!anders(fund,m)};
Object.assign(window.CamAuto,{da:()=>located&&!busy,sitzt,ruhig,merk,gleich,wartet:()=>!!warteT});
// Übernehmen. Sagt, ob wirklich neu übernommen wurde: Cam.on allein kann noch vom alten Stand sein
// Eine Hand vor der Scheibe zieht den Feinabgleich an ihre Kante. Steckt oder verdeckt etwas, bleibt deshalb das Netz von vorher, und beim Warten wird es nachgestellt:
// Ist die Scheibe in einer genau eingerasteten Lage zweimal hintereinander frei, geht es weiter, auch wenn das Handy schwingt. Sieht sie noch aus wie beim Hinweis, steckt der Pfeil noch, auch wenn ein Bild ihn übersieht. Das Übernehmen prüft danach noch einmal
const fein=(P,d)=>{for(let k=0;k<4;k++){const q=genau(P,d);if(!q)break;const weit=abstand(q,P);P=q;if(weit<.3)break}return P};
const frei=(P,d)=>!Vision.stuck(Vision.calibrate(P,work.width,work.height),d).hit;
let lauerT=0;
function lauer(vor,n=1,leer=0){clearTimeout(lauerT);lauerT=setTimeout(()=>{if(!Cam.waitT||Cam.on||!Cam.stream||!Cam.pts||view!=='camera')return;
  if(!edits&&sel<0&&drag<0&&!document.hidden)try{const d=bild(),gut=P=>P&&(passt(P,d)??0)>=.75,war=Cam.pts;
    let P=[vor,war].map(P=>fein(P,d)).find(gut);if(!P&&n%3===0){P=Watcher.relocate(d,Vision.calibrate(vor,work.width,work.height));P=P&&fein(P,d);if(!gut(P))P=null}
    if(P&&frei(P,d)){Cam.pts=rund(P);if(gleich()){Cam.pts=war;leer=0}else leer++}else leer=0}catch{}
  if(leer>1){Cam.waitEnd();return ACT.camOk()}lauer(vor,n+1,leer)},700)}
const nimm=(t,a)=>{const w=Cam.w;let vor=null,q;if(Cam.stream&&Cam.pts&&work.width&&!edits)try{const d=bild(),P=Cam.pts.map(p=>p.slice());vor=P;if(!Cam.waitT&&(passt(P,d)??0)>=FARBE&&!frei(P,d)&&!frei(q=fein(P,d),d)){if(abstand(q,P)<=eng())vor=Cam.pts=rund(q);Cam.steckt();merk();lauer(vor);return false}}catch{}
  _ok.apply(t,a);if(Cam.waitT){merk();if(vor)lauer(vor)}return!!(Cam.on&&Cam.w&&Cam.w!==w)};
const _ok=ACT.camOk;ACT.camOk=async function(){if(warteT)return false;if(!Cam.stream||!Cam.pts||!work.width||sitzt())return nimm(this,arguments);
  const sicher=!!Cam.waitT;Cam.waitEnd();clearTimeout(soonT);window.Scan?.such(false);sag('Lass das Handy ruhig stehen, ich übernehme die leere Scheibe gleich.');
  const r=await ruhig(!sicher);if(r==null)return false;
  if(r||edits){if(sicher&&(!Cam.voll()||gleich()))Cam.waitT=setTimeout(()=>{},0);return nimm(this,arguments)}   // von Hand gesetzte Punkte: wie bisher prüfen und sagen, was nicht passt
  drawCam('Das Bild wird nicht ruhig. Stell das Handy fest hin und tippe dann noch einmal.');wache();return false};

// Beim Start automatisch suchen, wenn keine passende Einrichtung gespeichert ist
const _start=Cam.start.bind(Cam);
Cam.start=async function(){edits=0;sel=-1;prev=null;vergeblich=hatte=haendisch=hatFarbe=false;fehl=daneben=wegT=0;wort='';folgt=null;const r=await _start();const c=store.get('cal',null);located=!!(c&&c.w===work.width&&c.h===work.height);drawPill();window.Scan?.neu();if(!located){soon(1000);window.Scan?.such(true)}
  // Gespeicherte Einrichtung: passt sie noch zum Bild? Sonst neu suchen (Stativ steht heute woanders)
  else setTimeout(()=>{if(!Cam.stream||Cam.on||edits||view!=='camera'||!Cam.pts)return;const k=Cam.check();if(k==='neu'||k==='schief'||window.CamZoom?.small(Cam.pts)||window.CamZoom?.big?.(Cam.pts))soon(1200);if(k==='neu'||k==='schief'){if(k==='schief')located=false;drawCam(k==='neu'?'Die Kamera steht anders als beim letzten Mal. Scheibe neu gefunden. Steht die 20 oben?':'Die Scheibe ist nicht gut zu erkennen. Ganze Scheibe ins Bild bringen und „Automatisch finden“ tippen.')}
    else if(k==='ok'){const w=where(Vision.cut(Cam.pts,work.width,work.height));drawCam(w?`Die Scheibe ist ${w} abgeschnitten. Dreh das Handy dorthin oder stell es weiter weg.`:'Die Einrichtung von vorhin passt noch. Liegt das gelbe Netz auf den Drähten? Dann „Leere Scheibe übernehmen“ tippen.')}},1000);
  return r};
const _stop=Cam.stop.bind(Cam);Cam.stop=function(){clearTimeout(soonT);clearTimeout(reT);clearInterval(rep);sel=-1;located=false;prev=null;window.Scan?.weg();_stop()};
const _reset=ACT.camReset;ACT.camReset=function(){window.Scan?.weg();window.Scan?.neu();clearTimeout(soonT);clearTimeout(reT);haendisch=true;edits=0;sel=-1;prev=null;located=false;_reset.apply(this,arguments)};
// Jede Handänderung merken: automatische Suche lässt sie dann in Ruhe
function edit(){edits++;located=true;if(prev){prev=null;panel()}if(Cam.on){Cam.on=false;drawPill()}steps()}

function move(dx,dy){if(sel<0||!Cam.pts)return;const p=Cam.pts[sel];Cam.pts[sel]=[Math.min(work.width,Math.max(0,p[0]+dx)),Math.min(work.height,Math.max(0,p[1]+dy))];edit();overlay()}
function rotate(dir){const H=Vision.homog(Vision.ref,Cam.pts),a=dir*18*Math.PI/180;
  Cam.pts=Vision.ref.map(([x,y])=>Vision.map(H,x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)));edit();
  Cam.fine();drawCam('Zahlen gedreht. Steht die 20 jetzt oben?')}
function snapIn(){const r=Cam.fine();if(r){located=true;if(Cam.on){Cam.on=false;drawPill()}}drawCam(r?'Eingerastet. Das Netz sitzt jetzt genau auf den Drähten.':'Einrasten nicht möglich. Punkte näher an die Drähte setzen oder für mehr Licht sorgen.')}

function panel(){const box=$('camBox');if(!box)return;let el=$('camFine');
  if(!el){el=document.createElement('section');el.id='camFine';el.className='card camfine';($('camZoom')||box).after(el)}
  el.hidden=!Cam.stream;if(!Cam.stream)return;
  // Feineinstellung bleibt offen, wenn sie offen war, und geht auf, sobald ein Punkt gewählt ist
  const auf=sel>=0||!!el.querySelector('details')?.open;
  el.innerHTML=`<h3>Passt das gelbe Netz?</h3>
    <div class="cf-ziel"><svg viewBox="-226 -226 452 452" role="img" aria-label="Scheibe mit den vier richtigen Stellen">${boardSvg()}${Vision.ref.map(([x,y])=>`<circle cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="25" fill="none" stroke="#000" stroke-width="17"/><circle cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="25" fill="none" stroke="#ff3d5e" stroke-width="10"/>`).join('')}</svg>
      <p><b>So muss es sein.</b> Jeder Kreis am äußeren Rand, zwischen diesen Zahlen:<span>oben 20 und 1</span><span>rechts 6 und 10</span><span>unten 3 und 19</span><span>links 11 und 14</span></p></div>
    <p class="soft cf-tu">Sitzt einer falsch? Zieh ihn oben im Bild mit dem Finger an seine Stelle. Oder lass die App neu suchen.</p>
    <div class="row" style="gap:8px"><button class="btn-acc btn-sm grow" data-cf="auto">Automatisch finden</button>${prev?'<button class="btn-sm" data-cf="back" title="Punkte von vorher wiederherstellen">'+ICON('undo',20)+'Vorher</button>':''}</div>
    <div class="row cf-dreh"><span class="grow">Steht die 20 nicht oben? Netz drehen</span><button class="btn-sm" data-cf="rot" data-d="-1" aria-label="Zahlen nach links drehen">${ICON('rotate-left',20)}</button><button class="btn-sm" data-cf="rot" data-d="1" aria-label="Zahlen nach rechts drehen">${ICON('rotate-right',20)}</button></div>
    <details class="mehr"${auf?' open':''}><summary>Ganz genau einstellen</summary>
    <p class="soft">Kreis wählen und mit den Pfeilen Stück für Stück schieben. „Einrasten“ zieht das Netz auf die Drähte.</p>
    <div class="cf-pts">${NAMES.map((n,i)=>`<button class="btn-sm${sel===i?' on':''}" data-cf="sel" data-i="${i}">${n}</button>`).join('')}</div>
    <div class="cf-row"><div class="cf-pad">${[['','u',''],['l','','r'],['','d','']].map(r=>r.map(k=>k?`<button class="btn-sm" data-cf="mv" data-k="${k}" ${sel<0?'disabled':''} aria-label="${{l:'links',r:'rechts',u:'hoch',d:'runter'}[k]}">${ICON({l:'chevron-left',r:'chevron-right',u:'chevron-up',d:'chevron-down'}[k],20)}</button>`:'<span></span>').join('')).join('')}</div>
      <button class="btn-sm grow" data-cf="snap">Einrasten</button></div></details>`;
  el.querySelectorAll('[data-cf]').forEach(b=>{const k=b.dataset.cf;
    if(k==='mv'){const go=s=>move({l:-s,r:s,u:0,d:0}[b.dataset.k],{u:-s,d:s,l:0,r:0}[b.dataset.k]);
      // Gedrückt halten: nach kurzer Pause wiederholen, nach 1,5 s schneller
      b.onpointerdown=e=>{e.preventDefault();go(1);clearInterval(rep);const t0=Date.now();rep=setInterval(()=>{const t=Date.now()-t0;if(sel<0)return clearInterval(rep);if(t>350)go(t>1500?3:1)},50)};
      b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearInterval(rep);b.onclick=e=>{if(e.detail===0)go(1)}}
    else b.onclick=()=>{if(k==='auto')find(true);else if(k==='sel'){sel=sel===+b.dataset.i?-1:+b.dataset.i;panel();overlay()}else if(k==='snap')snapIn();else if(k==='rot')rotate(+b.dataset.d);else if(k==='back'&&prev){Cam.pts=prev;prev=null;edits++;if(Cam.on){Cam.on=false;drawPill()}drawCam('Vorherige Punkte wiederhergestellt.')}}})}
// Wird das Feld neu gezeichnet, während ein Pfeil gehalten wird, fehlt das Loslassen – global abfangen
addEventListener('pointerup',()=>clearInterval(rep));addEventListener('pointercancel',()=>clearInterval(rep));addEventListener('blur',()=>clearInterval(rep));
// Tastatur: Pfeiltasten schieben den gewählten Punkt (Umschalt = 5 px), Esc hebt die Auswahl auf
addEventListener('keydown',e=>{if(view!=='camera'||sel<0||!Cam.stream||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  const s=e.shiftKey?5:1,m={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];
  if(m){e.preventDefault();move(...m)}else if(e.key==='Escape'){sel=-1;panel();overlay()}});

// Schrittanzeige: 1 Kamera starten → 2 Scheibe finden → 3 Prüfen → 4 Übernehmen
const STEPS=['Kamera starten','Scheibe finden','Netz prüfen','Übernehmen'];
function steps(){const msg=$('camMsg');if(!msg||view!=='camera')return;let el=$('camSteps');
  if(!el){el=document.createElement('ol');el.id='camSteps';el.className='camsteps';el.setAttribute('aria-label','Einrichtung');msg.before(el)}
  const now=!Cam.stream?0:!located?1:!Cam.on?2:4;
  el.innerHTML=STEPS.map((t,i)=>`<li class="${i<now?'done':i===now||(now===2&&i===3)?'now':''}"${i===now?' aria-current="step"':''}><b>${i<now?ICON('check',18):i+1}</b><span>${t}</span></li>`).join('');
  const ok=$('cTools')?.querySelector('[data-act=camOk]');if(ok)ok.classList.toggle('go',now===2)}
const _pill=drawPill;drawPill=function(){_pill();steps()};

// Ausgewählten Punkt im Bild hervorheben und Lupe dauerhaft zeigen
const _ov=overlay;
overlay=function(){_ov();if(sel<0||drag>=0||!Cam.pts)return;const cv=$('camView');if(!cv)return;const cx=cv.getContext('2d'),w=work.width,u=w/cv.clientWidth||1,[x,y]=Cam.pts[sel];
  cx.save();cx.strokeStyle='#2fe08b';cx.lineWidth=3*u;cx.beginPath();cx.arc(x,y,22*u,0,7);cx.stroke();
  const q=60*u,l=x<w/2?w-2*q:0;cx.beginPath();cx.rect(l,0,2*q,2*q);cx.clip();cx.drawImage(work,x-q/4,y-q/4,q/2,q/2,l,0,2*q,2*q);
  cx.strokeStyle='#2fe08b';cx.lineWidth=1.5*u;cx.beginPath();cx.moveTo(l+q,0);cx.lineTo(l+q,2*q);cx.moveTo(l,q);cx.lineTo(l+2*q,q);cx.stroke();cx.strokeRect(l,0,2*q,2*q);cx.restore()};

function bindSel(){const cv=$('camView');if(!cv||cv.dataset.sel)return;cv.dataset.sel=1;
  cv.addEventListener('pointermove',()=>{if(drag>=0)edit()});
  cv.addEventListener('pointerdown',e=>{if(!Cam.pts)return;const r=cv.getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*cv.width,(e.clientY-r.top)/r.height*cv.height];
    let b=1e9,bi=-1;Cam.pts.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<b){b=d;bi=i}});if(b<=GRIFF*cv.width/cv.clientWidth&&bi!==sel){sel=bi;panel()}});
  // Am Kreis zieht der Finger den Punkt, überall sonst scrollt er die Seite
  cv.addEventListener('touchstart',e=>{const t=e.touches[0];if(e.touches.length>1||!t||!Cam.pts)return;const r=cv.getBoundingClientRect(),k=r.width/cv.width;if(Cam.pts.some(q=>Math.hypot(r.left+q[0]*k-t.clientX,r.top+q[1]*k-t.clientY)<=GRIFF))e.preventDefault()},{passive:false})}

// Kleine Handys: das Bild so hoch, dass es samt der Leiste „Leere Scheibe übernehmen“ auf den Schirm passt.
// Sonst liegt die Leiste über einem der vier Ziehpunkte. Während des Ziehens bleibt die Größe stehen.
const klein=matchMedia('(max-width:500px),(max-height:500px)'),quer=matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:560px)');
let hoch=[0,0];
function fit(){const b=$('camBox'),cv=$('camView'),t=$('cTools');if(!b||b.hidden||!cv||!t||drag>=0)return;
  if(!klein.matches){cv.style.maxHeight='';return}
  // Fährt die Leiste von Safari ein, wird das Fenster höher. Das Bild bleibt dann so groß wie vorher, sonst springt beim Scrollen alles
  if(hoch[0]!==innerWidth)hoch=[innerWidth,innerHeight];else if(innerHeight<hoch[1])hoch[1]=innerHeight;
  const top=b.getBoundingClientRect().top+scrollY;
  cv.style.maxHeight=Math.max(160,Math.floor(hoch[1]-top-(quer.matches?8:t.offsetHeight+(parseFloat(getComputedStyle(t).bottom)||8)+4)))+'px'}
window.CamFit=fit;   // js/licht.js: Die Leiste ist höher, wenn die Licht-Zeile da ist
addEventListener('resize',()=>{if(view==='camera'){fit();if(Cam.stream&&Cam.pts)overlay()}});

// Ohne eigenen Hinweis: Solange die App selbst sucht, soll niemand Punkte ziehen
const _draw=drawCam;drawCam=function(m){if(typeof m!=='string'&&Cam.stream&&!Cam.on&&!edits&&!haendisch)m='Suche die Scheibe …';_draw(m);panel();bindSel();steps();fit();requestAnimationFrame(()=>{if(view==='camera')fit()})};   // noch einmal messen: Der Titel (js/farben.js) kommt erst danach dazu
})();
