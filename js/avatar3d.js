/* 180's – 3D-Ganzkörper-Figur (three.js, prozedural).
   A3D.img(av,eq,mode)  -> <img> (Momentaufnahme, gecacht) für Listen, Shop, Scoreboard
   A3D.mount(canvas,{av,eq,anim,orbit}) -> Live-Figur mit Animation (Startseite, Editor, Jubel)
   Alle Teile sind frei: Haut, Haare, Augen, Bart, Brille, Statur, Größe, Hemd, Hose, Schuhe, Kopf, Extra, Flight. */
(function(){
if(!window.THREE)return;
const T=THREE;if(T.ColorManagement){if('enabled'in T.ColorManagement)T.ColorManagement.enabled=true;else T.ColorManagement.legacyMode=false}
const hex=c=>new T.Color(c);
const SK=['#f6d5bc','#ebb994','#d39a70','#b07a50','#7c5035','#4e3222'];
const HC=['#1d1a17','#4a2f1d','#8a5a2b','#c99a4b','#e8d6a0','#b33a2a','#9aa0a6','#ececec','#3b6cff','#2fe08b'];
const col=(v,arr,d)=>typeof v==='string'&&v[0]==='#'?v:arr[v]??d;
function shade(c,a){const k=hex(c);const h={};k.getHSL(h);k.setHSL(h.h,h.s,Math.max(0,Math.min(1,h.l+a)));return'#'+k.getHexString()}

/* ---------- Texturen ---------- */
const texCache=new Map();
function shirtTex(it){
  if(texCache.size>90)texCache.clear();const key=it.id||JSON.stringify(it);if(texCache.has(key))return texCache.get(key);
  const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const{c1,c2,c3,pat}=it;x.fillStyle=c1;x.fillRect(0,0,W,H);x.fillStyle=c2;x.strokeStyle=c2;
  const rep=(f)=>{for(let k=0;k<2;k++){x.save();x.translate(k*W/2,0);f();x.restore()}};
  if(pat==='side'){rep(()=>{x.fillRect(100,0,26,H);x.fillStyle=c3;x.fillRect(96,0,4,H);x.fillRect(126,0,4,H);x.fillStyle=c2})}
  if(pat==='stripes')for(let i=0;i<W;i+=40)x.fillRect(i,0,16,H);
  if(pat==='ringel')for(let r=0;r<H;r+=34)x.fillRect(0,r,W,17);
  if(pat==='punkte'||pat==='konfetti'){const B=pat==='punkte',F=B?[c2,c3,'#17914c','#ffffff']:[c2,c3,'#ffc93c','#22a55b','#ff6fc0'];let n=0;
    // Versetztes Raster, damit nichts klumpt; an den Seiten läuft das Muster ohne Naht weiter
    for(let r=0,st=B?52:20;r<H/st+1;r++)for(let i=0,sp=B?64:23.27;i<W/sp-.5;i++,n++){const a=i*sp+(r%2)*sp/2+(B?0:((n*37)%9)-4),b=r*st+(B?14:6+((n*53)%7)-3);x.fillStyle=F[(i+r*2+(B?0:(n*7)%3))%F.length];for(const d of[0,-W]){x.save();x.translate(a+d,b);if(B||n%3===0){x.beginPath();x.arc(0,0,B?17:4,0,7);x.fill()}else{x.rotate(n*1.7);x.fillRect(-5,-2.8,10,5.6)}x.restore()}}}
  if(pat==='grad'){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,W,H)}
  if(pat==='check')for(let r=0;r<H;r+=32)for(let i=(r/32%2)*32;i<W;i+=64){x.globalAlpha=.85;x.fillRect(i,r,32,32);x.globalAlpha=1}
  if(pat==='dots')for(let r=10;r<H;r+=24)for(let i=(r/24%2)*12+6;i<W;i+=24){x.beginPath();x.arc(i,r,5,0,7);x.fill()}
  if(pat==='flames'){x.beginPath();x.moveTo(0,H);for(let i=0;i<=W;i+=32)x.quadraticCurveTo(i+16,H-60-((i/32)%3)*40,i+32,H-20);x.lineTo(W,H);x.fill();x.fillStyle=c3;x.beginPath();x.moveTo(0,H);for(let i=0;i<=W;i+=32)x.quadraticCurveTo(i+16,H-30-((i/32)%2)*20,i+32,H-8);x.lineTo(W,H);x.fill()}
  if(pat==='snow'){x.fillStyle=c3;x.beginPath();x.moveTo(0,150);for(let i=0;i<=W;i+=20)x.lineTo(i+10,i%40?150:138);x.lineTo(W,170);x.lineTo(0,170);x.fill();x.strokeStyle=c2;x.lineWidth=3;
    for(const[a,b]of[[40,60],[120,90],[200,50],[300,80],[380,60],[460,95],[80,210],[250,215],[420,205]]){for(let k=0;k<4;k++){x.beginPath();const t=k*Math.PI/4;x.moveTo(a-Math.cos(t)*9,b-Math.sin(t)*9);x.lineTo(a+Math.cos(t)*9,b+Math.sin(t)*9);x.stroke()}}}
  if(pat==='stars')for(const[a,b,r]of[[40,60,12],[130,100,9],[220,50,11],[310,110,13],[400,60,10],[470,120,9],[90,200,10],[260,190,12],[430,210,11]]){x.beginPath();for(let k=0;k<10;k++){const t=k*Math.PI/5-Math.PI/2,rr=k%2?r*.45:r;x.lineTo(a+Math.cos(t)*rr,b+Math.sin(t)*rr)}x.fill()}
  if(pat==='bolt')rep(()=>{x.beginPath();x.moveTo(110,10);x.lineTo(160,10);x.lineTo(140,100);x.lineTo(175,100);x.lineTo(110,240);x.lineTo(125,130);x.lineTo(95,130);x.closePath();x.fill();x.strokeStyle=c3;x.lineWidth=4;x.stroke()});
  if(pat==='waves'){x.lineWidth=12;for(const y of[80,140,200]){x.beginPath();for(let i=0;i<=W;i+=8)x.lineTo(i,y+Math.sin(i/30)*10);x.stroke()}}
  if(pat==='sash')rep(()=>{x.beginPath();x.moveTo(60,0);x.lineTo(110,0);x.lineTo(200,H);x.lineTo(150,H);x.fill();x.strokeStyle=c3;x.lineWidth=3;x.beginPath();x.moveTo(70,0);x.lineTo(160,H);x.stroke()});
  if(pat==='aurora'){x.globalAlpha=.7;x.beginPath();x.moveTo(0,120);for(let i=0;i<=W;i+=16)x.lineTo(i,110+Math.sin(i/50)*30);x.lineTo(W,160);x.lineTo(0,170);x.fill();x.fillStyle=c3;x.beginPath();x.moveTo(0,190);for(let i=0;i<=W;i+=16)x.lineTo(i,185+Math.cos(i/40)*20);x.lineTo(W,H);x.lineTo(0,H);x.fill();x.globalAlpha=1}
  if(pat==='camo')for(let k=0;k<70;k++){x.fillStyle=[c2,c3,shade(c1,.08)][k%3];x.beginPath();x.ellipse((k*73)%W,(k*41)%H,18+(k%5)*5,10+(k%3)*5,k,0,7);x.fill()}
  if(pat==='carbon'){for(let r=0;r<H;r+=8)for(let i=0;i<W;i+=8){x.fillStyle=((r+i)/8)%2?c2:c1;x.fillRect(i,r,8,8)}x.fillStyle=c3;x.fillRect(0,H-14,W,5)}
  const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.anisotropy=4;srgb(t);
  texCache.set(key,t);return t;
}
let shadowTex;function blob(){if(shadowTex)return shadowTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return shadowTex=new T.CanvasTexture(c)}

/* ---------- Form-Werkzeuge ---------- */
const V3=(x,y,z)=>new T.Vector3(x,y,z);
const sst=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const gs=(d2,s)=>Math.exp(-d2/(s*s));
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
function fixSeam(g,ws,hs){const n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
  for(let iy=0;iy<=hs;iy++){const i=iy*(ws+1),j=i+ws;a.fromBufferAttribute(n,i);b.fromBufferAttribute(n,j);a.add(b).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z)}
  for(const iy of[0,hs]){a.set(0,0,0);for(let ix=0;ix<=ws;ix++)a.add(b.fromBufferAttribute(n,iy*(ws+1)+ix));a.normalize();for(let ix=0;ix<=ws;ix++)n.setXYZ(iy*(ws+1)+ix,a.x,a.y,a.z)}n.needsUpdate=true}
// Kugel verformen: f(Richtung)->Punkt; hide(i) blendet Dreiecke aus
function sphereShape(f,ws=64,hs=48,hide){const g=new T.SphereGeometry(1,ws,hs,-Math.PI/2),p=g.attributes.position,v=new T.Vector3(),hid=[];
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const o=f(v.clone(),i);hid[i]=o.hidden;p.setXYZ(i,o.x,o.y,o.z)}
  if(hide){const idx=g.index.array,out=[];for(let i=0;i<idx.length;i+=3)if(!(hid[idx[i]]&&hid[idx[i+1]]&&hid[idx[i+2]]))out.push(idx[i],idx[i+1],idx[i+2]);g.setIndex(out)}
  g.computeVertexNormals();fixSeam(g,ws,hs);return g}
// Profil entlang einer Kurve (Brauen, Lippen, Schnauzer, Iro): prof(t)->[Dicke nach außen, Breite]
function sweep(pts,prof,ctr=V3(0,0,0),segs=24,rad=10){const cv=new T.CatmullRomCurve3(pts),P=[],I=[];
  for(let i=0;i<=segs;i++){const t=i/segs,p=cv.getPoint(t),tg=cv.getTangent(t),n=p.clone().sub(ctr).normalize();n.sub(tg.clone().multiplyScalar(n.dot(tg))).normalize();const b=tg.clone().cross(n),[a,w]=prof(t);
    for(let k=0;k<rad;k++){const an=k/rad*Math.PI*2,q=p.clone().addScaledVector(n,Math.cos(an)*a+a*.6).addScaledVector(b,Math.sin(an)*w);P.push(q.x,q.y,q.z)}}
  for(let i=0;i<segs;i++)for(let k=0;k<rad;k++){const a=i*rad+k,b=i*rad+(k+1)%rad,c=a+rad,d=b+rad;I.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
const lathe=(pr,seg=28)=>new T.LatheGeometry(pr.map(([r,y])=>new T.Vector2(r,y)),seg);
const srgb=t=>{if(T.sRGBEncoding!==undefined)t.encoding=T.sRGBEncoding;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t};
// Strähnen-Textur für Haare und Bart
function strandTex(c,kind='strand'){const key='h'+c+kind;if(texCache.has(key))return texCache.get(key);
  const S=256,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');seed=7;
  const k=hex(c),hl={};k.getHSL(hl);const lift=hl.l<.15?.1:0;x.fillStyle=shade(c,lift-.04);x.fillRect(0,0,S,S);
  if(kind==='dots'){for(let i=0;i<2600;i++){x.fillStyle=shade(c,lift+(rnd()-.5)*.22);x.beginPath();x.arc(rnd()*S,rnd()*S,1+rnd()*2.2,0,7);x.fill()}}
  else for(let i=0;i<1400;i++){const x0=rnd()*S,y0=rnd()*S,l=20+rnd()*90,w=(rnd()-.5)*8;x.strokeStyle=shade(c,lift+(rnd()-.45)*.26);x.globalAlpha=.35+rnd()*.5;x.lineWidth=.7+rnd()*1.6;
    x.beginPath();x.moveTo(x0,y0);x.quadraticCurveTo(x0+w,y0+l/2,x0+w*.3,y0+l);x.stroke();if(y0+l>S){x.beginPath();x.moveTo(x0,y0-S);x.quadraticCurveTo(x0+w,y0-S+l/2,x0+w*.3,y0-S+l);x.stroke()}}
  x.globalAlpha=1;const t=srgb(new T.CanvasTexture(cv));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='dots'?3:5,kind==='dots'?2:1);t.anisotropy=4;texCache.set(key,t);return t}
function stubbleTex(c){const key='st'+c;if(texCache.has(key))return texCache.get(key);const S=256,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');seed=3;
  for(let i=0;i<5200;i++){x.fillStyle=c;x.globalAlpha=.25+rnd()*.6;x.fillRect(rnd()*S,rnd()*S,1.4,1.4+rnd()*1.6)}const t=srgb(new T.CanvasTexture(cv));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,3);texCache.set(key,t);return t}
