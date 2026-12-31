/* 180's: verdiente Stücke und neue Formen für die Packs.
   Kronen, Kränze, Kopfschmuck, Umhänge, ein Jubel, dazu Proben für Schuhe, Zubehör, Flight, Board und Rahmen.
   VERDIENT steht wie jeder Artikel im Katalog, ohne Preis: nie im Shop zu kaufen, nie im Pack. PROBEN sind nur Entwürfe und stehen nicht im Katalog. */
(function(){
if(!window.THREE||!window.A3D_H?.extra)return;
const T=THREE,{lauf,mix,sst,mat,M,sph,tube,bend,gold,luft,sprung,ball,fill,smooth}=A3D_H.werk,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,JUBEL=A3D_H.JUBEL,BAU=A3D_H.BAU;
const lin=c=>new T.Color(c).convertSRGBToLinear(),leucht=(c,o={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...o}),metall=(c,r=.28,m=.38)=>new T.MeshStandardMaterial({color:lin(c),roughness:r,metalness:m});
const greif=(...a)=>A3D_H.werk.greif?.(...a),welt=(r,x,y,z)=>r.root.localToWorld(V(x,y,z));
const zufall=(i,n)=>((Math.sin(i*127.1+n*311.7)*43758.5453)%1+1)%1;

const VERDIENT=[
  // 180er-Reihe
  {id:'hd_v_bronze',t:'head',n:'Bronzekrone',c:'ach',stufe:'v180.1',p:null,r:1,k:'v_bronze',c1:'#e8a468'},
  {id:'hd_v_silber',t:'head',n:'Silberkrone',c:'ach',stufe:'v180.2',p:null,r:2,k:'v_silber',c1:'#f1f5fa'},
  {id:'cel_drei',t:'cel',n:'Dreierregen',c:'ach',stufe:'v180.3',p:null,r:2,d:'Drei Riesenpfeile schlagen ein: links, rechts, hinten. Der letzte hebt die Figur in die Luft.'},
  {id:'hd_v_gold',t:'head',n:'Goldkrone mit Steinen',c:'ach',stufe:'v180.4',p:null,r:3,k:'v_gold',c1:'#ffcb45'},
  {id:'sh_v_koenig',t:'shirt',n:'Königsumhang',c:'ach',stufe:'v180.5',p:null,r:3,c1:'#f4ead2',c2:'#a3122a',c3:'#f0b52f',c4:'#7d0c20',c5:'#f0b52f',pat:'umhang',w:'krone',saum:'pelz'},
  // Finish-Reihe
  {id:'hd_v_lorbeer',t:'head',n:'Lorbeerkranz',c:'ach',stufe:'fin100.1',p:null,r:1,k:'kranz',st:1,c1:'#3f9a4a'},
  {id:'hd_v_silberkranz',t:'head',n:'Silberkranz',c:'ach',stufe:'fin100.2',p:null,r:2,k:'kranz',st:2,c1:'#d3dce6'},
  {id:'hd_v_goldkranz',t:'head',n:'Goldkranz',c:'ach',stufe:'fin100.3',p:null,r:3,k:'kranz',st:3,c1:'#ffcb45'},
  {id:'bd_v_finish',t:'board',n:'Finish-Board',c:'ach',stufe:'fin100.4',p:null,r:3,th:{dark:'#10291f',light:'#f0e4c0',red:'#c79a2e',green:'#1c7a4c',wire:'#e9c869',rim:'#0a1a13',num:'#fff6da',deko:'lorbeer'}},
  // Höhepunkte
  {id:'sh_v_finish',t:'shirt',n:'Umhang Hohes Finish',c:'ach',stufe:'fin150.1',p:null,r:3,c1:'#12302a',c2:'#0f6b58',c3:'#ffd35a',c4:'#d8432f',c5:'#ffd35a',pat:'umhang',w:'doppel',saum:'zacken'},
  {id:'hd_v_fisch',t:'head',n:'Fischfang 170',c:'ach',stufe:'fin170.1',p:null,r:3,k:'v_fisch',c1:'#2f9fd6'},
  {id:'hd_v_strahlen',t:'head',n:'Strahlenkrone',c:'ach',stufe:'neun.1',p:null,r:3,k:'v_strahlen',c1:'#ffdf7a'},
  // 140er-Reihe
  {id:'ac_v_band',t:'acc',n:'Wurfband 140',c:'ach',stufe:'v140.1',p:null,r:1,k:'v_band',c1:'#5b2f18',c2:'#ffcb45'},
  {id:'ac_v_handschuh',t:'acc',n:'Wurfhandschuh',c:'ach',stufe:'v140.2',p:null,r:2,k:'v_handschuh',c1:'#1f5fd0',c2:'#f1f5fa'},
  {id:'fl_v_doppel',t:'flight',n:'Doppelflügel',c:'ach',stufe:'v140.3',p:null,r:2,k:'v_doppel',c1:'#f3b431',c2:'#b3122e'},
  {id:'ac_v_schiene',t:'acc',n:'Goldener Wurfarm',c:'ach',stufe:'v140.4',p:null,r:3,k:'v_schiene',c1:'#ffcb45',c2:'#8c0f24'},
  // Siege
  {id:'ti_v_sieger',t:'title',n:'Siegertyp',c:'ach',stufe:'siege.1',p:null,r:1},
  {id:'ac_v_schaerpe',t:'acc',n:'Siegerschärpe',c:'ach',stufe:'siege.2',p:null,r:2,k:'v_schaerpe',c1:'#c8202f',c2:'#ffcb45'},
  {id:'ac_v_pokal',t:'acc',n:'Siegerpokal',c:'ach',stufe:'siege.3',p:null,r:3,k:'v_pokal',c1:'#ffcb45',c2:'#3a2416'},
  {id:'sh_v_serie',t:'shirt',n:'Seriensieger',c:'ach',stufe:'siege.4',p:null,r:3,c1:'#14264f',c2:'#c8202f',c3:'#ffcb45',pat:'serie',hinten:1},
  // Schnelle Legs und Average
  {id:'sx_v_fluegel',t:'shoes',n:'Flügelschuhe',c:'ach',stufe:'leg15.1',p:null,r:2,k:'v_fluegel',c1:'#2f7fe0',c2:'#ffcb45'},
  {id:'hd_v_blitz',t:'head',n:'Blitzreif',c:'ach',stufe:'leg12.1',p:null,r:3,k:'v_blitz',c1:'#ffd23c',c2:'#1f3f9c'},
  {id:'ac_v_tacho',t:'acc',n:'Tacho-Gürtel',c:'ach',stufe:'avg80.1',p:null,r:2,k:'v_tacho',c1:'#3a2416',c2:'#ffcb45'},
  {id:'sh_v_hundert',t:'shirt',n:'Hunderter-Trikot',c:'ach',stufe:'avg100.1',p:null,r:3,c1:'#15102e',c4:'#3a1470',c2:'#2fe08b',c3:'#7fe3ff',pat:'hundert',hinten:1}];
const PROBEN=[
  {id:'hd_leucht',t:'head',n:'Leuchtturm',c:'hafen',r:2,wo:'P',k:'leucht',c1:'#d8392f',c2:'#fbf6ea'},
  {id:'sx_plusch',t:'shoes',n:'Plüschpantoffeln',c:'sofa',r:1,wo:'S',p:2200,k:'plusch',c1:'#8a6bc9',c2:'#f5ead2'},
  {id:'ac_koecher',t:'acc',n:'Pfeilköcher',c:'werk',r:1,wo:'S',p:2600,k:'koecher',c1:'#8a4f2a',c2:'#f0b52f'},
  {id:'fl_rochen',t:'flight',n:'Rochen',c:'hafen',r:2,wo:'P',k:'rochen',c1:'#2456a8',c2:'#9fe0f2'},
  {id:'bd_vinyl',t:'board',n:'Schallplatte',c:'musik',r:2,wo:'P',th:{dark:'#141416',light:'#3a3b42',red:'#ff6a3d',green:'#f3c13f',wire:'#6b6d78',rim:'#08080a',num:'#fbf3e0',deko:'vinyl'}},
  {id:'fr_pfeile',t:'frame',n:'Pfeilkranz',c:'werk',r:2,col:['#f0b52f','#d3262f'],form:'pfeile'}];
window.Stuecke={VERDIENT,PROBEN};if(typeof ITEMS!=='undefined')for(const i of VERDIENT)if(!ITEMS.some(q=>q.id===i.id))ITEMS.push(i);

/* ---------- Kronen ----------
   Reif mit Rand oben nach f(Winkel): Höhe über dem Reif. Alle sitzen wie die Krone aus dem Shop, keine berührt Ohren oder Hals */
function reif(m,r0,r1,h0,f,n=144){const c=new T.CylinderGeometry(r1,r0,1,n,6,true),q=c.attributes.position;for(let i=0;i<q.count;i++){const u=q.getY(i)+.5,a=(Math.atan2(q.getX(i),q.getZ(i))+PI*2)%(PI*2),h=h0+f(a),k=mix(r0,r1,u*h/.8);q.setXYZ(i,Math.sin(a)*k,-h0/2+u*h,Math.cos(a)*k)}c.computeVertexNormals();
  // Naht am Zylinder: Normalen angleichen, sonst steht dort eine Linie
  const N=c.attributes.normal,w=n+1;for(let j=0;j<=6;j++){const a=j*w,b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}m.side=T.DoubleSide;return M(c,m)}
const wulst=(r,y,d,m)=>{const o=M(new T.TorusGeometry(r,d,12,64),m,[0,y,0]);o.rotation.x=PI/2;return o},zack=(a,n,v=0)=>{const x=a/(PI*2)*n+v;return 1-Math.abs(x-Math.floor(x)-.5)*2};
const ring=(n,v,f)=>Array.from({length:n},(_,i)=>f((i+v)/n*PI*2,i));
// Kleine Zielscheibe als Zeichen vorne, auf allen verdienten Kronen gleich
const scheibe=(r,y,s,m,c='#b3122e')=>{const g=new T.Group();g.position.set(0,y,r);g.scale.setScalar(s);const d=(q,z,mm)=>{const o=M(new T.CylinderGeometry(q,q,.10,30),mm,[0,0,z]);o.rotation.x=PI/2;g.add(o)};d(1,0,m);d(.76,.05,mat(c,.35));d(.50,.09,m);d(.26,.13,mat(c,.35));return g};
const stein=(p,c,s,go,a)=>{const g=new T.Group();g.position.set(...p);g.rotation.y=a;g.add(M(sph(1,20,14),go,[0,0,-.01],[s*1.32,s*1.45,s*.5]),M(sph(1,20,14),mat(c,.12),[0,0,.025],[s,s*1.12,s*.72]));return g};
const KRONE={
  // Bronze: niedrig, runde Bögen, schlicht
  v_bronze(it){const g=new T.Group(),m=metall(it.c1,.38),d=metall('#b06a34',.45);g.add(reif(m,.64,.72,.24,a=>.20*Math.sqrt(Math.max(0,Math.sin(((a/(PI*2)*7+.5)%1)*PI)))),wulst(.645,-.12,.055,d),wulst(.67,.08,.022,d));ring(7,.5,a=>g.add(M(sph(1,12,10),d,[Math.sin(a)*.675,-.02,Math.cos(a)*.675],[.040,.040,.03])));g.add(scheibe(.70,.08,.15,d,'#e9a868'));return g},
  // Silber: hoch, schlanke Zacken mit Perlen, gedrehter Reif
  v_silber(it){const g=new T.Group(),m=metall(it.c1,.24),d=metall('#aab8c8',.35);g.add(reif(m,.63,.82,.24,a=>{const v=1-Math.min(1,Math.min(a,PI*2-a)/.45);return .10+(.50+.16*v)*Math.pow(zack(a,8,.5),1.25)}),wulst(.64,-.12,.052,d),wulst(.665,.10,.030,d));
    ring(30,0,a=>{const o=M(new T.CapsuleGeometry(.020,.10,4,8),m,[Math.sin(a)*.665,-.01,Math.cos(a)*.665]);o.rotation.set(0,a,.6);g.add(o)});ring(8,0,(a,i)=>g.add(M(sph(1,16,12),mat('#f7fbff',.15),[Math.sin(a)*.82,.76+(i?0:.16),Math.cos(a)*.82],[.070,.070,.070])));ring(8,.5,a=>g.add(stein([Math.sin(a)*.70,.10,Math.cos(a)*.70],'#2f7fe0',.05,d,a)));g.add(scheibe(.72,.12,.15,d,'#2f7fe0'));return g},
  // Gold: geschlossen, rotes Futter, Bügel mit Perlen, Zacken in Flight-Form, große Steine
  v_gold(it){const g=new T.Group(),m=metall(it.c1,.24),d=metall('#f0a92c',.3);g.add(reif(m,.65,.74,.34,()=>.02),wulst(.66,-.17,.062,d),wulst(.70,.19,.045,d),M(new T.SphereGeometry(1,40,20,0,PI*2,0,PI/2),mat('#a3122a',.9),[0,.12,0],[.66,.56,.66]));
    const fl=new T.Shape();fl.moveTo(0,-.05);fl.lineTo(.17,.16);fl.lineTo(.15,.34);fl.lineTo(0,.46);fl.lineTo(-.15,.34);fl.lineTo(-.17,.16);const fg=new T.ExtrudeGeometry(fl,{depth:.05,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:2});
    ring(8,0,(a,i)=>{const o=new T.Group(),k=i%2?.8:1.05;o.position.set(Math.sin(a)*.71,.20,Math.cos(a)*.71);o.rotation.set(.16,a,0,'YXZ');o.add(M(fg,m,[0,0,-.025],[k,k,1]),M(sph(1,14,12),mat(i%2?'#17885a':'#d3262f',.12),[0,i%2?.17:.23,.05],[.055,.07,.03]));g.add(o)});
    ring(4,0,a=>{const b=tube(30,10);bend(b,new T.CatmullRomCurve3([[.70,.30],[.80,.62],[.66,.94],[.34,1.08],[0,1.02]].map(([r,y])=>V(Math.sin(a)*r,y,Math.cos(a)*r))),0,1,()=>.052,.7);g.add(M(b,m));for(const[r,y]of[[.785,.66],[.70,.88],[.50,1.03]])g.add(M(sph(1,12,10),mat('#fff8e6',.2),[Math.sin(a)*(r+.05),y+.02,Math.cos(a)*(r+.05)],[.048,.048,.048]))});
    g.add(M(sph(1,24,18),m,[0,1.14,0],[.14,.13,.14]),M(new T.OctahedronGeometry(1,0),mat('#3f8cff',.08),[0,1.36,0],[.10,.14,.10]));
    ring(8,.5,(a,i)=>g.add(stein([Math.sin(a)*.705,.01,Math.cos(a)*.705],['#d3262f','#1f6fe0','#17985f','#8a3fd0'][i%4],.085,d,a)));g.add(scheibe(.72,.01,.17,d));return g},
  // Neun Strahlen für neun Pfeile
  v_strahlen(it){const g=new T.Group(),m=metall(it.c1,.18,.5),w=metall('#fff3cf',.2,.4);m.emissive=new T.Color('#5a3200');g.add(reif(w,.63,.70,.22,()=>.02),wulst(.64,-.11,.05,m),wulst(.68,.13,.04,m));const S=[];
    for(let i=0;i<9;i++){const a=(i-4)/4*1.72,h=i%2?.78:i===4?1.24:1.06,p=new T.Group();p.position.set(Math.sin(a)*.66,.10,Math.cos(a)*.30-.18);p.rotation.set(-.10,0,-a*.56);const s=M(new T.OctahedronGeometry(1,0),leucht('#fff6c8'),[0,h+.06,0],[.10,.16,.06]);p.add(M(new T.ConeGeometry(.10,h,4),m,[0,h/2,0],[1,1,.55]),s);g.add(p);S.push({s,i})}
    g.add(scheibe(.70,.02,.18,m));g.strahl=t=>S.forEach(({s,i})=>{const k=1+.25*Math.sin(t*3.2+i*.9);s.scale.set(.10*k,.16*k,.06)});return g}};

/* ---------- Kränze: Blätter auf einer Bahn um den Kopf, wie ein Stirnband, die Haare schauen oben heraus ---------- */
const blatt=b=>{const g=new T.SphereGeometry(1,12,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=y>0?1-.45*y*y:1;p.setXYZ(i,p.getX(i)*b*k,(y+1)*.5,p.getZ(i)*.16*k+.10*Math.sin((y+1)*1.4))}g.computeVertexNormals();return g};
// Hoher Stern vorn: Der Silberkranz ist auch ganz klein am Umriss zu erkennen
const stern=(m,c)=>{const g=new T.Group(),s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*PI*2,q=i%2?.17:i?.33:.46;s[i?'lineTo':'moveTo'](Math.sin(a)*q,Math.cos(a)*q)}g.add(M(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2}),m,[0,.10,0]),M(sph(1,18,14),mat(c,.12),[0,.10,.08],[.10,.10,.06]));return g};
function kranz(it,put){const st=it.st,N=[0,30,52,66][st],L=new T.InstancedMesh(blatt([0,.42,.30,.46][st]),st===1?mat('#ffffff',.55):metall('#ffffff',.26,.5),N),bg=tube(80,8);put(bg,st===1?mat('#5d4423',.8):metall(it.c1,.4));
  const be=st===2?new T.InstancedMesh(sph(1,12,10),metall('#f4f8fc',.2),14):st===3?new T.InstancedMesh(sph(1,12,10),mat('#d3262f',.15),7):null,mitte=st===3?scheibe(0,0,.17,metall(it.c1,.24)):st===2?stern(metall('#ffffff',.22),'#2f7fe0'):null;
  L.frustumCulled=false;const F=st===1?['#2f8a3f','#4aa94f','#3b984a']:st===2?['#f4f8fc','#d5dee8','#ffffff']:['#ffd257','#f5b530','#ffe08a'];for(let i=0;i<N;i++)L.setColorAt(i,lin(F[i%3]));
  return{L,be,mitte,face(H){const y0=.50,rk=(a,o,y=y0)=>{const yy=y+.17*Math.cos(a),c=Math.sqrt(1-yy*yy);return H(V(Math.sin(a)*c,yy,Math.cos(a)*c),o)},D=new T.Object3D(),X=V(),Y=V(),Z=V(),B=new T.Matrix4(),luecke=st===1?.30:st===2?.10:.14;
    bend(bg,new T.CatmullRomCurve3(Array.from({length:44},(_,i)=>rk(luecke+(PI*2-2*luecke)*i/43,.12))),0,1,()=>.035);
    // Beide Zweige wachsen von hinten nach vorn, die Spitzen zeigen zur Stirn
    for(let i=0;i<N;i++){const s=i%2?1:-1,lag=st===3?3:2,j=Math.floor(i/2),q=Math.floor(j/lag),n=Math.ceil(N/2/lag),r=j%lag,u=(q+.15+(r/lag)*.5)/n,a=s*mix(PI,luecke+.10,u),P=rk(a,.12),nx=rk(a-s*.12,.12),aus=rk(a,.7).sub(P).normalize(),vor=nx.sub(P).normalize(),k=[0,.40,.34,.44][st]*(st===3?(r===1?1.2:1)*mix(.80,1.42,u**2):mix(1.05,.86,u));
      const heb=st===3?[-.30,1.25,.55][r]:st===2?[-.62,.72][r]:[-.38,.80][r];Y.copy(vor).addScaledVector(V(0,1,0),heb).addScaledVector(aus,.34).normalize();Z.copy(aus).addScaledVector(Y,-aus.dot(Y)).normalize();X.crossVectors(Y,Z);B.makeBasis(X,Y,Z);D.quaternion.setFromRotationMatrix(B);D.position.copy(P);D.scale.setScalar(k);D.updateMatrix();L.setMatrixAt(i,D.matrix)}L.instanceMatrix.needsUpdate=true;
    if(be){const n=be.count;for(let i=0;i<n;i++){const a=(i+.5)/n*PI*2;D.position.copy(rk(a,.20,y0+(st===2?(i%2?.05:-.05):.04)));D.quaternion.identity();D.scale.setScalar(st===2?.055:.062);D.updateMatrix();be.setMatrixAt(i,D.matrix)}be.instanceMatrix.needsUpdate=true}
    if(mitte){mitte.position.copy(rk(0,.20,y0+.02));mitte.rotation.x=st===2?-.22:-.42}}}}

