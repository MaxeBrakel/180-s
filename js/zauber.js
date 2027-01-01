/* 180's: Kollektion Zauberschule. Umhänge, Zauberhut, Stab, Käuzchen und drei Jubel.
   js/rund.js ruft extra(rig,x) beim Bauen, danach rig.extraFace nach jeder Miene und rig.extraSync nach jeder Haltung.
   Ein Umhang ist ein Oberteil (pat 'umhang'): c1 Hemd, c2 Umhang, c3 Spange und Saum, c4 Futter, w Wappentier. */
(function(){
if(!window.THREE||!window.A3D_H?.werk)return;
const T=THREE,{lauf,beben,mix,cl,sst,mat,M,sph,tube,bend,round,gold,zahl,luft,sprung,arme,ball,fill,smooth}=A3D_H.werk,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,JUBEL=A3D_H.JUBEL;
const greif=(...a)=>A3D_H.werk.greif?.(...a),welt=(r,x,y,z)=>r.root.localToWorld(V(x,y,z)),frisch=r=>r.root.updateMatrixWorld(true);
const kurve=(t,K)=>K[0].slice(1).map((_,i)=>zahl(t,K.map(k=>[k[0],k[i+1],typeof k.at(-1)==='string'?k.at(-1):undefined])));
const licht=(c,o={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...o});
const zufall=(i,n)=>((Math.sin(i*127.1+n*311.7)*43758.5453)%1+1)%1;

/* ---------- Wappentiere, gemalt auf den Rücken des Umhangs. Mitte 0,0, Größe rund 1 ---------- */
const TIER={
  fuchs(x,a,b){x.fillStyle=a;x.beginPath();x.moveTo(-.86,-.95);x.lineTo(-.30,-.52);x.lineTo(.30,-.52);x.lineTo(.86,-.95);x.quadraticCurveTo(1.02,-.10,.66,.22);x.lineTo(0,.98);x.lineTo(-.66,.22);x.quadraticCurveTo(-1.02,-.10,-.86,-.95);x.fill();
    x.fillStyle=b;for(const s of[-1,1]){x.beginPath();x.moveTo(s*.84,-.02);x.quadraticCurveTo(s*.30,.02,s*.10,.80);x.lineTo(0,.98);x.lineTo(s*.66,.22);x.fill();x.beginPath();x.ellipse(s*.34,-.10,.15,.07,s*.5,0,7);x.fill()}x.beginPath();x.arc(0,.84,.11,0,7);x.fill()},
  eule(x,a,b){x.fillStyle=a;x.beginPath();x.moveTo(-.78,-.98);x.quadraticCurveTo(0,-.45,.78,-.98);x.quadraticCurveTo(.98,.50,0,1.0);x.quadraticCurveTo(-.98,.50,-.78,-.98);x.fill();x.fillStyle=b;for(const s of[-1,1]){x.beginPath();x.arc(s*.34,-.24,.30,0,7);x.fill()}x.fillStyle=a;for(const s of[-1,1]){x.beginPath();x.arc(s*.32,-.24,.14,0,7);x.fill()}
    x.fillStyle=b;x.beginPath();x.moveTo(-.10,.02);x.lineTo(.10,.02);x.lineTo(0,.26);x.fill();x.strokeStyle=b;x.lineWidth=.06;for(const[y,w]of[[.46,.36],[.66,.24]]){x.beginPath();for(let i=-2;i<=2;i++)x.lineTo(i/2*w,y+(i%2?0:.09));x.stroke()}},
  hirsch(x,a,b){x.strokeStyle=a;x.lineCap='round';x.lineJoin='round';x.lineWidth=.13;for(const s of[-1,1]){x.beginPath();x.moveTo(s*.16,-.10);x.quadraticCurveTo(s*.74,-.24,s*.66,-1.0);x.moveTo(s*.52,-.34);x.lineTo(s*.98,-.62);x.moveTo(s*.38,-.24);x.lineTo(s*.28,-.74);x.stroke()}
    x.fillStyle=a;x.beginPath();x.moveTo(-.30,-.12);x.lineTo(.30,-.12);x.lineTo(.24,.40);x.quadraticCurveTo(.20,.98,0,.98);x.quadraticCurveTo(-.20,.98,-.24,.40);x.fill();for(const s of[-1,1]){x.beginPath();x.ellipse(s*.50,.02,.26,.11,s*-.25,0,7);x.fill()}x.fillStyle=b;for(const s of[-1,1]){x.beginPath();x.arc(s*.13,.22,.055,0,7);x.fill()}x.beginPath();x.ellipse(0,.82,.11,.07,0,0,7);x.fill()},
  baer(x,a,b){x.fillStyle=a;for(const s of[-1,1]){x.beginPath();x.arc(s*.62,-.62,.32,0,7);x.fill()}x.beginPath();x.ellipse(0,.08,.90,.84,0,0,7);x.fill();x.fillStyle=b;for(const s of[-1,1]){x.beginPath();x.arc(s*.62,-.62,.15,0,7);x.fill();x.beginPath();x.arc(s*.34,-.10,.09,0,7);x.fill()}x.beginPath();x.ellipse(0,.42,.42,.32,0,0,7);x.fill();x.fillStyle=a;x.beginPath();x.ellipse(0,.30,.17,.11,0,0,7);x.fill();x.fillRect(-.035,.34,.07,.24)}};
TIER.krone=(x,a,b)=>{x.fillStyle=a;x.beginPath();x.moveTo(-.80,.62);x.lineTo(-.98,-.50);x.lineTo(-.46,.02);x.lineTo(0,-.86);x.lineTo(.46,.02);x.lineTo(.98,-.50);x.lineTo(.80,.62);x.fill();x.fillRect(-.80,.72,1.60,.20);for(const[p,q]of[[-.98,-.60],[0,-.94],[.98,-.60]]){x.beginPath();x.arc(p,q,.13,0,7);x.fill()}x.fillStyle=b;for(const p of[-.44,0,.44]){x.beginPath();x.arc(p,.36,.10,0,7);x.fill()}};
// Doppelfeld: Zeichen für das Finish
TIER.doppel=(x,a)=>{x.strokeStyle=a;for(const[r,w]of[[.92,.14],[.62,.07],[.28,.10]]){x.lineWidth=w;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}x.lineWidth=.05;for(let i=0;i<12;i++){const q=i/12*PI*2+.13;x.beginPath();x.moveTo(Math.sin(q)*.30,Math.cos(q)*.30);x.lineTo(Math.sin(q)*.86,Math.cos(q)*.86);x.stroke()}x.fillStyle=a;x.beginPath();x.arc(0,0,.10,0,7);x.fill()};
const TEX=new Map(),SAUM={};
function stoff(it){const k=[it.c2,it.c3,it.w,it.saum].join();if(TEX.has(k))return TEX.get(k);const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle=it.c2;x.fillRect(0,0,W,H);const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,.18)');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(255,255,255,.07)');x.fillStyle=g;x.fillRect(0,0,W,H);
  // Saum unten und an den Kanten, darüber eine Reihe kleiner Rauten
  x.fillStyle=it.c3;x.fillRect(0,H-64,W,64);x.fillRect(0,0,26,H);x.fillRect(W-26,0,26,H);x.fillRect(0,H-92,W,10);for(let i=0;i<24;i++){x.save();x.translate((i+.5)*W/24,H-122);x.rotate(PI/4);x.fillRect(-9,-9,18,18);x.restore()}
  // Pelzsaum für den Königsumhang, gezackter Rand für den Umhang zum hohen Finish
  SAUM[it.saum]?.(x,it,W,H);
  if(it.saum==='pelz'){x.fillStyle='#fbf6ea';x.fillRect(0,H-190,W,190);x.fillRect(0,0,84,H);x.fillRect(W-84,0,84,H);const fleck=(a,b)=>{x.fillStyle='#1c1a20';x.beginPath();x.ellipse(a,b,8,20,0,0,7);x.fill();for(const s of[-1,1]){x.beginPath();x.ellipse(a+s*11,b-20,5,8,s*.5,0,7);x.fill()}};
    for(let i=0;i<20;i++){fleck((i+.5)*W/20,H-140);fleck((i+1)*W/20,H-70)}for(let i=0;i<9;i++)for(const s of[34,W-34])fleck(s+(i%2?14:-14),60+i*92);x.fillStyle=it.c3;x.fillRect(84,H-204,W-168,14);x.fillRect(84,0,12,H-190);x.fillRect(W-96,0,12,H-190)}
  if(it.saum==='zacken'){x.fillStyle=it.c2;x.fillRect(0,H-134,W,134);const L=(h,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,H);for(let i=0;i<=16;i++)x.lineTo(i*W/16,H-(i%2?h:h+110));x.lineTo(W,H);x.fill()};L(120,it.c3);L(78,it.c4||it.c2);x.globalCompositeOperation='destination-out';L(20,'#000');x.globalCompositeOperation='source-over'}
  if(TIER[it.w]){x.save();x.translate(W/2,H*.47);x.scale(150,212);TIER[it.w](x,it.c3,it.c2);x.restore()}
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;TEX.set(k,t);return t}