const hairMat=(c,kind)=>{const t=strandTex(c,kind);return new T.MeshStandardMaterial({color:0xffffff,map:t,bumpMap:t,bumpScale:kind==='dots'?2.2:1.4,roughness:.55,metalness:0})};
const skinMat=c=>{const o={color:hex(c),roughness:.55,metalness:0};if(T.MeshPhysicalMaterial)return new T.MeshPhysicalMaterial({...o,sheen:.5,sheenRoughness:.55,sheenColor:hex(shade(c,.12)).lerp(hex('#ff6a4a'),.35),clearcoat:.04,clearcoatRoughness:.6});return new T.MeshStandardMaterial(o)};

/* ---------- Figur bauen ---------- */
const mat=(c,o={})=>new T.MeshStandardMaterial({color:hex(c),roughness:o.r??.62,metalness:o.m??0,transparent:o.op!=null,opacity:o.op??1,map:o.map||null,side:o.side||T.FrontSide});
const M=(g,m,p,s)=>{const o=new T.Mesh(g,m);if(p)o.position.set(...p);if(s)o.scale.set(...s);return o};
const caps=(r,l)=>new T.CapsuleGeometry(r,l,6,14);
const sph=(r,w=24,h=18,...a)=>new T.SphereGeometry(r,w,h,...a);
function itemOf(id){return id&&typeof item==='function'?item(id):null}
const HR=.56;
function headShape(jaw){const nar=.36-jaw*.2,cw=.82+jaw*.07;
  return(d,off=0)=>{const ax=Math.abs(d.x),fr=Math.max(0,d.z);let r=1+off;
    r+=.045*gs((ax-.5)**2+(d.y+.06)**2,.2)*fr;          // Wangenknochen
    r+=.035*gs(d.x*d.x*.3+(d.y-.37)**2,.1)*fr;          // Stirnwulst
    r-=.075*gs((ax-.3)**2+(d.y-.15)**2,.115)*fr*fr;     // Augenhöhlen
    r+=.07*gs(d.x*d.x*1.6+(d.y+.8)**2,.17)*fr;          // Kinn
    r-=.035*gs((ax-.4)**2+(d.y+.4)**2,.15)*fr;          // Wangen unten
    r+=.03*gs(d.x*d.x+(d.y+.36)**2,.12)*fr;             // Mundpartie
    let x=d.x*r,y=d.y*r,z=d.z*r;const t=sst(-.05,-1,d.y);x*=1-t*t*nar;if(z>0)z*=1-t*.06;
    if(z<0)z*=1.07+.05*sst(-.2,.5,d.y);
    return V3(x*cw*HR,y*1.05*HR,z*.96*HR)}}