/* ---------- Kopfschmuck zur 170: Wellenkappe, aus der ein Goldfisch springt ---------- */
function fisch(){const g=new T.Group(),f=mat('#f0642c',.45,{side:T.DoubleSide}),K=tube(40,24);bend(K,new T.CatmullRomCurve3([V(-.62,.02,0),V(-.32,.30,0),V(.10,.40,0),V(.52,.22,0),V(.74,-.02,0)]),0,1,s=>.30*Math.pow(Math.max(0,Math.sin(Math.min(1,s*1.02+.04)*PI*.93+.10)),.62)*mix(.42,1.06,sst(0,.55,s)),.72);g.add(M(K,mat('#ffb02e',.35)));
  const fl=(P,o)=>{const s=new T.Shape();P.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));const m=M(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.015,bevelSegments:2}),f);m.position.set(...o);m.position.z-=.025;g.add(m);return m};
  fl([[0,0],[-.40,.34],[-.24,0],[-.46,-.28]],[-.58,.02,0]);fl([[-.36,-.02],[-.34,.12],[-.24,.24],[-.10,.29],[.04,.25],[.18,.15],[.32,-.04]],[.04,.62,0]);for(const s of[-1,1]){const p=fl([[0,0],[-.30,-.10],[-.24,-.30],[.04,-.12]],[.22,.20,s*.24]);p.rotation.y=-s*.7;
    g.add(M(sph(1,20,16),mat('#fffdf6',.2),[.50,.27,s*.20],[.105,.115,.07]),M(sph(1,14,12),mat('#1a1410',.2),[.535,.275,s*.255],[.055,.062,.03]))}
  const mu=M(new T.TorusGeometry(.075,.030,10,20),mat('#e8452f',.4),[.755,-.01,0]);mu.rotation.y=PI/2;g.add(mu);return g}
