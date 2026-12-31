/* 180's: neue Jubel mit Requisiten, dazu Kamerafahrt und Bühnenlicht für alle Jubel.
   Grundlage sind die Bausteine aus js/rund.js (A3D_H.werk). Jeder Jubel ist eine reine Funktion der Zeit,
   Requisiten hängen an der Figur und werden mit ihr freigegeben. Anzeige und Auswahl: js/cheer.js. */
(function(){
if(!window.THREE||!window.A3D_H?.werk)return;
const T=THREE,{lauf,beben,mix,cl,sst,mat,M,sph,tube,bend,round,gold,zahl,luft,sprung,arme}=A3D_H.werk,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,JUBEL=A3D_H.JUBEL;
const greif=(...a)=>A3D_H.werk.greif?.(...a),welt=(r,x,y,z)=>r.root.localToWorld(V(x,y,z)),frisch=r=>r.root.updateMatrixWorld(true);
const kurve=(t,K)=>K[0].slice(1).map((_,i)=>zahl(t,K.map(k=>[k[0],k[i+1],typeof k.at(-1)==='string'?k.at(-1):undefined])));
Object.assign(arme,{
  kreuzL:{e:[.26,-.46,.74],h:[-1.0,-.28,1.0],d:0},kreuzR:{e:[.26,-.60,.62],h:[-1.0,-.50,.86],d:0},
  zeigauf:{e:[.62,.42,.22],h:[1.02,1.26,.44],d:10},zeigab:{e:[.10,-.42,.52],h:[-.52,-.98,.66],d:0},zug:{e:[.78,-.12,-.22],h:[.62,-.10,.62],d:0},
  daumen:{e:[.84,.14,.02],h:[.74,.40,-.30],d:20},daumen2:{e:[.86,.20,-.02],h:[.62,.30,-.40],d:20},herz:{e:[.44,-.42,.30],h:[-.28,-.30,.98],d:0},
  lasso:{e:[.62,.58,.10],h:[.48,1.40,.10],d:0},lasso2:{e:[.74,.46,.02],h:[.98,1.26,-.05],d:0},mikro:{e:[.46,-.30,.42],h:[-.28,.34,1.00],d:0},
  buehne:{e:[.80,.10,.30],h:[1.36,.52,.74],d:40},fallen:{e:[.80,-.04,.30],h:[1.40,.02,.80],d:0},schulter:{e:[.70,-.26,.06],h:[1.02,.18,.46],d:85}});

/* ---------- Requisiten ---------- */
const kreis=(r,y,m,x=0)=>{const o=M(new T.TorusGeometry(r,x||.03,10,36),m,[0,y,0]);o.rotation.x=PI/2;return o},dreh=(p,s=32)=>new T.LatheGeometry(p.map(([a,b])=>new T.Vector2(a,b)),s);
const BAU={
  kanone(){const g=new T.Group(),w=['#d3262f','#ffc93c','#1f7fe0','#22a55b'],go=gold('#f5bd3a'),ho=mat('#8a4b20',.7),R=new T.Group();g.rohr=R;R.position.y=.62;
    const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#d3262f';x.fillRect(0,0,256,128);for(let i=0;i<8;i++){x.fillStyle=i%2?'#fbf6ea':'#d3262f';x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32+32,0);x.lineTo(i*32+72,128);x.lineTo(i*32+40,128);x.fill();x.beginPath();x.moveTo(i*32-256,0);x.lineTo(i*32-224,0);x.lineTo(i*32-184,128);x.lineTo(i*32-216,128);x.fill()}const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.wrapS=T.RepeatWrapping;
    const ro=M(dreh([[0,-.62],[.26,-.60],[.40,-.46],[.43,-.25],[.40,.10],[.38,.70],[.52,1.06],[.46,1.08],[.33,.72],[.32,.3],[0,.3]],48),mat('#ffffff',.42,{map:tx}));R.add(ro,kreis(.50,1.06,go,.055),kreis(.415,.12,go,.045),kreis(.43,-.28,go,.045),M(sph(1,20,16),go,[0,-.68,0],[.13,.13,.13]));
    g.lunte=tube(14,8);bend(g.lunte,new T.CatmullRomCurve3([V(0,-.46,-.34),V(0,-.52,-.56),V(.06,-.40,-.72)]),0,1,()=>.030);R.add(M(g.lunte,mat('#f4e6c4',.9)));g.funke=M(sph(1,10,8),new T.MeshBasicMaterial({color:'#ffe56a'}),[.06,-.38,-.74]);R.add(g.funke);
    g.add(R);for(const s of[-1,1]){const q=new T.Group();q.position.set(s*.52,.46,-.05);const rf=M(new T.TorusGeometry(.38,.085,12,40),mat('#1f4fb0',.5));q.add(rf);for(let i=0;i<4;i++){const b=M(new T.CylinderGeometry(.035,.035,.74,8),mat('#ffc93c',.5));b.rotation.z=i*PI/4;q.add(b)}q.add(M(sph(1,16,12),go,null,[.11,.11,.11]));q.rotation.y=PI/2;g.add(q)}
    g.add(M(new T.BoxGeometry(.72,.16,.9),ho,[0,.38,-.15]));return g},
  kamelle(){const g=new T.Group(),a=(c,x)=>{const m=mat(c,.4);const b=new T.Group();b.add(M(sph(1,18,14),m,null,[.15,.13,.13]));for(const s of[-1,1]){const k=M(new T.ConeGeometry(.12,.17,10),m,[s*.21,0,0]);k.rotation.z=s*PI/2;b.add(k)}g.add(b);return b};g.st=Array.from({length:12},(_,i)=>a(['#ff4fa0','#ffc93c','#3fb7ff','#48c774'][i%4]));return g},
  konfetti(){const g=new T.Group(),W=['#ff3b4a','#ffd23c','#2f9bff','#3ecf72','#ff6fc0','#ffffff'],f=[new T.PlaneGeometry(.13,.08),new T.CircleGeometry(.055,10)],ms=W.map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false}));const z=(i,n)=>((Math.sin(i*127.1+n*311.7)*43758.5453)%1+1)%1;
    // Alles in zwei Zeichnungen statt in über 200 einzelnen: bleibt auf Handys flüssig
    const Z=[150,70].map((n,k)=>{const m=new T.InstancedMesh(f[k],new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),n);m.frustumCulled=false;for(let i=0;i<n;i++)m.setColorAt(i,new T.Color(W[(i*5+k)%6]));g.add(m);return m});g.z=Z;
    g.st=Array.from({length:220},(_,i)=>({k:i<150?0:1,i:i<150?i:i-150,a:z(i,1)*PI*2,s:z(i,2),v:5.2+z(i,3)*5.4,d:z(i,4),r:z(i,5)*9+3}));
    g.sl=Array.from({length:7},(_,i)=>{const t=tube(46,6),m=M(t,ms[i%5]);g.add(m);return{t,m,a:-.9+i*.3,v:6.4+z(i,7)*2}});return g},

  // Krug mit Henkel zur rechten Hand hin. y=0 ist die Mitte
  krug(){const g=new T.Group(),glas=new T.MeshStandardMaterial({color:'#dff1ff',roughness:.08,metalness:.05,transparent:true,opacity:.34,depthWrite:false}),bier=mat('#f0a51f',.25),sch=mat('#fff7e2',.9);
    const b=M(new T.CylinderGeometry(.31,.29,.74,32),bier,[0,0,0]),s=new T.Group();for(let i=0;i<9;i++){const a=i*2.4,q=i?.20:0;s.add(M(sph(1,14,10),sch,[Math.cos(a)*q,.02+(i%3)*.035,Math.sin(a)*q],[.15,.11,.15]))}
    g.add(b,s,M(dreh([[0,-.46],[.36,-.46],[.38,-.40],[.36,-.34],[.37,.44],[.34,.45],[.33,-.32]]),glas));g.add(kreis(.365,.44,mat('#eaf6ff',.1),.022));
    for(let i=0;i<8;i++){const a=i/8*PI*2;g.add(M(new T.CapsuleGeometry(.045,.50,4,10),glas,[Math.cos(a)*.355,.02,Math.sin(a)*.355]))}
    const h=tube(20,12);bend(h,new T.CatmullRomCurve3([V(-.34,.30,0),V(-.60,.30,0),V(-.66,0,0),V(-.58,-.26,0),V(-.34,-.28,0)]),0,1,()=>.058);g.add(M(h,mat('#cfe6f5',.12)));
    g.bier=b;g.schaum=s;g.tropfen=Array.from({length:12},(_,i)=>{const m=M(sph(1,10,8),i%3?bier:sch);g.parent?.add(m);return{m,a:i/12*PI*2,v:1.3+(i*7%5)*.28}});return g},
  // Schaumbart nach dem Schluck
  bart(r){const g=new T.Group(),m=mat('#fff9ea',.95);for(const[x,y,s]of[[-.30,-.27,.09],[-.17,-.22,.11],[0,-.205,.115],[.17,-.22,.11],[.30,-.27,.09]])g.add(M(sph(1,14,10),m,[x,y,.86-.42*x*x],[s*1.25,s*.72,s*.7]));return g},
  // Großer Pfeil zum Reiten: zeigt nach vorn (z), Sitz bei z=0
  pfeil(r){const g=new T.Group(),m=c=>mat(c,.38),st=new T.MeshStandardMaterial({color:'#b9c2cc',roughness:.28,metalness:.55}),fl=r.fluegel||['#d3262f','#ffc44d'],z=(o,p)=>{o.rotation.x=PI/2;o.position.z=p;g.add(o);return o};
    z(M(dreh([[0,-.95],[.16,-.92],[.25,-.6],[.27,0],[.25,.6],[.14,.95],[0,.97]]),st),.30);for(let i=0;i<7;i++)z(kreis(.262,0,m('#4d5966'),.028),-.18+i*.13).rotation.x=0;
    z(M(new T.CylinderGeometry(.002,.055,.80,14),st),1.62);z(M(new T.CylinderGeometry(.09,.09,1.0,14),m('#1a2862')),-1.05);
    for(const a of[0,PI/2]){const f=new T.Shape();f.moveTo(0,-.50);f.lineTo(.58,-.30);f.lineTo(.58,.34);f.lineTo(.30,.52);f.lineTo(0,.40);const w=new T.Group();for(const s of[0,PI]){const q=new T.Group();q.rotation.y=s;const e=(k,c,d)=>{const b=M(new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:false}),m(c),[0,0,-d/2]);b.scale.set(k,k,1);q.add(b)};e(1,fl[0],.035);e(.62,fl[1],.055);w.add(q)}w.rotation.set(-PI/2,0,0);const h=new T.Group();h.add(w);h.rotation.z=a+PI/4;h.position.z=-1.62;g.add(h)}
    return g},
  pokal(){const g=new T.Group(),go=gold('#ffc93c'),du=gold('#d99a1c');go.side=T.DoubleSide;
    g.add(M(dreh([[0,-.30],[.10,-.30],[.10,-.18],[.30,-.10],[.46,.16],[.52,.56],[.50,.60],[.44,.55],[.38,.18],[.22,-.02],[0,-.06]],40),go),M(dreh([[0,-.62],[.30,-.62],[.30,-.54],[.13,-.44],[.09,-.30],[0,-.30]],32),du),M(new T.CylinderGeometry(.36,.40,.22,32),mat('#1a2862',.5),[0,-.72,0]),kreis(.51,.57,du,.035));
    for(const s of[-1,1]){const h=tube(24,12);bend(h,new T.CatmullRomCurve3([V(s*.45,.44,0),V(s*.78,.50,0),V(s*.84,.16,0),V(s*.58,-.02,0),V(s*.34,-.04,0)]),0,1,()=>.062);g.add(M(h,du))}
    // Kleine Scheibe als Emblem
    for(const[q,c,z]of[[.22,'#121b40',0],[.17,'#f5f7ff',.012],[.12,'#dc343c',.024],[.05,'#ffc44d',.036]]){const e=M(new T.CylinderGeometry(q,q,.05,28),mat(c,.5),[0,.24,.45+z]);e.rotation.x=PI/2-.22;g.add(e)}return g},
  mikro(){const g=new T.Group(),s=mat('#1b2146',.4);g.add(M(dreh([[0,-.52],[.075,-.52],[.085,-.46],[.12,.10],[0,.10]]),s),kreis(.125,.10,mat('#ffc44d',.3),.028),M(sph(1,24,18),new T.MeshStandardMaterial({color:'#c7ced8',roughness:.45,metalness:.5}),[0,.25,0],[.19,.20,.19]),kreis(.19,.25,mat('#8b95a5',.4),.014));return g}};
