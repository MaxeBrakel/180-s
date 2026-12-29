/* 180's – Kamera-Einrichtung: Scheibe automatisch finden, dann fein nachjustieren (Punkt wählen, Pfeile, Zahlen drehen, Einrasten) */
(()=>{
let busy=false,sel=-1,soonT=0,rep=0,edits=0,located=false,prev=null;
const NAMES=['20|1','6|10','3|19','11|14'];
const TIP={'keine Scheibe gefunden':'Keine Scheibe gefunden. Die ganze Scheibe muss ins Bild und gut beleuchtet sein. Du kannst die vier Punkte auch von Hand ziehen.',
  'Rand unklar':'Die Scheibe ist nur teilweise zu sehen. Ganze Scheibe ins Bild bringen (Zoom „Weiter weg“) oder Punkte von Hand ziehen.',
  'Ellipse':'Die Scheibe ist schwer zu erkennen. Mehr Licht, weniger schräg oder Punkte von Hand ziehen.',
  'Muster unklar':'Scheibe gefunden, aber die Zahlen sind unklar. Mehr Licht von vorn oder Punkte von Hand ziehen.'};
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
  busy=true;const e0=edits;drawCam('Suche die Scheibe …');if(manual||!located)window.Scan?.such(true,manual);
  await new Promise(r=>setTimeout(r,40));
  let r;try{r=Vision.auto(wx.getImageData(0,0,work.width,work.height).data,work.width,work.height)}catch(e){r={ok:false,why:'Ellipse'}}
  busy=false;if(view!=='camera')return;
  if(!manual&&edits!==e0){window.Scan?.such(false);drawCam();return}// Während der Suche wurde von Hand geschoben
  if(r.ok){prev=manual&&Cam.pts?Cam.pts.map(p=>p.slice()):null;Cam.pts=r.pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]);if(Cam.on){Cam.on=false;drawPill()}sel=-1;located=true;edits=0;
    window.CamZoom?.found();const f=await(window.CamZoom?.fit(Cam.pts,manual)||{s:'ok'});if(view!=='camera')return;
    if(f.s==='zoom'){located=false;drawCam('Scheibe gefunden. Ich stelle den Zoom ein …');return r}
    drawCam(f.s==='raus'&&hint(f)||(Math.abs(r.roll)>12?'Scheibe erkannt, aber das Handy steht schief. Steht die 20 im Netz auf der echten 20? Sonst unten die Zahlen drehen.':'')||(f.s==='mitte'?`Scheibe erkannt, aber sie sitzt zu weit ${Math.abs(f.dx)>Math.abs(f.dy)?f.dx<0?'links':'rechts':f.dy<0?'oben':'unten'} im Bild. Dreh das Handy ein Stück dorthin, dann kann ich näher heranzoomen und lese die Pfeile genauer.`
      :f.s==='max'?'Scheibe erkannt, aber sie ist klein im Bild. Stell das Handy näher heran, bis die Scheibe das Bild fast ausfüllt. Dann liest die Kamera die Pfeilspitzen deutlich genauer.':r.fine?'Scheibe erkannt. Liegt das gelbe Netz auf den Drähten und steht die 20 oben? Dann „Leere Scheibe übernehmen“ tippen.':'Scheibe grob erkannt. Bitte die vier Punkte prüfen und genau auf den äußeren Doppeldraht setzen.'));
    window.Scan?.da(!r.fine||Math.abs(r.roll)>12||f.s==='raus'||f.s==='mitte'?'fast':'voll');
    if(f.s==='raus'||f.s==='mitte'||f.s==='max')recheck()}
  else if(await(window.CamZoom?.scan(manual,r.side)||false)){drawCam('Suche die Scheibe mit anderem Zoom …')}
  else{window.Scan?.nichts();if(r.side)drawCam(`Die Scheibe ragt ${r.side} aus dem Bild. ${turn(r.side)}`);else if(manual)drawCam(TIP[r.why]||TIP['Ellipse']);
  else drawCam('Ich finde die Scheibe noch nicht. Richte das Handy so aus, dass sie ganz im Bild ist, ich suche weiter. Du kannst die vier Punkte auch von Hand ziehen.');
    recheck()}
  return r}
