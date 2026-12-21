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
  const key=it.id||JSON.stringify(it);if(texCache.has(key))return texCache.get(key);
  const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const{c1,c2,c3,pat}=it;x.fillStyle=c1;x.fillRect(0,0,W,H);x.fillStyle=c2;x.strokeStyle=c2;
  const rep=(f)=>{for(let k=0;k<2;k++){x.save();x.translate(k*W/2,0);f();x.restore()}};
  if(pat==='side'){rep(()=>{x.fillRect(100,0,26,H);x.fillStyle=c3;x.fillRect(96,0,4,H);x.fillRect(126,0,4,H);x.fillStyle=c2})}
  if(pat==='stripes')for(let i=0;i<W;i+=40)x.fillRect(i,0,16,H);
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
  const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.anisotropy=4;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;
  texCache.set(key,t);return t;
}
let shadowTex;function blob(){if(shadowTex)return shadowTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return shadowTex=new T.CanvasTexture(c)}

/* ---------- Figur bauen ---------- */
const mat=(c,o={})=>new T.MeshStandardMaterial({color:hex(c),roughness:o.r??.62,metalness:o.m??0,transparent:o.op!=null,opacity:o.op??1,map:o.map||null,side:o.side||T.FrontSide});
const M=(g,m,p,s)=>{const o=new T.Mesh(g,m);if(p)o.position.set(...p);if(s)o.scale.set(...s);return o};
const caps=(r,l)=>new T.CapsuleGeometry(r,l,6,14);
const sph=(r,w=24,h=18,...a)=>new T.SphereGeometry(r,w,h,...a);
function itemOf(id){return id&&typeof item==='function'?item(id):null}