A3D_H.BAU=BAU;   // js/stuecke.js baut mit dem großen Pfeil weiter
const ding=(r,n,wo=r.root)=>{r.dinge??={};let g=r.dinge[n];if(!g){g=r.dinge[n]=BAU[n](r);wo.add(g);if(g.tropfen)for(const t of g.tropfen)wo.add(t.m)}g.visible=true;if(g.tropfen)for(const t of g.tropfen)t.m.visible=false;return g};
const handOrt=(r,s)=>r.root.worldToLocal(r['hand'+s].localToWorld(V(0,-.17,.02)));
const mund=(r,d=.92,y=-.36)=>{frisch(r);return r.root.worldToLocal(r.teile.kopf.localToWorld(V(0,y,d)))};
const schritte=(r,n)=>r.tritt=n;

/* ---------- Bewegungen ---------- */
/* Prost: Krug nach vorn stoßen, kräftiger Schluck, Schaumbart, Krug hoch */
JUBEL.cel_prost={T:3.2,bild:.62,kam:[[0,0,1,0,0],[.40,-.10,1.05,0,0],[.60,.10,1.26,.12,-.03,'hart'],[.95,.08,1.2,.1,0],[1.25,.34,1.34,.34,0],[1.85,.30,1.34,.34,0],[2.15,0,1.04,.05,0],[3.2,0,1,0,0]],
  D:{breit:1.25,y:[[0,0],[.36,-.12],[.54,.04,'hart'],[.80,-.03],[1.12,.03],[1.85,.05],[2.02,-.20],[2.20,.07,'hart'],[2.38,-.10],[2.54,.04],[3.2,0]],hz:[[0,0],[.36,.06],[.54,-.06,'hart'],[1.0,0],[2.0,0],[2.2,-.05],[2.6,.04],[3.2,0]],
    sp:[[0,0],[.36,-.14],[.54,.20,'hart'],[.90,.08],[1.16,-.16],[1.85,-.24],[2.02,.12],[2.20,-.12,'hart'],[3.2,0]],sw:[[0,0],[.36,-.26],[.54,.22,'hart'],[.95,0],[2.0,0],[2.2,.10],[3.2,0]],kp:[[0,0],[.36,-.06],[.54,-.10],[1.0,-.02],[1.22,-.24],[1.85,-.38],[2.02,.12],[2.22,-.16,'hart'],[3.2,0]],
    L:[[0,'ruhe'],[.36,'huefte'],[1.85,'huefte'],[2.02,'tief'],[2.22,'stoss','hart'],[2.72,'stoss'],[3.1,'ruhe'],[3.2,'ruhe']],R:[[0,'ruhe'],[3.2,'ruhe']],gl:[[0,.6],[.4,.9],[3.2,.9]],gr:[[0,1],[3.2,1]],b:[[0,1],[1.2,1],[1.85,1.28],[2.4,1.2],[3.2,1]],
    m:[[0,'grinsen'],[.32,'luft'],[.52,'jubel','hart'],[.92,'jubel'],[1.12,'staunen'],[1.22,'selig'],[1.84,'selig'],[2.0,'puh'],[2.18,'jubel','hart'],[2.8,'stolz'],[3.2,'grinsen']]},
  f(r,t){lauf(r,t,this.D);const k=ding(r,'krug'),mu=mund(r,1.12,-.30),sw=.62*r.W;let[x,y,z,n]=kurve(t,[[0,-1.10,1.60,.78,0],[.36,-1.12,2.05,.62,0],[.54,-.52,2.42,1.72,.22,'hart'],[.80,-.56,2.32,1.60,0],[1.16,0,0,0,-.30],[1.84,0,0,0,-1.18],[2.04,-.95,2.35,.85,0],[2.22,-1.02,3.62,.35,0,'hart'],[2.42,-1.02,3.42,.35,.0],[2.58,-1.02,3.62,.35,0],[2.80,-1.02,3.42,.35,0],[3.1,-1.10,1.60,.78,0],[3.2,-1.10,1.60,.78,0]]);
    const an=sst(.86,1.16,t)*(1-sst(1.84,2.0,t)),kipp=n-.0;if(an>0){const q=-kipp,P=mu.clone().add(V(0,-.42*Math.cos(q)+.10,.10+.36*Math.cos(q)-.30*Math.sin(q)*-1));x=mix(x,P.x,an);y=mix(y,P.y,an);z=mix(z,P.z,an)}
    const gl=t>1.2&&t<1.86?Math.sin(t*19)*.02:0;r.head.rotation.x+=gl;y+=gl;
    greif(r,'R',welt(r,x-.62,y,z),1);r.gripR(1);
    const leer_=sst(1.25,1.84,t)*(1-sst(3.0,3.15,t)),h=1-.78*leer_;k.bier.scale.y=h;k.bier.position.y=-.37*(1-h);k.schaum.position.y=.38-.74*(1-h);
    if(t>1.9)ding(r,'bart',r.teile.kopf);
    r.danach=()=>{const H=handOrt(r,'R');k.position.set(H.x+.60,H.y,H.z);k.rotation.set(kipp,0,t<.9?-.18*sst(.4,.54,t)*(1-sst(.7,.9,t)):0);const u=t-.54;for(const q of k.tropfen){const on=u>0&&u<.62;q.m.visible=on;if(on){const e=q.v*u;q.m.position.set(k.position.x+Math.cos(q.a)*(.2+e*.8),k.position.y+.5+q.v*2.6*u-6.2*u*u,k.position.z+Math.sin(q.a)*(.2+e*.5));q.m.scale.setScalar(.075*(1-u))}}}}};