function buildToon(av,eq){
  av=av||{};eq=eq||{};
  const skin=col(av.skin,SK,SK[1]),hair=col(av.hc,HC,HC[0]),eye=av.ec||'#3a2a1e',dk=shade(skin,-.07);
  const build_=av.w??.5,hgt=av.h??.5;
  const sh=itemOf(eq.shirt)||{id:'_d',c1:'#20242c',c2:'#2c323c',c3:'#2fe08b',pat:'side'};
  const pants=itemOf(eq.pants)?.c1||av.pc||'#2f3a4c',shoes=itemOf(eq.shoes)||{c1:'#f2f2f2',c2:'#1b1e24'};
  const mSkin=skinMat(skin),mDk=skinMat(dk),mPants=mat(pants,{r:.85}),mShirt=mat('#ffffff',{map:shirtTex(sh),r:.72}),mTrim=mat(sh.c3||'#fff',{r:.6});
  const root=new T.Group(),rig={root};
  const W=.9+build_*.35,HS=.92+hgt*.16;
  /* Hüfte und Beine */
  const hips=new T.Group();hips.position.y=1.95*HS;root.add(hips);rig.hips=hips;
  hips.add(M(caps(.38*W,.22),mPants,[0,.02,0],[1.1,.85,.72]));
  {const b=M(new T.TorusGeometry(.4*W,.035,8,40),mat('#15171c',{r:.5}),[0,.2,0],[1.04,1,.74]);b.rotation.x=Math.PI/2;hips.add(b);hips.add(M(new T.BoxGeometry(.1,.07,.03),mat('#c9ccd2',{r:.25,m:.9}),[0,.2,.3*W]))}
  for(const s of[-1,1]){
    const leg=new T.Group();leg.position.set(.25*W*s,-.05,0);hips.add(leg);
    leg.add(M(lathe([[0,-.94*HS],[.15*W,-.94*HS],[.165*W,-.7*HS],[.2*W,-.25*HS],[.215*W,0],[.17*W,.12],[0,.14]]),mPants));
    const knee=new T.Group();knee.position.y=-.92*HS;leg.add(knee);
    knee.add(M(sph(.155*W,18,12),mPants,[0,0,0]));
    knee.add(M(lathe([[0,-.86*HS],[.14*W,-.86*HS],[.135*W,-.8*HS],[.125*W,-.55*HS],[.15*W,-.2*HS],[.15*W,0],[0,.02]]),mPants));
    const foot=new T.Group();foot.position.y=-.86*HS;knee.add(foot);
    const c1=shoes.c1||'#f2f2f2',c2=shoes.c2||'#1b1e24';
    foot.add(M(sph(1,24,16),mat(c1,{r:.5}),[0,-.02,.08],[.15,.12,.28]));
    foot.add(M(sph(1,20,12),mat(c1,{r:.45}),[0,-.06,.24],[.13,.08,.14]));
    foot.add(M(caps(.08,.44),mat(c2,{r:.85}),[0,-.13,.09],[1.05,.38,1])).rotation.x=Math.PI/2;
    {const l=M(new T.BoxGeometry(.1,.015,.14),mat(c2,{r:.7}),[0,.08,.14]);l.rotation.x=-.45;foot.add(l)}
    rig[s<0?'legR':'legL']=leg;rig[s<0?'kneeR':'kneeL']=knee;
  }
  /* Oberkörper */
  const spine=new T.Group();spine.position.y=.18;hips.add(spine);rig.spine=spine;
  const prof=[[.001,-.12],[.42,-.12],[.43,0],[.44,.25],[.5,.62],[.56,.95],[.57,1.12],[.5,1.27],[.3,1.39],[.17,1.44],[.001,1.45]].map(([r,y])=>new T.Vector2(r*W,y*HS));
  const torso=M(new T.LatheGeometry(prof,48),mShirt,[0,0,0],[1,1,.7]);torso.rotation.y=Math.PI;spine.add(torso);
  // Polokragen und Knopfleiste
  {const c=M(new T.TorusGeometry(.19,.05,8,28),mTrim,[0,1.42*HS,0],[1.05,1,.82]);c.rotation.x=Math.PI/2+.25;spine.add(c);
   spine.add(M(new T.BoxGeometry(.07,.24,.02),mTrim,[0,1.26*HS,.355*W]));for(const y of[1.31,1.21])spine.add(M(sph(.016,8,6),mat('#e9e9e9',{r:.3}),[0,y*HS,.37*W]))}
  const neck=new T.Group();neck.position.y=1.42*HS;spine.add(neck);
  neck.add(M(new T.CylinderGeometry(.135,.16,.42,20),mSkin,[0,.16,-.01]));
  /* Kopf */
  const head=new T.Group();head.position.y=.62;neck.add(head);rig.head=head;
  const jaw=av.jaw??.5,F=headShape(jaw),at=(x,y,off=0)=>F(V3(x,y,Math.sqrt(Math.max(0,1-x*x-y*y))),off);
  head.add(new T.Mesh(sphereShape(d=>F(d)),mSkin));
  // Ohren
  for(const s of[-1,1]){const e=new T.Group(),p=F(V3(s*.98,.03,-.18).normalize());e.position.set(p.x+.015*s,p.y,p.z);e.rotation.y=s*.42;head.add(e);
    const rim=M(new T.TorusGeometry(.075,.026,10,22),mSkin,[0,0,0],[1,1.45,1]);rim.rotation.y=Math.PI/2;e.add(rim);
    e.add(M(sph(1,14,10),mDk,[-.01*s,0,0],[.035,.13,.075]))}
  // Augen
  const es=.9+(av.eye??.5)*.28,eR=.074*es,iris=hex(eye);
  rig.eyes=[];rig.lids=[];
  for(const s of[-1,1]){const c=at(.3*s,.15);c.z-=eR*.5;
    const g=new T.Group();g.position.copy(c);head.add(g);rig.eyes.push(g);
    const scl=T.MeshPhysicalMaterial?new T.MeshPhysicalMaterial({color:hex('#f3eee8'),roughness:.18,clearcoat:1,clearcoatRoughness:.05}):mat('#f3eee8',{r:.2});
    g.add(new T.Mesh(sph(eR,28,20),scl));
    const ig=new T.SphereGeometry(eR*1.006,32,14,0,Math.PI*2,0,.66),ip=ig.attributes.position,cl=[];const dark=iris.clone().multiplyScalar(.35),light=iris.clone().lerp(new T.Color(1,1,1),.25);
    for(let i=0;i<ip.count;i++){const th=Math.acos(Math.min(1,ip.getY(i)/(eR*1.006)));let q;const pu=.2+(es-1)*.05;
      if(th<pu)q=new T.Color(.012,.01,.01);else if(th<pu+.05)q=dark.clone();else if(th<.5)q=light.clone().lerp(iris,(th-pu)/(.5-pu));else q=iris.clone().lerp(new T.Color(0,0,0),(th-.5)/.16*.85);cl.push(q.r,q.g,q.b)}
    ig.setAttribute('color',new T.Float32BufferAttribute(cl,3));
    const im=T.MeshPhysicalMaterial?new T.MeshPhysicalMaterial({vertexColors:true,roughness:.25,clearcoat:1,clearcoatRoughness:.02}):new T.MeshStandardMaterial({vertexColors:true,roughness:.25});
    const ir=new T.Mesh(ig,im);ir.rotation.x=Math.PI/2;g.add(ir);
    g.add(M(sph(eR*.16,8,6),new T.MeshBasicMaterial({color:0xffffff}),[eR*.32,eR*.34,eR*.93]));
    // Lider mit Wimpern
    const lg=new T.Group();lg.position.copy(c);head.add(lg);
    const up=new T.Group(),lo=new T.Group();lg.add(up,lo);
    up.add(new T.Mesh(new T.SphereGeometry(eR*1.12,28,10,0,Math.PI*2,0,Math.PI/2),mSkin));
    const lash=M(new T.TorusGeometry(eR*1.12,eR*.07,5,24,Math.PI),mat('#120f0d',{r:.6}));lash.rotation.x=Math.PI/2;lash.scale.set(1.03,1,1);up.add(lash);
    lo.add(new T.Mesh(new T.SphereGeometry(eR*1.1,28,8,0,Math.PI*2,Math.PI/2,Math.PI/2),mSkin));
    lg.rotation.z=-.08*s;rig.lids.push([up,lo]);
  }
  rig.blink=v=>{for(const[u,l]of rig.lids){u.rotation.x=-.42+v*1.12;l.rotation.x=.78-v*.2}};rig.blink(0);
  // Brauen
  rig.brows=[];
  for(const s of[-1,1]){const pts=[[.12,.29],[.23,.33],[.35,.335],[.46,.29]].map(([x,y])=>at(x*s,y,.035));
    const b=new T.Mesh(sweep(pts,t=>[.013,.03*(1-.45*t)],V3(0,0,0),18,8),hairMat(hair));head.add(b);rig.brows.push(b)}
  // Nase
  {const tip=at(0,-.07);tip.z+=.085;
   head.add(new T.Mesh(sweep([at(0,.16,.02),at(0,.05,.09),at(0,-.03,.17),tip],t=>[.028+.02*t,.03+.022*t],V3(0,-.1,0),18,10),mSkin));
   head.add(M(sph(.052,18,14),mSkin,[tip.x,tip.y,tip.z],[1.05,.95,1]));
   for(const s of[-1,1]){head.add(M(sph(.04,14,10),mSkin,[tip.x+.055*s,tip.y-.02,tip.z-.045],[1,.85,1]));head.add(M(sph(.015,8,6),mat('#2a1612',{r:.9}),[tip.x+.024*s,tip.y-.04,tip.z-.012],[1,.55,1.2]))}}
  // Mund
  const lipC='#'+hex(skin).lerp(hex('#b5443f'),.38).getHexString(),mLip=T.MeshPhysicalMaterial?new T.MeshPhysicalMaterial({color:hex(lipC),roughness:.35,clearcoat:.3,clearcoatRoughness:.3}):mat(lipC,{r:.4});
  const mouth=new T.Group();head.add(mouth);rig.mouth=mouth;
  {const ml=t=>{const s=t*2-1;return[s*.17,-.385+.025*s*s]};
   const inner=new T.Mesh(sweep([0,.25,.5,.75,1].map(t=>{const[x,y]=ml(t);return at(x*.95,y-.005,-.005)}),t=>[.004,.004+.03*Math.sin(Math.PI*t)],V3(0,0,0),16,10),mat('#3a1513',{r:.9}));mouth.add(inner);rig.mIn=inner;
   const upl=new T.Mesh(sweep([0,.2,.4,.5,.6,.8,1].map(t=>{const[x,y]=ml(t);return at(x,y+.028,.012)}),t=>[.016*Math.sin(Math.PI*t)+.004,.024*Math.sin(Math.PI*t)+.006],V3(0,0,0),20,10),mLip);mouth.add(upl);
   const lol=new T.Mesh(sweep([0,.25,.5,.75,1].map(t=>{const[x,y]=ml(t);return at(x*.9,y-.035,.016)}),t=>[.022*Math.sin(Math.PI*t)+.003,.032*Math.sin(Math.PI*t)+.005],V3(0,0,0),20,10),mLip);
   const lg=new T.Group();lg.add(lol);mouth.add(lg);rig.lowLip=lg}
  rig.open=v=>{rig.lowLip.position.y=-v*.05;rig.mIn.scale.set(1,1+v*2.2,1);rig.mIn.position.y=-v*.012*0};
  /* Haare */
  const H=av.hair||'kurz',hm=hairMat(hair,H==='afro'||H==='buzz'?'dots':'strand');
  const line=(d,low)=>{const ax=Math.abs(d.x);let yh=.47-.32*sst(.15,.75,ax);if(ax>.78)yh=low??-.12;yh=yh+(-.62-yh)*sst(.15,-.35,d.z);return yh};
  const earCut=d=>1-gs((Math.abs(d.x)-.97)**2+(d.y-.03)**2+(d.z+.18)**2,.2);
  const shell=(th,m=hm)=>{const g=sphereShape(d=>{const t=th(d);const o=F(d,t>.003?t:-.05);o.hidden=!(t>.003);return o},72,54,true);return new T.Mesh(g,m)};
  const cover=(d,low,soft=.05)=>sst(line(d,low)-soft,line(d,low)+soft*.6,d.y)*earCut(d);
  if(['kurz','lang','dutt','zopf','seite','locken','spikes'].includes(H))head.add(shell(d=>{const c=cover(d);let t=(.06+.05*sst(.2,1,d.y))*c;
      if(H==='seite')t+=c*(.05*sst(-.2,.6,d.x)*sst(.2,.9,d.y))-.05*c*gs((d.x+.22)**2,.05)*sst(.4,.8,d.y)*sst(-.2,.2,d.z);
      if(H==='kurz')t+=.03*c*gs(d.x*d.x*.4+(d.y-.55)**2,.25)*sst(0,.5,d.z);
      if(H==='lang'||H==='zopf'||H==='dutt')t=(.05+.035*sst(.2,1,d.y))*c;return t}));
  if(H==='buzz')head.add(shell(d=>.016*cover(d,-.1,.03)));
  if(H==='glatze'){}
  if(H==='lang'){const g=new T.CylinderGeometry(.5,.62,1.05,40,8,true,Math.PI*.78,Math.PI*1.44);deform(g,v=>{const k=(v.y+.52)/1.05;v.x*=1+.05*Math.sin(v.y*9);v.z=v.z*.95-.04;return v});const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xffffff,map:strandTex(hair),bumpMap:strandTex(hair),bumpScale:1.4,roughness:.55,side:T.DoubleSide}));m.position.set(0,-.42,-.06);head.add(m)}
  if(H==='dutt'){head.add(M(sph(.2,24,18),hm,[0,.5,-.34],[1,.9,1]));const sc=M(new T.TorusGeometry(.12,.035,8,20),mat(sh.c3||'#e0312f'),[0,.42,-.27]);sc.rotation.x=1.1;head.add(sc)}
  if(H==='zopf')for(let i=0;i<7;i++){const r=.11-i*.009;head.add(M(sph(r,16,12),hm,[Math.sin(i*1.7)*.02,-.08-i*.15,-.58-i*.03],[1,1.25,1]))}
  if(H==='locken'){seed=11;const cg=sph(1,12,10);for(let i=0;i<120;i++){const d=V3(rnd()*2-1,rnd()*1.3-.25,rnd()*2-1).normalize();const c=cover(d);if(c<.6)continue;const r=.075+rnd()*.05,p=F(d,.05+r*.6/HR*.5);const m=M(cg,hm,[p.x,p.y,p.z],[r,r*.9,r]);m.rotation.set(rnd()*6,rnd()*6,0);head.add(m)}}
  if(H==='afro'){head.add(shell(d=>{const c=cover(d,-.1,.06);return c*(.32+.22*sst(-.3,.8,d.y)+.03*Math.sin(d.x*23)*Math.sin(d.z*19+d.y*7))}))}
  if(H==='iro'){head.add(shell(d=>.012*cover(d,-.1,.03)));const pts=[[.47,.88],[.75,.66],[.97,.24],[.96,-.27],[.8,-.6]].map(([y,z])=>F(V3(0,y,z).normalize(),.02));head.add(new T.Mesh(sweep(pts,t=>[.06+.13*Math.sin(Math.PI*Math.min(1,t*1.2+.1)),.04],V3(0,0,0),28,10),hm))}
  if(H==='spikes'){seed=5;const cg=new T.ConeGeometry(.08,.3,10);for(let i=0;i<22;i++){const d=V3(rnd()*1.6-.8,.55+rnd()*.45,rnd()*1.6-.9).normalize();if(cover(d)<.7)continue;const p=F(d,.06);const m=M(cg,hm,[p.x,p.y,p.z]);m.quaternion.setFromUnitVectors(V3(0,1,0),d.clone().add(V3(0,.6,0)).normalize());head.add(m)}}
  if(H==='cap'){const c=sh.c1||'#20242c';head.add(M(sph(.6,32,16,0,Math.PI*2,0,1.5),mat(c),[0,.07,-.02],[.88,1,.95]));const b=M(new T.CylinderGeometry(.36,.36,.03,28,1,false,-Math.PI/2,Math.PI),mat(shade(c,-.1)),[0,.17,.32]);b.rotation.x=.14;head.add(b)}
  /* Bart: Schale entlang des Kiefers, Mund bleibt frei */
  const B=av.beard||'ohne';
  const bline=d=>-.24+.29*sst(.3,.85,Math.abs(d.x));
  const mouthHole=d=>gs((d.x/.2)**2+((d.y+.39)/.06)**2,1);
  const bcover=d=>sst(bline(d)+.05,bline(d)-.04,d.y)*sst(-.38,-.12,d.z)*(1-mouthHole(d))*(1-gs((Math.abs(d.x)-.97)**2+(d.y-.03)**2,.22));
  const bm=hairMat(hair);
  if(B==='voll')head.add(shell(d=>{const c=bcover(d);return c*(.045+.06*sst(-.45,-1,d.y)+.02*sst(.3,.8,Math.abs(d.x)))},bm));
  if(B==='kinn')head.add(shell(d=>{const c=bcover(d)*sst(.3,.2,Math.abs(d.x))*(d.y<-.3?1:sst(-.2,-.3,d.y)*gs(d.x*d.x,.25));return c*(.04+.07*sst(-.5,-1,d.y))},bm));
  if(B==='stoppel'){const m=new T.MeshStandardMaterial({color:hex(shade(hair,-.02)),map:stubbleTex('#ffffff'),transparent:true,opacity:.7,roughness:.9,depthWrite:false});m.alphaMap=m.map;head.add(shell(d=>.006*(bcover(d)>.3?1:0),m))}
  if(B==='schnauz'||B==='kinn'){const pts=[-1,-.6,-.25,0,.25,.6,1].map(s=>at(s*.2,-.33+.06*Math.abs(s)**2.2-.02*(1-Math.abs(s)),.03));head.add(new T.Mesh(sweep(pts,t=>[.02+.03*Math.sin(Math.PI*t),.03+.025*Math.sin(Math.PI*t)],V3(0,-.1,0),24,10),bm))}
  /* Brille */
  const G=av.glasses||(av.eyes&&av.eyes!=='ohne'?av.eyes:'ohne');
  if(G==='brille'||G==='sonne'){const fm=mat(G==='sonne'?'#111':'#22262c',{r:.3,m:.5});const ez=rig.eyes[0].position.z+eR*1.25;
    for(const[i,s]of[[0,-1],[1,1]]){const ex=rig.eyes[i].position;const fr=M(new T.TorusGeometry(eR*1.55,.012,8,30),fm,[ex.x,ex.y,ez],[1.12,.88,1]);head.add(fr);
      head.add(M(new T.CircleGeometry(eR*1.55,30),G==='sonne'?mat('#0d1117',{r:.05,m:.7,op:.9}):new T.MeshPhysicalMaterial({color:0xffffff,roughness:0,transmission:0,transparent:true,opacity:.12,clearcoat:1}),[ex.x,ex.y,ez-.002],[1.12,.88,1]));
      const arm_=M(new T.BoxGeometry(.012,.018,.5),fm,[ex.x+s*eR*1.7,ex.y+.01,ez-.25]);arm_.rotation.y=-s*.12;head.add(arm_)}
    head.add(M(new T.CylinderGeometry(.009,.009,.11,8),fm,[0,rig.eyes[0].position.y+.025,ez+.005])).rotation.z=Math.PI/2}
  head.add(makeHat(itemOf(eq.head)));
  /* Arme und Hände */
  for(const s of[-1,1]){
    const sh_=new T.Group();sh_.position.set(.6*W*s,1.2*HS,0);spine.add(sh_);
    sh_.add(M(sph(.165*W,20,14),mShirt,[0,-.02,0],[1,1,.95]));
    sh_.add(M(lathe([[0,-.42*HS],[.135*W,-.42*HS],[.15*W,-.3*HS],[.165*W,0],[0,.05]]),mShirt));
    {const t=M(new T.TorusGeometry(.137*W,.018,6,24),mTrim,[0,-.41*HS,0]);t.rotation.x=Math.PI/2;sh_.add(t)}
    sh_.add(M(lathe([[0,-.7*HS],[.1*W,-.68*HS],[.115*W,-.5*HS],[.12*W,-.35*HS],[0,-.3*HS]]),mSkin));
    const el=new T.Group();el.position.y=-.68*HS;sh_.add(el);
    el.add(M(sph(.1*W,14,10),mSkin));
    el.add(M(lathe([[0,-.62*HS],[.072*W,-.6*HS],[.085*W,-.42*HS],[.108*W,-.12*HS],[.1*W,0],[0,.02]]),mSkin));
    const hand=new T.Group();hand.position.y=-.66*HS;el.add(hand);
    hand.add(M(sph(1,16,12),mSkin,[0,-.02,0],[.05,.09,.085]));
    const curl=s<0?1.25:.45;
    for(let f=0;f<4;f++){const fg=new T.Group();fg.position.set(0,-.09,.055-f*.036);fg.rotation.x=0;fg.rotation.z=-s*curl*.6;hand.add(fg);
      const l=[.05,.058,.055,.045][f];fg.add(M(caps(.018,l),mSkin,[0,-l/2-.01,0]));
      const tip=new T.Group();tip.position.y=-l-.02;tip.rotation.z=-s*curl*.8;fg.add(tip);tip.add(M(caps(.016,l*.7),mSkin,[0,-l*.35-.01,0]))}
    {const th=M(caps(.021,.06),mSkin,[s*-.03,-.04,.08]);th.rotation.set(.6,0,s*.5);hand.add(th)}
    rig[s<0?'armR':'armL']=sh_;rig[s<0?'elR':'elL']=el;rig[s<0?'handR':'handL']=hand;
  }
  {const dart=makeDart(eq);dart.position.set(-.02,-.1,.1);dart.rotation.x=-1.2;rig.handR.add(dart)}
  // Extra
  const ac=itemOf(eq.acc);
  if(ac?.k==='chain'){const _m=M(new T.TorusGeometry(.26,.025,8,32),mat(ac.c1||'#f5b93d',{r:.2,m:.9}),[0,-.06,.1]);_m.rotation.x=Math.PI/2.4;neck.add(_m)};
  if(ac?.k==='medal'){{const _m=M(new T.TorusGeometry(.27,.018,6,28),mat('#c41a32'),[0,-.08,.1]);_m.rotation.x=Math.PI/2.6;neck.add(_m)};{const _m=M(new T.CylinderGeometry(.11,.11,.03,20),mat(ac.c1||'#f5b93d',{r:.2,m:.9}),[0,-.4,.36]);_m.rotation.x=Math.PI/2;neck.add(_m)}}
  if(ac?.k==='wrist')for(const h of[rig.elL,rig.elR]){const _m=M(new T.TorusGeometry(.1,.045,8,20),mat(ac.c1||'#fff',{r:.9}),[0,-.5,0]);_m.rotation.x=Math.PI/2;h.add(_m)};
  // Schatten
  const sd=M(new T.PlaneGeometry(2.4,2.4),new T.MeshBasicMaterial({map:blob(),transparent:true,depthWrite:false}),[0,.01,0]);sd.rotation.x=-Math.PI/2;root.add(sd);rig.shadow=sd;
  rig.base=hips.position.y;
  return rig;
}
function makeDart(eq){
  const fl=itemOf(eq.flight)||{c1:'#2fe08b',c2:'#0b1a10'};
  const dart=new T.Group();
  dart.add(M(new T.CylinderGeometry(.03,.026,.3,12),mat('#9aa3b1',{r:.22,m:.95}),[0,.1,0]));
  for(let i=0;i<5;i++)dart.add(M(new T.TorusGeometry(.029,.005,4,12),mat('#6b7380',{r:.3,m:.9}),[0,.0+i*.05,0])).rotation.x=Math.PI/2;
  {const _m=M(new T.ConeGeometry(.01,.15,8),mat('#d8dde3',{r:.2,m:.9}),[0,-.13,0]);_m.rotation.x=Math.PI;dart.add(_m)};
  dart.add(M(new T.CylinderGeometry(.012,.012,.18,6),mat('#2b2f36'),[0,.34,0]));
  for(const r of[0,Math.PI/2]){const f=M(new T.PlaneGeometry(.15,.19),mat(fl.c1,{side:T.DoubleSide,r:.5}),[0,.47,0]);f.rotation.y=r;dart.add(f)}
  return dart}