/* ---------- Umhang ----------
   Ein Tuch aus einem Gitter, hinten an beiden Schultern festgemacht. Es fällt nach unten, bleibt vom Körper weg und schleift nie durch den Boden.
   huelle 0 offen, 1 rundherum geschlossen (für „Verschwunden“). wehen: Fahrtwind von vorn */
function umhang(rig,x,it){const NU=44,NV=24,g=new T.PlaneGeometry(1,1,NU,NV),p=g.attributes.position,um=(I=>{for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}})(g.index.array),{W,TS,BL,fem,spine}=x,loch=it.saum==='zacken'?{alphaTest:.5}:{},o=M(g,mat('#ffffff',.82,{map:stoff(it),...loch})),i_=M(g,it.saum==='zacken'?mat('#ffffff',.85,{side:T.BackSide,map:stoff({...it,c2:it.c4,c3:it.c4,w:''}),...loch}):mat(it.c4||it.c3,.85,{side:T.BackSide}));o.frustumCulled=i_.frustumCulled=false;spine.add(o,i_);
  const spang=[-1,1].map(s=>{const e=new T.Group(),go=gold(it.c5||it.c3);e.position.set(s*.43*W,1.10*TS,.40*W);e.rotation.set(-.55,s*.35,0);const d=M(new T.CylinderGeometry(.13,.145,.06,8),go);d.rotation.x=PI/2;e.add(d,M(sph(1,18,14),mat(it.c4||it.c2,.2),[0,0,.035],[.075,.075,.045]));spine.add(e);return e});
  const Z=rig.tuch={o:V(),v:V(),alt:null,av:V(),dr:0,yaw:null,huelle:0,wehen:0,o_:o,i_,spang},n=V(),q=new T.Quaternion(),e=new T.Euler(),P=V(),A=V(),mi=new T.Matrix4();
  const nach=rig.nach;rig.nach=dt=>{nach(dt);spine.updateMatrixWorld(true);const w=spine.localToWorld(V(0,.7*TS,0));e.setFromQuaternion(spine.getWorldQuaternion(q),'YXZ');if(!Z.alt){Z.alt=w;Z.yaw=e.y}
    const v=w.clone().sub(Z.alt).divideScalar(dt).clampLength(0,9);Z.alt=w;let dy=e.y-Z.yaw;dy-=Math.round(dy/PI/2)*PI*2;Z.yaw=e.y;const m=Math.max(1,Math.ceil(dt/.012)),h=dt/m;
    for(let k=0;k<m;k++){Z.v.addScaledVector(Z.o.clone().addScaledVector(v,.17),-70*h).addScaledVector(Z.v,-9*h);Z.o.addScaledVector(Z.v,h)}Z.o.clampLength(0,.95);Z.dr=mix(Z.dr,cl(Math.abs(dy/dt)/14),1-Math.exp(-dt*9))};
  const ruhe=rig.ruhe;rig.ruhe=()=>{ruhe();Z.o.set(0,0,0);Z.v.set(0,0,0);Z.alt=null;Z.dr=0;Z.huelle=Z.wehen=0};
  const rumpfZ=y=>(fem?.56:.66)*W*Math.sqrt(Math.max(.12,1-Math.abs((y-.60*TS)/(.76*TS))**2.6));
  return()=>{spine.updateMatrixWorld(true);const ms=spine.matrixWorld;mi.copy(ms).invert();spine.getWorldQuaternion(q).invert();n.set(0,-1,0).applyQuaternion(q);const zug=Z.o.clone().applyQuaternion(q),lang=(rig.base+.98*TS)*(it.kurz||1),hu=Z.huelle,we=Z.wehen;
    // Schwerkraft im Oberkörper: nach hinten darf das Tuch frei fallen, nach vorn liegt es auf dem Rücken
    const gx=n.x*.55,gz=Math.min(0,n.z);let gy=Math.min(-.25,n.y);const boden=rig.root.getWorldPosition(A).y*0+.035;
    for(let j=0;j<=NV;j++){const v=j/NV,ab=sst(0,.22,v),A0=mix(mix(2.42,1.52,ab),1.62,sst(.4,1,v)),ha=mix(A0,mix(2.42,PI*1.0,sst(0,.12,v)),hu),fl=1+Z.dr*(.55-.42*hu)*v*v,fa=.030+.085*v;
      for(let i=0;i<=NU;i++){const u=i/NU*2-1,a=u*ha,s=Math.sin(a),c=-Math.cos(a),rx=mix(mix(.53*W,.72*W,ab)+.34*v,.98*W+.36+.06*v,hu*sst(0,.42,v))*fl,rz=mix(.50*W+.10*ab+(.16*W+.34)*v,.80*W+.56+.04*v,hu*sst(0,.42,v))*fl,wl=1+fa*Math.cos(a*8.5+.7)*(1-.45*Math.abs(u)*(1-hu))+.02*v*Math.sin(a*19);
        P.set(s*rx*wl,0,c*rz*wl-.02*ab);const L=lang*v;P.x+=gx*L;P.z+=gz*L*.85;P.y=1.15*TS-.10*hu*sst(0,.12,v)-.13*(1-ab)*(s*s)-.10*sst(.3,1,c)*(1-ab)+gy*L*(1-.18*Z.dr*v);
        const t=v*v;P.x+=zug.x*t;P.y+=Math.max(0,zug.y)*t*.9;P.z+=Math.min(.12,zug.z)*t-Math.max(0,zug.y)*t*.75;
        if(we){const w=we*sst(.05,1,v);P.z-=w*lang*.80*v;P.y+=w*lang*.55*v+Math.sin(v*7.5-(rig._t||0)*20+u*1.3)*.19*w*sst(.1,.5,v)}
        // Rücken frei halten
        if(c<-.15&&hu<.5){const zr=-rumpfZ(P.y)*Math.sqrt(Math.max(0,1-(P.x/(.95*W))**2))-.07;if(P.z>zr)P.z=zr}
        P.applyMatrix4(ms);const b=boden+.02*Math.abs(Math.sin(i*1.7));if(P.y<b){const un=b-P.y;P.y=b;P.applyMatrix4(mi);P.z-=un*.35*(hu<.5?1:0);P.x+=s*un*.25;P.applyMatrix4(ms);P.y=Math.max(P.y,b)}P.applyMatrix4(mi);p.setXYZ(j*(NU+1)+i,P.x,P.y,P.z)}}
    p.needsUpdate=true;g.computeVertexNormals()}}