/* Pfeilritt: aufspringen, zwei Bocksprünge, Runde drehen, Arme hoch und weg */
JUBEL.cel_ritt={T:3.2,bild:1.02,kam:[[0,.10,1,0,0],[.5,.04,1.06,.05,0],[1.0,.10,1.12,.10,.04],[1.5,-.05,1.12,.1,-.04],[2.2,0,1.0,0,0],[2.7,0,1.08,.1,0],[3.2,0,1,0,0]],
  D:{L:[[0,'tief'],[.3,'zug'],[3.2,'zug']],R:[[0,'tief'],[.34,'lasso2','hart'],[2.35,'lasso2'],[2.55,'vau','hart'],[3.2,'vau']],gr:[[0,.9],[2.45,.9],[2.55,.1],[3.2,.1]],gl:[[0,.95],[3.2,.95]],
    sp:[[0,.2],[.34,.12],[.62,-.22],[.92,.26],[1.22,-.24],[1.52,.24],[1.8,.10],[2.35,.16],[2.56,-.16,'hart'],[3.0,-.10],[3.2,.2]],kp:[[0,0],[.34,.1],[.62,-.12],[.92,.10],[1.22,-.12],[1.52,.08],[2.4,0],[2.56,-.18,'hart'],[3.2,0]],kw:[[0,-.3],[.5,-.5],[1.7,-.5],[1.9,0],[2.4,0],[2.6,-.55],[3.2,-.4]],
    m:[[0,'staunen'],[.30,'staunen'],[.46,'jubel'],[.9,'kraft'],[1.2,'jubel'],[1.7,'luft'],[2.4,'luft'],[2.55,'jubel','hart'],[3.2,'jubel']]},
  f(r,t){lauf(r,t,this.D);const p=ding(r,'pfeil',r.hips),x=zahl(t,[[0,-6.2],[.42,-.1,'hart'],[.6,0],[2.82,0],[3.2,6.6,'zieh']]),buck=zahl(t,[[0,.05],[.36,.05],[.62,-.40],[.92,.32],[1.22,-.42],[1.52,.26],[1.78,0],[2.42,0],[2.6,-.34,'hart'],[2.85,-.16],[3.2,.1]]),
      dr=PI*2*zahl(t,[[0,0],[1.70,0],[2.42,1],[3.2,1]]),h=zahl(t,[[0,.5],[.34,.10],[.62,.42],[.92,.02],[1.22,.50],[1.52,.06],[1.8,.55],[2.35,.6],[2.6,.72],[2.85,.6],[3.2,1.3]]);
    r.root.position.set(x,0,0);r.root.rotation.y=.92+dr;luft(r,0,.40);r.hips.position.y=r.base+.30+h;r.hips.rotation.x=buck;r.shadow.scale.set(1.0,1.5,1);
    for(const s of['L','R']){r['leg'+s].rotation.x=-1.05+Math.sin(t*9+(s==='L'?0:.6))*.12;r['knee'+s].rotation.set(1.05,0,0)}r.fx=.35;
    p.position.set(0,-.36,.05);if(t>.36&&t<2.45){const a=t*15;r.arm.R.h[0]+=Math.cos(a)*.28;r.arm.R.h[2]+=Math.sin(a)*.28;r.arm.R.e[0]+=Math.cos(a)*.08}
    frisch(r);greif(r,'L',r.hips.localToWorld(V(.10,.02,.92)),sst(.1,.3,t)*(1-sst(2.42,2.54,t)));if(t>2.5){const q=arme.vau,k=sst(2.46,2.58,t);for(const c of['e','h'])r.arm.L[c]=r.arm.L[c].map((v,i)=>mix(v,q[c][i],k));r.gripL(1-k*.9)}}};