function build(av,eq){
  av=av||{};eq=eq||{};
  const skin=col(av.skin,SK,SK[1]),hair=col(av.hc,HC,HC[0]),eye=av.ec||'#3a2a1e',dk=shade(skin,-.08);
  const build_=av.w??.5,hgt=av.h??.5;
  const sh=itemOf(eq.shirt)||{id:'_d',c1:'#20242c',c2:'#2c323c',c3:'#2fe08b',pat:'side'};
  const pants=itemOf(eq.pants)?.c1||av.pc||'#2f3a4c',shoes=itemOf(eq.shoes)||{c1:'#f2f2f2',c2:'#1b1e24'};
  const mSkin=mat(skin,{r:.55}),mHair=mat(hair,{r:.75}),mPants=mat(pants,{r:.8}),mShirt=mat('#ffffff',{map:shirtTex(sh),r:.7}),mTrim=mat(sh.c3||'#fff',{r:.6});
  const root=new T.Group(),rig={root};
  const W=.9+build_*.35,HS=.92+hgt*.16;
  // Hüfte
  const hips=new T.Group();hips.position.y=1.95*HS;root.add(hips);rig.hips=hips;
  hips.add(M(caps(.38*W,.22),mPants,[0,.02,0],[1.12,.85,.74]));
  for(const s of[-1,1]){
    const leg=new T.Group();leg.position.set(.27*W*s,-.05,0);hips.add(leg);
    leg.add(M(caps(.19*W,.62*HS),mPants,[0,-.45*HS,0]));
    const knee=new T.Group();knee.position.y=-.92*HS;leg.add(knee);
    knee.add(M(caps(.16*W,.6*HS),mPants,[0,-.42*HS,0]));
    const foot=new T.Group();foot.position.y=-.86*HS;knee.add(foot);
    const sm=mat(shoes.c1,{r:.45});foot.add(M(new T.BoxGeometry(.3,.18,.52,2,2,2),sm,[0,-.04,.1]));
    foot.add(M(new T.BoxGeometry(.32,.06,.56),mat(shoes.c2||'#1b1e24',{r:.8}),[0,-.13,.1]));
    rig[s<0?'legR':'legL']=leg;rig[s<0?'kneeR':'kneeL']=knee;
  }
  // Oberkörper
  const spine=new T.Group();spine.position.y=.18;hips.add(spine);rig.spine=spine;
  const prof=[[.001,-.12],[.42,-.12],[.44,0],[.47,.15],[.52,.55],[.6,.95],[.62,1.15],[.55,1.32],[.32,1.42],[.001,1.44]].map(([r,y])=>new T.Vector2(r*W,y*HS));
  const torso=M(new T.LatheGeometry(prof,40),mShirt,[0,0,0],[1,1,.72]);torso.rotation.y=Math.PI;spine.add(torso);
  {const _m=M(new T.TorusGeometry(.2,.045,8,24),mTrim,[0,1.42*HS,.02],[1,1,.8]);_m.rotation.x=Math.PI/2;spine.add(_m)};
  const neck=new T.Group();neck.position.y=1.42*HS;spine.add(neck);neck.add(M(caps(.13,.12),mSkin,[0,.1,0]));
  // Kopf
  const head=new T.Group();head.position.y=.62;neck.add(head);rig.head=head;
  const jaw=av.jaw??.5,HR=.58;
  head.add(M(sph(HR,32,24),mSkin,[0,0,0],[.96,1.02+jaw*.08,.98]));
  head.add(M(sph(.36,24,16),mSkin,[0,-.2,.12],[1.15-.2*jaw,.9,1]));
  for(const s of[-1,1])head.add(M(sph(.12,12,10),mat(dk),[.56*s,-.02,0],[.6,1,.8]));
  // Gesicht
  const es=.92+(av.eye??.5)*.25;
  for(const s of[-1,1]){
    head.add(M(sph(.105*es,16,12),mat('#fbfbfb',{r:.3}),[.2*s,.04,.5],[1,1.1,.6]));
    head.add(M(sph(.062*es,14,10),mat(eye,{r:.25}),[.2*s,.035,.56],[1,1.1,.5]));
    head.add(M(sph(.03*es,10,8),mat('#0d0b0a',{r:.2}),[.2*s,.035,.585],[1,1,.4]));
    head.add(M(sph(.016,8,6),mat('#ffffff',{r:.1}),[.2*s+.02,.06,.6]));
    const brow=M(new T.BoxGeometry(.19,.04,.05),mat(shade(hair,.05)),[.2*s,.2,.54]);brow.rotation.z=-.1*s;head.add(brow);
  }
  head.add(M(sph(.075,12,10),mat(dk),[0,-.08,.6],[.9,1.1,1]));
  const mouth=M(new T.TorusGeometry(.12,.025,8,20,Math.PI),mat('#7a2e2a',{r:.4}),[0,-.25,.52]);mouth.rotation.z=Math.PI;head.add(mouth);rig.mouth=mouth;
  // Haare
  const H=av.hair||'kurz',cap=(r=.62,th=1.25,s=[1,1,1],y=.04)=>M(sph(r,32,16,0,Math.PI*2,0,th),mHair,[0,y,-.03],s);
  if(['kurz','lang','dutt','zopf','seite'].includes(H))head.add(cap(.615,1.3,[1,1.04,1.04]));
  if(H==='buzz')head.add(cap(.6,1.2,[.99,1.02,1.01],.02));
  if(H==='seite')head.add(M(sph(.3,16,12),mHair,[.28,.42,.2],[1.3,.5,1]));
  if(H==='lang'){head.add(M(caps(.5,.5),mHair,[0,-.35,-.22],[1.05,1,.6]))}
  if(H==='dutt')head.add(M(sph(.22,16,12),mHair,[0,.55,-.28]));
  if(H==='zopf'){head.add(M(caps(.12,.5),mHair,[0,-.15,-.62]))}
  if(H==='locken'){head.add(cap(.6,1.3,[1,1.03,1.03]));for(let i=0;i<26;i++){const t=i/26*Math.PI*2,ph=.2+(i%3)*.32;head.add(M(sph(.17,10,8),mHair,[Math.cos(t)*Math.sin(ph+.5)*.6,Math.cos(ph)*.58+.05,Math.sin(t)*Math.sin(ph+.5)*.6-.04]))}}
  if(H==='afro'){head.add(M(sph(.8,24,18),mHair,[0,.26,-.26],[1.02,.9,.86]));head.add(cap(.62,1.1,[1,1.03,1.03]))}
  if(H==='iro'){{const sc=cap(.6,1.2,[.99,1.02,1.01]);sc.material=mat(hair,{op:.35,r:.9});head.add(sc)}for(let i=0;i<7;i++){const a=-.35+i*.3,m=M(new T.ConeGeometry(.09,.36,8),mHair,[0,Math.cos(a)*.64,-Math.sin(a)*.64]);m.rotation.x=-a;head.add(m)}}
  if(H==='spikes')for(let i=0;i<14;i++){const t=i/14*Math.PI*2,m=M(new T.ConeGeometry(.12,.38,8),mHair,[Math.cos(t)*.33,.5,Math.sin(t)*.33-.05]);m.rotation.set(Math.sin(t)*.6,0,-Math.cos(t)*.6);head.add(m)}
  if(H==='spikes')head.add(cap(.61,1.15,[1,1.02,1.02]));
  if(H==='cap'){const c=sh.c1||'#20242c';head.add(M(sph(.63,32,16,0,Math.PI*2,0,1.45),mat(c),[0,.06,-.02]));const b=M(new T.CylinderGeometry(.42,.42,.04,24,1,false,0,Math.PI),mat(shade(c,-.1)),[0,.18,.32]);b.rotation.y=Math.PI/2*0;b.rotation.x=.12;head.add(b)}
  // Bart
  const B=av.beard||'ohne';
  if(B==='stoppel')head.add(M(sph(.6,28,16,0,Math.PI*2,1.6,1.1),mat(hair,{op:.3,r:.9}),[0,.02,.02],[.98,1.06,1]));
  if(B==='voll'){head.add(M(sph(.61,28,16,0,Math.PI*2,1.72,1.1),mHair,[0,.02,.03],[1,1.12,1.02]));head.add(M(sph(.26,16,12),mHair,[0,-.5,.25]))}
  if(B==='schnauz'||B==='kinn'){const _m=M(caps(.045,.18),mHair,[0,-.16,.58],[1,1,1]);_m.rotation.z=Math.PI/2;head.add(_m)};
  if(B==='kinn'){const _m=M(new T.ConeGeometry(.1,.22,10),mHair,[0,-.55,.36]);_m.rotation.x=Math.PI;head.add(_m)};
  // Brille
  const G=av.glasses||(av.eyes&&av.eyes!=='ohne'?av.eyes:'ohne');
  if(G==='brille'||G==='sonne'){const fm=mat(G==='sonne'?'#111':'#2a2a2a',{r:.3,m:.4});for(const s of[-1,1]){head.add(M(new T.TorusGeometry(.13,.022,8,22),fm,[.2*s,.04,.6]));if(G==='sonne')head.add(M(new T.CircleGeometry(.125,22),mat('#0d1117',{r:.1,m:.6,op:.92}),[.2*s,.04,.6]))}head.add(M(new T.BoxGeometry(.12,.025,.025),fm,[0,.07,.62]))}
  // Kopfbedeckung
  const hd=itemOf(eq.head);
  if(hd){const hc=hd.c1||'#c41a32';
    if(hd.k==='beanie'){head.add(M(sph(.65,28,16,0,Math.PI*2,0,1.45),mat(hc,{r:.95}),[0,.08,-.02]));{const _m=M(new T.TorusGeometry(.6,.08,10,32),mat(hd.c2||shade(hc,-.1),{r:.95}),[0,.02,-.02]);_m.rotation.x=Math.PI/2;head.add(_m)};head.add(M(sph(.14,12,10),mat(hd.c2||'#fff',{r:1}),[0,.72,-.05]))}
    if(hd.k==='santa'){const c=M(new T.ConeGeometry(.6,.9,24),mat(hc),[0,.72,-.1]);c.rotation.x=-.35;head.add(c);{const _m=M(new T.TorusGeometry(.58,.11,10,32),mat('#f5f5f5',{r:1}),[0,.28,-.04]);_m.rotation.x=Math.PI/2;head.add(_m)};head.add(M(sph(.13,12,10),mat('#fff',{r:1}),[0,1.1,-.42]))}
    if(hd.k==='crown'){const cm=mat(hd.c1||'#f5b93d',{r:.25,m:.85});const cr=M(new T.CylinderGeometry(.42,.38,.26,8,1,true),cm,[0,.66,-.04]);cr.material.side=T.DoubleSide;head.add(cr);for(let i=0;i<8;i++){const t=i/8*Math.PI*2;head.add(M(new T.ConeGeometry(.07,.2,6),cm,[Math.cos(t)*.4,.88,Math.sin(t)*.4-.04]));head.add(M(sph(.04,8,6),mat(i%2?'#f0424f':'#3ec7f5',{r:.1,m:.2}),[Math.cos(t)*.41,.66,Math.sin(t)*.41-.04]))}}
    if(hd.k==='phones'){const pm=mat(hc,{r:.35,m:.3});const band=M(new T.TorusGeometry(.66,.05,8,32,Math.PI),pm,[0,.05,0]);head.add(band);for(const s of[-1,1]){const _m=M(new T.CylinderGeometry(.18,.18,.14,20),pm,[.64*s,-.02,0]);_m.rotation.z=Math.PI/2;head.add(_m)}}
    if(hd.k==='cap'){head.add(M(sph(.64,32,16,0,Math.PI*2,0,1.45),mat(hc),[0,.06,-.02]));{const _m=M(new T.CylinderGeometry(.42,.42,.04,24,1,false,0,Math.PI),mat(hd.c2||shade(hc,-.15)),[0,.18,.32]);_m.rotation.x=.12;head.add(_m)}}
    if(hd.k==='band'){const _m=M(new T.TorusGeometry(.6,.06,8,32),mat(hc,{r:.9}),[0,.25,0]);_m.rotation.x=Math.PI/2-.12;head.add(_m)};
  }
  // Arme
  for(const s of[-1,1]){
    const sh_=new T.Group();sh_.position.set(.66*W*s,1.24*HS,0);spine.add(sh_);
    sh_.add(M(sph(.17*W,16,12),mShirt,[0,0,0]));
    sh_.add(M(caps(.16*W,.42*HS),mShirt,[0,-.32*HS,0]));
    const el=new T.Group();el.position.y=-.68*HS;sh_.add(el);
    el.add(M(caps(.13*W,.42*HS),mSkin,[0,-.3*HS,0]));
    const hand=new T.Group();hand.position.y=-.64*HS;el.add(hand);hand.add(M(sph(.15,14,12),mSkin,[0,0,0],[1,1.1,.8]));
    rig[s<0?'armR':'armL']=sh_;rig[s<0?'elR':'elL']=el;rig[s<0?'handR':'handL']=hand;
  }
  // Pfeil in der rechten Hand mit eigenem Flight
  const fl=itemOf(eq.flight)||{c1:'#2fe08b',c2:'#0b1a10'};
  const dart=new T.Group();dart.position.set(0,-.05,.12);dart.rotation.x=-1.2;rig.handR.add(dart);
  dart.add(M(new T.CylinderGeometry(.035,.03,.32,10),mat('#9aa3b1',{r:.25,m:.9}),[0,.1,0]));
  {const _m=M(new T.ConeGeometry(.012,.14,8),mat('#d8dde3',{r:.2,m:.9}),[0,-.13,0]);_m.rotation.x=Math.PI;dart.add(_m)};
  dart.add(M(new T.CylinderGeometry(.014,.014,.18,6),mat('#2b2f36'),[0,.34,0]));
  for(const r of[0,Math.PI/2]){const f=M(new T.PlaneGeometry(.16,.2),mat(fl.c1,{side:T.DoubleSide,r:.5}),[0,.47,0]);f.rotation.y=r;dart.add(f)}
  // Extra
  const ac=itemOf(eq.acc);
  if(ac?.k==='chain'){const _m=M(new T.TorusGeometry(.3,.03,8,32),mat(ac.c1||'#f5b93d',{r:.2,m:.9}),[0,-.08,.12]);_m.rotation.x=Math.PI/2.4;neck.add(_m)};
  if(ac?.k==='medal'){{const _m=M(new T.TorusGeometry(.3,.02,6,28),mat('#c41a32'),[0,-.08,.1]);_m.rotation.x=Math.PI/2.6;neck.add(_m)};{const _m=M(new T.CylinderGeometry(.12,.12,.03,20),mat(ac.c1||'#f5b93d',{r:.2,m:.9}),[0,-.42,.38]);_m.rotation.x=Math.PI/2;neck.add(_m)}}
  if(ac?.k==='wrist')for(const h of[rig.elL,rig.elR]){const _m=M(new T.TorusGeometry(.13,.05,8,20),mat(ac.c1||'#fff',{r:.9}),[0,-.52,0]);_m.rotation.x=Math.PI/2;h.add(_m)};
  // Schatten
  const sd=M(new T.PlaneGeometry(2.4,2.4),new T.MeshBasicMaterial({map:blob(),transparent:true,depthWrite:false}),[0,.01,0]);sd.rotation.x=-Math.PI/2;root.add(sd);rig.shadow=sd;
  rig.base=hips.position.y;
  return rig;
}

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
  s.add(new T.HemisphereLight(0xfff4e6,0x30303c,1.1));
  const k=new T.DirectionalLight(0xffffff,1.25);k.position.set(2.5,6,5);s.add(k);
  const rim=new T.DirectionalLight(0x9fd8ff,.9);rim.position.set(-4,4,-5);s.add(rim);
  const f=new T.DirectionalLight(0xffd7a8,.35);f.position.set(-3,1,4);s.add(f);return s}
