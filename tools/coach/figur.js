/* 180's: Baut Hinnerk und Jette auf dem Gerüst der runden Figur (js/rund.js) und stellt ihre Haltungen. Nur Werkzeug, die App lädt die fertigen Bilder.
   TR(typ) baut, halt(r,name) stellt, bildVon(typ,name,breite,höhe) zeichnet. Aufruf: zeichne.js */
(function(){const T=THREE,{V,mat,M,sph,tube,bend,cl,mix}=A3D_H.werk,PI=Math.PI;
const tex=f=>{const c=document.createElement('canvas');c.width=1024;c.height=512;f(c.getContext('2d'));const t=new T.CanvasTexture(c);if(T.sRGBEncoding!==undefined)t.encoding=T.sRGBEncoding;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;return t};
const X=768; // Bauchmitte im Trikotbild
const TYP={
 hinnerk:{av:{g:'m',skin:'#e3a67c',hair:'seite',hc:'#9298a1',beard:'voll',glasses:'ohne',w:.44,h:.52,jaw:.55,eye:.40,ec:'#3a2a1e'},hose:'#2a3566',schuh:'#5a3422',c3:'#f3ead6',aermel:'#f3ead6',
  tex:x=>{ // Polo mit Strickweste
   x.fillStyle='#e6a62c';x.fillRect(0,0,1024,512);x.fillStyle='#cf9120';for(let i=0;i<1024;i+=16)x.fillRect(i,0,5,512);
   x.fillStyle='#f3ead6';x.beginPath();x.moveTo(X-96,0);x.lineTo(X,250);x.lineTo(X+96,0);x.fill();
   x.strokeStyle='#1b2350';x.lineWidth=13;x.beginPath();x.moveTo(X-104,0);x.lineTo(X,262);x.lineTo(X+104,0);x.stroke();
   x.fillStyle='#a87212';x.fillRect(X-3,262,6,250);x.fillStyle='#1b2350';for(const y of[300,365,430]){x.beginPath();x.arc(X+16,y,10,0,7);x.fill()}}},
 jette:{av:{g:'f',skin:'#8a5638',hair:'dutt',hc:'#2a1a16',beard:'ohne',glasses:'ohne',w:.34,h:.62,jaw:.45,eye:.55,ec:'#3a2a1e'},hose:'#1b2350',schuh:'#ffc33d',c3:'#ffffff',aermel:'#ff7a3d',
  tex:x=>{ // Trainingsjacke mit Reißverschluss
   x.fillStyle='#ff7a3d';x.fillRect(0,0,1024,512);x.fillStyle='#1b2350';x.beginPath();x.moveTo(X-260,0);x.lineTo(X+260,0);x.lineTo(X+260,120);x.lineTo(X,205);x.lineTo(X-260,120);x.fill();
   x.strokeStyle='#fff';x.lineWidth=12;x.beginPath();x.moveTo(X-260,126);x.lineTo(X,211);x.lineTo(X+260,126);x.stroke();
   x.fillStyle='#fff';x.fillRect(X-5,0,10,512)}}};
window.TYPEN=TYP;window.TR=typ=>{const K=TYP[typ],alt=typ==='hinnerk',sh={id:'_tr'+typ,c1:'#17614e',c2:'#0f4c3d',c3:K.c3,pat:'x'},blob=A3D.build({},{}).shadow;
 const r=A3D_H.build(avNorm({...K.av}),{},{shirt:sh,shirtTex:tex(K.tex),pants:K.hose,shoes:K.schuh,shadow:()=>blob.clone(),dart:()=>new T.Group(),headKit:()=>new T.Group()});
 r.typ=typ;r.mien=n=>{const f=A3D_H.FACES[n];r.face(alt?f:{...f,bh:f.bh-.20,bs:f.bs*.35})};const mA=mat(K.aermel,.8);r.root.traverse(o=>{if(o.isMesh&&r.teilVon(o)==='aermel'&&o.geometry.type==='BufferGeometry')o.material=mA});
 if(!alt)r.root.children.forEach(o=>{const n=o.geometry?.attributes.position.count;if(n===55*19){const c=document.createElement('canvas');c.width=8;c.height=256;const x=c.getContext('2d');x.fillStyle=K.av.skin;x.fillRect(0,0,8,256);x.fillStyle=K.aermel;x.fillRect(0,0,8,214);x.fillStyle='#fff';x.fillRect(0,206,8,10);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;o.material=mat('#ffffff',.8,{map:t})}else if(o.geometry?.type==='TorusGeometry'&&r.teilVon(o)==='aermel')o.visible=false});
 r.dart.visible=false;const kopf=r.teile.kopf,rumpf=r.teile.rumpf;
 // Pfeil hinter dem Ohr
 const g=new T.Group();g.add(M(new T.CylinderGeometry(.055,.045,.42,14),mat('#c9ced6',.3,{metalness:.5})),M(new T.CylinderGeometry(.024,.024,.26,10),mat('#2b2f36'),[0,.33,0]),M(new T.ConeGeometry(.02,.24,10),mat('#e4e8ee',.3,{metalness:.5}),[0,-.33,0]));g.children[2].rotation.x=PI;for(const a of[0,PI/2]){const f=M(new T.BoxGeometry(.32,.32,.018),mat('#ffc33d',.6),[0,.56,0]);f.rotation.y=a;g.add(f)}
 g.position.set(-.97,.26,.10);g.rotation.set(-1.05,.30,.25);kopf.add(g);
 // Stoppuhr am Band
 const netz=[];rumpf.traverse(q=>{if(q.geometry===r.rumpfNetz)netz.push(q)});
 const vorn=(x,y)=>{r.root.updateMatrixWorld(true);const h=new T.Raycaster(rumpf.localToWorld(V(x,y,3)),V(0,0,-1)).intersectObjects(netz,false)[0];return h?rumpf.worldToLocal(h.point.clone()):V(x,y,.5)};
 const uy=alt?-.12:-.02,P=[];for(let i=0;i<=10;i++){const x=(i/10-.5)*2,a=Math.abs(x);P.push(vorn(x*.36,mix(uy+.14,.50,a)).add(V(0,0,.03)))}
 const band=tube(40,8);bend(band,new T.CatmullRomCurve3(P),0,1,()=>.028);rumpf.add(M(band,mat(alt?'#d3262f':'#ffc33d',.8)));
 const uh=new T.Group();uh.position.copy(vorn(0,uy).add(V(0,-.02,.07)));const d=M(new T.CylinderGeometry(.17,.17,.08,32),mat('#e8ebf0',.3,{metalness:.3})),z=M(new T.CylinderGeometry(.135,.135,.09,32),mat('#fff',.5));for(const q of[d,z])q.rotation.x=PI/2;uh.add(d,z,M(new T.CylinderGeometry(.035,.035,.08,12),mat('#d3262f'),[0,.21,0],[1.5,1.3,1.5]),M(new T.CylinderGeometry(.03,.03,.09,12),mat('#e8ebf0'),[.145,.145,0]),M(new T.BoxGeometry(.022,.11,.02),mat('#121b40'),[0,.045,.05]),M(sph(1,10,8),mat('#d3262f'),[0,0,.05],[.025,.025,.015]));uh.children[3].rotation.z=-PI/4;for(let i=0;i<12;i++)uh.add(M(new T.BoxGeometry(.012,.026,.01),mat('#121b40'),[Math.sin(i*PI/6)*.11,Math.cos(i*PI/6)*.11,.046]));uh.rotation.x=-.12;rumpf.add(uh);r.uhr=uh;
 if(alt){
  // Halbe Lesebrille tief auf der Nase
  const b=mat('#d3262f',.35);for(const s of[-1,1]){const h=M(new T.TorusGeometry(.155,.024,10,28,PI),b,[s*.215,.12,.93]);h.rotation.set(.10,s*.22,PI);kopf.add(h);const e=tube(6,8);bend(e,new T.LineCurve3(V(s*.365,.12,.90),V(s*.86,.13,.02)),0,1,()=>.020);kopf.add(M(e,b))}const st=tube(6,8);bend(st,new T.CatmullRomCurve3([V(-.06,.12,.965),V(0,.15,.99),V(.06,.12,.965)]),0,1,()=>.022);kopf.add(M(st,b))}
 else{const st=M(new T.TorusGeometry(1,.075,12,60),mat('#ffc33d',.9),[0,.60,-.04]);st.rotation.x=PI/2-.24;st.scale.set(.78,.76,1.3);kopf.add(st)}
 // Klemmbrett
 const kb=r.kb=new T.Group();kb.add(M(new T.BoxGeometry(.78,1.0,.05),mat('#8a5a32',.7)),M(new T.BoxGeometry(.66,.84,.02),mat('#fbf7ec',.9),[0,-.04,.032]),M(new T.BoxGeometry(.30,.10,.07),mat('#c9ced6',.3,{metalness:.5}),[0,.46,.035]),M(new T.TorusGeometry(.15,.022,8,30),mat('#2f4696'),[0,.12,.046]),M(sph(1,12,8),mat('#d3262f'),[0,.12,.05],[.05,.05,.015]));for(const[y,w]of[[-.16,.46],[-.26,.36],[-.36,.42]])kb.add(M(new T.BoxGeometry(w,.03,.012),mat('#7f8bb8'),[(w-.46)/2,y,.046]));r.root.add(kb);
 return r};
// Zeigefinger: Handkinder sind 0 Handfläche, 1 bis 3 Finger, 4 Daumen
const finger=(r,s)=>{const f=r['hand'+s].children;r['grip'+s](.95);f[1].rotation.set(0,0,s==='L'?-.05:.05);f[1].position.y=-.26;f[1].scale.set(.95,1.75,.95)};
const LO={e:[.20,-.52,-.05],h:[.25,-.95,.17],d:0};
const H={
 gruss:{L:{e:[.78,-.08,.34],h:[1.44,.10,.58],d:0},R:'brett',m:'grinsen',hz:.05,x:-.04,kw:.12,kr:.07,kp:-.04,sw:.06,z:'L'},
 schau:{L:LO,R:'brett',m:'lausch',hz:.04,x:.03,kw:.55,sw:.25,kp:-.05,gl:.3},
 nick:{L:LO,R:'brett',m:'stolz',hz:.05,x:.03,kw:.42,sw:.25,kp:.16,kr:.05,gl:.3},
 kreuz:{L:{e:[.34,-.50,.34],h:[-.48,-.34,1.0],d:0},R:{e:[.34,-.52,.30],h:[-.46,-.46,1.08],d:0},uhr:0,m:'braue',hz:.05,x:.05,kr:-.06,kw:-.04,kp:-.03,gl:.4,gr:.6},
 huefte:{L:{e:[.70,-.38,-.14],h:[.26,-.76,.34],d:20},R:'brett',m:'braue',hz:.06,x:.06,kr:-.06,kw:-.06,kp:-.02,gl:.8},
 steh:{L:LO,R:'brett',m:'grinsen',hz:.05,x:.04,kr:.05,kw:.08,gl:.3}};
A3D_H.FACES.braue={...A3D_H.FACES.cool,mw:.50,ms:.40,mo:.10,eo:.66,gy:0,bh:.06,bs:.15,ba:-.08,ch:1.3};
window.halt=(r,n,t=0,dy=0)=>{const h=H[n],a=Math.sin(t*1.7);r.own=true;r.fuss=true;r.breit=1.12;r.tritt=null;r.hips.position.set(h.x||0,r.base-.02,0);r.hips.rotation.set(0,0,h.hz||0);r.spine.rotation.set(h.sp||0,h.sw||0,-(h.hz||0)*1.1);r.spine.scale.set(1,1+a*.010,1);r.head.rotation.set((h.kp||0)+dy,h.kw||0,h.kr||0);
 const brett=h.R==='brett',R=brett?{e:[.44,-.46,.06],h:[.02,-.52,.74],d:40}:h.R;r.arm.L={...h.L};r.arm.R={...R};r.handL.children[1].scale.set(1,1,1);r.gripL(h.gl??.3);r.gripR(h.gr??.75);if(h.z)finger(r,h.z);
 r.kb.visible=brett;r.danach=()=>{if(!brett)return;const p=r.handR.getWorldPosition(V());r.root.worldToLocal(p);r.kb.position.set(p.x-.10,p.y+.30,p.z+.16);r.kb.rotation.set(-.30,-.25,.12)};r.uhr.visible=h.uhr!==0;r.mien(h.m);r.sync();r.sync()};
const zeichner=(w,h)=>{const c=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(w,h,false);if('outputColorSpace'in R)R.outputColorSpace=T.SRGBColorSpace;else R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95;return R};
window.bildVon=(typ,n,w,h,o={})=>{const R=zeichner(w,h),s=new T.Scene();s.add(new T.HemisphereLight(0xfff1e0,0x2a2c36,.42));for(const[k,i,p]of[[0xfff4e8,.95,[2.5,5,6]],[0xa8d8ff,.7,[-4,4,-5]],[0xffd9b0,.35,[4,3,-4]],[0xffe2c4,.30,[-4,1.5,4]]]){const l=new T.DirectionalLight(k,i);l.position.set(...p);s.add(l)}
 if(o.av)Object.assign(TYP[typ].av,o.av);const r=TR(typ);halt(r,n,0);if(o.m){r.mien(o.m);r.sync()}r.root.rotation.y=o.dreh||0;s.add(r.root);const cam=new T.PerspectiveCamera(20,w/h,.1,100),z=15,y=o.y??2.75,hh=o.h??3.0,x=o.x??0;cam.fov=2*Math.atan(hh/z)*180/PI;cam.position.set(x,y+.25,z);cam.lookAt(x,y,0);cam.updateProjectionMatrix();R.render(s,cam);const u=R.domElement.toDataURL('image/png');R.dispose();return u}})();