function welle(it,put){const m=mat(it.c1,.35),hell=mat('#eafaff',.4),k=ball(64,48),F=fisch();put(k,m);const saum=tube(80,12);put(saum,hell);const kr=ring(9,.5,a=>({a,m:put(tube(20,12),m),s:put(sph(1,12,10),hell)})),tr=ring(5,0,()=>M(sph(1,14,12),mat('#bfeaff',.1)));
  return{g:[F,...tr],F,face(H){const kante=.50,rk=(a,o,y)=>{const yy=y+.20*Math.cos(a),c=Math.sqrt(1-yy*yy);return H(V(Math.sin(a)*c,yy,Math.cos(a)*c),o)};fill(k,d=>{const l=kante-.10+.20*d.z;return H(d,mix(-.2,.15+.03*Math.sin(d.x*9+d.z*7),sst(l+.01,l+.09,d.y)))});smooth(k,64,48);
    bend(saum,new T.CatmullRomCurve3(ring(60,0,a=>rk(a,.17,kante-.04+.035*Math.sin(a*9))),true),0,1,()=>.095);
    // Schaumkronen rollen nach außen
    for(const{a,m,s}of kr){const A=rk(a,.10,kante+.10),aus=V(Math.sin(a),0,Math.cos(a)),q=V(Math.cos(a),0,-Math.sin(a)),P=[A,A.clone().add(V(0,.26,0)),A.clone().add(V(0,.42,0)).addScaledVector(aus,.12).addScaledVector(q,.06),A.clone().add(V(0,.34,0)).addScaledVector(aus,.27).addScaledVector(q,.12)];bend(m.geometry,new T.CatmullRomCurve3(P),0,1,t=>mix(.22,.05,t));s.position.copy(P[3]);s.scale.setScalar(.075)}
    const o=H(V(0,1,0),.10);F.position.copy(o).add(V(-.02,.24,.02));F.rotation.set(0,-.42,.10);F.scale.setScalar(.94);tr.forEach((t,i)=>{t.position.copy(o).add(V(Math.sin(i*2.4)*.72,.30+.22*(i%3),Math.cos(i*2.4)*.45));t.scale.setScalar(.045+.016*(i%3))})}}}