function frame(cam,mode,asp){
  if(mode==='bust'){cam.fov=22;cam.position.set(0,4.25,7.4);cam.lookAt(0,4.0,0)}
  else if(mode==='head'){cam.fov=18;cam.position.set(0,4.35,5.2);cam.lookAt(0,4.25,0)}
  else{cam.fov=26;cam.position.set(0,2.9,12.5);cam.lookAt(0,2.55,0)}
  cam.aspect=asp;cam.updateProjectionMatrix()}
function mkRenderer(canvas,w,h,keep){const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:!!keep});r.setPixelRatio(Math.min(2,devicePixelRatio||1));r.setSize(w,h,false);
  if('outputColorSpace'in r)r.outputColorSpace=T.SRGBColorSpace;else r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.NoToneMapping;return r}

/* ---------- Momentaufnahmen ---------- */
let snapR=null,snapS=null,snapC=null;const cache=new Map();
function snap(av,eq,mode='bust',pose='idle'){
  const key=JSON.stringify([av,eq,mode,pose]);if(cache.has(key))return cache.get(key);
  try{
    if(!snapR){const c=document.createElement('canvas');snapR=mkRenderer(c,256,256,true);snapR.setPixelRatio(1);snapS=scene();snapC=new T.PerspectiveCamera(24,1,.1,100)}
    const W=mode==='full'?220:256,H=mode==='full'?320:256;snapR.setSize(W,H,false);
    const rig=build(av,eq);reset(rig);POSE[pose]?.(rig,1.2);if(mode!=='full')rig.shadow.visible=false;
    snapS.add(rig.root);frame(snapC,mode,W/H);snapR.render(snapS,snapC);
    const url=snapR.domElement.toDataURL('image/png');snapS.remove(rig.root);dispose(rig.root);
    cache.set(key,url);if(cache.size>300)cache.delete(cache.keys().next().value);return url;
  }catch(e){console.warn('3D',e);return null}
}
function dispose(o){o.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material&&!n.material.map)n.material.dispose()})}