/* ---------- Stab: gedrechselter Griff, leicht krumm, Spitze glimmt ---------- */
function stab(c='#6b3f22',l='#ffd98a'){const g=new T.Group(),t=tube(30,12);bend(t,new T.CatmullRomCurve3([V(0,-.24,0),V(.01,.10,0),V(-.035,.48,.01),V(.03,.86,0),V(0,1.12,0)]),0,1,s=>mix(.070,.030,s)*round(s,.03)*(1+.10*Math.sin(s*24)*sst(.35,.05,s)));g.add(M(t,mat(c,.5)));const go=gold('#c98a4a');for(const y of[-.20,.14]){const k=M(new T.TorusGeometry(.066,.024,8,22),go,[0,y,0]);k.rotation.x=PI/2;g.add(k)}g.add(M(sph(1,14,12),go,[0,-.27,0],[.075,.06,.075]));
  g.spitze=new T.Group();g.spitze.position.y=1.15;g.spitze.add(M(sph(1,14,12),licht('#fffbe6'),null,[.050,.050,.050]));for(const[r,o]of[[.10,.50],[.17,.24],[.27,.11]])g.spitze.add(M(sph(1,18,14),licht(l,{transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending}),null,[r,r,r]));g.add(g.spitze);return g}
/* ---------- Käuzchen: sitzt auf dem Kopf ---------- */
function kauz(it){const g=new T.Group(),b=mat(it.c1,.85),h=mat(it.c2,.9),go=mat('#f0a02c',.4),d=mat('#1a1420',.25);g.add(M(sph(1,28,22),b,[0,.36,0],[.35,.40,.33]),M(sph(1,24,18),h,[0,.29,.11],[.26,.29,.245]));
  for(const s of[-1,1]){const o=M(new T.ConeGeometry(.095,.24,12),b,[s*.21,.75,.03]);o.rotation.z=-s*.42;g.add(o,M(sph(1,22,18),h,[s*.135,.52,.235],[.155,.155,.085]),M(sph(1,18,14),go,[s*.13,.52,.285],[.105,.105,.06]),M(sph(1,16,12),d,[s*.12,.52,.325],[.062,.068,.035]),M(sph(1,8,6),licht('#ffffff'),[s*.12+.025,.548,.352],[.018,.018,.01]));
    const f=new T.Group();f.position.set(s*.30,.50,-.02);f.add(M(sph(1,20,16),mat(new T.Color(it.c1).multiplyScalar(.72),.85),[s*.03,-.18,0],[.085,.27,.21]));g.add(f);(g.fluegel??=[]).push({s,f});for(const x of[-.06,0,.06])g.add(M(sph(1,8,6),go,[s*.13+x,-.01,.20],[.032,.035,.07]))}
  const sn=M(new T.ConeGeometry(.05,.13,10),go,[0,.45,.345]);sn.rotation.x=PI*.86;g.add(sn);for(const[x,y]of[[-.09,.26],[.09,.26],[0,.18],[0,.33]])g.add(M(sph(1,8,6),b,[x,y,.335-.25*(.29-y)**2-.6*x*x],[.034,.022,.02]));return g}