/* Pokal: fällt schwer in die Arme, wird gestemmt, geküsst und nochmal gezeigt */
JUBEL.cel_pokal={T:3.2,bild:1.36,kam:[[0,0,1,.12,0],[.45,0,1.02,.2,0],[.62,0,1.10,-.16,.02,'hart'],[.95,.12,1.16,-.1,0],[1.25,-.12,.98,.30,-.02,'hart'],[1.9,.14,.98,.30,.02],[2.3,.34,1.36,.25,0],[2.75,.26,1.34,.25,0],[3.2,0,1,0,0]],
  D:{breit:1.38,y:[[0,0],[.40,.03],[.60,-.40,'hart'],[.92,-.34],[1.02,-.42],[1.24,.08,'hart'],[1.46,-.05],[1.62,.06],[1.82,-.06],[1.98,.05],[2.2,-.02],[3.2,0]],sp:[[0,0],[.40,-.14],[.60,.32,'hart'],[.92,.24],[1.02,.30],[1.24,-.14,'hart'],[2.0,-.10],[2.3,.02],[3.2,0]],hz:[[0,0],[1.24,0],[1.46,.05],[1.82,-.05],[2.1,0],[3.2,0]],
    kp:[[0,0],[.12,-.26],[.46,-.24],[.62,.16,'hart'],[1.0,.06],[1.24,-.26,'hart'],[2.0,-.20],[2.32,.02],[3.2,0]],kw:[[0,0],[2.1,0],[2.34,-.34],[2.62,-.30],[2.8,0],[3.2,0]],kr:[[0,0],[2.1,0],[2.34,.12],[2.62,.12],[2.85,-.05],[3.2,0]],
    L:[[0,'plumps'],[3.2,'plumps']],R:[[0,'plumps'],[3.2,'plumps']],gl:[[0,.2],[.55,.2],[.62,.95],[3.2,.95]],gr:[[0,.2],[.55,.2],[.62,.95],[3.2,.95]],c:[[0,0],[1.1,0],[1.3,.7],[2.1,.6],[2.6,.3],[3.2,0]],
    m:[[0,'staunen'],[.50,'staunen'],[.62,'puh','hart'],[.80,'kraft'],[1.12,'kraft'],[1.26,'jubel','hart'],[2.04,'jubel'],[2.26,'selig'],[2.66,'selig'],[2.8,'stolz'],[3.2,'stolz']]},
  f(r,t){lauf(r,t,this.D);const p=ding(r,'pokal'),u=Math.min(t,.56),top=r.base+2.62;let[x,y,z,w]=kurve(t,[[0,0,1.95,1.42,0],[.56,0,1.95,1.42,0],[.64,0,1.40,1.40,.06,'hart'],[.95,0,1.62,1.36,-.05],[1.04,0,1.52,1.36,0],[1.24,0,top+1.12,.34,0,'hart'],[1.46,0,top+.94,.34,.10],[1.62,0,top+1.12,.34,.0],[1.82,0,top+.92,.34,-.10],[1.98,0,top+1.08,.34,0],[2.30,.42,2.40,1.55,.16],[2.66,.42,2.40,1.55,.16],[2.9,.30,1.95,1.42,.05],[3.2,0,1.95,1.42,0]]);
    if(t<.56)y=1.95+9.5*(1-(t/.56)**2);const g=sst(.34,.55,t);const z1=t>1.3&&t<2?Math.sin(t*60)*.012:0;x+=z1;
    for(const[s,k]of[['L',1],['R',-1]])greif(r,s,welt(r,x+k*mix(.74,.40,sst(1.06,1.24,t)*(1-sst(2.0,2.2,t)))*Math.cos(w),mix(1.95,y,g>0.99?1:0)+k*.74*Math.sin(w)+.18,z),g);
    r.danach=()=>{const b=t<.56?null:handOrt(r,'L').add(handOrt(r,'R')).multiplyScalar(.5);p.position.set(b?b.x:x,b?b.y+mix(-.16,.62,sst(1.06,1.24,t)*(1-sst(2.0,2.2,t))):y,b?b.z:z);p.rotation.set(t>2.05&&t<2.85?-.12:0,0,w);p.scale.setScalar(1.2)}}};

/* Standbild für die Siegerehrung (js/abend.js): Der Pokalkuss im höchsten Moment, der Fuß steht auf den Händen statt vor der Stirn.
   So bleiben Augen und Haaransatz bei jeder Frisur frei. Kein eigener Jubel, steht darum in keiner Liste */
JUBEL.cel_pokalhoch={T:3.2,bild:1.24,D:JUBEL.cel_pokal.D,f(r){JUBEL.cel_pokal.f(r,1.24);for(const[s,k]of[['L',1],['R',-1]])greif(r,s,welt(r,k*.40,r.base+4.22,.1),1);
  r.danach=()=>{const p=r.dinge.pokal,b=handOrt(r,'L').add(handOrt(r,'R')).multiplyScalar(.5);p.position.set(b.x,b.y+1.02,b.z);p.rotation.set(0,0,0);p.scale.setScalar(1.2)}}};

