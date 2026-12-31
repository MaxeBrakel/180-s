/* 180's – Kamera: Zoom (Knöpfe + zwei Finger), Linsenwahl (z. B. Ultraweitwinkel) und volles 4:3-Bild */
(()=>{
const base={width:{ideal:1920},height:{ideal:1440},aspectRatio:{ideal:4/3}};
const track=()=>Cam.stream?.getVideoTracks?.()[0];
const zcap=()=>{try{const z=track()?.getCapabilities?.().zoom;return z&&z.max>z.min?z:null}catch{return null}};
let Zown=null;// eigener Zoomwert, falls das Handy ihn nicht zurückmeldet
const zcur=()=>{try{const z=track()?.getSettings?.().zoom;if(z)return z}catch{}const c=zcap();return Zown??(c?c.min:1)};
// Nur den Zoom ändern, Auflösung beibehalten (sonst setzen manche Browser auf 640×480 zurück)
async function applyZ(z){const t=track();if(!t)return false;const keep={...base,...window.CamTakt?.rate};try{const s=t.getSettings();if(s.width&&s.height){keep.width={ideal:s.width};keep.height={ideal:s.height}}}catch{}
  try{await t.applyConstraints({...keep,advanced:[{zoom:z}]})}catch{}
  let got;try{got=t.getSettings().zoom}catch{}
  if(got!=null&&Math.abs(got-z)>.05){try{await t.applyConstraints({...keep,zoom:z});got=t.getSettings().zoom}catch{}}
  const ok=got==null||Math.abs(got-z)<=.05;if(ok)Zown=z;return ok}
let own=false;// von Hand gezoomt: die Automatik lässt den Wert dann in Ruhe
let lensList=[],warned=0,outWarned=0;

Cam.start=async function(){
  if(!navigator.mediaDevices?.getUserMedia)throw 0;
  const dev=store.get('camDev',null);let st;
  try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:dev?{...base,deviceId:{exact:dev}}:{...base,facingMode:'environment'}})}
  catch(e){if(!dev)throw e;store.set('camDev',null);st=await navigator.mediaDevices.getUserMedia({audio:false,video:{...base,facingMode:'environment'}})}
  this.stream=st;video.srcObject=st;await video.play();
  st.getVideoTracks()[0].onended=()=>{if(this.stream===st)this.lostStream()};
  try{this.lock=await navigator.wakeLock?.request('screen')}catch{}
  Zown=null;own=false;const z=store.get('camZoom',null),c=zcap();if(z&&c)await applyZ(Math.min(c.max,Math.max(c.min,z)));
  this.size();this.pts=this.calFor?.(work.width,work.height)||this.guess();
  this.gen=(this.gen||0)+1;this.loop();
  lenses();
};

async function lenses(){
  try{const all=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.label&&!/front|vorder|user|facetime/i.test(d.label));
    lensList=all;if(view==='camera')render()}catch{}
}
const lensName=l=>{const t=l.label;return/ultra/i.test(t)?'Ultraweit':/tele/i.test(t)?'Tele':/triple|dreifach/i.test(t)?'Alle Linsen':/dual/i.test(t)?'Weit + Ultraweit':/back|rück|rueck|environment|camera|kamera/i.test(t)?'Standard':t.slice(0,18)};