A3D_H.extra=(rig,x)=>{const{eq,sh,tr,hat,skull,steht,W,TS,style,it,put}=x,S=[];
  if(sh.pat==='umhang'&&!tr)S.push(umhang(rig,x,sh));
  const acc=it(eq.acc);
  if(acc?.k==='stab'){const h=stab(acc.c1,acc.c2);h.rotation.set(1.05,0,-.62);h.position.set(0,-.19,.03);rig.handL.add(h);const g=stab(acc.c1,acc.c2);g.scale.setScalar(.8);g.spitze.visible=false;g.position.set(.66*W,.30,.16);g.rotation.set(.30,0,-.22);rig.hips.add(g);S.push(()=>{const ruht=rig._t==null;h.visible=ruht;g.visible=!ruht&&!rig.stabAus;if(ruht)rig.gripL(.95)});h.spitze.scale.setScalar(1)}
  if(hat?.k==='zauber'){const HC=new T.Color(hat.c1),m=mat(HC,.88),m2=mat(hat.c2,.6),sg=ball(64,48);put(sg,m);const ke=tube(34,28),kr=new T.PlaneGeometry(1,1,72,8),ba=tube(72,12);put(ke,m,steht);const mk=mat(HC,.88,{side:T.DoubleSide,emissive:HC.clone().multiplyScalar(.55)});put(kr,mk);put(ba,m2);const kn=gold('#e9b04a'),sn=new T.Group();sn.add(M(new T.TorusGeometry(.13,.035,10,28,PI*1.45),kn));sn.children[0].rotation.z=PI*.28;put(sph(),kn).visible=false;skull.add(sn);const st=M(new T.OctahedronGeometry(1,0),licht('#ffe7a6')),hof=M(sph(1,16,12),licht('#ffcf6a',{transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending}));steht.add(st,hof);
    // Flicken und Stiche: der Hut hat schon einiges erlebt
    const fl=M(new T.PlaneGeometry(.24,.22,4,4),mat(hat.c2,.9,{side:T.DoubleSide}));steht.add(fl);
    const uv=Array.from({length:kr.attributes.position.count},(_,i)=>[kr.attributes.position.getX(i)+.5,.5-kr.attributes.position.getY(i)]);
    rig.extraFace=(H,f)=>{const kante=.50,rk=(a,o,y=kante-.05)=>{const yy=y+.20*Math.cos(a),c=Math.sqrt(1-yy*yy);return H(V(Math.sin(a)*c,yy,Math.cos(a)*c),o)};fill(sg,d=>{const l=kante-.10+.20*d.z;return H(d,mix(-.2,.17,sst(l+.01,l+.09,d.y)))});smooth(sg,64,48);
      const p=kr.attributes.position;uv.forEach(([u,v],i)=>{const a=u*PI*2,b=rk(a,.12),l=.54*v,di=V(Math.sin(a),0,Math.cos(a));b.addScaledVector(di,l*(1-.12*Math.cos(a)));b.y+=-.02+.05*Math.sin(a*3+.6)*v+.13*v*v*Math.abs(Math.sin(a))-.02*v;p.setXYZ(i,b.x,b.y,b.z)});p.needsUpdate=true;kr.computeVertexNormals();
      bend(ba,new T.CatmullRomCurve3(Array.from({length:44},(_,i)=>rk(i/44*PI*2,.17,kante+.015)),true),0,1,()=>.125,.55);const F=rk(-.35,.27,kante+.07);sn.position.copy(F);sn.rotation.set(-.35,-.35,0);
      const A=H(V(0,1,0),-.30),q=f.up,c=new T.CatmullRomCurve3([A,A.clone().add(V(.02,.40,-.02)),A.clone().add(V(-.07,.80,-.05)),A.clone().add(V(.10,1.12+.1*q,.0)),A.clone().add(V(.48,1.17+.35*q,.10))]);bend(ke,c,0,1,t=>mix(.70,.045,Math.pow(t,.80))*(1+.035*Math.sin(t*26)*sst(.15,.4,t)*sst(1,.7,t)));
      const E=c.getPoint(1);st.position.copy(E).add(V(.06,-.16,.02));st.scale.set(.085,.12,.05);hof.position.copy(st.position);hof.scale.setScalar(.20);const G=c.getPoint(.40);fl.position.copy(G).add(V(.17,0,.36));fl.rotation.set(-.30,.42,.2)}}
  if(hat?.k==='kauz'){const g=kauz(hat);steht.add(g);rig.extraFace=(H,f)=>{const top=Math.max(0,...(style.t||[]).flatMap(t=>[t[1],t[2]]).map(q=>Math.abs(q[0])<.55?q[1]:0),...(style.b||[]).map(b=>b[1]+b[3]),style.m?style.m[0]+style.m[3]:0);g.position.copy(H(V(0,1,0),.02));g.position.y+=Math.max(0,(top-1.05)*.84);g.position.z+=.12;g.scale.setScalar(1.12);for(const{s,f:w}of g.fluegel)w.rotation.z=s*(.10+1.5*f.up)};S.push(()=>{const t=rig._t||0;if(rig._t!=null)for(const{s,f}of g.fluegel)f.rotation.z=s*(.25+.55*Math.abs(Math.sin(t*11)))})}
  // Ganz weg: für „Verschwunden“
  let war=false;S.push(()=>{if(!!rig.weg===war)return;war=!!rig.weg;for(const o of rig.root.children)if(!Object.values(rig.dinge||{}).includes(o)){if(war){o.userData.sicht=o.visible;o.visible=false}else o.visible=o.userData.sicht??true}});
  rig.extraSync=()=>{armeWeg(rig);for(const f of S)f()}};