/* Mikro: zwei Zeilen singen, langer Ton, Mikro fallen lassen, cooler Blick */
JUBEL.cel_mikro={T:3.2,bild:1.62,kam:[[0,0,1,0,0],[.5,.30,1.16,.14,.03],[1.0,-.30,1.18,.14,-.03],[1.35,0,1.10,.1,0],[1.62,0,1.40,.30,.04,'hart'],[2.12,0,1.36,.30,-.02],[2.36,0,.88,-.05,0,'hart'],[2.9,0,1.0,0,0],[3.2,0,1,0,0]],
  D:{breit:1.28,hz:[[0,0],[.25,.08],[.55,-.08],[.85,.08],[1.15,-.08],[1.45,.04],[2.2,0],[3.2,0]],x:[[0,0],[.25,-.10],[.55,.10],[.85,-.10],[1.15,.10],[1.5,0],[3.2,0]],y:[[0,0],[.12,-.07],[.25,.02],[.40,-.07],[.55,.02],[.70,-.07],[.85,.02],[1.0,-.07],[1.15,.02],[1.40,-.20],[1.62,.04],[2.1,.02],[2.36,-.05],[3.2,0]],
    sp:[[0,0],[.3,.06],[1.2,.04],[1.42,.22],[1.64,-.16,'hart'],[2.12,-.20],[2.32,0],[3.2,-.04]],sr:[[0,0],[.25,-.07],[.55,.07],[.85,-.07],[1.15,.07],[1.5,0],[3.2,0]],kp:[[0,0],[1.2,.02],[1.42,.14],[1.64,-.12,'hart'],[2.12,-.15],[2.34,.02],[2.7,-.12],[3.2,0]],kr:[[0,0],[.25,.13],[.55,-.13],[.85,.13],[1.15,-.13],[1.5,.04],[2.2,0],[2.6,-.09],[3.2,0]],kw:[[0,0],[2.3,0],[2.46,-.30],[2.62,.16],[3.0,.12],[3.2,0]],
    R:[[0,'ruhe'],[.20,'mikro'],[2.12,'mikro'],[2.32,'fallen','hart'],[2.52,'fallen'],[2.70,'huefte'],[3.0,'huefte'],[3.2,'ruhe']],L:[[0,'ruhe'],[.25,'schulter'],[.55,'buehne'],[.85,'schulter'],[1.15,'buehne'],[1.42,'hol'],[1.64,'lasso2','hart'],[2.14,'lasso2'],[2.4,'huefte'],[3.0,'huefte'],[3.2,'ruhe']],gr:[[0,.95],[2.28,.95],[2.34,0,'hart'],[2.6,.1],[2.8,.9],[3.2,.9]],gl:[[0,.2],[1.4,.8],[1.6,.1],[3.2,.8]],c:[[0,0],[1.5,.2],[1.62,.8],[2.1,.4],[3.2,0]],
    m:[[0,'grinsen'],[.16,'staunen'],[.32,'luft'],[.46,'jubel'],[.66,'staunen'],[.80,'jubel'],[1.0,'luft'],[1.14,'jubel'],[1.42,'luft'],[1.62,'jubel','hart'],[2.14,'jubel'],[2.34,'cool','hart'],[3.2,'cool']]},
  f(r,t){lauf(r,t,this.D);const m=ding(r,'mikro'),z=beben(t,1.66,2.12,.014);r.head.rotation.z+=z;const k=sst(.10,.24,t)*(1-sst(2.14,2.22,t));if(k>0){const o=mund(r,1.30,-.62);greif(r,'R',welt(r,o.x-.34,o.y-.06,o.z+.10),k,1.4)}
    schritte(r,{L:[0,Math.max(0,zahl(t,[[0,0],[.38,0],[.46,.14],[.55,0],[.98,0],[1.06,.14],[1.15,0],[3.2,0]])),0],R:[0,Math.max(0,zahl(t,[[0,0],[.08,0],[.16,.14],[.25,0],[.68,0],[.76,.14],[.85,0],[3.2,0]])),0]});
    r.danach=()=>{const o=mund(r,1.02,-.36),H=handOrt(r,'R');if(t<2.33){const d=o.clone().sub(H).normalize();m.position.copy(H).addScaledVector(d,.10);m.quaternion.setFromUnitVectors(V(0,1,0),d.lerp(V(-.2,1,.35).normalize(),1-sst(.10,.24,t)*(1-sst(2.14,2.3,t))).normalize());m._ab=null}
      else{const u=t-2.33,S=H.clone();S.y=2.32;const g=8.5,t1=Math.sqrt(2*(S.y-.16)/g);let y,w;if(u<t1){y=S.y-g*u*u/2;w=u*5}else{const a=u-t1,t2=.30;y=a<t2?.16+2.4*a*(1-a/t2):.14;w=t1*5+Math.min(a,t2)*4}m.position.set(-1.52-.5*Math.min(u,.8)*.4,y,1.0);m.rotation.set(0,u*2,Math.min(w,PI/2*3))}}}};

/* Siegertanz: Schritt links, Schritt rechts, Finger zur Decke, Freeze */
JUBEL.cel_tanz={T:3.2,bild:.52,kam:[[0,0,1,0,0],[.36,-.16,1.06,0,-.05],[.72,.16,1.06,0,.05],[1.08,-.16,1.1,0,-.05],[1.44,.16,1.1,0,.05],[1.8,0,1.04,0,0],[2.34,0,.98,0,0],[2.52,.16,1.06,.10,.04,'hart'],[2.95,.12,1.08,.10,.04],[3.2,0,1,0,0]],
  D:{breit:1.15,R:[[0,'ruhe'],[.14,'zeigab'],[.36,'zeigauf','hart'],[.72,'zeigab','hart'],[1.08,'zeigauf','hart'],[1.44,'zeigab','hart'],[1.62,'zug'],[1.80,'ring'],[1.98,'zug'],[2.16,'ring'],[2.34,'tief'],[2.52,'zeigauf','hart'],[3.0,'zeigauf'],[3.2,'ruhe']],L:[[0,'ruhe'],[.36,'huefte','hart'],[1.44,'huefte'],[1.62,'ring'],[1.80,'zug'],[1.98,'ring'],[2.16,'zug'],[2.34,'tief'],[2.52,'huefte','hart'],[3.0,'huefte'],[3.2,'ruhe']],gr:[[0,.7],[.3,.35],[1.5,.4],[1.65,.95],[2.3,.95],[2.5,.35],[3.2,.6]],gl:[[0,.8],[3.2,.8]],
    sw:[[0,0],[.18,.34],[.36,-.30,'hart'],[.72,.34,'hart'],[1.08,-.30,'hart'],[1.44,.34,'hart'],[1.62,-.18],[1.80,.18],[1.98,-.18],[2.16,.18],[2.34,.1],[2.52,-.36,'hart'],[3.0,-.34],[3.2,0]],kp:[[0,0],[.36,-.16],[.72,.10],[1.08,-.16],[1.44,.10],[2.3,.08],[2.52,-.22,'hart'],[3.0,-.20],[3.2,0]],kw:[[0,0],[.36,-.36],[.72,.16],[1.08,-.36],[1.44,.16],[1.7,0],[2.34,0],[2.52,-.42,'hart'],[3.0,-.40],[3.2,0]],
    m:[[0,'grinsen'],[.3,'selig'],[1.5,'selig'],[1.66,'luft'],[2.3,'luft'],[2.5,'jubel','hart'],[3.0,'cool'],[3.2,'grinsen']]},
  f(r,t){lauf(r,t,this.D);const an=1-sst(1.5,1.62,t),ph=(t-.18)/.36*PI,s=Math.sin(ph),ab=(a,b)=>t>a&&t<b?Math.sin((t-a)/(b-a)*PI):0,X=zahl(t,[[0,0],[.18,-.06],[.36,.42],[.54,.36],[.72,-.42],[.90,-.36],[1.08,.42],[1.26,.36],[1.44,-.42],[1.62,0],[3.2,0]]),dreh_=PI*2*zahl(t,[[0,0],[1.98,0],[2.42,1],[3.2,1]]);
    r.hips.position.x+=X;r.hips.position.y+=t<2.4?-.05-.07*Math.cos(t/.18*PI)*.8:-.08*sst(2.45,2.55,t)*(1-sst(3,3.2,t));r.hips.rotation.z=-X*.24+(t>2.45?.10*sst(2.45,2.55,t)*(1-sst(3,3.2,t)):0);r.hips.rotation.y=an*s*-.22;
    // Schritte: das freie Bein hebt ab und setzt neben dem Körper auf
    const F=(a,k)=>zahl(t,a.map(([q,v])=>[q,v])),lx=F([[0,0],[.10,0],[.30,.42],[.54,.42],[.68,-.02],[.84,-.02],[1.02,.42],[1.26,.42],[1.40,-.02],[1.62,0],[2.4,0],[2.52,.16],[3.0,.16],[3.2,0]]),rx=F([[0,0],[.22,0],[.36,.16],[.48,.16],[.66,-.42],[.90,-.42],[1.04,.16],[1.20,.16],[1.38,-.42],[1.5,-.42],[1.64,0],[2.4,0],[2.52,-.26],[3.0,-.26],[3.2,0]]);
    const heb=.20*(ab(.10,.30)+ab(.54,.68)+ab(.84,1.02)+ab(1.26,1.40)),hebR=.20*(ab(.22,.36)+ab(.48,.66)+ab(.90,1.04)+ab(1.20,1.38)+ab(2.40,2.54));schritte(r,{L:[lx,heb,0],R:[rx,hebR,0]});
    r.root.rotation.y=dreh_;if(t>1.98&&t<2.42){const h=Math.sin((t-1.98)/.44*PI)*.10;r.hips.position.y+=h;r.tritt.L[1]+=h;r.tritt.R[1]+=h*2.2}
    for(const q of['L','R'])if(t>1.6&&t<2.34){const a=t*17+(q==='L'?0:PI);r.arm[q].h[1]+=Math.sin(a)*.13;r.arm[q].h[2]+=Math.cos(a)*.10}}};