// Zoom setzen: Punkte mitskalieren, damit das Netz grob drauf bleibt; danach neu übernehmen
async function setZoom(z,auto){if(!auto)own=true;
  const c=zcap();if(!c)return;z=Math.min(c.max,Math.max(c.min,Math.round(z/(c.step||.1))*(c.step||.1)));
  const old=zcur();if(Math.abs(z-old)<1e-3)return;if(!auto){tries=0;scan=null}
  if(!await applyZ(z)){if(!warned&&!auto){warned=1;toast('Zoom wird von dieser Kamera nicht unterstützt. Probier eine andere Linse oder stell das Handy weiter weg.')}return}
  store.set('camZoom',z);const k=z/old,cx=work.width/2,cy=work.height/2,W=work.width,H=work.height;
  if(Cam.pts){Cam.pts=Cam.pts.map(([x,y])=>[cx+(x-cx)*k,cy+(y-cy)*k]);
    // Punkte aus dem Bild gerutscht? Dann mittig neu anlegen, damit man sie greifen kann
    if(Cam.pts.some(([x,y])=>x<0||y<0||x>W||y>H)){Cam.pts=Cam.guess();if(!outWarned&&!auto){outWarned=1;toast('Die Punkte lagen außerhalb des Bildes und stehen jetzt in der Mitte. Bitte neu auf die Drähte ziehen.')}}
    store.set('cal',{w:W,h:H,pts:Cam.pts})}
  if(Cam.on){Cam.on=false;drawPill()}
  if(view==='camera')drawCam();else render();window.CamAuto?.soon(1100);
}
async function setLens(id){
  if(id===store.get('camDev',null))return;store.set('camDev',id);store.set('camZoom',null);
  const was=Cam.on;Cam.stop();try{await Cam.start()}catch{store.set('camDev',null);await Cam.start().catch(()=>{})}
  if(was)toast('Linse gewechselt: Netz prüfen und „Leere Scheibe übernehmen“ tippen.');
  drawCam();window.CamAuto?.soon(1200);
}
/* Zoom selbst wählen: der Doppelring samt etwas Platz für Pfeile soll das Bild fast ausfüllen. pts: gefundene Punkte.
   Liefert 'raus' (Scheibe abgeschnitten, Zoom hilft nicht mehr; ab: Vision.cut), 'ok' (passt), 'zoom' (wird gerade geändert, danach neu suchen), 'mitte' (Scheibe zu weit am Rand), 'max' (näher geht nicht) */
const FILL=.92,AIM=200;let tries=0;
function best(pts){const H=Vision.homog(Vision.ref,pts),W=work.width,h=work.height;let k=9,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<36;i++){const a=i*Math.PI/18,[x,y]=Vision.map(H,AIM*Math.sin(a),AIM*Math.cos(a));k=Math.min(k,W/2*FILL/Math.max(1,Math.abs(x-W/2)),h/2*FILL/Math.max(1,Math.abs(y-h/2)));x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  return{k,mid:Math.min(W*FILL/(x1-x0),h*FILL/(y1-y0)),dx:(x0+x1)/2/W-.5,dy:(y0+y1)/2/h-.5}}
async function fitZoom(pts,manual){
  if(manual){own=false;tries=0}const b=best(pts),c=zcap(),ab=Vision.cut(pts,work.width,work.height);if(own)return{s:ab.n?'raus':'ok',ab,own:!!c&&zcur()>c.min+.05,...b};
  const z=zcur(),top=c?Math.min(c.max,Math.max(c.min,5)):z,want=c?Math.min(top,Math.max(c.min,z*b.k)):z;
  if(c&&tries<4&&(want/z>1.12||want/z<.97)){tries++;const old=z;await setZoom(want,true);if(Math.abs(zcur()-old)>.02)return{s:'zoom',...b}}
  tries=0;if(ab.n)return{s:'raus',ab,...b};return{s:b.mid/b.k>1.3&&b.mid>1.3?'mitte':b.k>1.35?'max':'ok',...b}}
// Scheibe nicht gefunden: andere Zoomstufen durchprobieren. Liefert false, wenn alles versucht ist, dann wieder ganz weit, damit man das Handy leicht ausrichten kann
let scan=null,all=false;
async function scanZoom(manual,raus){const c=zcap();if(manual){scan=null;all=false;own=false}if(!c||own||all)return false;
  // Ragt die Scheibe aus dem Bild, zuerst herauszoomen
  if(!scan){const z=zcur(),l=[2.7,1.7,4,1].filter(v=>v>=c.min&&v<=c.max&&Math.abs(v-z)>.25);scan=raus?[...l.filter(v=>v<z).sort((a,b)=>b-a),...l.filter(v=>v>z)]:l}
  const z=scan.shift();if(z===undefined){scan=null;all=true;await setZoom(Math.max(c.min,1),true);return false}await setZoom(z,true);return true}