/* ---------- Requisiten für die Jubel ---------- */
const stern=()=>{const s=new T.Shape();for(let i=0;i<8;i++){const a=i/8*PI*2,r=i%2?.30:1;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}return new T.ShapeGeometry(s)};
const FUNK=['#fff3c0','#ffc65a','#ff9a4a','#b48cff','#7fe3e0'];
const BAU={
  stab:()=>stab(),
  funken(){const N=230,m=new T.InstancedMesh(stern(),licht('#ffffff',{side:T.DoubleSide,transparent:true,depthWrite:false}),N);m.frustumCulled=false;for(let i=0;i<N;i++)m.setColorAt(i,new T.Color(FUNK[i%5]));m.N=N;return m},
  rauch(){const N=70,m=new T.InstancedMesh(sph(1,18,14),mat('#ffffff',1),N);m.frustumCulled=false;const F=['#8f7fd6','#b9adf0','#6a5cb8','#e8e2ff'];for(let i=0;i<N;i++)m.setColorAt(i,new T.Color(F[i%4]));m.N=N;return m},
  // Besen: Reisig vorn gebunden, krummer Stiel, Trittbügel. Zeigt mit dem Stiel nach vorn (z)
  besen(){const g=new T.Group(),h=mat('#7a4a26',.6),re=[mat('#c98f3e',.9),mat('#a9702a',.9),mat('#dcab58',.9)],t=tube(30,14);bend(t,new T.CatmullRomCurve3([V(0,.02,-1.0),V(0,-.02,-.3),V(0,.03,.6),V(.02,.0,1.3),V(0,.20,1.85)]),0,1,s=>mix(.095,.080,s)*round(s,.03));g.add(M(t,h));
    for(let i=0;i<44;i++){const a=i*2.4,q=Math.sqrt((i+.5)/44),b=tube(10,6),x=Math.cos(a)*q,y=Math.sin(a)*q,l=1.25+.28*zufall(i,3);bend(b,new T.CatmullRomCurve3([V(x*.09,y*.09,-.72),V(x*.30,y*.30,-1.12),V(x*.36,y*.36,-1.55),V(x*.22,y*.22+.04,-.72-l)]),0,1,s=>.052*(1-.75*s));g.add(M(b,re[i%3]))}
    for(const[z,r]of[[-.78,.135],[-.92,.20]])g.add(M(new T.TorusGeometry(r,.045,10,28),mat('#1f6f6a',.6),[0,0,z]));for(const s of[-1,1]){const b=tube(16,8);bend(b,new T.CatmullRomCurve3([V(s*.06,-.04,-.10),V(s*.34,-.28,-.12),V(s*.46,-.30,.0)]),0,1,()=>.034);g.add(M(b,gold('#c98a4a')))}return g}};
BAU.vorhang=()=>{const NA=72,NV=16,g=new T.PlaneGeometry(1,1,NA,NV),q=g.attributes.position,U=[];for(let i=0;i<q.count;i++)U.push([(q.getX(i)+.5)*PI*2,q.getY(i)+.5]);const m=M(g,mat('#ffffff',.85,{map:stoff({c2:'#3d2a78',c3:'#ffc65a',w:''}),side:T.DoubleSide}));m.frustumCulled=false;m.user=U;return m};
const ding=(r,n)=>{r.dinge??={};let g=r.dinge[n];if(!g){g=r.dinge[n]=BAU[n](r);r.root.add(g)}g.visible=true;return g};
const handOrt=(r,s)=>r.root.worldToLocal(r['hand'+s].localToWorld(V(0,-.17,.02)));
const D0=new T.Object3D(),setz=(m,i,p,s,rz=0)=>{D0.position.copy(p);D0.rotation.set(0,-(m.parent?.rotation.y||0),rz);D0.scale.setScalar(Math.max(1e-4,s));D0.updateMatrix();m.setMatrixAt(i,D0.matrix)};
Object.assign(arme,{stabhoch:{e:[.50,.62,.26],h:[.50,1.44,.50],d:0},stabseit:{e:[.80,.02,.24],h:[1.42,.26,.70],d:0},huelleA:{e:[.16,-.56,.10],h:[-.10,-.72,.62],d:0},huelleB:{e:[.16,-.58,.06],h:[-.10,-.86,.56],d:0},vorhang:{e:[.62,.50,.30],h:[.86,1.30,.52],d:0}});
// Eingewickelt steckt der Arm im Tuch. Ohne das stach der Ärmel hier und da durch
const armeWeg=r=>{const w=!!r.tuch&&r.tuch.huelle>.62;if(w===!!r.armeZu)return;r.armeZu=w;r.armL.visible=r.armR.visible=!w};

