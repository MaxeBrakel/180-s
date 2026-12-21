/* 180's – Kamera-Einrichtung: Scheibe automatisch finden, dann fein nachjustieren (Punkt wählen, Pfeile, Zahlen drehen, Einrasten) */
(()=>{
let busy=false,sel=-1,soonT=0,rep=0;
const NAMES=['20|1','6|10','3|19','11|14'];
const TIP={'keine Scheibe gefunden':'Keine Scheibe gefunden. Die ganze Scheibe muss ins Bild und gut beleuchtet sein. Du kannst die vier Punkte auch von Hand ziehen.',
  'Rand unklar':'Die Scheibe ist nur teilweise zu sehen. Ganze Scheibe ins Bild bringen (Zoom „Weiter weg“) oder Punkte von Hand ziehen.',
  'Ellipse':'Die Scheibe ist schwer zu erkennen. Mehr Licht, weniger schräg – oder Punkte von Hand ziehen.',
  'Muster unklar':'Scheibe gefunden, aber die Zahlen sind unklar. Mehr Licht von vorn – oder Punkte von Hand ziehen.'};
async function find(manual){
  if(!Cam.stream||busy||!work.width||view!=='camera')return;busy=true;drawCam('Suche die Scheibe …');
  await new Promise(r=>setTimeout(r,40));
  let r;try{r=Vision.auto(wx.getImageData(0,0,work.width,work.height).data,work.width,work.height)}catch(e){r={ok:false,why:'Ellipse'}}
  busy=false;if(view!=='camera')return;
  if(r.ok){Cam.pts=r.pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]);if(Cam.on){Cam.on=false;drawPill()}sel=-1;
    drawCam(r.fine?'Scheibe erkannt ✓ Liegt das gelbe Netz auf den Drähten und steht die 20 oben? Dann „Leere Scheibe übernehmen“ tippen.':'Scheibe grob erkannt. Bitte die vier Punkte prüfen und genau auf den äußeren Doppeldraht setzen.')}
  else if(manual)drawCam(TIP[r.why]||TIP['Ellipse']);
  else drawCam('Zieh die vier Punkte auf die Drähte – oder tippe „Automatisch finden“.');
  return r}
// Nach Zoom/Linsenwechsel kurz warten, bis das Bild ruhig ist, dann neu suchen
const soon=(ms=900)=>{clearTimeout(soonT);soonT=setTimeout(()=>find(false),ms)};
window.CamAuto={find,soon};

// Beim Start automatisch suchen, wenn keine passende Einrichtung gespeichert ist
const _start=Cam.start.bind(Cam);
Cam.start=async function(){const r=await _start();drawPill();const c=store.get('cal',null);if(!(c&&c.w===work.width&&c.h===work.height))soon(1000);return r};

function move(dx,dy){if(sel<0||!Cam.pts)return;const p=Cam.pts[sel];Cam.pts[sel]=[Math.min(work.width,Math.max(0,p[0]+dx)),Math.min(work.height,Math.max(0,p[1]+dy))];if(Cam.on){Cam.on=false;drawPill()}overlay()}
function rotate(dir){const H=Vision.homog(Vision.ref,Cam.pts),a=dir*18*Math.PI/180;
  Cam.pts=Vision.ref.map(([x,y])=>Vision.map(H,x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)));if(Cam.on){Cam.on=false;drawPill()}
  Cam.fine();drawCam('Zahlen gedreht. Steht die 20 jetzt oben?')}
function snapIn(){const r=Cam.fine();drawCam(r?'Eingerastet ✓ Das Netz sitzt jetzt genau auf den Drähten.':'Einrasten nicht möglich – Punkte näher an die Drähte setzen oder für mehr Licht sorgen.')}