/* ---------- Leuchtturm auf dem Kopf: Fels, gestreifter Turm, Licht dreht sich ---------- */
function leuchtturm(it,put){const g=new T.Group(),k=ball(48,36),du=mat('#2a3440',.6);put(k,mat('#6f7a86',.9));const c=document.createElement('canvas');c.width=16;c.height=128;const x=c.getContext('2d');for(let i=0;i<4;i++){x.fillStyle=i%2?it.c2:it.c1;x.fillRect(0,i*32,16,32)}const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx._eigen=true;
  g.add(M(new T.CylinderGeometry(.26,.40,1.0,36,1),mat('#ffffff',.6,{map:tx}),[0,.50,0]),M(new T.CylinderGeometry(.36,.33,.08,32),du,[0,1.04,0]),M(new T.CylinderGeometry(.19,.19,.28,20),leucht('#ffe99a'),[0,1.22,0]),M(new T.ConeGeometry(.31,.26,32),mat(it.c1,.5),[0,1.49,0]),M(sph(1,12,10),gold('#f0b52f'),[0,1.64,0],[.05,.05,.05]));
  ring(8,0,a=>g.add(M(new T.CylinderGeometry(.013,.013,.30,6),du,[Math.sin(a)*.24,1.22,Math.cos(a)*.24])));const tu=M(new T.BoxGeometry(.15,.24,.05),du,[0,.14,.385]);tu.rotation.x=-.14;g.add(tu,M(sph(1,14,12),leucht('#ffe99a'),[0,.62,.315],[.05,.065,.03]));
  const li=new T.Group();li.position.y=1.22;for(const s of[-1,1]){const q=M(new T.ConeGeometry(.13,.62,24),leucht('#ffe99a'),[s*.48,0,0]);q.rotation.z=s*PI/2;li.add(q)}g.add(li);g.li=li;
  g.kappe=H=>{fill(k,d=>{const l=.44+.20*d.z,b=.05*Math.sin(d.x*11+d.y*5)*Math.cos(d.z*9);return H(d,mix(-.2,.15+b,sst(l+.01,l+.10,d.y)))});smooth(k,48,36);g.position.copy(H(V(0,1,0),.04));g.scale.set(.92,.76,.92)};return g}

/* ---------- Bausteine je Art ----------
   TEIL[Art][Form](Artikel,G) baut ein Stück an. G: rig, S (läuft bei jedem Bild mit), hips, W, TS, BL, fem, put, skull, steht.
   Kopfteile geben eine Funktion zurück, die sie auf die Kopfform setzt. */
const TEIL={head:{},acc:{},shoes:{},flight:{},pants:{},shirt:{}},MUSTER=A3D_H.MUSTER={},AERMEL={};
// Gürtel um die Hüfte
const gurt=(G,m,d=.070,y=.24,f=.55)=>{const g=tube(64,10),b=G.fem?.76:.70;bend(g,new T.CatmullRomCurve3(ring(30,0,a=>V(Math.sin(a)*b*G.W,y,Math.cos(a)*.59*G.W*(Math.cos(a)>0?1.10:1))),true),0,1,()=>d,f);G.hips.add(M(g,m));return a=>V(Math.sin(a)*b*G.W,y,Math.cos(a)*.59*G.W*(Math.cos(a)>0?1.10:1))};
// In der freien Hand: Der Unterarm hebt sich etwas, das Teil bleibt aufrecht. Beim Jubel ist die Hand frei und das Teil weg
const TRAG={e:[.14,-.54,.06],h:[.12,-.42,.58]},trag=(G,g,o={})=>{const{rig}=G,h=rig.handL,q=new T.Quaternion(),q2=new T.Quaternion(),alt=rig.sync,a={...TRAG,...o.arm};let da=false;h.add(g);g.position.set(...(o.p||[0,-.20,.06]));const dr=new T.Quaternion().setFromEuler(new T.Euler(...(o.r||[0,0,0])));
  rig.sync=()=>{da=rig._t==null&&!rig.own;if(da)rig.arm.L=a;alt()};
  G.S.push(()=>{g.visible=da;if(!da)return;rig.gripL(o.griff??.85);h.getWorldQuaternion(q).invert();rig.spine.getWorldQuaternion(q2);g.quaternion.copy(q.multiply(q2)).multiply(dr);g.updateMatrixWorld(true)})};
