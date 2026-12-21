/* 180's – Kamera: Zoom (Knöpfe + zwei Finger), Linsenwahl (z. B. Ultraweitwinkel) und volles 4:3-Bild */
(()=>{
const base={width:{ideal:1920},height:{ideal:1440},aspectRatio:{ideal:4/3}};
const track=()=>Cam.stream?.getVideoTracks?.()[0];
const zcap=()=>{try{const z=track()?.getCapabilities?.().zoom;return z&&z.max>z.min?z:null}catch{return null}};
let Zown=null;// eigener Zoomwert, falls das Handy ihn nicht zurückmeldet
const zcur=()=>{try{const z=track()?.getSettings?.().zoom;if(z)return z}catch{}const c=zcap();return Zown??(c?c.min:1)};
// Nur den Zoom ändern, Auflösung beibehalten (sonst setzen manche Browser auf 640×480 zurück)
async function applyZ(z){const t=track();if(!t)return false;const keep={...base};try{const s=t.getSettings();if(s.width&&s.height){keep.width={ideal:s.width};keep.height={ideal:s.height}}}catch{}
  try{await t.applyConstraints({...keep,advanced:[{zoom:z}]})}catch{}
  let got;try{got=t.getSettings().zoom}catch{}
  if(got!=null&&Math.abs(got-z)>.05){try{await t.applyConstraints({...keep,zoom:z});got=t.getSettings().zoom}catch{}}
  const ok=got==null||Math.abs(got-z)<=.05;if(ok)Zown=z;return ok}
let lensList=[],warned=0,outWarned=0;

Cam.start=async function(){
  if(!navigator.mediaDevices?.getUserMedia)throw 0;
  const dev=store.get('camDev',null);let st;
  try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:dev?{...base,deviceId:{exact:dev}}:{...base,facingMode:'environment'}})}
  catch(e){if(!dev)throw e;store.set('camDev',null);st=await navigator.mediaDevices.getUserMedia({audio:false,video:{...base,facingMode:'environment'}})}
  this.stream=st;video.srcObject=st;await video.play();
  st.getVideoTracks()[0].onended=()=>{if(this.stream===st)this.stop()};
  try{this.lock=await navigator.wakeLock?.request('screen')}catch{}
  Zown=null;const z=store.get('camZoom',null),c=zcap();if(z&&c)await applyZ(Math.min(c.max,Math.max(c.min,z)));
  this.size();const cal=store.get('cal',null);this.pts=cal&&cal.w===work.width&&cal.h===work.height?cal.pts:this.guess();
  this.gen=(this.gen||0)+1;this.loop();
  lenses();
};

async function lenses(){
  try{const all=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.label&&!/front|vorder|user|facetime/i.test(d.label));
    lensList=all;if(view==='camera')render()}catch{}
}
const lensName=l=>{const t=l.label;return/ultra/i.test(t)?'Ultraweit':/tele/i.test(t)?'Tele':/triple|dreifach/i.test(t)?'Alle Linsen':/dual/i.test(t)?'Weit + Ultraweit':/back|rück|rueck|environment|camera|kamera/i.test(t)?'Standard':t.slice(0,18)};

// Zoom setzen: Punkte mitskalieren, damit das Netz grob drauf bleibt; danach neu übernehmen
async function setZoom(z){
  const c=zcap();if(!c)return;z=Math.min(c.max,Math.max(c.min,Math.round(z/(c.step||.1))*(c.step||.1)));
  const old=zcur();if(Math.abs(z-old)<1e-3)return;
  if(!await applyZ(z)){if(!warned){warned=1;toast('Zoom wird von dieser Kamera nicht unterstützt. Probier eine andere Linse oder stell das Handy weiter weg.')}return}
  store.set('camZoom',z);const k=z/old,cx=work.width/2,cy=work.height/2,W=work.width,H=work.height;
  if(Cam.pts){Cam.pts=Cam.pts.map(([x,y])=>[cx+(x-cx)*k,cy+(y-cy)*k]);
    // Punkte aus dem Bild gerutscht? Dann mittig neu anlegen, damit man sie greifen kann
    if(Cam.pts.some(([x,y])=>x<0||y<0||x>W||y>H)){Cam.pts=Cam.guess();if(!outWarned){outWarned=1;toast('Die Punkte lagen außerhalb des Bildes und stehen jetzt in der Mitte. Bitte neu auf die Drähte ziehen.')}}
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
window.CamZoom={set:setZoom,lens:setLens,cap:zcap,cur:zcur};

function render(){
  const box=$('camBox');if(!box)return;let el=$('camZoom');
  if(!el){el=document.createElement('div');el.id='camZoom';el.className='camzoom';box.after(el)}
  el.hidden=!Cam.stream;if(!Cam.stream)return;
  const c=zcap(),z=zcur(),cur=store.get('camDev',null)||track()?.getSettings?.().deviceId;
  const lens=lensList.length>1?`<div class="camzoom-l">${lensList.map(l=>`<button class="btn-sm${l.deviceId===cur?' on':''}" data-zl="${esc(l.deviceId)}">${esc(lensName(l))}</button>`).join('')}</div>`:'';
  el.innerHTML=(c?`<div class="row camzoom-z"><button class="btn-sm" data-zz="-1" ${z<=c.min+1e-3?'disabled':''}>− Weiter weg</button><b class="grow" style="text-align:center">${z.toFixed(1)}×</b><button class="btn-sm" data-zz="1" ${z>=c.max-1e-3?'disabled':''}>Näher ran +</button></div>`
    :`<p class="soft" style="font-size:13px">Zoomen geht hier nur über die Linse${lensList.length>1?' (unten wählen)':''} oder indem du das Handy weiter weg stellst.</p>`)+lens+
    (c&&z<=c.min+1e-3&&lensList.some(l=>/ultra|dual|triple/i.test(l.label))&&!/ultra|dual|triple/i.test(lensList.find(l=>l.deviceId===cur)?.label||'')?`<p style="font-size:13px;font-weight:600">Noch weiter raus geht nur mit der Linse „Ultraweit“ (Knopf oben).</p>`:'')+
    (c||lensList.length>1?`<p class="soft" style="font-size:12px;margin-top:4px">Zoomen geht auch mit zwei Fingern im Bild. Danach Punkte prüfen und „Leere Scheibe übernehmen“ tippen.</p>`:'');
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