function panel(){const box=$('camBox');if(!box)return;let el=$('camFine');
  if(!el){el=document.createElement('section');el.id='camFine';el.className='card camfine';($('camZoom')||box).after(el)}
  el.hidden=!Cam.stream;if(!Cam.stream)return;
  el.innerHTML=`<div class="row" style="gap:8px;align-items:center"><h3 class="grow" style="margin:0">Einrichten</h3><button class="btn-acc btn-sm" data-cf="auto">Automatisch finden</button></div>
    <p class="soft" style="font-size:13px;margin:6px 0 10px">Punkt antippen (im Bild oder hier) und mit den Pfeilen pixelgenau schieben. „Einrasten“ legt das Netz exakt auf die Drähte.</p>
    <div class="cf-pts">${NAMES.map((n,i)=>`<button class="btn-sm${sel===i?' on':''}" data-cf="sel" data-i="${i}">${n}</button>`).join('')}</div>
    <div class="cf-row"><div class="cf-pad">${[['','u',''],['l','','r'],['','d','']].map(r=>r.map(k=>k?`<button class="btn-sm" data-cf="mv" data-k="${k}" ${sel<0?'disabled':''} aria-label="${{l:'links',r:'rechts',u:'hoch',d:'runter'}[k]}">${{l:'◀',r:'▶',u:'▲',d:'▼'}[k]}</button>`:'<span></span>').join('')).join('')}</div>
      <div class="col" style="gap:6px;flex:1"><button class="btn-sm" data-cf="snap">Einrasten</button><span class="soft" style="font-size:12px;text-align:center">20 nicht oben? Zahlen drehen:</span><div class="row" style="gap:6px"><button class="btn-sm grow" data-cf="rot" data-d="-1" aria-label="Zahlen nach links drehen">⟲</button><button class="btn-sm grow" data-cf="rot" data-d="1" aria-label="Zahlen nach rechts drehen">⟳</button></div></div></div>`;
  el.querySelectorAll('[data-cf]').forEach(b=>{const k=b.dataset.cf;
    if(k==='mv'){const go=()=>{const s=1;move({l:-s,r:s,u:0,d:0}[b.dataset.k],{u:-s,d:s,l:0,r:0}[b.dataset.k])};
      b.onpointerdown=e=>{e.preventDefault();go();clearInterval(rep);const t0=Date.now();rep=setInterval(()=>{if(Date.now()-t0>350)go()},50)};
      b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearInterval(rep)}
    else b.onclick=()=>{if(k==='auto')find(true);else if(k==='sel'){sel=sel===+b.dataset.i?-1:+b.dataset.i;panel();overlay()}else if(k==='snap')snapIn();else if(k==='rot')rotate(+b.dataset.d)}})}

// Ausgewählten Punkt im Bild hervorheben und Lupe dauerhaft zeigen
const _ov=overlay;
overlay=function(){_ov();if(sel<0||drag>=0||!Cam.pts)return;const cv=$('camView');if(!cv)return;const cx=cv.getContext('2d'),w=work.width,u=w/cv.clientWidth||1,[x,y]=Cam.pts[sel];
  cx.save();cx.strokeStyle='#2fe08b';cx.lineWidth=3*u;cx.beginPath();cx.arc(x,y,22*u,0,7);cx.stroke();
  const q=60*u,l=x<w/2?w-2*q:0;cx.beginPath();cx.rect(l,0,2*q,2*q);cx.clip();cx.drawImage(work,x-q/4,y-q/4,q/2,q/2,l,0,2*q,2*q);
  cx.strokeStyle='#2fe08b';cx.lineWidth=1.5*u;cx.beginPath();cx.moveTo(l+q,0);cx.lineTo(l+q,2*q);cx.moveTo(l,q);cx.lineTo(l+2*q,q);cx.stroke();cx.strokeRect(l,0,2*q,2*q);cx.restore()};

function bindSel(){const cv=$('camView');if(!cv||cv.dataset.sel)return;cv.dataset.sel=1;
  cv.addEventListener('pointerdown',e=>{if(!Cam.pts)return;const r=cv.getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*cv.width,(e.clientY-r.top)/r.height*cv.height];
    let b=1e9,bi=-1;Cam.pts.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<b){b=d;bi=i}});if(b<=60*cv.width/cv.clientWidth&&bi!==sel){sel=bi;panel()}})}

const _draw=drawCam;drawCam=function(m){_draw(m);panel();bindSel()};
})();