/* Funkenwirbel: Stab ziehen, eine Spirale um sich malen, Stab hoch, Funkenregen */
JUBEL.cel_funken={T:3.4,bild:1.52,licht:[[0,1,1,1],[.5,.55,.6,.4],[1.32,.30,.35,.1],[1.46,2.9,2.4,5,'hart'],[1.9,1.5,1.5,2],[3.4,1,1,1]],ton:[[.42,'zwind'],[.92,'zwind'],[1.46,'zfunken']],kam:[[0,0,1,0,0],[.45,-.10,1.06,0,0],[1.1,.14,1.0,.08,.03],[1.60,0,.90,.26,0,'hart'],[2.5,0,.96,.18,0],[3.4,0,1,0,0]],
  D:{breit:1.25,y:[[0,0],[.30,-.10],[.55,-.05],[1.25,-.28],[1.46,.08,'hart'],[1.7,0],[2.6,-.03],[3.4,0]],sp:[[0,0],[.3,.10],[1.25,.18],[1.46,-.14,'hart'],[2.6,-.10],[3.4,0]],sw:[[0,0],[.30,-.30],[.60,.30],[.92,-.26],[1.25,-.20],[1.46,.12,'hart'],[3.4,0]],kp:[[0,0],[1.25,.12],[1.48,-.24,'hart'],[2.6,-.18],[3.4,0]],kw:[[0,0],[.3,-.3],[.6,.3],[.92,-.25],[1.3,0],[3.4,0]],
    R:[[0,'ruhe'],[.28,'hol','hart'],[.55,'stabseit'],[.90,'ring'],[1.22,'stabseit'],[1.30,'tief'],[1.46,'stabhoch','hart'],[2.7,'stabhoch'],[3.15,'ruhe'],[3.4,'ruhe']],L:[[0,'ruhe'],[.4,'huefte'],[1.25,'huefte'],[1.48,'weit','hart'],[2.6,'weit'],[3.1,'ruhe'],[3.4,'ruhe']],gr:[[0,.95],[3.4,.95]],gl:[[0,.6],[1.3,.8],[1.5,.05],[2.7,.05],[3.4,.6]],c:[[0,0],[1.4,0],[1.6,.6],[2.6,.4],[3.4,0]],
    m:[[0,'grinsen'],[.35,'cool'],[1.15,'cool'],[1.28,'luft'],[1.46,'jubel','hart'],[2.7,'jubel'],[3.4,'grinsen']]},
  f(r,t){lauf(r,t,this.D);r.stabAus=true;const s=ding(r,'stab'),k=ding(r,'funken'),an=sst(.12,.28,t)*(1-sst(3.05,3.3,t)),R0=r.W*.85+.62;
    r.danach=()=>{const H=handOrt(r,'R'),hi=sst(1.32,1.46,t)*(1-sst(2.7,3.0,t)),a=-t*7.2,d=V(-.25+.5*Math.sin(a)*(1-hi),mix(.55,1,hi),mix(.75,.12,hi)).normalize();s.visible=an>.02;s.scale.setScalar(Math.max(.01,an)*1.08);s.position.copy(H);s.quaternion.setFromUnitVectors(V(0,1,0),d);s.spitze.scale.setScalar(1+1.1*hi+.25*Math.sin(t*30));
      const Sp=H.clone().addScaledVector(d,1.22*an);for(let i=0;i<k.N;i++){const z1=zufall(i,1),z2=zufall(i,2),z3=zufall(i,3);
        if(i<120){// Band: läuft in zweieinhalb Runden um die Figur nach oben
          const u=i/120,ge=.40+u*.92,al=t-ge,vis=al>0?sst(0,.10,al)*(1-sst(1.0+.5*z1,1.7+.5*z2,al)):0,w=u*PI*5-1.2+al*.9,q=R0*(1.06-.18*u)+(z2-.5)*.22;setz(k,i,V(Math.sin(w)*q,.35+u*4.2+(z1-.5)*.26+al*.10,Math.cos(w)*q*.92),vis*(.055+.085*z3)*(1+.5*Math.sin(t*16+i)),z1*3+t*2)}
        else{const al=t-1.46-z1*.45,b=(i-120)*2.4,q=1.2+2.4*z2,e=1-Math.exp(-al*2.4);const P=V(Sp.x+Math.sin(b)*q*e*.75,Sp.y+(.4+1.3*z3)*e-1.05*Math.max(0,al)**2,Sp.z+Math.cos(b)*q*e*.45);setz(k,i,P,al>0&&P.y>.05?(1-sst(.9,1.6,al))*(.06+.10*z3):0,z2*3+t*3)}}k.instanceMatrix.needsUpdate=true}}};