// Nach Zoom/Linsenwechsel kurz warten, bis das Bild ruhig ist, dann neu suchen
const soon=(ms=900)=>{clearTimeout(soonT);soonT=setTimeout(()=>find(false),ms)};
window.CamAuto={find,soon,where};
// Steht die Scheibe noch ungünstig im Bild, alle paar Sekunden nachsehen, bis das Handy richtig steht
let reT=0;function recheck(){clearTimeout(reT);reT=setTimeout(()=>{if(view==='camera'&&Cam.stream&&!Cam.on&&!Cam.waitT&&!edits&&!busy&&sel<0&&drag<0&&!document.hidden)find(false)},3500)}

// Beim Start automatisch suchen, wenn keine passende Einrichtung gespeichert ist
const _start=Cam.start.bind(Cam);
Cam.start=async function(){edits=0;sel=-1;prev=null;const r=await _start();const c=store.get('cal',null);located=!!(c&&c.w===work.width&&c.h===work.height);drawPill();window.Scan?.neu();if(!located){soon(1000);window.Scan?.such(true)}
  // Gespeicherte Einrichtung: passt sie noch zum Bild? Sonst neu suchen (Stativ steht heute woanders)
  else setTimeout(()=>{if(!Cam.stream||Cam.on||edits||view!=='camera'||!Cam.pts)return;const k=Cam.check();if(k==='neu'||k==='schief'||window.CamZoom?.small(Cam.pts)||window.CamZoom?.big?.(Cam.pts))soon(1200);if(k==='neu'||k==='schief'){if(k==='schief')located=false;drawCam(k==='neu'?'Die Kamera steht anders als beim letzten Mal. Scheibe neu gefunden. Steht die 20 oben?':'Die Scheibe ist nicht gut zu erkennen. Ganze Scheibe ins Bild bringen und „Automatisch finden“ tippen.')}
    else if(k==='ok'){const w=where(Vision.cut(Cam.pts,work.width,work.height));drawCam(w?`Die Scheibe ist ${w} abgeschnitten. Dreh das Handy dorthin oder stell es weiter weg.`:'Die Einrichtung von vorhin passt noch. Liegt das gelbe Netz auf den Drähten? Dann „Leere Scheibe übernehmen“ tippen.')}},1000);
  return r};
const _stop=Cam.stop.bind(Cam);Cam.stop=function(){clearTimeout(soonT);clearTimeout(reT);clearInterval(rep);sel=-1;located=false;prev=null;window.Scan?.weg();_stop()};
const _reset=ACT.camReset;ACT.camReset=function(){window.Scan?.weg();window.Scan?.neu();edits=0;sel=-1;prev=null;located=false;_reset.apply(this,arguments)};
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
    let b=1e9,bi=-1;Cam.pts.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<b){b=d;bi=i}});if(b<=60*cv.width/cv.clientWidth&&bi!==sel){sel=bi;panel()}})}

// Kleine Handys: das Bild so hoch, dass es samt der Leiste „Leere Scheibe übernehmen“ auf den Schirm passt.
// Sonst liegt die Leiste über einem der vier Ziehpunkte. Während des Ziehens bleibt die Größe stehen.
const klein=matchMedia('(max-width:500px),(max-height:500px)'),quer=matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:560px)');
function fit(){const b=$('camBox'),cv=$('camView'),t=$('cTools');if(!b||b.hidden||!cv||!t||drag>=0)return;
  if(!klein.matches){cv.style.maxHeight='';return}
  const top=b.getBoundingClientRect().top+scrollY;
  cv.style.maxHeight=Math.max(160,Math.floor(innerHeight-top-(quer.matches?8:t.offsetHeight+(parseFloat(getComputedStyle(t).bottom)||8)+4)))+'px'}
window.CamFit=fit;   // js/licht.js: Die Leiste ist höher, wenn die Licht-Zeile da ist
addEventListener('resize',()=>{if(view==='camera'){fit();if(Cam.stream&&Cam.pts)overlay()}});

const _draw=drawCam;drawCam=function(m){_draw(m);panel();bindSel();steps();fit()};
})();