function makeHat(hd){const hat=new T.Group();hat.scale.set(.88,1,.94);hat.position.y=.03;
  if(hd){const hc=hd.c1||'#c41a32';
    if(hd.k==='beanie'){hat.add(M(sph(.65,28,16,0,Math.PI*2,0,1.45),mat(hc,{r:.95}),[0,.08,-.02]));{const _m=M(new T.TorusGeometry(.6,.08,10,32),mat(hd.c2||shade(hc,-.1),{r:.95}),[0,.02,-.02]);_m.rotation.x=Math.PI/2;hat.add(_m)};hat.add(M(sph(.14,12,10),mat(hd.c2||'#fff',{r:1}),[0,.72,-.05]))}
    if(hd.k==='santa'){const c=M(new T.ConeGeometry(.6,.9,24),mat(hc),[0,.72,-.1]);c.rotation.x=-.35;hat.add(c);{const _m=M(new T.TorusGeometry(.58,.11,10,32),mat('#f5f5f5',{r:1}),[0,.28,-.04]);_m.rotation.x=Math.PI/2;hat.add(_m)};hat.add(M(sph(.13,12,10),mat('#fff',{r:1}),[0,1.1,-.42]))}
    if(hd.k==='crown'){const cm=mat(hd.c1||'#f5b93d',{r:.25,m:.85});const cr=M(new T.CylinderGeometry(.42,.38,.26,8,1,true),cm,[0,.66,-.04]);cr.material.side=T.DoubleSide;hat.add(cr);for(let i=0;i<8;i++){const t=i/8*Math.PI*2;hat.add(M(new T.ConeGeometry(.07,.2,6),cm,[Math.cos(t)*.4,.88,Math.sin(t)*.4-.04]));hat.add(M(sph(.04,8,6),mat(i%2?'#f0424f':'#3ec7f5',{r:.1,m:.2}),[Math.cos(t)*.41,.66,Math.sin(t)*.41-.04]))}}
    if(hd.k==='phones'){const pm=mat(hc,{r:.35,m:.3});const band=M(new T.TorusGeometry(.66,.05,8,32,Math.PI),pm,[0,.05,0]);hat.add(band);for(const s of[-1,1]){const _m=M(new T.CylinderGeometry(.18,.18,.14,20),pm,[.64*s,-.02,0]);_m.rotation.z=Math.PI/2;hat.add(_m)}}
    if(hd.k==='cap'){hat.add(M(sph(.64,32,16,0,Math.PI*2,0,1.45),mat(hc),[0,.06,-.02]));{const _m=M(new T.CylinderGeometry(.42,.42,.04,24,1,false,-Math.PI/2,Math.PI),mat(hd.c2||shade(hc,-.15)),[0,.18,.32]);_m.rotation.x=.12;hat.add(_m)}}
    if(hd.k==='band'){const _m=M(new T.TorusGeometry(.6,.06,8,32),mat(hc,{r:.9}),[0,.25,0]);_m.rotation.x=Math.PI/2-.12;hat.add(_m)};
  }
  return hat}
function deform(g,f){const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const o=f(v.clone());p.setXYZ(i,o.x,o.y,o.z)}g.computeVertexNormals();return g}
// Lebendigkeit: Blinzeln, Blickwechsel, Mund beim Jubel
function life(r,t,anim){if(!r.blink)return;if(r.expr)r.expr('sad',anim==='sad'?1:0);const ph=(t+.7)%3.9;r.blink(ph<.16?Math.sin(ph/.16*Math.PI):0);
  const k=Math.floor(t/1.7),gx=Math.sin(k*12.9898)*.18,gy=Math.sin(k*78.233)*.1;for(const e of r.eyes){e.rotation.y+=(gx-e.rotation.y)*.2;e.rotation.x+=(gy-e.rotation.x)*.2}
  const c=anim&&anim.startsWith('cel_');r.open(c?.55+.35*Math.abs(Math.sin(t*3)):anim==='sad'?0:.0);for(const b of r.brows)b.position.y=c?.02:anim==='sad'?-.01:0}


const HAIRMAP={kurz:'short02',seite:'short03',buzz:'short04',locken:'short01',spikes:'culturalibre_hair_05',maehne:'culturalibre_hair_01',afro:'afro01',lang:'long01',zopf:'ponytail01',dutt:'rehmanpolanski_hair_bun_brown',bob:'bob02',iro:'culturalibre_hair_05',cap:'short04',glatze:null};
function headKit(av,eq,o){const g=new T.Group();
  const hd=itemOf(eq.head)||(av.hair==='cap'?{k:'cap',c1:(itemOf(eq.shirt)||{}).c1||'#20242c'}:null);
  if(hd){const h=makeHat(hd);h.scale.multiplyScalar(hd.k==='crown'?1.55:1.95);h.position.set(0,{crown:.42,beanie:.7,cap:.6,santa:.62,band:.5,phones:.5}[hd.k]??.7,.06);g.add(h)}
  const G_=av.glasses||'ohne';
  if(G_==='brille'||G_==='sonne'){const fm=mat(G_==='sonne'?'#111':'#22262c',{r:.3,m:.5}),r=.235,z=Math.max(o.eyeL.z,o.eyeR.z)+.2;
    for(const e of[o.eyeL,o.eyeR]){const f=M(new T.TorusGeometry(r,.022,8,32),fm,[e.x,e.y,z],[1.12,.86,1]);g.add(f);
      g.add(M(new T.CircleGeometry(r,32),G_==='sonne'?mat('#0d1117',{r:.05,m:.7,op:.9}):new T.MeshPhysicalMaterial({color:0xffffff,roughness:0,transparent:true,opacity:.1,clearcoat:1}),[e.x,e.y,z-.004],[1.12,.86,1]));
      const s=Math.sign(e.x)||1,arm_=M(new T.BoxGeometry(.025,.035,1.05),fm,[e.x+s*r*1.12,e.y+.04,z-.52]);arm_.rotation.y=s*.06;g.add(arm_)}
    const br=M(new T.CylinderGeometry(.016,.016,Math.abs(o.eyeL.x-o.eyeR.x)-2*r*1.12+.04,8),fm,[(o.eyeL.x+o.eyeR.x)/2,o.eyeL.y+.05,z+.01]);br.rotation.z=Math.PI/2;g.add(br)}
  const ac=itemOf(eq.acc);
  return g}
function shadowMesh(){const sd=M(new T.PlaneGeometry(2.4,2.4),new T.MeshBasicMaterial({map:blob(),transparent:true,depthWrite:false}),[0,.01,0]);sd.rotation.x=-Math.PI/2;return sd}
/* Der Bau kommt in Stücken (yield). build() macht alle auf einmal, mount mit sanft macht dazwischen Pause, damit Tipps sofort ankommen.
   Ein Stück darf auch ein Versprechen liefern, dann wartet gang() darauf */
const amStueck=g=>{let r;while(!(r=g.next()).done);return r.value};
const pause=ms=>new Promise(f=>setTimeout(f,ms||0));
// frei: solange das nein sagt, ruht die Arbeit
async function gang(g,gilt,frei){for(let v;;){while(frei&&!frei()&&gilt())await pause(80);const t0=performance.now();for(;;){if(!gilt()){g.return();return}const r=g.next(v);v=undefined;if(r.done)return r.value;if(r.value){v=await r.value;break}if(performance.now()-t0>6)break}await pause()}}
const build=(av,eq)=>amStueck(bauen(av,eq));
function*bauen(av,eq){av=av||{};eq=eq||{};if(window.avNorm)av=avNorm(av); // altes Zahlenformat (Bots, Gäste) übersetzen

  const TR=window.Trikot&&Trikot.dabei(av);
  if(window.A3D_H){const sh=TR?Trikot.alsShirt(TR):itemOf(eq.shirt)||{id:'_d',c1:'#20242c',c2:'#2c323c',c3:'#2fe08b',pat:'side'};
    const ctx={hairOf:(h)=>h in HAIRMAP?HAIRMAP[h]:HAIRMAP.kurz,shirt:sh,shirtTex:TR&&A3D_H.rund?null:shirtTex(sh),pants:TR?.h?'#'+TR.h:itemOf(eq.pants)?.c1||av.pc||'#2f3a4c',shoes:(itemOf(eq.shoes)||{}).c1||'#f2f2f2',
      dart:()=>makeDart(eq),headKit:o=>headKit(av,eq,o),shadow:shadowMesh,acc:itemOf(eq.acc)};
    yield;try{const r=A3D_H.bauen?yield*A3D_H.bauen(av,eq,ctx):A3D_H.build(av,eq,ctx);if(r)return r}catch(e){console.warn('Figur',e)}
    const t=buildToon(av,eq);if(A3D_H.failed())return t;t.pending=true;
    // Während die echte Figur lädt: unsichtbarer Platzhalter statt Comicfigur (nur wenn Laden scheitert, bleibt die Comicfigur sichtbar)
    t.root.traverse(o=>{if(o.isMesh)o.visible=false});return t}
  return buildToon(av,eq)}

