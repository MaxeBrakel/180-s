// Zeichnet die Bewegungen des Coachs: je Typ ein Bogen für den Wurf und einer für den Stand. Den Ablauf (Bild je Zeitpunkt) gibt zeichne.js aus, er steht in js/trainer.js (FILM)
(function(){const T=THREE,{V,cl}=A3D_H.werk,PI=Math.PI,e=x=>{x=cl(x);return x*x*(3-2*x)},mi=(a,b,u)=>({e:a.e.map((v,i)=>v+(b.e[i]-v)*u),h:a.h.map((v,i)=>v+(b.h[i]-v)*u),d:0});
// Ellbogen bis zum Loslassen an derselben Stelle, erst danach geht er mit
const K={ziel:{e:[.10,.02,.78],h:[0,.74,.92]},rueck:{e:[.10,.02,.78],h:[.04,.62,.40]},los:{e:[.10,.02,.78],h:[0,.58,1.27]},durch:{e:[.08,.24,.90],h:[0,.30,1.74]},haeng:{e:[-.30,-.50,-.10],h:[-.32,-.92,.10]}};
// Zeit in Sekunden, Haltung. „langsam“ streckt die Zeit rund um das Loslassen
const WURF=o=>[[o,'ziel'],[o+.55,'rueck'],[o+.72,'los'],[o+.85,'durch'],[o+2.3,'durch']];
const PLAN={
 wurf:{k:[[0,'ziel'],...WURF(.9)],los:1.62,lach:2.3},
 stand:{k:[[0,'haeng'],[1.5,'haeng'],[2.1,'ziel'],...WURF(2.9)],los:3.62,lach:4.3,schritt:[.25,.95]}};
function stelle(r,P,t){const k=P.k;let i=0;while(i<k.length-2&&t>=k[i+1][0])i++;let u=cl((t-k[i][0])/(k[i+1][0]-k[i][0]));const [a,b]=[k[i][1],k[i+1][1]];u=b==='los'?u*u:b==='durch'&&a==='los'?u*(2-u):e(u);
 const d=e((t-P.los+.17)/.3),lach=e((t-P.lach)/.35),s=P.schritt?e((t-P.schritt[0])/(P.schritt[1]-P.schritt[0])):1,heb=P.schritt?Math.sin(PI*s)*.16:0,ziel=a==='haeng'&&b==='haeng'?0:a==='haeng'?u:1;
 r.own=true;r.fuss=true;r.breit=.9;r.tritt={R:[.10,heb,-.10+.46*s],L:[-.05,0,-.34]};r.hips.position.set(0,r.base-.05,.10*s+.05*d);r.hips.rotation.set(0,0,0);r.spine.rotation.set((.10+.05*d)*ziel,0,0);r.spine.scale.set(1,1,1);r.head.rotation.set(.02+.30*(1-ziel)*s,-.75*lach,0);
 r.arm.R=mi(K[a],K[b],u);r.arm.L={e:[.30,-.50,-.10],h:[.32,-.92,.10],d:0};r.gripL(.4);const los=t>=P.los;r.gripR(los?.12:.85);r.kb.visible=false;r.uhr.visible=true;r.dart.visible=false;
 if(!r.wp){r.wp=pfeil();r.root.add(r.wp)}r.wp.visible=!los;r.danach=()=>{const p=r.handR.localToWorld(V(0,-.30,.14));r.root.worldToLocal(p);r.wp.position.copy(p);r.wp.position.z+=.08;r.wp.rotation.set(PI/2-(ziel<1?1.2*(1-ziel):0),0,0)};
 r.mien(lach>.3?'grinsen':t<P.los?'lausch':'stolz');r.sync();r.sync()}
const M=(g,c,o={})=>new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.5,...o}));
// Wurfpfeil, Spitze nach +y, Griff im Ursprung
function pfeil(){const g=new T.Group(),a=(m,y)=>{m.position.y=y;g.add(m)};a(M(new T.CylinderGeometry(.05,.05,.40,14),'#c9ced6',{metalness:.5,roughness:.3}),0);const s=M(new T.ConeGeometry(.022,.26,10),'#e4e8ee',{metalness:.5});a(s,.33);a(M(new T.CylinderGeometry(.022,.022,.26,10),'#2b2f36'),-.33);for(const w of[0,PI/2]){const f=M(new T.BoxGeometry(.30,.30,.016),'#d3262f');f.rotation.y=w;a(f,-.54)}return g}
const S=1.5,W=358*S,H=470*S,AUS={x:0,y:128,w:214,h:320}; // Bühne 358x470, Ausschnitt mit der Figur
window.filmBogen=(typ,name)=>{const P=PLAN[name],R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(W,H,false);if('outputColorSpace'in R)R.outputColorSpace=T.SRGBColorSpace;else R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95;
 const s=new T.Scene();s.add(new T.HemisphereLight(0xfff1e0,0x2a2c36,.42));for(const[k,i,p]of[[0xfff4e8,.95,[2.5,5,6]],[0xa8d8ff,.7,[-4,4,-5]],[0xffd9b0,.35,[4,3,-4]],[0xffe2c4,.30,[-4,1.5,4]]]){const l=new T.DirectionalLight(k,i);l.position.set(...p);s.add(l)}
 const r=TR(typ);r.root.rotation.y=1.3;s.add(r.root);const z=15,hh=4.13,cam=new T.PerspectiveCamera(2*Math.atan(hh/z)*180/PI,W/H,.1,100);cam.position.set(2.05,3.55,z);cam.lookAt(2.05,3.3,0);cam.updateMatrixWorld();
 const auf=v=>{const p=v.clone().project(cam);return[+((p.x+1)/2*358).toFixed(1),+((1-p.y)/2*470).toFixed(1)]};
 // 12 Bilder je Sekunde, rund um das Loslassen fünfmal langsamer. Gleiche Haltungen nur einmal
 const zeit=[];let t=0;const ende=P.lach+1.5;while(t<ende){zeit.push(t);t+=(t>=P.los-.12&&t<P.los+.16?.2:1)/12}
 const B=[],nr=new Map(),I=[];let flug0=null;for(const t of zeit){stelle(r,P,t);r.root.updateMatrixWorld(true);r.danach();
   const key=JSON.stringify([r.arm.R,r.head.rotation.y.toFixed(3),r.head.rotation.x.toFixed(3),r.tritt.R,r.hips.position.z.toFixed(3),t>=P.los,r.wp.visible].map(q=>JSON.stringify(q,(k,v)=>typeof v==='number'?+v.toFixed(3):v)));
   if(!nr.has(key)){nr.set(key,B.length);r.root.updateMatrixWorld(true);R.render(s,cam);const c=document.createElement('canvas');c.width=AUS.w*S;c.height=AUS.h*S;c.getContext('2d').drawImage(R.domElement,-AUS.x*S,-AUS.y*S);B.push(c)}
   I.push(nr.get(key));if(t<P.los)flug0=auf(r.wp.getWorldPosition(V())); }
 const sp=8,ze=Math.ceil(B.length/sp),c=document.createElement('canvas');c.width=sp*AUS.w*S;c.height=ze*AUS.h*S;const x=c.getContext('2d');B.forEach((b,i)=>x.drawImage(b,i%sp*AUS.w*S,(i/sp|0)*AUS.h*S));
 // Pfeil allein, von derselben Seite
 let pf=null;{r.root.children.forEach(o=>o.visible=false);const g=pfeil();g.rotation.x=PI/2;g.position.set(0,3.3,2);r.root.add(g);r.root.updateMatrixWorld(true);R.render(s,cam);const[a,b]=auf(g.getWorldPosition(V()));const q=document.createElement('canvas');q.width=80*S;q.height=30*S;q.getContext('2d').drawImage(R.domElement,-(a-40)*S,-(b-15)*S);pf=q.toDataURL('image/webp',.9)}
 R.dispose();
 return{bild:c.toDataURL('image/webp',.76),pf,d:{los:P.los,ende,ab:flug0,i:I}}};
})();