/* ---------- Live ---------- */
const live=new Set();
function mount(canvas,o){
  const w=canvas.clientWidth||300,h=canvas.clientHeight||400;
  const r=mkRenderer(canvas,w,h),s=scene(),cam=new T.PerspectiveCamera(26,w/h,.1,100);frame(cam,o.mode||'full',w/h);
  let rig=build(o.av,o.eq);s.add(rig.root);
  const st={rig,anim:o.anim||'idle',rot:o.rot||0,drag:null,t0:performance.now(),on:true,o};
  const loop=()=>{if(!st.on)return;if(!canvas.isConnected){stop();return}
    const t=(performance.now()-st.t0)/1000;reset(st.rig);(POSE[st.anim]||POSE.idle)(st.rig,t);st.rig.root.rotation.y+=st.rot;
    const W=canvas.clientWidth,H=canvas.clientHeight;if(W&&H&&(W!==st.w||H!==st.h)){st.w=W;st.h=H;r.setSize(W,H,false);frame(cam,o.mode||'full',W/H)}
    r.render(s,cam);requestAnimationFrame(loop)};
  const stop=()=>{st.on=false;s.remove(st.rig.root);dispose(st.rig.root);r.dispose();try{r.forceContextLoss()}catch{}live.delete(st)};
  if(o.orbit){canvas.style.touchAction='pan-y';canvas.addEventListener('pointerdown',e=>{st.drag=[e.clientX,st.rot];canvas.setPointerCapture(e.pointerId)});
    canvas.addEventListener('pointermove',e=>{if(st.drag)st.rot=st.drag[1]+(e.clientX-st.drag[0])/80});canvas.addEventListener('pointerup',()=>st.drag=null)}
  st.update=(av,eq)=>{s.remove(st.rig.root);dispose(st.rig.root);st.rig=build(av,eq);s.add(st.rig.root)};
  st.play=(a)=>{st.anim=a;st.t0=performance.now()};st.stop=stop;
  live.add(st);requestAnimationFrame(loop);return st;
}
window.A3D={ok:true,snap,mount,build,POSE,img:(av,eq,mode='bust',cls='',pose)=>{const u=snap(av,eq,mode,pose);return u?`<img class="av3 ${cls}" src="${u}" alt="" draggable="false">`:null}};
})();