window.CamZoom={fit:fitZoom,small:p=>{const c=zcap();return!!c&&zcur()<c.max-.05&&best(p).k>1.4},big:p=>{const c=zcap();return!!c&&!own&&zcur()>c.min+.05&&best(p).k<.95},scan:scanZoom,found(){scan=null;all=false},set:setZoom,lens:setLens,cap:zcap,cur:zcur};

function render(){
  const box=$('camBox');if(!box)return;let el=$('camZoom');
  if(!el){el=document.createElement('div');el.id='camZoom';el.className='camzoom';box.after(el)}
  el.hidden=!Cam.stream;if(!Cam.stream)return;
  const c=zcap(),z=zcur(),cur=store.get('camDev',null)||track()?.getSettings?.().deviceId;
  const lens=lensList.length>1?`<div class="camzoom-l">${lensList.map(l=>`<button class="btn-sm${l.deviceId===cur?' on':''}" data-zl="${esc(l.deviceId)}">${esc(lensName(l))}</button>`).join('')}</div>`:'';
  el.innerHTML=(c?`<div class="row camzoom-z"><button class="btn-sm" data-zz="-1" ${z<=c.min+1e-3?'disabled':''}>${ICON('zoom-out',20)}Weiter weg</button><b class="grow" style="text-align:center">${z.toFixed(1)}×</b><button class="btn-sm" data-zz="1" ${z>=c.max-1e-3?'disabled':''}>Näher ran${ICON('zoom-in',20)}</button></div>`
    :`<p class="soft" style="font-size:13px">Zoomen geht hier nur über die Linse${lensList.length>1?' (unten wählen)':''} oder indem du das Handy weiter weg stellst.</p>`)+lens+
    (c&&z<=c.min+1e-3&&lensList.some(l=>/ultra|dual|triple/i.test(l.label))&&!/ultra|dual|triple/i.test(lensList.find(l=>l.deviceId===cur)?.label||'')?`<p style="font-size:13px;font-weight:600">Noch weiter raus geht nur mit der Linse „Ultraweit“ (Knopf oben).</p>`:'')+
    (c||lensList.length>1?`<p class="soft" style="font-size:12px;margin-top:4px">Den Zoom wählt die App selbst. Von Hand geht es mit den Knöpfen oder mit zwei Fingern im Bild.</p>`:'');
  el.querySelectorAll('[data-zz]').forEach(b=>b.onclick=()=>{const c=zcap();if(c){const z=zcur();setZoom(+b.dataset.zz>0?Math.max(z*1.2,z+(c.step||.1)):Math.min(z/1.2,z-(c.step||.1)))}});
  el.querySelectorAll('[data-zl]').forEach(b=>b.onclick=()=>setLens(b.dataset.zl));
}
const _draw=drawCam;drawCam=function(m){_draw(m);render();pinch()};

// Zwei Finger im Kamerabild = Zoom
function pinch(){
  const cv=$('camView');if(!cv||cv.dataset.pz)return;cv.dataset.pz=1;let d0=0,z0=1,busy=false,want=null;
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  const go=async()=>{if(busy||want==null)return;busy=true;const z=want;want=null;await setZoom(z);busy=false;go()};
  cv.addEventListener('touchstart',e=>{if(e.touches.length===2&&zcap()){drag=-1;d0=dist(e.touches);z0=zcur();e.preventDefault()}},{passive:false});
  cv.addEventListener('touchmove',e=>{if(e.touches.length===2&&d0){e.preventDefault();drag=-1;want=z0*dist(e.touches)/d0;go()}},{passive:false});
  cv.addEventListener('touchend',e=>{if(e.touches.length<2)d0=0});
}
})();