/* Besenflug: aufspringen, eine Runde außen herum, scharf bremsen und winken */
JUBEL.cel_besen={T:3.4,bild:1.86,licht:[[0,1,1,1],[.6,.8,1.5,.7],[1.6,.8,1.5,.7],[1.9,2.2,1.3,3,'hart'],[2.6,1.2,1,1.4],[3.4,1,1,1]],ton:[[.28,'zwind'],[.95,'zwind'],[1.62,'zwind'],[1.88,'zfunken'],[3.0,'zwind']],kam:[[0,.05,1,0,0],[.5,.05,1.0,.10,0],[1.0,0,.90,.25,-.03],[1.65,.05,1.0,.22,.04],[1.95,.12,1.12,.24,0,'hart'],[2.8,.10,1.08,.2,0],[3.4,0,1,0,0]],
  D:{L:[[0,'tief'],[.3,'zug'],[3.4,'zug']],R:[[0,'tief'],[.3,'zug'],[1.70,'zug'],[1.90,'vau','hart'],[2.9,'vau'],[3.1,'zug'],[3.4,'zug']],gr:[[0,.95],[1.75,.95],[1.88,.08],[2.9,.08],[3.1,.95],[3.4,.95]],gl:[[0,.95],[3.4,.95]],
    sp:[[0,.15],[.36,.30],[.7,.42],[1.6,.42],[1.82,-.10,'hart'],[2.9,-.04],[3.4,.38]],kp:[[0,0],[.5,-.24],[1.6,-.28],[1.84,.02,'hart'],[3.4,-.2]],kw:[[0,0],[1.6,0],[1.86,-.55],[2.9,-.55],[3.2,0],[3.4,0]],kr:[[0,0],[1.8,0],[2.0,.10],[2.8,.10],[3.4,0]],
    m:[[0,'staunen'],[.36,'luft'],[.52,'jubel'],[1.5,'jubel'],[1.68,'staunen'],[1.88,'jubel','hart'],[3.0,'jubel'],[3.4,'cool']]},
  f(r,t){lauf(r,t,this.D);const b=ding(r,'besen'),k=ding(r,'funken');let[x,y,z,g,n,ro]=kurve(t,[[0,-.05,.0,0,.85,0,0],[.30,0,.30,0,.85,-.10,0],[.62,2.1,1.05,-.9,1.35,-.30,-.30],[.98,2.3,1.75,-3.2,3.6,-.05,-.42],[1.34,-2.0,1.85,-3.0,4.9,.10,-.42],[1.66,-1.5,1.15,.1,6.9,.05,-.20],[1.88,-.05,.62,.55,7.15,-.26,.04,'hart'],[2.2,0,.72,.5,7.13,0,0],[2.85,0,.66,.5,7.13,.03,0],[3.1,.7,.95,.3,7.2,-.22,-.12],[3.4,6.2,2.7,-.4,7.6,-.34,-.2,'zieh']]);y+=Math.sin(t*5)*.05;
    r.root.position.set(x,0,z);r.root.rotation.y=g;luft(r,0,.34);r.hips.position.y=r.base+.10+y;r.hips.rotation.set(n,0,ro);r.shadow.scale.set(.95,1.35,1);for(const s of['L','R']){r['leg'+s].rotation.x=-.62+Math.sin(t*8+(s==='L'?0:1))*.06;r['knee'+s].rotation.set(1.30,0,0)}r.fx=.5;b.position.set(0,0,0);
    const fahrt=sst(.35,.7,t)*(1-sst(1.68,1.92,t))+sst(2.95,3.2,t);if(r.tuch)r.tuch.wehen=.80*fahrt+.10;
    frisch(r);const gr=(s,q)=>greif(r,s,r.hips.localToWorld(V(s==='L'?.10:-.10,-.10,r.vorn+.30)),q);gr('L',sst(.1,.3,t));gr('R',sst(.1,.3,t)*(1-sst(1.70,1.84,t))+sst(2.95,3.1,t));
    r.danach=()=>{r.hips.updateMatrixWorld(true);b.position.copy(r.hips.position).add(V(0,-.30,0).applyEuler(r.hips.rotation));b.rotation.copy(r.hips.rotation);b.scale.setScalar(1.04);r.root.updateMatrixWorld(true);
      // Funkenschweif am Reisig
      for(let i=0;i<k.N;i++){const u=i/k.N,z1=zufall(i,1),z2=zufall(i,2),al=(t*1.4+z1)%1,P=V((z2-.5)*.6*(.4+al),-.30+(z1-.5)*.5-.4*al*al,-1.9-al*(.7+2.6*fahrt)).applyEuler(r.hips.rotation).add(r.hips.position);setz(k,i,P,i<130?Math.max(.18,fahrt)*(1-al)*(.05+.09*z2):0,z1*5+t*3)}k.instanceMatrix.needsUpdate=true}}};

/* Wer keinen Umhang trägt, bekommt für „Verschwunden“ ein Tuch: Es steigt mit den Händen vom Boden hoch, dreht sich und fällt leer zusammen */
function vorhang(r,t){const hoch=sst(.20,.62,t),ab=sst(1.10,1.34,t),k=hoch*(1-ab);for(const s of['L','R']){const q=arme.vorhang,w=sst(.10,.34,t)*(1-sst(.46,.60,t));for(const c of['e','h'])r.arm[s][c]=r.arm[s][c].map((v,i)=>mix(v,q[c][i]-(c==='h'&&i===1?1.5*(1-hoch):0),w))}
  if(t<.16||t>1.70)return;const g=ding(r,'vorhang'),p=g.geometry.attributes.position,H=r.hoch??=kopfHoch(r),v0=g.user;g.rotation.y=-r.root.rotation.y+t*9;
  for(let i=0;i<p.count;i++){const[a,v]=v0[i],fa=1+.055*Math.cos(a*11+v*2)*(1.1-.5*v)+.05*Math.sin(t*14+a*3)*v*k,rad=mix(1.42,1.18,v)*(1+.55*ab*(1-v)+.35*ab)*(r.W*.55+.55);p.setXYZ(i,Math.sin(a)*rad*fa,.03+v*k*H+.05*Math.sin(a*5+t*8)*v*k+.10*(1-k)*Math.abs(Math.sin(a*4)),Math.cos(a)*rad*fa)}p.needsUpdate=true;g.geometry.computeVertexNormals();
  g.scale.setScalar(1);g.material.opacity=1-sst(1.45,1.68,t);g.material.transparent=t>1.44}