const bildchen=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;t._eigen=true;return t};
// Farbbild auf Ärmel oder Hosenbeine, oben ist Schulter oder Hüfte
const bekleben=(G,teil,f)=>{for(const o of G.rig.root.children){if(!o.isMesh||G.rig.teilVon(o)!==teil||o.geometry.type==='TorusGeometry')continue;const l=o.position.x,t=bildchen(64,128,x=>f(x));t.wrapS=T.RepeatWrapping;o.material=mat('#dedad8',.85,{map:t})}};
const schrift=(x,t,a,b,g,f,r)=>{x.font=`900 ${g}px "Anton 180","Anton",sans-serif`;x.textAlign='center';x.textBaseline='middle';if(r){x.lineWidth=g*.12;x.lineJoin='round';x.strokeStyle=r;x.strokeText(t,a,b)}x.fillStyle=f;x.fillText(t,a,b)};
const pokalForm=(x,a,b,s,f)=>{x.save();x.translate(a,b);x.scale(s,s);x.fillStyle=f;x.strokeStyle=f;x.lineWidth=.14;x.beginPath();x.moveTo(-.62,-1);x.lineTo(.62,-1);x.bezierCurveTo(.6,-.1,.3,.16,.12,.26);x.lineTo(.12,.6);x.lineTo(.42,.72);x.lineTo(.42,.95);x.lineTo(-.42,.95);x.lineTo(-.42,.72);x.lineTo(-.12,.6);x.lineTo(-.12,.26);x.bezierCurveTo(-.3,.16,-.6,-.1,-.62,-1);x.fill();for(const q of[-1,1]){x.beginPath();x.ellipse(q*.66,-.52,.26,.34,0,0,7);x.stroke()}x.restore()};

/* ---------- Verdiente Stücke: 140er, Siege, schnelle Legs, Average ---------- */
// 10 mal 140: breite Ledermanschette am Wurfarm
TEIL.acc.v_band=(i,G)=>{const g=new T.Group(),le=mat(i.c1,.7),go=metall(i.c2,.3),tx=bildchen(256,64,x=>{x.fillStyle=i.c1;x.fillRect(0,0,256,64);for(const u of[64,192])schrift(x,'140',u,34,46,i.c2)});g.add(M(new T.CylinderGeometry(.185,.170,.24,32,1,true),mat('#ffffff',.7,{map:tx,side:T.DoubleSide})),wulst(.187,.12,.024,go),wulst(.172,-.12,.024,go));g.position.y=.13;g.rotation.y=PI/2;G.rig.handR.add(g)};
// 50 mal 140: Wurfhandschuh ohne Fingerkuppen, freie Hand
const handschuh=(h,m,go,g=1)=>{const[pa,...F]=h.children;h.add(M(sph(1,28,20),m,[0,-.12,0],[.172,.205,.220]),M(new T.CylinderGeometry(.19,.155,.20,28),m,[0,.09,0]),wulst(.185,.18,.028,go));for(const f of F.slice(0,4))f.add(M(new T.CapsuleGeometry(.092,.05,6,14),m,[0,-.02,0]))};
TEIL.acc.v_handschuh=(i,G)=>{const h=G.rig.handL,go=metall(i.c2,.3);handschuh(h,mat(i.c1,.75),go);const s=scheibe(0,0,.085,go,i.c1);s.position.set(.17,-.12,0);s.rotation.y=PI/2;h.add(s)};
// 500 mal 140: goldene Armschiene am Wurfarm
TEIL.acc.v_schiene=(i,G)=>{const h=G.rig.handR,go=metall(i.c1,.24),d=metall('#e08a1c',.3),ro=mat(i.c2,.5);handschuh(h,ro,go);for(const[y,r,l]of[[.10,.200,.15],[.22,.215,.15],[.34,.235,.17]]){const k=M(new T.CylinderGeometry(r+.035,r,l,28,1,true),metall(i.c1,.24));k.material.side=T.DoubleSide;k.position.y=y;h.add(k,wulst(r+.035,y+l/2,.020,d))}
  const f=new T.Shape();f.moveTo(0,-.12);f.quadraticCurveTo(.16,.06,.20,.40);f.quadraticCurveTo(.04,.30,-.10,.02);const fg=new T.ExtrudeGeometry(f,{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1});for(const y of[.04,.18]){const o=M(fg,d,[-.22,y,0]);o.rotation.y=PI;h.add(o)}h.add(stein([0,.13,.225],'#d3262f',.055,d,0))};