/* Rückennummer: umdrehen, mit beiden Daumen auf Name und Nummer zeigen, über die Schulter grinsen, Hand aufs Wappen */
JUBEL.cel_trikot={T:3.2,bild:1.34,kam:[[0,0,1,0,0],[.35,0,1.04,0,0],[.78,0,1.12,-.05,0],[1.05,0,1.46,-.22,.03,'hart'],[1.42,0,1.46,-.22,-.03],[1.85,0,1.44,-.22,.02],[2.25,0,1.06,0,0],[2.6,-.10,1.24,.05,0],[3.2,0,1,0,0]],
  D:{breit:1.3,y:[[0,0],[.22,-.14],[.40,.05],[.78,-.12,'hart'],[.98,.02],[1.14,-.08,'hart'],[1.30,.02],[1.46,-.08,'hart'],[1.62,.02],[2.0,-.10],[2.3,.02],[2.52,-.06,'hart'],[3.2,0]],sp:[[0,0],[.22,.12],[.78,-.04],[1.9,-.06],[2.3,0],[2.54,-.08],[3.2,0]],sw:[[0,0],[.8,0],[1.04,-.22],[1.80,-.22],[2.0,0],[3.2,0]],kw:[[0,0],[.74,0],[1.0,-1.30],[1.80,-1.30],[2.0,0],[3.2,0]],kp:[[0,0],[.22,.10],[.9,-.04],[1.7,-.08],[2.3,0],[2.54,-.12],[3.2,0]],kr:[[0,0],[.8,0],[1.04,-.10],[1.82,-.10],[2.0,0],[2.6,.08],[3.2,0]],hz:[[0,0],[.8,0],[.98,.08],[1.14,-.08],[1.30,.08],[1.46,-.08],[1.62,.08],[1.85,0],[3.2,0]],
    R:[[0,'ruhe'],[.22,'seit'],[.70,'weit'],[.96,'daumen','hart'],[1.14,'daumen2'],[1.30,'daumen'],[1.46,'daumen2'],[1.62,'daumen'],[1.84,'daumen'],[2.1,'seit'],[2.34,'seit'],[2.54,'herz','hart'],[3.0,'herz'],[3.2,'ruhe']],L:[[0,'ruhe'],[.22,'seit'],[.70,'weit'],[.96,'daumen','hart'],[1.14,'daumen2'],[1.30,'daumen'],[1.46,'daumen2'],[1.62,'daumen'],[1.84,'daumen'],[2.1,'seit'],[2.34,'tief'],[2.54,'stoss','hart'],[3.0,'stoss'],[3.2,'ruhe']],gl:[[0,.6],[.9,.8],[3.2,.9]],gr:[[0,.6],[.9,.8],[2.3,.8],[2.5,.3],[3.2,.4]],
    m:[[0,'grinsen'],[.2,'cool'],[.8,'cool'],[1.0,'stolz'],[1.9,'stolz'],[2.2,'luft'],[2.5,'jubel','hart'],[3.2,'grinsen']]},
  f(r,t){lauf(r,t,this.D);r.root.rotation.y=PI*(zahl(t,[[0,0],[.22,-.04],[.76,.94],[.96,.90],[1.80,.90],[2.30,2],[3.2,2]]));const ab=(a,b)=>t>a&&t<b?Math.sin((t-a)/(b-a)*PI):0;schritte(r,{L:[0,.22*(ab(.24,.48)+ab(1.88,2.08)),0],R:[0,.22*(ab(.46,.74)+ab(2.06,2.28)),0]})}};