const kopfHoch=r=>{frisch(r);const b=new T.Box3();r.head.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh){o.geometry.boundingBox=null;b.expandByObject(o)}});return Math.min(6.4,b.max.y-r.root.position.y+.25)};
/* Verschwunden: in den Umhang wickeln, drehen, Puff. Einen Moment ist die Bühne leer, dann mit Knall zurück */
JUBEL.cel_puff={T:3.4,bild:2.16,licht:[[0,1,1,1],[.5,.7,.7,.5],[1.04,2.4,1.6,3,'hart'],[1.3,.25,.45,0],[1.92,.20,.40,0],[2.0,3.0,2.2,5,'hart'],[2.5,1.4,1.3,1.6],[3.4,1,1,1]],ton:[[.30,'zwind'],[.62,'zwind'],[1.05,'zpuff'],[1.96,'zpuff'],[2.02,'zfunken']],kam:[[0,0,1,0,0],[.5,0,1.10,0,0],[1.02,0,1.18,0,0],[1.14,0,1.0,0,0,'hart'],[1.80,.10,1.06,-.06,0],[2.0,0,.92,.16,.03,'hart'],[2.7,0,1.0,.10,0],[3.4,0,1,0,0]],
  D:{breit:1.15,y:[[0,0],[.30,-.06],[.95,-.12],[1.10,-.34],[1.92,-.30],[2.0,.06,'hart'],[2.5,0],[3.4,0]],sp:[[0,0],[.4,.06],[1.0,.08],[1.94,.10],[2.02,-.16,'hart'],[2.7,-.10],[3.4,0]],kp:[[0,0],[.35,.06],[1.0,.20],[2.02,-.18,'hart'],[2.7,-.14],[3.4,0]],kw:[[0,0],[.25,.25],[.5,-.25],[.75,0],[3.4,0]],
    L:[[0,'ruhe'],[.18,'weit'],[.48,'huelleA'],[1.9,'huelleA'],[2.04,'vau','hart'],[2.8,'vau'],[3.2,'ruhe'],[3.4,'ruhe']],R:[[0,'ruhe'],[.18,'weit'],[.48,'huelleB'],[1.9,'huelleB'],[2.04,'vau','hart'],[2.8,'vau'],[3.2,'ruhe'],[3.4,'ruhe']],gl:[[0,.6],[.4,.9],[1.95,.9],[2.05,.05],[3.4,.4]],gr:[[0,.6],[.4,.9],[1.95,.9],[2.05,.05],[3.4,.4]],c:[[0,0],[1.9,0],[2.1,.6],[2.8,.4],[3.4,0]],
    m:[[0,'grinsen'],[.35,'cool'],[.95,'cool'],[1.05,'luft'],[1.9,'luft'],[2.02,'jubel','hart'],[2.9,'jubel'],[3.4,'grinsen']]},
  f(r,t){lauf(r,t,this.D);const h=sprung(t,2.0,2.42,.62);if(h)luft(r,h,.55*Math.sqrt(h/.62));const zuTeil=sst(.22,.50,t)*(1-sst(1.94,2.04,t));if(r.tuch)r.tuch.huelle=zuTeil;else vorhang(r,t);r.root.rotation.y=PI*6*zahl(t,[[0,0],[.50,0],[1.14,1,'zieh'],[3.4,1]]);r.weg=t>(r.tuch?1.12:.60)&&t<1.98;
    const q=ding(r,'rauch'),k=ding(r,'funken');for(let i=0;i<q.N;i++){const z1=zufall(i,1),z2=zufall(i,2),z3=zufall(i,3),zwei=i%2,al=t-(zwei?1.93:1.02)-z3*.05,a=i*2.4,e=1-Math.exp(-Math.max(0,al)*5),w=(zwei?1.1:.55)+(zwei?1.25:.75)*z1,P=V(Math.sin(a)*w*e,(zwei?.25:.35)+(zwei?1.0*z2:2.9*z2)*(.5+.5*e)+al*.45,Math.cos(a)*w*e*.75-(zwei?.45:0));setz(q,i,P,al>0?sst(0,.07,al)*(1-sst(.18,.82+.2*z2,al))*(.30+.36*z3):0)}q.instanceMatrix.needsUpdate=true;
    for(let i=0;i<k.N;i++){const z1=zufall(i,1),z2=zufall(i,2),z3=zufall(i,3);if(i<30){// Was von ihr übrig ist: ein paar Funken an der leeren Stelle
          const al=t-1.12-z1*.35;setz(k,i,V((z2-.5)*1.5,2.6*z3+.5-al*.8,(z1-.5)*.8+.4),al>0&&t<2.0?(1-sst(.4,.95,al))*.12:0,t*3+i);continue}
      const al=t-1.98,a=i*2.4,e=1-Math.exp(-Math.max(0,al)*3),w=1.4+2.2*z1,P=V(Math.sin(a)*w*e,1.6+Math.cos(a*.77)*w*.85*e+.4*e-1.3*al*al,(z2-.6)*1.6*e);setz(k,i,P,al>0&&P.y>.05?(1-sst(.5,1.1+.3*z3,al))*(.07+.11*z3):0,z2*4+t*2)}k.instanceMatrix.needsUpdate=true}};

/* Vorhandene Jubel, die mit Umhang mehr brauchen: Beim Pfeilritt weht er über den Flights */
{const f=JUBEL.cel_ritt?.f;if(f)JUBEL.cel_ritt.f=function(r,t){f.call(this,r,t);if(r.tuch)r.tuch.wehen=.70+.75*Math.max(0,-r.hips.rotation.x-r.spine.rotation.x)}}

const PO=window.A3D?.POSE;if(PO)for(const k of['cel_funken','cel_besen','cel_puff'])PO[k]=(r,t)=>r.rund?A3D_H.spiel(r,k,t):PO.cel_crowd(r,t);
// Im Shop zählt beim Umhang der Rücken: Dort sitzt das Tier. js/look.js zeigt ihn auf der Kachel und vor dem Kauf zuerst so
const RUECK=A3D_H.RUECK=PI-.42;if(PO)PO.hinten=(r,t)=>{PO.idle(r,t);r.root.rotation.y+=RUECK};
A3D_H.zauber={TIER,umhang,SAUM};
})();