/* ---------- Bewegungen ---------- */
const S=Math.sin;
function reset(r){for(const k of['legL','legR','kneeL','kneeR','armL','armR','elL','elR','head','spine','hips'])r[k].rotation.set(0,0,0);r.root.rotation.set(0,0,0);r.hips.position.y=r.base;r.root.position.set(0,0,0);r.spine.scale.set(1,1,1)}
const arm=(r,side,z,x=0,el=0)=>{const a=side==='L'?r.armL:r.armR,e=side==='L'?r.elL:r.elR,sg=side==='L'?1:-1;a.rotation.set(x,0,z*sg);e.rotation.set(-el,0,0)};
let FLEXY=1;window.__flexy=v=>FLEXY=v;
const POSE={
  idle(r,t){arm(r,'L',.16+S(t*1.6)*.03,.05);arm(r,'R',.2,-.35,.9);r.spine.scale.y=1+S(t*1.6)*.012;r.head.rotation.y=S(t*.5)*.18;r.head.rotation.x=S(t*.7)*.04},
  ready(r,t){arm(r,'L',.25,.1,.2);arm(r,'R',.35,-1.3,2.2);r.head.rotation.x=-.05;r.spine.rotation.y=-.25;r.root.rotation.y=S(t*.6)*.15},
  cel_fist(r,t){const p=Math.abs(S(t*7));arm(r,'R',2.7,0,.4+p*.9);arm(r,'L',.3,0,.4);r.hips.position.y=r.base+p*.18;r.head.rotation.x=-.2;r.spine.rotation.z=S(t*7)*.06},
  cel_nod(r,t){arm(r,'L',.5,-1.2,1.6);arm(r,'R',.5,-1.2,1.6);r.head.rotation.x=Math.max(0,S(t*5))*.3;r.root.rotation.y=S(t*1.5)*.3},
  cel_jump(r,t){const p=Math.max(0,S(t*5.5));r.hips.position.y=r.base+p*1.1;arm(r,'L',.4+p*2.4);arm(r,'R',.4+p*2.4);r.legL.rotation.x=-p*.6;r.legR.rotation.x=-p*.6;r.kneeL.rotation.x=p*1.1;r.kneeR.rotation.x=p*1.1},
  cel_spin(r,t){r.root.rotation.y=t*6;arm(r,'L',1.5+S(t*8)*.2);arm(r,'R',1.5-S(t*8)*.2);r.hips.position.y=r.base+Math.abs(S(t*6))*.12},
  cel_flex(r,t){const p=.5+S(t*6)*.5;arm(r,'L',1.45);arm(r,'R',1.45);r.elL.rotation.set(0,0,FLEXY*(1.4+p*.5));r.elR.rotation.set(0,0,-FLEXY*(1.4+p*.5));r.spine.scale.set(1+p*.06,1,1+p*.06);r.head.rotation.x=-.15;r.legL.rotation.z=.15;r.legR.rotation.z=-.15},
  cel_crowd(r,t){arm(r,'L',2.6+S(t*5)*.35,0,.3);arm(r,'R',2.6-S(t*5)*.35,0,.3);r.spine.rotation.z=S(t*2.5)*.12;r.hips.position.y=r.base+Math.abs(S(t*5))*.1},
  cel_slide(r,t){r.hips.position.y=r.base-.9;r.legL.rotation.x=-1.5;r.legR.rotation.x=-1.5;r.kneeL.rotation.x=1.6;r.kneeR.rotation.x=1.6;r.spine.rotation.x=-.45;arm(r,'L',2.2+S(t*4)*.2,-.3);arm(r,'R',2.2+S(t*4)*.2,-.3);r.head.rotation.x=-.4},
  cel_fire(r,t){const a=S(t*8);r.hips.rotation.y=a*.25;r.spine.rotation.z=a*.1;arm(r,'L',1.2+Math.max(0,a)*1.6,0,1);arm(r,'R',1.2+Math.max(0,-a)*1.6,0,1);r.hips.position.y=r.base+Math.abs(a)*.15;r.legL.rotation.x=Math.max(0,a)*-.6;r.legR.rotation.x=Math.max(0,-a)*-.6},
  cel_ice(r,t){const k=Math.min(1,t*1.5);arm(r,'R',.25+k*1.25,-k*1.45,.05);arm(r,'L',.55,.5,1.9);r.head.rotation.x=-.28;r.head.rotation.y=-.15;r.spine.rotation.x=-.12*k;r.root.rotation.y=-.35+S(t*.8)*.12;r.legR.rotation.z=-.12},
  cel_snow(r,t){r.root.rotation.y=t*2.5;arm(r,'L',1.4,-.6,1.2);arm(r,'R',1.2,-.9,.9);r.hips.position.y=r.base+Math.abs(S(t*5))*.1;r.spine.rotation.z=S(t*2.5)*.12},
  cel_crown(r,t){arm(r,'L',2+S(t*2)*.15,0,.2);arm(r,'R',2-S(t*2)*.15,0,.2);r.hips.position.y=r.base+.3+S(t*2)*.15;r.head.rotation.x=-.25;r.root.rotation.y=S(t*1.2)*.2},
  sad(r,t){arm(r,'L',.05);arm(r,'R',.05);r.head.rotation.x=.45;r.spine.rotation.x=.18;r.hips.position.y=r.base-.03}
};

/* ---------- Szene, Licht ---------- */
function scene(){const s=new T.Scene();
  s.add(new T.HemisphereLight(0xfff1e0,0x2a2c36,.22));
  const k=new T.DirectionalLight(0xfff4e8,.95);k.position.set(2.5,5,6);s.add(k);
  const rim=new T.DirectionalLight(0xa8d8ff,.7);rim.position.set(-4,4,-5);s.add(rim);
  const rim2=new T.DirectionalLight(0xffd9b0,.35);rim2.position.set(4,3,-4);s.add(rim2);
  const f=new T.DirectionalLight(0xffe2c4,.22);f.position.set(-4,1.5,4);s.add(f);return s}
// Studio-Umgebung für Spiegelungen (Metall, Augen, Haut)
// Weichzeichner-Achsen wie in three.js (PMREMGenerator)
const ACHSEN=(()=>{const g=(1+Math.sqrt(5))/2,k=1/g,v=(...a)=>new T.Vector3(...a);return[v(1,1,1),v(-1,1,1),v(1,1,-1),v(-1,1,-1),v(0,g,k),v(0,g,-k),v(k,0,g),v(-k,0,g),v(g,k,0),v(-g,k,0)]})();
/* Shader nebenher übersetzen: erst alle anstoßen, dann warten, bis die Grafik fertig meldet. three.js fragt sonst jeden Shader sofort nach seinen
   Feldern ab, und so lange steht die App still. Hier bekommt es zuerst eine leere Antwort, die richtige wird nach dem Warten eingetragen.
   netze: was übersetzt wird, fig: die Figur in der Szene (oder mehrere Teile), sie wird solange ausgeblendet, damit jeder Aufruf klein bleibt */
function*vorab(r,s,cam,netze,fig){r.__offen=true;const gl=r.getContext(),px=gl.getExtension('KHR_parallel_shader_compile'),P=()=>r.info.programs,vor=new Set(P().filter(p=>!p.__faul)),gut=new Set(),da=new Set(),probe=new T.Object3D(),kinder=s.children;
  const echt=p=>{const u=p.getUniforms();Object.assign(u,new u.constructor(gl,p.program))};let neu=null;for(const p of P())if(p.__faul){p.getUniforms=p.__faul;p.__faul=null}
  try{
    for(const m of netze)for(const q of[].concat(m.material||[])){if(da.has(q))continue;da.add(q);const pr=r.debug.checkShaderErrors;
      try{r.debug.checkShaderErrors=false;gl.getProgramParameter=()=>0;probe.children=[m];s.children=(netze.includes(kinder[0])?[]:kinder.filter(k=>![].concat(fig).includes(k))).concat(probe);r.compile(s,cam)}finally{s.children=kinder;delete gl.getProgramParameter;r.debug.checkShaderErrors=pr}yield}
    neu=P().filter(p=>!vor.has(p));const t0=performance.now();if(!neu.length)return;gl.flush();
    if(px)while(performance.now()-t0<8000&&!gl.isContextLost()&&neu.some(p=>!gl.getProgramParameter(p.program,px.COMPLETION_STATUS_KHR)))yield pause(12);
    for(const p of neu){echt(p);gut.add(p);p.getAttributes();yield}
  }finally{
    // Auch nach einem Abbruch bleibt die Leinwand brauchbar: Was noch offen ist, holt sich die richtige Antwort beim ersten Gebrauch
    for(const p of P())if(!vor.has(p)&&!gut.has(p)){const alt=p.getUniforms;p.__faul=alt;p.getUniforms=()=>{p.getUniforms=alt;p.__faul=null;echt(p);return alt()}}
    // Was mit der leeren Antwort angelegt wurde, beim Zeichnen neu anlegen lassen. Der übersetzte Shader bleibt
    if(!neu||neu.length){for(const k of kinder)k.traverse(n=>[].concat(n.material||[]).forEach(q=>da.add(q)));for(const q of da)r.properties.remove(q)}r.__offen=false}}
// Warten, bis die Grafik alles gezeichnet hat, ohne die App anzuhalten
function*abgearbeitet(r){const gl=r.getContext();if(!gl.fenceSync)return;const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),t0=performance.now();gl.flush();if(!f)return;
  do yield pause(8);while(performance.now()-t0<8000&&!gl.isContextLost()&&gl.getSyncParameter(f,gl.SYNC_STATUS)!==gl.SIGNALED);gl.deleteSync(f)}
const envFor=r=>amStueck(umgebung(r));
function*umgebung(r,sanft){if(r.__env)return r.__env;try{const pm=new T.PMREMGenerator(r),es=new T.Scene();
  const g=new T.SphereGeometry(10,32,16),c=[],p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/10,k=y>0?.35+.5*y:.12+.2*(1+y);c.push(k*1.02,k,k*.96)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  es.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  const box=(x,y,z,w,h,k,col)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
  box(4,5,6,5,4,3.2,'#fff4e8');box(-6,3,-5,3,6,2.2,'#bfe0ff');box(-5,1,5,3,3,1.2,'#ffe2c4');
  // In Stücken: dieselben Schritte wie fromScene, nur mit Pausen dazwischen. Die Shader werden vorher nebenher übersetzt
  if(sanft&&pm._sceneToCubeUV&&pm._blur&&pm._sigmas){pm._setSize(256);const z=pm._allocateTargets(),t=r.toneMapping,cam=new T.PerspectiveCamera(90,1,.1,100);z.depthBuffer=true;yield;
    r.setRenderTarget(z);r.toneMapping=T.NoToneMapping;yield*vorab(r,es,cam,[...es.children,new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,depthTest:false})),new T.Mesh(pm._lodPlanes[0],pm._blurMaterial)]);r.toneMapping=t;yield;
    pm._sceneToCubeUV(es,.1,100,z);yield*abgearbeitet(r);pm._blur(z,0,0,.03);yield*abgearbeitet(r);
    const alt=r.autoClear;for(let i=1;i<pm._lodPlanes.length;i++){r.autoClear=false;pm._blur(z,i-1,i,Math.sqrt(pm._sigmas[i]**2-pm._sigmas[i-1]**2),ACHSEN[(i-1)%10]);r.autoClear=alt;yield*abgearbeitet(r)}
    pm._cleanup(z);r.setRenderTarget(null);r.__env=z.texture;pm.dispose();return r.__env}
  r.__env=pm.fromScene(es,.03).texture;pm.dispose();return r.__env}catch(e){return null}}