/* Konfettikanone: Ohren zuhalten, Rumms, Kamelle werfen, eine selbst fangen */
{const DUM=new T.Object3D(),KP=[1.50,0,.55],NEIG=-.16,PENG=1.02;
JUBEL.cel_konfetti={T:3.6,bild:1.30,kam:[[0,0,1,0,0],[.7,.05,1.06,-.08,0],[1.0,.05,1.10,-.08,0],[1.08,0,.90,.18,.03,'hart'],[1.7,0,.94,.12,0],[2.2,-.08,1.12,.22,0],[2.72,-.08,1.24,.26,0],[3.6,0,1,0,0]],
  D:{breit:1.25,y:[[0,0],[.35,-.10],[.95,-.30],[1.05,.04,'hart'],[1.5,-.18],[1.66,.06,'hart'],[1.95,-.12],[2.10,.06,'hart'],[2.5,.04],[2.66,-.14,'hart'],[2.9,-.03],[3.6,0]],sp:[[0,0],[.95,.16],[1.05,-.20,'hart'],[1.5,.18],[1.66,-.16,'hart'],[1.95,.14],[2.1,-.14,'hart'],[2.66,-.08],[3.6,0]],
    sr:[[0,0],[.35,-.10],[.95,-.16],[1.1,.10,'hart'],[1.5,0],[3.6,0]],kp:[[0,0],[.95,.12],[1.08,-.16,'hart'],[1.6,0],[2.2,-.42],[2.62,-.46],[2.72,.05,'hart'],[3.6,0]],kw:[[0,.1],[.4,.45],[.95,-.20],[1.2,.25],[1.7,0],[3.6,0]],kr:[[0,0],[.95,-.12],[1.2,0],[3.6,0]],
    L:[[0,'huefte'],[.42,'ohr'],[1.05,'ohr'],[1.24,'vau','hart'],[1.48,'schoepf'],[1.66,'vau','hart'],[1.9,'schoepf'],[2.10,'vau','hart'],[2.4,'tief'],[2.7,'huefte'],[3.6,'huefte']],R:[[0,'ruhe'],[.42,'ohr'],[1.05,'ohr'],[1.24,'vau','hart'],[1.48,'schoepf'],[1.66,'vau','hart'],[1.9,'schoepf'],[2.10,'vau','hart'],[2.4,'tief'],[2.76,'stoss','hart'],[3.2,'stoss'],[3.6,'ruhe']],
    gl:[[0,.8],[.4,.1],[1.1,.1],[1.5,.8],[1.66,0],[1.9,.8],[2.1,0],[2.7,.9],[3.6,.9]],gr:[[0,.8],[.4,.1],[1.1,.1],[1.5,.8],[1.66,0],[1.9,.8],[2.1,0],[2.7,.9],[3.6,.9]],
    m:[[0,'grinsen'],[.4,'zittern'],[1.0,'zittern'],[1.05,'staunen','hart'],[1.26,'jubel','hart'],[2.12,'jubel'],[2.24,'staunen'],[2.62,'staunen'],[2.68,'luft','hart'],[2.96,'luft'],[3.08,'jubel','hart'],[3.6,'grinsen']]},
  f(r,t){lauf(r,t,this.D);const h=sprung(t,1.03,1.44,.46);if(h)luft(r,h,.34,.4);
    if(t>.36&&t<1.06){frisch(r);const k=sst(.36,.5,t);for(const[s,g]of[['L',1],['R',-1]]){const q=r.root.worldToLocal(r.teile.kopf.localToWorld(V(g*1.12,-.05,.16)));greif(r,s,r.root.localToWorld(q),k*(1-sst(1.03,1.06,t)))}}
    r.schell=t>1&&t<3.3?Math.sin(t*22)*Math.exp(-((t-1)%.6)*3):0;
    const k=ding(r,'kanone'),rs=t>PENG?Math.exp(-(t-PENG)*5)*Math.cos((t-PENG)*16):0,rein=1-sst(0,.30,t);k.position.set(KP[0]+rein*3+.22*rs,0,KP[2]);k.rotation.y=-.28;k.rohr.rotation.set(.12,0,NEIG+.10*rs);k.rohr.scale.set(1+.16*rs,1-.20*rs,1+.16*rs);k.funke.visible=t<PENG;k.funke.scale.setScalar(.07+.04*Math.sin(t*50));
    const ko=ding(r,'konfetti'),u=t-PENG,M0=V(KP[0]+.30,1.75,KP[2]+.1);ko.visible=u>0;if(u>0){for(const q of ko.st){const dz=1-Math.exp(-u*2.6),w=q.v*dz/2.6,ri=(-.62+q.s*1.02),x=M0.x+Math.sin(ri-.12)*w*1.35,y=M0.y+Math.cos(ri)*w*1.5-(.75+q.d*.5)*Math.max(0,u-.18)*1.35,z=M0.z-.3+Math.sin(q.a)*w*.35;const D=DUM;D.position.set(x+Math.sin(u*5+q.a)*.10,Math.max(.03,y),z);if(y>.03)D.rotation.set(q.r*u,q.r*u*.7,q.a);else D.rotation.set(-PI/2,0,q.a);D.scale.setScalar(Math.min(1,u*10));D.updateMatrix();ko.z[q.k].setMatrixAt(q.i,D.matrix)}for(const m of ko.z)m.instanceMatrix.needsUpdate=true;
      ko.sl.forEach((q,i)=>{const w=q.v*(1-Math.exp(-u*2.8))/2.8,ex=M0.x+Math.sin(q.a-.35)*w*1.3,ey=M0.y+Math.cos(q.a*.8)*w*1.25-u*u*.5,P=Array.from({length:14},(_,j)=>{const s=j/13;return V(mix(M0.x+(ex-M0.x)*.45*Math.min(1,u*2),ex,s)+Math.sin(j*1.5)*.10,mix(M0.y+(ey-M0.y)*.45*Math.min(1,u*2),ey,s)+Math.cos(j*1.5)*.10,M0.z+Math.sin(j+i)*.1)});bend(q.t,new T.CatmullRomCurve3(P),0,1,()=>.026,.4)})}
    r.danach=()=>{const ka=ding(r,'kamelle');ka.visible=t>1.62;ka.st.forEach((b,i)=>{if(i===11){const m=mund(r,.78,-.32),a=2.10,e=2.66,v=(t-a)/(e-a);b.visible=v>0&&v<1;const s=handOrt(r,'R');b.position.set(mix(-1.3,m.x,v),mix(4.6,m.y,v)+3.0*v*(1-v),mix(.6,m.z+.05,v));b.rotation.set(t*7,0,t*9);b.scale.setScalar(1.25);return}
      const w=i<6?0:1,a=[1.63,2.07][w],v=t-a;b.visible=v>0&&v<1.1;const g=i%2?1:-1,q=((i*7)%5)/5;const y=3.7+(2.4+q*1.6)*v-5.2*v*v;b.visible=b.visible&&y>.1;b.position.set(g*(1.05+(.9+q*1.5)*v),y,.3+(1.2+q*2)*v);b.rotation.set(v*8+i,0,v*11+i)})}}}}

const NEU=['cel_konfetti','cel_prost','cel_ritt','cel_pokal','cel_mikro','cel_tanz','cel_trikot'];
// In die Tanzliste einhängen. Andere Figuren zeigen einen ähnlichen vorhandenen Jubel
const PO=A3D.POSE;for(const k of[...NEU,'cel_pokalhoch']){PO[k]=(r,t)=>r.rund?A3D_H.spiel(r,k,t):PO.cel_crowd(r,t)}

/* ---------- Kamera ----------
   Schlüsselbilder: Zeit, Schwenk um die Figur, Nähe, Höhe, Neigung. Die ersten elf bekommen hier ihre Fahrt */