// 200 mal 140: zwei Flügelpaare hintereinander
TEIL.flight.v_doppel=(i,G)=>{const d=G.rig.dart;for(const q of d.children.filter(c=>c.type==='Group')){for(const o of[...q.children]){q.remove(o);o.geometry.dispose()}for(const[y,k,c]of[[-.16,.72,i.c2],[.13,1,i.c1]]){const s=new T.Shape();s.moveTo(0,-.20*k);s.lineTo(.24*k,.02);s.lineTo(.30*k,.24*k);s.lineTo(0,.14*k);s.lineTo(-.30*k,.24*k);s.lineTo(-.24*k,.02);q.add(M(new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),mat(c,.45),[0,y,-.01]))}}};
// 50 Siege: Schärpe an der Hüfte, Schleife an der Seite
TEIL.acc.v_schaerpe=(i,G)=>{const m=mat(i.c1,.7,{side:T.DoubleSide}),go=metall(i.c2,.3),r=gurt(G,m,.135,.20,.42),P=r(.62),b=new T.Group();b.position.copy(P).multiplyScalar(1.10).setY(.20);b.rotation.y=.62;for(const q of[-1,1]){const l=M(sph(1,20,14),m,[q*.15,.02,.02],[.15,.095,.055]);l.rotation.z=q*.22;b.add(l);const s=new T.Shape();s.moveTo(-.075,0);s.lineTo(.075,0);s.lineTo(.115,-.52);s.lineTo(0,-.43);s.lineTo(-.115,-.52);const e=M(new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),m,[q*.07,-.03,.01+q*.012]);e.rotation.set(-.10,0,q*.17);b.add(e);const f=M(new T.BoxGeometry(.19,.035,.03),go,[q*.142,-.40,.065]);f.rotation.set(-.10,0,q*.17);b.add(f)}b.add(M(sph(1,16,12),go,[0,0,.05],[.075,.075,.05]));G.hips.add(b)};
// 100 Siege: Pokal in der freien Hand
const pokal=(c,d)=>{const g=new T.Group(),m=metall(c,.26,.25),L=new T.LatheGeometry([[0,-.24],[.16,-.24],[.16,-.19],[.06,-.14],[.045,.02],[.10,.08],[.20,.20],[.245,.40],[.255,.52],[.225,.52],[.20,.36],[0,.22]].map(([a,b])=>new T.Vector2(a,b)),36);m.side=T.DoubleSide;g.add(M(L,m),M(new T.CylinderGeometry(.17,.19,.10,28),mat(d,.5),[0,-.28,0]));for(const q of[-1,1]){const h=M(new T.TorusGeometry(.12,.027,10,24,PI*1.15),m,[q*.235,.34,0]);h.rotation.z=q>0?-PI*.58:PI*.43;g.add(h)}g.add(M(new T.OctahedronGeometry(.07,0),metall('#fff3cf',.2),[0,.34,.245]));g.scale.setScalar(1.15);return g};
TEIL.acc.v_pokal=(i,G)=>trag(G,pokal(i.c1,i.c2),{p:[0,-.20,.08]});
// 250 Siege: Trikot mit Pokal auf dem Rücken und Siegesstreifen am Arm
MUSTER.serie=(x,i,W,H)=>{x.fillStyle=i.c1;x.fillRect(0,0,W,H);x.fillStyle=i.c2;for(let k=0;k<3;k++){x.beginPath();x.moveTo(0,H-14-k*26);for(let n=0;n<=16;n++)x.lineTo(n*W/16,H-14-k*26-(n%2?0:16));x.lineTo(W,H-2-k*26);for(let n=16;n>=0;n--)x.lineTo(n*W/16,H-2-k*26-(n%2?0:16));x.fill()}pokalForm(x,128,100,56,i.c3);pokalForm(x,420,72,17,i.c3);x.strokeStyle=i.c2;x.lineWidth=5;for(const q of[-1,1]){x.beginPath();x.arc(128,102,80,PI/2+q*.35,PI/2+q*2.1,q<0);x.stroke()}};
AERMEL.serie=(x,i)=>{x.fillStyle=i.c2;x.fillRect(0,0,64,128);x.fillStyle=i.c3;for(const y of[56,80,104])x.fillRect(0,y,64,11)};
// Leg in 15 Darts: Schuhe mit Flügeln
TEIL.shoes.v_fluegel=(i,G)=>{for(const[s,g]of[['L',1],['R',-1]]){const f=G.rig['foot'+s],go=metall(i.c2,.3),w=mat('#fffaf0',.6);for(const q of[-1,1])for(let k=0;k<3;k++){const o=M(sph(1,16,10),w,[q*(.205+.022*k),.075+.075*k,-.09-.055*k],[.040,.070+.012*k,.20+.035*k]);o.rotation.set(.62-.10*k,-q*.28,0);f.add(o)}f.add(M(new T.TorusGeometry(.205,.03,8,28),go,[0,.11,-.03]));f.children.at(-1).rotation.x=PI/2;const b=M(new T.BoxGeometry(.05,.03,.34),go,[0,.165,.20]);b.rotation.x=.42;f.add(b)}};
// Leg in 12 Darts: Reif mit zwei Blitzen
const blitzForm=k=>{const s=new T.Shape(),p=[[.02,0],[.20,.36],[.10,.34],[.30,.86],[-.08,.42],[.03,.44],[-.16,.06]];p.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x*k,y*k));return new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.022,bevelThickness:.02,bevelSegments:2})};
TEIL.head.v_blitz=(i,G)=>{const b=tube(64,12),B=[-1,1].map(q=>{const o=G.put(blitzForm(1.15),metall(i.c1,.22),G.steht);o.scale.x=q;return{q,o}});G.put(b,mat(i.c2,.6));const s=scheibe(0,0,.13,metall(i.c1,.24),i.c2);G.skull.add(s);return H=>{const rk=(a,o,y=.50)=>{const yy=y+.17*Math.cos(a),c=Math.sqrt(1-yy*yy);return H(V(Math.sin(a)*c,yy,Math.cos(a)*c),o)};bend(b,new T.CatmullRomCurve3(ring(44,0,a=>rk(a,.10)),true),0,1,()=>.085,.6);s.position.copy(rk(0,.17));s.rotation.x=-.42;for(const{q,o}of B){o.position.copy(rk(q*1.05,.08,.56));o.rotation.set(-.12,0,-q*.42)}}};
// Average ab 80: Gürtel mit Tacho
TEIL.acc.v_tacho=(i,G)=>{const le=mat(i.c1,.7),go=metall(i.c2,.26),g=new T.Group(),P=gurt(G,le,.085,.20)(0);const tx=bildchen(160,160,x=>{x.fillStyle='#fbf6ea';x.fillRect(0,0,160,160);const A=k=>PI*.75+k*PI*1.5;x.lineWidth=17;for(const[a,b,c]of[[0,.5,'#8fa0b2'],[.5,.78,'#f3b431'],[.78,1,'#d3262f']]){x.strokeStyle=c;x.beginPath();x.arc(80,80,62,A(a),A(b));x.stroke()}x.strokeStyle='#17120c';x.lineWidth=9;x.beginPath();x.moveTo(80,80);x.lineTo(80+Math.cos(A(.80))*52,80+Math.sin(A(.80))*52);x.stroke();x.fillStyle='#17120c';x.beginPath();x.arc(80,80,13,0,7);x.fill();schrift(x,'80',80,128,38,'#17120c')});
  const r=M(new T.CylinderGeometry(.235,.235,.08,36),go);r.rotation.x=PI/2;g.add(r,M(new T.CircleGeometry(.20,36),mat('#ffffff',.4,{map:tx}),[0,0,.045]));g.position.copy(P).setZ(P.z+.09);G.hips.add(g)};
// Average ab 100: Trikot mit Leuchtstreifen, 100 auf dem Rücken
MUSTER.hundert=(x,i,W,H)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,i.c1);g.addColorStop(1,i.c4);x.fillStyle=g;x.fillRect(0,0,W,H);for(const[c,o,l]of[[i.c2,0,13],[i.c3,20,5]]){x.strokeStyle=c;x.lineWidth=l;for(const m of[128,384])for(const q of[-1,1]){x.beginPath();x.moveTo(m+q*(104-o*.2),0);x.lineTo(m+q*(92-o),120);x.lineTo(m+q*(40-o),H-34+o*.4);x.lineTo(m,H-16-o);x.stroke()}}schrift(x,'100',128,98,104,'#ffffff',i.c2);schrift(x,'100',420,70,28,i.c2)};
AERMEL.hundert=(x,i)=>{x.fillStyle=i.c1;x.fillRect(0,0,64,128);x.fillStyle=i.c2;x.fillRect(0,84,64,14);x.fillStyle=i.c3;x.fillRect(0,104,64,6)};
for(const p of['serie','hundert'])TEIL.shirt[p]=(i,G)=>bekleben(G,'aermel',x=>AERMEL[p](x,i));

  /* Plüschpantoffeln: weicher Rand, runde Ohren, Knopfaugen */
TEIL.shoes.plusch=(sx,{rig})=>{for(const s of['L','R']){const f=rig['foot'+s],fe=mat(sx.c1,.95),h=mat(sx.c2,.95),du=mat('#1a1420',.3);f.children[0].scale.multiplyScalar(1.14);const w=M(new T.TorusGeometry(.185,.085,12,28),h,[0,.13,-.05]);w.rotation.x=PI/2-.12;f.add(w);
    for(const q of[-1,1])f.add(M(sph(1,16,12),fe,[q*.15,.19,.28],[.095,.10,.06]),M(sph(1,14,10),h,[q*.15,.19,.315],[.055,.06,.035]),M(sph(1,12,10),du,[q*.075,.125,.455],[.028,.032,.02]));f.add(M(sph(1,14,10),h,[0,.045,.50],[.105,.075,.055]),M(sph(1,12,10),du,[0,.075,.548],[.036,.027,.02]))}};
  /* Pfeilköcher an der Hüfte, drei Flights schauen heraus */
  TEIL.acc.koecher=(ac,G)=>{const{W,hips}=G;const g=new T.Group(),le=mat(ac.c1,.75),go=gold(ac.c2);gurt(G,le);
    g.add(M(new T.CylinderGeometry(.21,.155,.56,28),le),wulst(.205,.27,.032,go),wulst(.165,-.24,.026,go));['#d3262f','#1f7fe0','#22a55b'].forEach((c,i)=>{const p=new T.Group(),a=i*2.1+.4;p.position.set(Math.sin(a)*.085,.24,Math.cos(a)*.085);p.rotation.set(Math.cos(a)*.16,a,-Math.sin(a)*.16);p.add(M(new T.CylinderGeometry(.024,.024,.24,8),mat('#e9e2d0',.5),[0,.08,0]));for(const q of[0,PI/2]){const o=M(new T.BoxGeometry(.24,.24,.018),mat(c,.5),[0,.29,0]);o.rotation.y=q;p.add(o)}g.add(p)});
    g.position.set(.53*W,.04,.62*W);g.scale.setScalar(.86);g.rotation.set(.06,.3,-.10);hips.add(g)};