function frame(cam,mode,asp,rig){const hy=rig&&rig.headY?rig.headY:4.3,d=hy-4.3;
  // Runde Figur: Ausschnitt richtet sich nach Frisur und Kinn, damit nichts abgeschnitten wird und der Kopf groß bleibt
  if(rig&&rig.rund){let y=2.62,h=2.98,z=15;if(mode==='bust'||mode==='head'){const m=rig.mass(),u=m.unten-(mode==='bust'?.34:.02);h=Math.max((m.oben-u)/2+.06,m.breit*(mode==='bust'?.93:.88)/Math.min(1,asp));y=mode==='bust'?u+h:(m.oben+u)/2}
    else if(mode==='jubel'){y=2.86;h=3.52}else if(mode==='nah'){y=2.0;h=Math.max(2.25,1.62/asp)}else if(mode==='einlauf'){h=Math.max(h,1.6/asp)}else{const o=rig._t!=null?rig.mass().oben+.12:0;if(o>5.6){h=(o+.36)/2;y=h-.36}h=Math.max(h,2.02/asp)}
    cam.fov=2*Math.atan(h/z)*180/Math.PI;cam.position.set(0,y+.25,z);cam.lookAt(0,y,0);cam.aspect=asp;cam.updateProjectionMatrix();return}
  if(mode==='bust'){cam.fov=rig&&rig.human?12.5:22;cam.position.set(0,4.2+d,7.4);cam.lookAt(0,rig&&rig.human?4.06+d:3.98+d,0)}
  else if(mode==='head'){cam.fov=rig&&rig.human?12:18;cam.position.set(0,4.35+d,5.2);cam.lookAt(0,4.28+d,0)}
  else if(rig&&rig.human){cam.fov=26;cam.position.set(0,3.1,13.6);cam.lookAt(0,2.8,0)}
  else{cam.fov=26;cam.position.set(0,2.9,12.5);cam.lookAt(0,2.55,0)}
  cam.aspect=asp;cam.updateProjectionMatrix()}
function mkRenderer(canvas,w,h,keep){const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:!!keep});r.setPixelRatio(Math.min(2,devicePixelRatio||1));r.setSize(w,h,false);
  if('outputColorSpace'in r)r.outputColorSpace=T.SRGBColorSpace;else r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.95;return r}

/* ---------- Momentaufnahmen ---------- */
let snapR=null,snapS=null,snapC=null;const pendImg=new Map(),pendId=new Map();let pendN=0;const BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';const cache=new Map();
// Fertige Momentaufnahmen überleben den Neustart (IndexedDB, je Version): Startseite ohne WebGL-Aufbau, Figur-Geometrie und Shader-Übersetzung
// Die Kennung (tools/stamp.py) ändert sich nur, wenn sich Dateien der Figuren ändern. Früher galt jedes Update der App als neue Fassung, dann wurden alle Bilder neu gerechnet
const VER=(document.querySelector('meta[name=figur]')||document.querySelector('meta[name=build]'))?.content||'',disk=new Map();let idb=null,diskOk=false;const wart=[];
(function(){if(window.A3D_HELFER){diskOk=true;return}const done=()=>{if(diskOk)return;diskOk=true;swapPend();wart.splice(0).forEach(f=>f())};setTimeout(done,1500);
  try{const rq=indexedDB.open('180-a3d',1);rq.onupgradeneeded=()=>rq.result.createObjectStore('s');rq.onerror=done;
    rq.onsuccess=()=>{try{idb=rq.result;const tx=idb.transaction('s','readwrite'),c=tx.objectStore('s').openCursor();
      c.onsuccess=()=>{const k=c.result;if(!k)return;if(k.value&&k.value.v===VER)disk.set(k.key,k.value.u);else k.delete();k.continue()};tx.oncomplete=tx.onerror=tx.onabort=done}catch(e){done()}}}catch(e){done()}})();
function diskPut(key,url){if(!idb)return;try{disk.set(key,url);const st=idb.transaction('s','readwrite').objectStore('s');st.put({v:VER,u:url},key);if(disk.size>120){const k=disk.keys().next().value;disk.delete(k);st.delete(k)}}catch(e){}}
let zeit=0,zeitT=0,nachT=0;
const satt=()=>{if(!zeitT)zeitT=setTimeout(()=>{zeitT=0;zeit=0},0);return zeit>25};
function nachher(){if(!nachT)nachT=setTimeout(()=>requestAnimationFrame(()=>{nachT=0;swapPend()}),20)}
const schluessel=(av,eq,mode,pose)=>(window.FIGUR==='rund'?'rund ':'')+JSON.stringify([av?.ju||av?.ts?Trikot.ohne(av,['ts','ju']):av,eq,mode,pose]);
const merken=(key,url,fest)=>{cache.set(key,url);if(fest)diskPut(key,url);if(cache.size>300)cache.delete(cache.keys().next().value)};
// Eine Figur auf die gemeinsame Leinwand zeichnen. null: Teile fehlen noch
// gr: Kantenlänge, oder das Maß eines Standbilds {w,h,r,nah,buehne,eng}: genau das erste Bild, das mount danach bewegt zeigt
function malen(av,eq,mode='bust',pose='idle',gr=0){
  if(!snapR){const c=document.createElement('canvas');snapR=mkRenderer(c,256,256,true);snapR.setPixelRatio(1);snapS=scene();snapS.environment=envFor(snapR);snapC=new T.PerspectiveCamera(24,1,.1,100)}
  if(gr.w)return standbild(av,eq,mode,pose,gr);
  const W=gr||(mode==='full'?220:256),H=gr||(mode==='full'?320:256);snapR.setSize(W,H,false);
  const rig=build(av,eq);if(rig.pending){dispose(rig.root);return null}reset(rig);POSE[pose]?.(rig,rig.rund&&window.A3D_H.JUBEL[pose]?.bild||1.2);rig.sync&&rig.sync();if(rig.open)rig.open(pose&&pose.startsWith('cel_')?.7:0);if(mode!=='full')rig.shadow.visible=false;
  snapS.add(rig.root);frame(snapC,mode,W/H,rig);snapR.render(snapS,snapC);snapS.remove(rig.root);dispose(rig.root);malen.fest=!!(rig.human||rig.rund);return snapR.domElement}
function standbild(av,eq,mode,pose,g){const k=ohneKarte(snapR)?1:g.r,rig=build(av,eq);if(rig.pending){dispose(rig.root);return null}snapR.setSize(Math.floor(g.w*k),Math.floor(g.h*k),false);snapS.add(rig.root);
  const bu=g.buehne&&A3D_H.buehne?A3D_H.buehne(snapS,g.buehne):null;bu?.takt(0);haltung(rig,pose,0,g.ruhig&&bu);
  if(bu)A3D_H.kamera(snapC,pose,0,g.w,g.h,{eng:g.eng,ruhig:g.ruhig,k:1});else if(g.nah)nahKamera(snapC,g.nah,g.w/g.h);else frame(snapC,mode,g.w/g.h,rig);
  snapR.render(snapS,snapC);bu?.ende();snapC.clearViewOffset();snapS.remove(rig.root);dispose(rig.root);malen.fest=true;return snapR.domElement}
// Eine Haltung zur Zeit t, ruhig heißt Stillstand auf der Bühne
function haltung(rig,anim,t,ruhig){reset(rig);if(ruhig)A3D_H.werk.ruheStand(rig);else(POSE[anim]||POSE.idle)(rig,t);life(rig,t,anim);rig.sync&&rig.sync()}
const nahKamera=(cam,n,asp)=>{const h=Math.max(n.h,n.b/asp);cam.fov=2*Math.atan(h/15)*180/Math.PI;cam.position.set(0,n.y+.35,15);cam.lookAt(0,n.y,0);cam.aspect=asp;cam.updateProjectionMatrix()};
function snap(av,eq,mode='bust',pose='idle'){
  const key=schluessel(av,eq,mode,pose);if(cache.has(key))return cache.get(key);
  if(!diskOk)return BLANK;const du=disk.get(key);if(du){cache.set(key,du);return du}
  if(helfer(key)){auftrag(key,av,eq,mode,pose);return BLANK}
  // Viele neue Bilder auf einmal (Shop) würden die App für Sekunden anhalten: nach kurzer Zeit kommt der Rest einzeln nach
  if(satt()){nachher();return BLANK}
  const t0=performance.now();
  try{const c=malen(av,eq,mode,pose);if(!c)return BLANK;const url=c.toDataURL('image/png');merken(key,url,malen.fest);zeit+=performance.now()-t0;return url;
  }catch(e){console.warn('3D',e);return null}
}
/* Zeichenhelfer (js/figur-werk.js): Das erste Bild kostet ohne schnelle Grafikkarte mehrere Sekunden. Läuft es nebenher, bleibt die App bedienbar.
   Ein Auftrag nach dem anderen, sichtbare Bilder zuerst. Fällt der Helfer aus, zeichnet die App wie früher selbst */
const WERK=window.A3D_HELFER?null:document.currentScript?.src.replace(/avatar3d\.js/,'figur-werk.js'),auftr=new Map(),selbst=new Set();let hf,dran=null,dranT=0;
function helfer(key){if(hf===undefined){hf=null;if(WERK&&window.FIGUR==='rund'&&window.Worker&&window.OffscreenCanvas&&window.Trikot)try{
    hf=new Worker(WERK);hf.onerror=()=>ohneHelfer('lädt nicht');hf.onmessage=e=>{const m=e.data;if(m.nein)return ohneHelfer(m.nein);if(m.bereit)return weiter();
      const a=dran;if(!a||m.key!==a.key)return;dran=null;clearTimeout(dranT);if(a.fertig){if(m.url)cache.set(m.key,m.url);a.fertig(m.url||null)}else if(m.url){merken(m.key,m.url,true);einsetzen(m.key,m.url)}else{console.warn('Figur',m.fehler);selbst.add(m.key);nachher()}weiter()};
    dranT=setTimeout(()=>ohneHelfer('antwortet nicht'),30000);hf.warte=true}catch{hf=null}}
  return!!hf&&!selbst.has(key)}
function ohneHelfer(g){if(!hf)return;console.warn('Zeichenhelfer aus:',g);try{hf.terminate()}catch{}hf=null;for(const a of[dran,...auftr.values()])a?.fertig?.(null);dran=null;clearTimeout(dranT);auftr.clear();nachher()}
function auftrag(key,av,eq,mode,pose){const a=auftr.get(key);if(a){a.t=performance.now();return}if(dran?.key===key)return;auftr.set(key,{key,av:{...av},eq:{...eq},mode,pose,t:performance.now()});if(!hf.warte&&!dran)weiter()}
const bilder=()=>[...document.querySelectorAll('img[data-a3p]')];
function weiter(){if(!hf)return;if(hf.warte){hf.warte=false;clearTimeout(dranT)}if(dran||!auftr.size)return;
  // Was man sieht zuerst, dann der Rest der Seite. Aufträge ohne Bild auf der Seite verfallen nach kurzer Zeit
  let w=[...auftr.values()].find(a=>a.gr?.w)||null,rest=null;if(!w)for(const im of bilder()){const a=auftr.get(pendImg.get(+im.dataset.a3p)?.key);if(!a)continue;const y=im.getBoundingClientRect();if(y.width&&y.top>-200&&y.top<innerHeight+100){w=a;break}rest=rest||a}
  w=w||rest;if(!w){const j=performance.now();for(const a of auftr.values()){if(a.fertig||j-a.t<1500){w=a;break}auftr.delete(a.key)}}if(!w)return;
  auftr.delete(w.key);dran=w;dranT=setTimeout(()=>ohneHelfer('hängt'),60000);
  let av=w.av||{};if(window.avNorm)av=avNorm(av);av=Trikot.ohne(av,['ts','ju']);
  try{hf.postMessage({key:w.key,av,eq:w.eq,mode:w.mode,pose:w.pose,gr:w.gr,d:Object.values(w.eq||{}).map(itemOf).filter(Boolean)})}catch{dran=null;clearTimeout(dranT);if(w.fertig)w.fertig(null);else{selbst.add(w.key);nachher()}weiter()}}
// Große Figur: Kopf für den Spielbericht (js/bericht.js), mit mode und pose auch ganze Figuren in einer Haltung. Nur über den Helfer, nie in der App selbst, damit nichts stockt. null: geht hier nicht
function gross(av,eq,gr=640,mode='bust',pose='idle'){return new Promise(ja=>{const key=schluessel(av,eq,mode,pose)+' '+(gr.w?JSON.stringify(gr):gr);if(cache.has(key))return ja(cache.get(key));if(!helfer(key))return ja(null);
  const a=auftr.get(key)||(dran?.key===key?dran:null);if(a){const f=a.fertig;a.fertig=u=>{f(u);ja(u)};return}
  auftr.set(key,{key,av:{...av},eq:{...eq},mode,pose,gr,fertig:ja,t:performance.now()});if(!hf.warte&&!dran)weiter()})}