const KAM={cel_fist:[[0,0,1,0,0],[.5,.22,1.08,-.05,0],[.68,-.12,1.02,.12,-.05,'hart'],[1.12,-.10,1.06,.1,-.03],[1.4,.12,1.30,.18,.03],[2.4,.06,1.26,.18,0],[3.2,0,1,0,0]],cel_nod:[[0,0,1,0,0],[.6,.16,1.22,.18,0],[1.7,.02,1.34,.26,0],[2.1,-.14,1.46,.34,.02,'hart'],[2.6,-.12,1.44,.34,0],[3.2,0,1,0,0]],
  cel_jump:[[0,0,1,0,0],[.52,0,1.12,-.15,0],[.72,0,.96,.25,.03,'hart'],[1.2,0,1.0,0,0],[1.6,.14,1.12,-.1,0],[1.8,.1,1,.1,-.03,'hart'],[2.5,0,1.1,.1,0],[3.2,0,1,0,0]],cel_spin:[[0,0,1,0,0],[.42,.1,1.1,0,0],[1.7,-.24,1.06,0,0],[1.95,0,1.2,.1,.05,'hart'],[2.6,0,1.14,.1,-.02],[3.2,0,1,0,0]],
  cel_flex:[[0,0,1,0,0],[.78,0,1.1,-.05,0],[.96,-.16,1.28,.1,.03,'hart'],[1.5,-.1,1.32,.12,0],[1.92,.26,1.24,.1,-.04,'hart'],[2.5,.22,1.28,.1,0],[2.8,0,1.12,-.05,0],[3.6,0,1,0,0]],cel_crowd:[[0,0,1,0,0],[.5,.2,1.24,.12,.04],[1.2,.24,1.3,.14,.04],[1.6,0,1,.05,0,'hart'],[2.6,0,1.06,.08,0],[3.2,0,1,0,0]],
  cel_slide:[[0,.2,1,-.1,0],[.7,-.1,1.14,-.45,0],[.86,-.2,1.24,-.40,.05,'hart'],[1.7,-.08,1.3,-.36,0],[2.0,.1,1.36,-.34,-.03],[3.2,0,1.1,-.2,0]],cel_fire:[[0,0,1,0,0],[.62,-.1,1.02,.05,-.03,'hart'],[1.02,.1,1.02,.05,.03,'hart'],[1.3,0,1.12,-.1,0],[1.5,0,.95,.2,0,'hart'],[2.4,0,1,.05,0],[3.2,0,1,0,0]],
  cel_ice:[[0,0,1.05,0,0],[.9,0,1.24,.14,0],[1.2,.18,1.2,.15,0],[1.52,.12,1.36,.22,.02,'hart'],[2.08,-.14,1.4,.3,-.02,'hart'],[2.7,-.1,1.4,.3,0],[3.2,0,1,0,0]],cel_snow:[[0,0,1,0,0],[1,.22,1.08,0,0],[1.9,-.2,1.08,0,0],[2.3,0,1.14,-.1,0],[3.2,0,1,0,0]],cel_crown:[[0,0,1,.1,0],[.55,0,1,.15,0],[.76,0,1.14,0,.02,'hart'],[1.2,.14,1.3,.25,0],[2.4,-.12,1.34,.25,0],[3.2,0,1,0,0]]};
for(const k in KAM)if(JUBEL[k])JUBEL[k].kam=KAM[k];
/* Stellt die Kamera für ein Bild. feld: Breite und Höhe der ganzen Fläche; die Figur steht im selben Kasten wie bisher */
const AB=15,HH=3.52,MY=2.86;
A3D_H.kamera=(cam,id,t,W,H,o={})=>{const K=JUBEL[id]?.kam,[w,n,y,r]=K&&!o.ruhig?kurve(t%JUBEL[id].T,K):[0,1,0,0],k=o.k??1,b=Math.min(W,460,H*.80),h=b*1.25,un=o.eng?0:H*.04+Math.min(H*.08,Math.max(0,(H-h)*.16)),zo=1+(n-1)*k,yy=MY+y*k*1.6+(o.eng?-.05:0),a=w*k;
  cam.fov=2*Math.atan(HH/AB/zo)*180/PI;cam.aspect=.8;cam.position.set(Math.sin(a)*AB,yy+.25+Math.abs(w)*k*.8,Math.cos(a)*AB);cam.up.set(Math.sin(r*k),Math.cos(r*k),0);cam.lookAt(0,yy,0);const s=o.wucht||0;cam.setViewOffset(b,h,-(W-b)/2+s*b*.012,-(H-h-un)+s*b*.02,W,H)};

/* ---------- Bühne ----------
   Boden als große Scheibe und zwei wandernde Scheinwerfer in der Farbe des Jubels. Keine Schattenkarten, das hält Handys kühl */
const bodenBild=new Map();function boden(c){if(bodenBild.has(c))return bodenBild.get(c);const S=512,e=document.createElement('canvas');e.width=e.height=S;const x=e.getContext('2d'),m=S/2;
  for(let i=0;i<20;i++){x.beginPath();x.moveTo(m,m);x.arc(m,m,m*.80,(i-.5)*PI/10,(i+.5)*PI/10);x.fillStyle=i%2?'#3d56ad':'#1c2b6e';x.fill()}
  const ring=(r,b,f)=>{x.beginPath();x.arc(m,m,m*r,0,7);x.lineWidth=m*b;x.strokeStyle=f;x.stroke()};ring(.81,.035,c);ring(.50,.02,c);ring(.88,.05,'rgba(255,255,255,.16)');x.beginPath();x.arc(m,m,m*.12,0,7);x.fillStyle=c;x.fill();
  const g=x.createRadialGradient(m,m,m*.1,m,m,m*.95);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.5,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(0,0,0,.25)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,S,S);const t=new T.CanvasTexture(e);t.encoding=T.sRGBEncoding;t.anisotropy=4;bodenBild.set(c,t);if(bodenBild.size>6){const k=bodenBild.keys().next().value;bodenBild.get(k).dispose();bodenBild.delete(k)}return t}
A3D_H.buehne=(sc,farbe='#ffc44d')=>{const g=new T.Group(),geo=new T.CircleGeometry(3.25,64),m=new T.MeshBasicMaterial({map:boden(farbe),transparent:true,toneMapped:false}),d=new T.Mesh(geo,m);d.rotation.x=-PI/2;d.position.y=-.005;d.renderOrder=-2;
  const a=new T.DirectionalLight(farbe,1.1),b=new T.DirectionalLight('#7cc0ff',.9),v=new T.DirectionalLight('#ffffff',.18);v.position.set(0,2,8);g.add(d,a,b,v);sc.add(g);
  // licht: Zeit, farbiger Strahler, blauer Strahler, weißes Licht von vorn (nur Jubel, die es mitbringen)
  return{takt(t,id){const J=JUBEL[id],l=J?.licht?kurve(t%J.T,J.licht):[1,1,1];a.intensity=1.1*l[0];b.intensity=.9*l[1];v.intensity=.18*l[2];a.position.set(-5+Math.sin(t*1.9)*2.2,5,-3);b.position.set(5+Math.sin(t*1.6+1)*2.2,4,-3.5);const u=Math.min(1,t/.25);d.scale.setScalar(.2+.8*(1-(1-u)**3));d.rotation.z=t*.12},ende(){sc.remove(g);geo.dispose();m.dispose()}}};
A3D_H.neueJubel=NEU;
})();