TEIL.flight.rochen=(fl,{rig})=>{for(const q of rig.dart.children.filter(c=>c.type==='Group'))umflug(q,fl)};

/* ---------- Anbau an die Figur ---------- */
const alt=A3D_H.extra;A3D_H.extra=(rig,x)=>{alt(rig,x);const{eq,hat,skull,steht,W,it,put}=x,S=[rig.extraSync],hf=rig.extraFace,hips=rig.hips;let sitz=null;
  if(KRONE[hat?.k]){const g=sitz=KRONE[hat.k](hat);skull.add(g);const s=hat.k==='v_gold'?1:1.04;rig.extraFace=(H,f)=>{hf?.(H,f);g.position.copy(H(V(0,.74,.67))).setX(0).setZ(-.02);g.position.y+=.10;g.rotation.set(-.08,0,-.06);g.scale.setScalar(s)};if(g.strahl)S.push(()=>g.strahl(rig._t||0))}
  if(hat?.k==='kranz'){const k=kranz(hat,put);for(const o of[k.L,k.be,k.mitte])if(o)skull.add(o);rig.extraFace=(H,f)=>{hf?.(H,f);k.face(H)}}
  if(hat?.k==='v_fisch'){const w=welle(hat,put);for(const o of w.g)steht.add(o);rig.extraFace=(H,f)=>{hf?.(H,f);w.face(H)};S.push(()=>{w.F.rotation.z=.10+(rig._t==null?0:.10*Math.sin(rig._t*5))})}
  if(hat?.k==='leucht'){const g=leuchtturm(hat,put);steht.add(g);rig.extraFace=(H,f)=>{hf?.(H,f);g.kappe(H)};S.push(()=>{g.li.rotation.y=.5+(rig._t||0)*1.6})}
  // Beim Jubel „Krönung“ macht die eigene Krone Platz
  if(sitz){const kr=rig.krone;rig.krone=h=>{sitz.visible=h==null||h>.9;kr(h)}}
  const G={rig,S,...x,hips};
  for(const[t,i]of[['shoes',it(eq.shoes)],['acc',it(eq.acc)],['flight',it(eq.flight)],['pants',x.tr?.h||x.tr?.u?null:it(eq.pants)],['shirt',x.tr?null:x.sh]])if(i)TEIL[t][t==='shirt'?i.pat:i.k]?.(i,G);
  const HT=TEIL.head[hat?.k]?.(hat,G);if(HT)rig.extraFace=(H,f)=>{hf?.(H,f);HT(H,f)};
  rig.extraSync=()=>{for(const f of S)f?.()}};
const rochen=k=>{const s=new T.Shape(),p=(...a)=>a.map(v=>v*k);s.moveTo(...p(0,-.24));s.bezierCurveTo(...p(.10,-.16,.30,-.02,.36,.16));s.bezierCurveTo(...p(.22,.08,.12,.16,.05,.24));s.lineTo(...p(0,.44));s.lineTo(...p(-.05,.24));s.bezierCurveTo(...p(-.12,.16,-.22,.08,-.36,.16));s.bezierCurveTo(...p(-.30,-.02,-.10,-.16,0,-.24));return s};
function umflug(q,fl){for(const o of[...q.children]){q.remove(o);o.geometry.dispose()}for(const[k,c,d]of[[1,fl.c1,.018],[.56,fl.c2,.034]])q.add(M(new T.ExtrudeGeometry(rochen(k),{depth:d,bevelEnabled:false}),mat(c,.5),[0,0,-d/2]))}

/* ---------- Jubel „Dreierregen“: drei riesige Pfeile schlagen ein, der letzte hebt die Figur aus den Schuhen ---------- */
[['#d3262f','#ffc44d'],['#1f7fe0','#fbf6ea'],['#17985f','#ffd23c']].forEach((fluegel,i)=>{BAU['regen'+(i+1)]=()=>{const g=new T.Group(),p=BAU.pfeil({fluegel});p.rotation.x=PI/2;p.position.y=2.0;g.add(p);return g}});
BAU.staub=()=>{const m=new T.InstancedMesh(sph(1,12,10),mat('#e9ddc4',1),42);m.frustumCulled=false;return m};
const ding=(r,n)=>{r.dinge??={};let g=r.dinge[n];if(!g){g=r.dinge[n]=BAU[n](r);r.root.add(g)}g.visible=true;return g};
JUBEL.cel_drei={T:3.4,bild:2.40,licht:[[0,1,1,1],[.42,1,1,1],[.46,1.9,1.6,2,'hart'],[.80,.9,.9,1],[.84,2.1,1.8,2.5,'hart'],[1.24,.6,.6,.5],[1.30,3,2.4,5,'hart'],[1.9,1.4,1.3,1.6],[3.4,1,1,1]],ton:[[.30,'zwind'],[.46,'hit'],[.68,'zwind'],[.84,'hit'],[1.10,'zwind'],[1.30,'zpuff']],
  kam:[[0,0,1,0,0],[.44,.10,.98,.05,0],[.48,.14,1.05,.05,.03,'hart'],[.82,-.10,.98,.05,0],[.86,-.14,1.05,.05,-.03,'hart'],[1.22,0,.92,.18,0],[1.32,0,.86,.30,.03,'hart'],[1.9,0,.96,.16,0],[2.7,0,1.0,.12,0],[3.4,0,.92,.14,0]],
  D:{breit:1.25,y:[[0,0],[.44,-.03],[.50,-.18,'hart'],[.68,0],[.88,-.18,'hart'],[1.08,-.02],[1.24,-.36],[1.34,.05,'hart'],[1.86,.02],[1.96,-.26,'hart'],[2.15,0],[3.4,0]],sr:[[0,0],[.46,0],[.54,-.16,'hart'],[.80,-.02],[.92,.16,'hart'],[1.15,0],[3.4,0]],sp:[[0,0],[1.24,.16],[1.36,-.16,'hart'],[1.95,.10],[2.15,-.10],[3.4,-.06]],
    kp:[[0,0],[.20,-.24],[.44,-.16],[.52,.10],[1.0,-.30],[1.22,-.34],[1.34,-.05,'hart'],[2.1,-.14],[3.4,-.06]],kw:[[0,0],[.30,-.30],[.52,.45,'hart'],[.70,-.10],[.90,-.45,'hart'],[1.12,0],[3.4,0]],
    L:[[0,'ruhe'],[.42,'ruhe'],[.52,'doppel','hart'],[.80,'seit'],[.90,'doppel','hart'],[1.14,'tief'],[1.32,'vau','hart'],[1.84,'vau'],[2.06,'weit'],[3.4,'weit']],R:[[0,'ruhe'],[.42,'ruhe'],[.52,'doppel','hart'],[.80,'seit'],[.90,'doppel','hart'],[1.14,'tief'],[1.32,'vau','hart'],[1.84,'vau'],[2.06,'weit'],[3.4,'weit']],
    gl:[[0,.5],[.5,.05],[1.2,.8],[1.34,0],[1.9,.05],[2.1,.9],[3.4,.9]],gr:[[0,.5],[.5,.05],[1.2,.8],[1.34,0],[1.9,.05],[2.1,.9],[3.4,.9]],c:[[0,0],[1.9,0],[2.2,.8],[3.4,.7]],
    m:[[0,'grinsen'],[.24,'staunen'],[.48,'entsetzt','hart'],[.74,'staunen'],[.86,'entsetzt','hart'],[1.12,'staunen'],[1.30,'jubel','hart'],[1.95,'jubel'],[2.25,'stolz'],[3.4,'stolz']]},
  f(r,t){lauf(r,t,this.D);const h=sprung(t,1.30,1.92,1.05);if(h)luft(r,h,.60*Math.sqrt(h/1.05));const X=1.12+.32*r.W,P=[[.46,X,.16,-.20],[.84,-X,.16,.20],[1.30,0,-1.55,.03]],be=ding(r,'staub'),D=new T.Object3D();
    P.forEach(([te,x,z,n],i)=>{const g=ding(r,'regen'+(i+1)),u=t-te,ab=Math.max(0,-u),w=u>0?.10*Math.exp(-u*6)*Math.sin(u*46):0;g.visible=u>-.20;g.position.set(x-n*ab*30,.02+ab*34,z);g.rotation.set(i===2?-.10:0,i*1.1,n+w*(i%2?-1:1));g.scale.setScalar(i===2?1.34:.80)});
    for(let i=0;i<42;i++){const[te,x,z]=P[i%3],u=t-te,a=i*2.4,e=1-Math.exp(-Math.max(0,u)*5),q=.25+(.5+.5*zufall(i,1))*e;D.position.set(x+Math.sin(a)*q,.10+.30*e*zufall(i,2),z+Math.cos(a)*q*.7+.2);D.scale.setScalar(u>0?Math.max(1e-4,(.10+.10*zufall(i,3))*sst(0,.05,u)*(1-sst(.15,.60,u))):1e-4);D.updateMatrix();be.setMatrixAt(i,D.matrix)}be.instanceMatrix.needsUpdate=true;
    // Am Ende hält sie stolz beide Schäfte
    const k=sst(1.98,2.20,t);if(k>0){r.root.updateMatrixWorld(true);for(const[s,q]of[['L',1],['R',-1]])greif(r,s,welt(r,q*(X+.36),r.base+1.55,.22),k)}}};