// Standbild für eine Leinwand, bis die bewegte Figur steht. Ohne Bühne reicht ein schmales Bild, es liegt auf jeder breiteren Fläche genau gleich.
// Der Schlüssel zählt nur, was man sieht, damit das Bild schon auf der Seite davor entstehen kann
function vorbild(av,eq,mode,pose,g){if(!g.buehne&&!g.nah&&g.w>g.h*.75){const b=Math.round(g.h*.75);g.w=b+(g.w-b)%2}   // gleich gerade oder ungerade, sonst läge es einen halben Punkt daneben
  const e={};for(const k of['shirt','pants','shoes','head','acc','flight'])if(eq?.[k])e[k]=eq[k];
  av=Trikot.ohne(window.avNorm?avNorm(av||{}):av,['ts','ju']);return gross(Object.fromEntries(Object.entries(av).filter(x=>x[1]!=null).sort((a,b)=>a[0]<b[0]?-1:1)),e,g,mode,pose)}
// Derselbe Bildtext darf mehrfach und auch später auf die Seite kommen: Jedes Bild hat eine feste Kennung, und neue Platzhalter werden bemerkt
let wache=null;function wachen(){if(wache||window.A3D_HELFER||!document.body)return;wache=new MutationObserver(l=>{if(!nachT&&l.some(m=>m.addedNodes.length)&&document.querySelector('img[data-a3p]'))nachher()});wache.observe(document.body,{childList:true,subtree:true})}
function einsetzen(key,url){for(const im of bilder()){const id=+im.dataset.a3p;if(pendImg.get(id)?.key===key){im.src=url;im.removeAttribute('data-a3p')}}}
// Nur Geometrie freigeben: Materialien bleiben, sonst verwirft three.js die kompilierten Shader (teures Neukompilieren je Figur)
function dispose(o){o.traverse(n=>{if(n.geometry&&!n.isSkinnedMesh)n.geometry.dispose();if(n.isInstancedMesh)n.dispose();if(n.isSkinnedMesh)n.skeleton?.dispose();
  // Gesichtsbild der runden Figur gehört nur dieser einen Figur, alle anderen Bilder sind geteilt
  for(const m of[].concat(n.material||[]))if(m.map?._eigen)m.map.dispose()})}

/* ---------- Live ---------- */
const live=new Set(),pool=[];let uebergabe=null;
// Abgebrochen, während Umgebung oder Shader noch nicht fertig waren: diese Leinwand nicht wiederverwenden, sonst fehlen später Teile
const wieder=r=>r.__env&&!r.__offen&&pool.length<2&&!r.getContext().isContextLost();
// Freie Live-Renderer wiederverwenden: Kontext, Shader und Umgebung bleiben erhalten (Jubel, Editor, Vorschau starten ohne Neukompilieren)
function liveR(canvas,w,h,bu){
  if(bu)uebergabe?.();
  if(canvas.isConnected)for(let r;(r=pool.find(q=>!!q.__bu===!!bu)||pool.at(-1));){
    pool.splice(pool.indexOf(r),1);
    if(r.getContext().isContextLost()){try{r.dispose()}catch{}continue}
    const el=r.domElement;for(const a of[...el.attributes])el.removeAttribute(a.name);for(const a of canvas.attributes)el.setAttribute(a.name,a.value);
    canvas.replaceWith(el);r.setSize(w,h,false);return r}
  return mkRenderer(canvas,w,h)}