const PO=window.A3D?.POSE;if(PO)PO.cel_drei=(r,t)=>r.rund?A3D_H.spiel(r,'cel_drei',t):PO.cel_crowd(r,t);

/* ---------- Board, Flight und Rahmen als Zeichnung ---------- */
const auf=(r,w)=>`${(r*Math.sin(w*PI/180)).toFixed(1)} ${(-r*Math.cos(w*PI/180)).toFixed(1)}`,DEKO={
  // Lorbeer in den Lücken zwischen den Zahlen, die Zahlen bleiben frei
  lorbeer(th){let s=`<circle r="221.5" fill="none" stroke="${th.wire}" stroke-width="3"/><circle r="173.5" fill="none" stroke="${th.wire}" stroke-width="2"/>`;const b='<path d="M0 -9C6 -4 6 4 0 9C-6 4 -6 -4 0 -9Z"/>';for(let i=0;i<20;i++){s+=`<g transform="rotate(${i*18+9}) translate(0 -197)" fill="${th.wire}"><path d="M0 17V-15" stroke="${th.wire}" stroke-width="1.6"/>`;for(const[x,y,w,k]of[[5.5,5,32,.8],[4.5,-6,28,.68]])for(const q of[-1,1])s+=`<g transform="translate(${q*x} ${y}) rotate(${q*w}) scale(${k})">${b}</g>`;s+=`<g transform="translate(0 -15) scale(.6)">${b}</g></g>`}return s},
  // Rillen und Lichtschein einer Schallplatte über den Feldern
  vinyl(){let s='<g fill="none" stroke="#000" stroke-opacity=".34" stroke-width="1.1">';for(let r=24;r<160;r+=4.5)if(Math.abs(r-103)>6)s+=`<circle r="${r}"/>`;s+='</g><g fill="#fff" fill-opacity=".09">';for(const a of[35,215])s+=`<path d="M0 0L${auf(170,a-13)}A170 170 0 0 1 ${auf(170,a+13)}Z"/>`;return s+'</g><circle r="2.6" fill="#0a0a0c"/>'}};
if(typeof boardSvg==='function'){const b=boardSvg;boardSvg=th=>{const s=b(th),d=DEKO[th?.deko];if(!d)return s;const i=s.lastIndexOf('<g class="marks">');return s.slice(0,i)+d(th)+s.slice(i)}}
const FLUG={};
if(typeof flightSvg==='function'){const f=flightSvg;flightSvg=it=>!FLUG[it?.k]?f(it):f(it).replace(/<path d="M50 4 L74.*?\/><path d="M50 12.*?\/>/,FLUG[it.k](it))}
FLUG.v_doppel=it=>`<path d="M50 46L64 32L68 22L50 27L32 22L36 32Z" fill="${it.c2}"/><path d="M50 28L72 10L80 -6L50 3L20 -6L28 10Z" fill="${it.c1}"/>`;
FLUG.rochen=it=>`<path d="M50 40C46 34 26 28 18 14C30 18 40 14 45 8L50 -2L55 8C60 14 70 18 82 14C74 28 54 34 50 40Z" fill="${it.c1}"/><path d="M50 34C47 30 36 26 32 19C39 21 44 18 47 14L50 8L53 14C56 18 61 21 68 19C64 26 53 30 50 34Z" fill="${it.c2}"/>`;
// Rahmen mit eigener Form: Zeichnung um das runde Bild, innen bleibt ein Kreis frei
Stuecke.rahmen=it=>{const[a,b]=it.col||[];let s=`<circle r="43" fill="none" stroke="${a}" stroke-width="5"/>`;if(it.form==='pfeile'){s+='<circle r="46.2" fill="none" stroke="#7a4a0c" stroke-width="1"/>';for(let i=0;i<9;i++)s+=`<g transform="rotate(${i*40}) translate(0 -45)"><path d="M-13 0H10" stroke="#e8edf2" stroke-width="2.4" stroke-linecap="round"/><path d="M-3 0H7" stroke="#5d677a" stroke-width="4.4" stroke-linecap="round"/><path d="M-19 0L-15 -7H-7L-10 0L-7 7H-15Z" fill="${i%3===1?'#fbf6ea':b}" stroke="#3b0a10" stroke-width=".8" stroke-linejoin="round"/></g>`}return`<svg viewBox="-60 -60 120 120" aria-hidden="true">${s}</svg>`};
// Für js/welle1.js
Stuecke.werk={T,V,PI,TEIL,MUSTER,DEKO,FLUG,ding,lauf,mix,sst,mat,M,sph,tube,bend,ball,fill,smooth,ring,wulst,metall,leucht,gurt,trag,bildchen,bekleben,schrift,greif,welt,zufall,auf,BAU,JUBEL,zahl:A3D_H.werk.zahl,umhang:A3D_H.zauber.umhang,SAUM:A3D_H.zauber.SAUM};
})();