// Rechnet der PC ohne Grafikkarte, kostet jedes 3D-Bild ein Vielfaches: gröber zeichnen, dafür bleibt die App flüssig
function ohneKarte(r){if(r.__ohne==null){let n='';try{const g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');n=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):''}catch{}r.__ohne=/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n)}return r.__ohne}
function mount(canvas,o){
  let w=canvas.clientWidth||300,h=canvas.clientHeight||400;
  /* sanft: Die Seite ist sofort da und bleibt bedienbar. Die Figur entsteht in kleinen Stücken, so lange steht ein Standbild vom Zeichenhelfer dort.
     Es zeigt genau das erste Bild der bewegten Figur, der Wechsel ist also nicht zu sehen. Ohne sanft läuft derselbe Aufbau am Stück, wie bisher */
  const sanft=!!(o.sanft&&!o.szene&&window.A3D_H?.bauen);let r,s,cam,lahm=false,sz=null,bu=null,grob=false,bild=null,bau=null;
  const st={rig:null,anim:o.anim||'idle',rot:o.rot||0,drag:null,t0:performance.now(),on:true,o,tempo:o.tempo||1,ab:o.ab||0,schwung:0};
  const flaeche=()=>{r=liveR(canvas,w,h,o.buehne);s=scene();lahm=ohneKarte(r);if(lahm)r.setPixelRatio(1);canvas=r.domElement};
  const einrichten=rig=>{cam=new T.PerspectiveCamera(26,w/h,.1,100);st.rig=rig;s.add(rig.root);frame(cam,o.mode||'full',w/h,rig);
    // Szene mit Zahl (js/zahlen.js): füllt den Bildschirm, daher etwas gröber gerechnet. Die Uhr läuft erst nach dem ersten fertigen Bild
    // o.buehne: Farbe der Bühne. Boden, Lichter und Kamerafahrt kommen aus js/jubel.js, o.eng nutzt die ganze Fläche (Vorschau)
    sz=o.szene&&rig.rund&&window.ZAHLEN?ZAHLEN.start(rig,s,cam,o.szene):null;bu=o.buehne&&rig.rund&&A3D_H.buehne?A3D_H.buehne(s,o.buehne):null;grob=!!(sz||bu&&!o.eng);if(grob)r.setPixelRatio(lahm?1:Math.min(1.5,devicePixelRatio||1))};
  const zeit_=()=>st.ab+(st.los?(performance.now()-st.t0)/1000*st.tempo:0);
  const stelle=(W,H,t)=>{if(bu)A3D_H.kamera(cam,st.anim,t,W,H,{eng:o.eng,ruhig:o.ruhig,k:st.drag||st.gedreht?.4:1});else if(st.nah&&st.rig.rund)blick(cam,W/H);else frame(cam,o.mode||'full',W/H,st.rig)};
  // Weiche Fahrt auf einen Ausschnitt: y Mitte, h halbe Höhe, b halbe Mindestbreite
  const blick=(cam,asp)=>{const n=st.nah,j=st.jetzt||(st.jetzt={...n}),k=o.ruhig?1:.16;for(const q of['y','h','b'])j[q]+=(n[q]-j[q])*k;const h=Math.max(j.h,j.b/asp);cam.fov=2*Math.atan(h/15)*180/Math.PI;cam.position.set(0,j.y+.35,15);cam.lookAt(0,j.y,0);cam.aspect=asp;cam.updateProjectionMatrix()};
  const loop=(now)=>{if(!st.on)return;if(!canvas.isConnected){stop();return}
    // Akku schonen: max. 30 Bilder/s, Pause wenn unsichtbar
    if(now-(st.last||0)<(lahm?62:32)||document.hidden){requestAnimationFrame(loop);return}
    const bb=canvas.getBoundingClientRect();if(bb.bottom<0||bb.top>innerHeight||!bb.width){st.last=now+200;requestAnimationFrame(loop);return}
    st.last=now;
    const t=zeit_();
    if(sz){const W=canvas.clientWidth,H=canvas.clientHeight,z=st.los?t:0;if(z>sz.T){o.szene.ende_?.();stop();return}if(W&&H&&(W!==st.w||H!==st.h)){st.w=W;st.h=H;r.setSize(W,H,false)}
      reset(st.rig);sz.vor(z);life(st.rig,z,'');st.rig.sync();sz.nach(z);sz.bild(st.w||w,st.h||h,z);r.render(s,cam);if(!st.los){st.los=1;st.t0=performance.now()}if(!o.szene.ruhig)requestAnimationFrame(loop);return}
    if(bu)bu.takt(t);if(!st.drag&&Math.abs(st.schwung)>.0005){st.rot+=st.schwung;st.schwung*=.90}
    reset(st.rig);if(o.ruhig&&bu)A3D_H.werk.ruheStand(st.rig);else(POSE[st.anim]||POSE.idle)(st.rig,t);life(st.rig,t,st.anim);st.rig.sync&&st.rig.sync();st.rig.root.rotation.y+=st.rot;
    const W=canvas.clientWidth,H=canvas.clientHeight;if(W&&H&&(W!==st.w||H!==st.h)){st.w=W;st.h=H;r.setSize(W,H,false);if(!bu&&!st.nah)frame(cam,o.mode||'full',W/H,st.rig)}
    if(bu||st.nah)stelle(st.w||w,st.h||h,t);o.vorBild?.(st);r.render(s,cam);if(!st.los){st.los=1;st.t0=performance.now();if(sanft)zeigen();o.lebt?.()}requestAnimationFrame(loop)};
  const ev=[];
  const stop=()=>{if(st.zu)return;st.zu=true;st.on=false;window.removeEventListener('a3d-ready',onReady);for(const[k,f]of ev)canvas.removeEventListener(k,f);bild?.remove();live.delete(st);try{bau?.return()}catch{}if(!r)return;if(grob&&st.los)r.__bu=true;bu?.ende();cam?.clearViewOffset();if(sanft&&!st.los)r.setViewport(0,0,w,h);if(sz)sz.ende();if(grob||lahm){r.setPixelRatio(Math.min(2,devicePixelRatio||1))}if(st.rig){s.remove(st.rig.root);dispose(st.rig.root)}
    if(!canvas.isConnected&&wieder(r)){r.setSize(1,1,false);pool.push(r)}else{r.dispose();try{r.forceContextLoss()}catch{}}};
  // Was liegt unter dem Finger? Teil der Figur, beim Rumpf dazu die Richtung vom Bauch aus (x links, y hoch, z vorn)
  st.treffer=(cx,cy)=>{if(!st.rig)return null;const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((cx-b.left)/b.width*2-1,1-(cy-b.top)/b.height*2),cam);const l=[];st.rig.root.traverse(m=>{if(!m.isMesh||!m.visible||m.material.transparent)return;m.geometry.boundingSphere=null;l.push(m)});
    const h=ray.intersectObjects(l,false)[0];if(!h)return null;const teil=st.rig.teilVon?.(h.object)||null;let d=null;if(teil==='rumpf'){d=st.rig.teile.rumpf.worldToLocal(h.point.clone())}return{teil,d}};
  const drehbar=()=>{if(o.orbit){canvas.style.touchAction='pan-y';let x0=0,zug=0,letzt=0;ev.push(['pointerdown',e=>{st.drag=[e.clientX,st.rot];x0=letzt=e.clientX;zug=0;st.schwung=0;canvas.setPointerCapture(e.pointerId)}],
    ['pointermove',e=>{if(st.drag){st.rot=st.drag[1]+(e.clientX-st.drag[0])/80;st.schwung=(e.clientX-letzt)/80*.7;letzt=e.clientX;zug=Math.max(zug,Math.abs(e.clientX-x0));if(zug>8)st.gedreht=true}}],
    ['pointerup',e=>{if(!st.drag)return;st.drag=null;if(zug<9&&o.tipp){st.schwung=0;o.tipp(st.treffer(e.clientX,e.clientY),e)}}],['pointercancel',()=>st.drag=null]);for(const[k,f]of ev)canvas.addEventListener(k,f)}};
  const tausch=rig=>{const old=st.rig.root;s.remove(old);st.rig=rig;s.add(rig.root);return old},rahmen=()=>{if(!st.nah&&!bu)frame(cam,o.mode||'full',(st.w||w)/(st.h||h),st.rig)};
  const kernVon=()=>JSON.stringify([Trikot.ohne(o.av),o.eq]);
  st.update=(av,eq)=>{o.av=av;o.eq=eq;if(sanft&&(!st.los||st.baut)){st.neu=true;return}
    // Nur das Trikot ist anders: neu einfärben statt neu bauen
    const T2=window.Trikot?.dabei(av),kern=kernVon();if(T2&&st.kern===kern&&st.rig.umziehen?.(T2,T2.h?'#'+T2.h:itemOf(eq.pants)?.c1||av.pc||'#2f3a4c'))return;st.kern=kern;
    if(sanft){st.neu=true;nachbau();return}
    const old=tausch(build(av,eq));r.compile(s,cam);dispose(old);rahmen()};
  const onReady=()=>{if(!st.on){window.removeEventListener('a3d-ready',onReady);return}if(st.rig?.pending)st.update(o.av,o.eq)};window.addEventListener('a3d-ready',onReady);
  st.play=(a,ab=0)=>{st.anim=a;st.ab=ab;st.t0=performance.now()};st.hopsen=()=>{if(sz){const z=zeit_()-sz.TS;if(z>0&&st.rig.hopser==null)st.rig.hopser=sz.JV+z*sz.JF;return}const j=A3D_H?.JUBEL?.[st.anim],t=zeit_();if(j&&(st.rig.hopser==null||t-st.rig.hopser>.30))st.rig.hopser=t%j.T};st.uhr=zeit_;st.stop=stop;
  live.add(st);const start=()=>{drehbar();requestAnimationFrame(loop)};
  if(!sanft){flaeche();s.environment=envFor(r);einrichten(build(o.av,o.eq));start();return st}
  /* ---------- Sanfter Aufbau ---------- */
  const gilt=()=>{if(st.zu)return false;if(!canvas.isConnected){stop();return false}return true},hin=e=>console.warn('Figur',e),netze=x=>{const l=[];x.traverse(n=>{if(n.isMesh)l.push(n)});return l};
  // Shader übersetzen und Bilder hochladen, bevor die Figur zum ersten Mal gezeichnet wird
  const vorbereiten=function*(rig){const l=netze(rig.root);yield*vorab(r,s,cam,l,st.rig.root);for(const t of new Set(l.map(n=>n.material.map).filter(Boolean))){r.initTexture(t);yield}};
  const vorn=async()=>{w=canvas.clientWidth||w;h=canvas.clientHeight||h;if(o.rot)return;const t0=performance.now(),u=await vorbild(o.av,o.eq,o.mode||'full',st.anim,{w,h,r:Math.min(2,devicePixelRatio||1),...(st.nah?{nah:{...st.nah}}:{}),...(o.buehne?{buehne:o.buehne,eng:!!o.eng,ruhig:!!o.ruhig}:{})});
    if(!u||st.zu||st.los||st.neu)return;const i=new Image();i.alt='';i.draggable=false;i.decoding='sync';i.src=u;const spaet=performance.now()-t0>60;if(spaet)await i.decode();if(st.zu||st.los||st.neu||!canvas.isConnected)return;
    bild=i;legen();canvas.after(i);window.addEventListener('resize',legen);
    if(spaet)i.animate?.([{opacity:0},{opacity:1}],180)};
  // Auch nach dem Drehen des Geräts liegt das Standbild genau auf der Leinwand
  const legen=()=>{if(!bild||st.zu)return window.removeEventListener('resize',legen);bild.style.cssText=`position:absolute;left:${canvas.offsetLeft}px;top:${canvas.offsetTop}px;width:${canvas.offsetWidth}px;height:${canvas.offsetHeight}px;max-width:none;object-fit:contain;z-index:1;pointer-events:none`};
  const zeigen=()=>{canvas.style.visibility='';canvas.dataset.lebt='1';if(!bild)canvas.animate?.([{opacity:0},{opacity:1}],180);bild?.remove();bild=null;if(st.neu)nachbau()};
  // Andere Frisur, anderes Hemd: die alte Figur bewegt sich weiter, bis die neue fertig ist. Bei vielen Änderungen zählt immer die letzte
  const nachbau=()=>{if(st.baut)return;st.baut=true;gang(bau=function*(){while(st.neu){st.neu=false;st.kern=kernVon();const rig=yield*bauen(o.av,o.eq);yield*vorbereiten(rig);dispose(tausch(rig));rahmen()}}(),gilt).catch(hin).finally(()=>{st.baut=false;if(st.neu&&!st.zu)nachbau()})};
  const da=Promise.resolve().then(vorn).catch(hin);   // erst danach, denn der Aufrufer stellt den Ausschnitt (nah) noch ein
  gang(bau=function*(){yield pause();let rig;do{st.neu=false;rig=yield*bauen(o.av,o.eq)}while(st.neu);
    // Zwei Zeichner gleichzeitig bremsen sich aus, also erst das Standbild, dann die Leinwand
    yield Promise.race([da,pause(2500)]);canvas.style.visibility='hidden';flaeche();yield;s.environment=yield*umgebung(r,true);yield;einrichten(rig);haltung(rig,st.anim,0,o.ruhig&&bu);stelle(w,h,0);yield;yield*vorbereiten(rig);
    // Unsichtbar und winzig in Portionen zeichnen: so kommt die Form Stück für Stück auf die Grafik
    r.setViewport(0,0,8,8);const l=netze(rig.root).filter(n=>n.visible);for(let i=0;i<l.length;i+=8){l.forEach((n,k)=>n.visible=k>=i&&k<i+8);r.render(s,cam);l.forEach(n=>n.visible=true);yield*abgearbeitet(r)}
    r.setViewport(0,0,w,h);start()}(),gilt).catch(hin);
  return st;
}
/* Zwei Leinwände für den Einlauf bereitlegen, solange noch die Spieleinstellungen offen sind: Umgebung und Shader der beiden Figuren, unsichtbar und in Stücken */
async function paarWaermen(l,gilt){
  for(const o of l){if(waermt||document.hidden||!window.A3D_H?.bauen||pool.length>=2||!gilt())return;waermt=true;
    const s=scene();let r=null,rig=null;
    try{await gang(function*(){r=mkRenderer(document.createElement('canvas'),32,40);r.setPixelRatio(1);yield;s.environment=yield*umgebung(r,true);yield;
      rig=yield*bauen(o.av,o.eq);s.add(rig.root);const cam=new T.PerspectiveCamera(26,.8,.1,100),L=[];frame(cam,'einlauf',.8,rig);rig.root.traverse(n=>{if(n.isMesh)L.push(n)});yield;yield*vorab(r,s,cam,L,rig.root);
      for(let i=0;i<L.length;i+=8){L.forEach((n,k)=>n.visible=k>=i&&k<i+8);r.render(s,cam);yield*abgearbeitet(r)}}(),gilt)}catch(e){console.warn('Vorbereiten',e)}
    if(rig){s.remove(rig.root);dispose(rig.root)}waermt=false;weglegen(r)}}
/* Der erste Jubel übersetzt alle Shader der Bühne, das hielt ihn sonst eine gute Sekunde auf. Hier passiert das vorher, unsichtbar und in kleinen Schritten,
   damit das Spiel und die Kamera weiterlaufen. Übrig bleibt nur ein warmer Renderer im Vorrat. Einmal reicht, solange er lebt */
let waermt=false;const weglegen=r=>{if(!r)return;r.setPixelRatio(Math.min(2,devicePixelRatio||1));if(wieder(r)){r.setSize(1,1,false);pool.push(r)}else{r.dispose();try{r.forceContextLoss()}catch{}}};
async function vorwaermen(o){
  if(waermt||document.hidden||!window.ZAHLEN||!A3D_H.buehne||pool.some(r=>r.__bu&&!r.getContext().isContextLost())||[...live].some(s=>s.o.buehne))return;waermt=true;
  const box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:32px;height:40px;opacity:0;pointer-events:none;z-index:-1';box.setAttribute('aria-hidden','true');
  let r=null,rig=null,sz=null,bu=null,zu=false,nah=-1e4;const s=scene(),gilt=()=>!zu&&!document.getElementById('cheer')&&!r?.getContext().isContextLost();
  // Die Wiederholung der Kamera hat Vorrang: Ihre Uhr läuft mit den gezeigten Bildern. Gleich danach kommt meist der Jubel, auch der hat Vorrang
  const weg=()=>{if(zu)return;zu=true;uebergabe=null;bu?.ende();sz?.ende();if(rig){s.remove(rig.root);dispose(rig.root)}box.remove();waermt=false;weglegen(r)};
  const g=function*(){const c=document.createElement('canvas');box.append(c);document.body.append(box);yield pause(70);r=liveR(c,32,40,true);r.setPixelRatio(1);
    uebergabe=()=>{try{g.return()}catch{}weg()};   // Kommt der Jubel mittendrin, nimmt er die angefangene Leinwand gleich mit
    yield pause();s.environment=yield*umgebung(r,true);yield;
    rig=yield*bauen(o.av,o.eq);s.add(rig.root);const cam=new T.PerspectiveCamera(26,.8,.1,100);frame(cam,'jubel',.8,rig);yield;if(!rig.rund)return;
    // Ziffern formen, auch für später. Für die Shader reicht eine, die anderen haben dieselben Stoffe
    for(const n of'0123456789'){ZAHLEN.vorab(n);yield}
    sz=ZAHLEN.start(rig,s,cam,{art:'sz_fin',zahl:1,jubel:o.anim,TJ:2.05,probe:true});yield;bu=A3D_H.buehne(s,o.buehne);yield;
    const M=new Map();s.traverse(m=>{if(!m.isMesh)return;m.visible=false;m.frustumCulled=false;for(const x of[].concat(m.material))if(!M.has(x))M.set(x,m)});const L=[...new Set(M.values())];
    yield*vorab(r,s,cam,L,s.children.filter(k=>{let l=false;k.traverse(n=>{l=l||n.isLight});return!l}));
    for(const t of new Set(L.flatMap(n=>[].concat(n.material).map(m=>m.map)).filter(Boolean))){r.initTexture(t);yield}
    while(L.length){const t=L.splice(0,2);for(const m of t)for(let e=m;e&&e!==s;e=e.parent)e.visible=true;r.render(s,cam);for(const m of t)m.visible=false;yield*abgearbeitet(r)}
    r.__bu=true}();
  try{await gang(g,gilt,()=>{const j=performance.now();if(document.getElementById('nah'))nah=j;return j-nah>1500})}catch(e){console.warn('Vorbereiten',e)}
  weg()}
// Standbild im Voraus, zum Beispiel während jemand das Formular vor der Figurenseite ausfüllt
function vorrat(av,eq){if(!window.A3D_H?.rund)return;const d=document.createElement('div');d.className='wrap col';d.style.cssText='position:absolute;visibility:hidden;left:0;right:0;top:0;max-width:620px';d.innerHTML='<section class="card"><div class="editor"><div class="stage3d"><canvas></canvas></div></div></section>';(document.getElementById('app')||document.body).append(d);const c=d.querySelector('canvas'),h=c.clientHeight,w=c.clientWidth;d.remove();if(h)vorbild(av,eq,'full','idle',{w,h,r:Math.min(2,devicePixelRatio||1)})}
window.A3D={ok:true,vorwaermen,paarWaermen,malen,gross,vorrat,wenn:f=>diskOk?f():wart.push(f),snap,mount,build,POSE,img:(av,eq,mode='bust',cls='',pose='idle')=>{const u=snap(av,eq,mode,pose);if(!u)return null;let pa='';if(u===BLANK){const key=schluessel(av,eq,mode,pose);let id=pendId.get(key);if(!id){pendId.set(key,id=++pendN);pendImg.set(id,Object.assign([{...av},{...eq},mode,pose],{key}))}wachen();pa=` data-a3p="${id}"`}return`<img class="av3 ${cls}" src="${u}"${pa} alt="" draggable="false">`}};
// Platzhalter-Bilder tauschen sich selbst aus, sobald Figur und Texturen geladen sind
function swapPend(){
  const l=bilder().map(im=>{const y=im.getBoundingClientRect().top;return[im,y>-200&&y<innerHeight+100?0:1]}).sort((a,b)=>a[1]-b[1]);   // was man sieht zuerst
  for(const[im]of l){const id=+im.dataset.a3p,a=pendImg.get(id);if(!a){im.removeAttribute('data-a3p');continue}
    const u=cache.get(a.key)||snap(...a);if(u&&u!==BLANK){im.src=u;im.removeAttribute('data-a3p')}if(nachT)break}}
window.addEventListener('a3d-ready',swapPend);
})();
