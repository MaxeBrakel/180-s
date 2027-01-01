/* 180's: Abflug, die Szenen. Der Sieger befördert den anderen mit Witz aus dem Bild. Niemand tut sich weh, am Ende schaut der andere wieder herein.
   Jede Art hat eine lange Fassung (enges Spielende) und eine kurze (mitten im Spiel): dieselbe Bewegung, die kurze steigt später ein.
   Sieger ist die Figur von A3D.mount, die anderen kommen als o.andere dazu. Alles ist eine reine Funktion der Zeit. */
(function(){
if(!window.ZAHLEN||!window.A3D_H?.werk)return;
const T=THREE,{lauf,zahl,luft,sprung,sst,cl,mix,mat,M,sph,greif,arme}=A3D_H.werk,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,JU=A3D_H.JUBEL;
const kurve=(t,K)=>K[0].slice(1).filter(v=>typeof v==='number').map((_,i)=>zahl(t,K.map(k=>[k[0],k[i+1],typeof k.at(-1)==='string'?k.at(-1):undefined])));
/* Eigene Mienen ohne Tropfen und ohne Blässe, die Haut behält ihre Farbe: ups (Zähne zusammen), platt (an der Scheibe), schmoll (Unterlippe), schreck */
const FC=A3D_H.FACES;FC.ups={...FC.zittern,sw:0,pale:0,gx:0,eo:1};FC.platt={...FC.zittern,sw:0,pale:0,gx:0,gy:.1,mw:.74,ew:1.2,pu:.7,bh:.2};FC.schreck={...FC.entsetzt,pale:0};FC.schmoll={...FC.puh,rt:0,mw:.34,mo:.14,ms:-.26,eo:.62,ba:-.30,bh:-.02,gx:-.35,gy:0,ch:1.7};
Object.assign(arme,{winkEng:{e:[.56,.10,.42],h:[.46,.94,.62],d:0},fragt:{e:[.46,-.56,.14],h:[.62,-.36,.92],d:85},glas:{e:[.80,.26,.30],h:[1.12,.92,.62],d:0},rudL:{e:[.86,.16,.10],h:[1.36,.52,.30],d:20},rudR:{e:[.80,-.10,.20],h:[1.30,-.30,.46],d:20},schau:{e:[.72,.16,.42],h:[.10,.62,.98],d:60},nach:{e:[.62,-.10,.52],h:[.98,.16,1.12],d:0},hintenL:{e:[.46,-.46,-.24],h:[.70,-.80,-.30],d:0},lach:{e:[.52,-.44,.18],h:[.02,-.58,.86],d:0},achsel:{e:[.52,-.50,.10],h:[1.10,-.34,.60],d:85}});
/* Haltung im Raum: Mitte des Körpers bei x,y,z, gedreht um die Mitte. rz kippt im Bild, ry dreht, rx nickt */
const MITTE=1.75,lage=(r,x,y,z,rz=0,ry=0,rx=0)=>{const o=r.root;o.rotation.order='ZYX';o.rotation.set(rx,ry,rz);o.position.copy(V(0,-MITTE,0).applyEuler(o.rotation)).add(V(x,y+MITTE,z))};
const steh=(r,x,z,ry)=>lage(r,x,0,z,0,ry);
/* Am Rand hereinschauen: Der Körper steht außerhalb, der Kopf lehnt sich ins Bild. k von 0 (weg) bis 1 */
const rand=(r,k,w=0)=>lage(r,r.rand+mix(2.6,.12,k),.10+(r.platz||0)*1.75,1.1-(r.platz||0)*.5,mix(.10,.62,k)+w,-.35);
/* Hand über den Augen: Ausschau halten */
const ausschau=(r,k)=>{if(k>0){r.root.updateMatrixWorld(true);greif(r,'R',r.teile.kopf.localToWorld(V(-.62,.52,1.22)),k)}};
const strampeln=(r,t,k)=>{for(const[s,g]of[['L',1],['R',-1]]){const a=Math.sin(t*26)*g*k;r['leg'+s].rotation.x=a*.9;r['knee'+s].rotation.x=.5*k+Math.max(0,-a)*.8}};

const ART={};
/* ---------- 1 Der große Tritt ----------
   Schwung holen, Tritt in den Hintern, hohe Flugbahn, er klatscht mit dem Bauch an die Scheibe des Handys und rutscht quietschend hinunter */
{const A=1.10,GLAS=2.02,WEG=3.12,
 S={breit:1.25,y:[[0,0],[.35,.02],[.86,-.16],[A,.05,'hart'],[1.45,0],[GLAS,0],[2.12,-.18,'hart'],[2.4,0],[3.0,0],[3.14,-.24],[3.26,.04,'hart'],[9,0]],
  sp:[[0,0],[.35,-.05],[.86,.10],[A,-.30,'hart'],[1.42,-.08],[1.9,-.14],[2.12,-.20,'hart'],[2.7,-.02],[3.12,.14],[3.28,-.12,'hart'],[9,-.08]],sw:[[0,0],[.86,-.42],[A,.34,'hart'],[1.45,0],[9,0]],
  kp:[[0,0],[.5,.02],[.86,.12],[A,-.05],[1.40,-.30],[1.9,-.22],[2.12,.02,'hart'],[3.12,.10],[3.3,-.12],[9,-.06]],kw:[[0,-.55],[.40,-.55],[.62,0],[1.9,.1],[2.2,.1],[3.0,0],[9,.1]],
  L:[[0,'huefte'],[.45,'huefte'],[.86,'seit'],[A,'rudL','hart'],[1.5,'plumps'],[2.0,'plumps'],[2.16,'achsel','hart'],[2.9,'achsel'],[3.12,'hol'],[3.28,'vau','hart'],[9,'vau']],
  R:[[0,'ruhe'],[.45,'ruhe'],[.86,'rudL'],[A,'hintenL','hart'],[1.55,'schau'],[1.98,'schau'],[2.16,'achsel','hart'],[2.9,'achsel'],[3.12,'hol'],[3.28,'vau','hart'],[9,'vau']],
  gl:[[0,.7],[2,.3],[3.1,.9],[3.3,.1],[9,.1]],gr:[[0,.6],[1.3,.6],[1.5,.05],[3.1,.9],[3.3,.1],[9,.1]],
  m:[[0,'cool'],[.45,'stolz'],[.80,'luft'],[A,'kraft','hart'],[1.42,'staunen'],[2.0,'staunen'],[2.1,'ups','hart'],[2.5,'ups'],[2.72,'grinsen'],[3.12,'luft'],[3.26,'jubel','hart'],[9,'jubel']]},
 F={breit:1.2,y:[[0,0],[.3,-.04],[.6,0],[.9,-.02],[9,0]],sp:[[0,-.06],[A-.02,-.06],[A+.06,-.42,'hart'],[1.6,-.2],[GLAS,0],[WEG,0],[9,.04]],kr:[[0,.06],[.45,-.08],[.9,.08],[GLAS,.10],[WEG,.10],[3.5,0],[9,0]],kp:[[0,-.12],[A,-.14],[A+.06,.25,'hart'],[GLAS,-.05],[WEG,-.05],[9,.02]],kw:[[0,.10],[.9,.15],[A,0],[9,0]],
  L:[[0,'huefte'],[A,'huefte'],[A+.08,'rudL','hart'],[1.9,'glas'],[WEG,'glas'],[3.3,'ruhe'],[9,'ruhe']],R:[[0,'huefte'],[A,'huefte'],[A+.08,'rudL','hart'],[1.9,'glas'],[WEG,'glas'],[3.3,'wink'],[9,'wink']],
  gl:[[0,.8],[A,.8],[A+.1,0,'hart'],[9,0]],gr:[[0,.8],[A,.8],[A+.1,0,'hart'],[9,0]],
  m:[[0,'stolz'],[A-.02,'stolz'],[A+.05,'schreck','hart'],[GLAS,'schreck'],[GLAS+.05,'platt','hart'],[2.5,'platt'],[WEG,'platt'],[3.2,'schmoll'],[3.74,'schmoll'],[3.92,'jubel'],[9,'jubel']]};
 /* Stehen noch andere dahinter, reißt er sie nacheinander mit wie Kegel */
 const kegel=(r,t,p)=>{const L=A+.10+p*.15,x=p===1?2.35:.45,z=p===1?-1.5:-2.3;
    if(t<L){lauf(r,Math.min(t,A-.03),F);const e=sst(A,A+.08,t);if(e>0){r.miene('stolz','schreck',e)}steh(r,x,z,mix(.75,.2,e));return}
    if(t<L+.60){lauf(r,A+.05+(t-L),F);const u=(t-L)/.60;luft(r,0,.30,.5);strampeln(r,t,.8);lage(r,mix(x,r.rand+2.2,u*u*.4+u*.6),(5.2+p)*u-1.6*u*u,mix(z,-5,u),-PI*(1.6+p*.5)*u,.4);r.weg=u>=.98;return}
    lauf(r,Math.max(t-p*.12,WEG),F);const k=sst(3.22+p*.12,3.46+p*.12,t);r.weg=k<=0;rand(r,k,.05*Math.sin((t-3.4)*8+p)*k*sst(3.75,3.95,t));r.arm.R.h[0]+=Math.sin((t-3.3)*15+p)*.16*sst(3.6,3.8,t)};
 ART.tritt={n:'Der große Tritt',T:4.5,TITEL:3.18,kurz:[[0,.60],[1.08,1.72],[1.24,3.16],[2.5,4.25]],luecke:[1.72,3.16],wucht:[[A,1.2],[GLAS,1.6]],
  kam:[[0,0,.85,0,0],[.8,-.05,.89,-.04,0],[A,0,.87,0,-.03,'hart'],[1.6,0,.86,.10,0],[2.6,0,.86,.05,0],[3.3,0,.88,0,0],[9,0,.90,0,0]],
  s(r,t){lauf(r,t,S);const k=sst(.45,.70,t)*(1-sst(1.35,1.7,t)),h=sst(1.4,1.9,t);steh(r,zahl(t,[[0,-1.38],[.5,-1.38],[.86,-1.58],[A,-.80,'hart'],[1.4,-.86],[2.0,-.95],[9,-.95]]),mix(-.10,0,h),mix(.35,1.12,k));
    if(t>.5&&t<1.6){const[y,z]=kurve(t,[[.5,0,0],[.86,.42,-.62],[A,1.08,1.22,'hart'],[1.22,1.14,1.08],[1.55,0,0],[9,0,0]]);r.tritt={L:[0,0,0],R:[.10*sst(.8,A,t)*(1-sst(1.3,1.5,t)),y,z]}}
    ausschau(r,sst(1.46,1.62,t)*(1-sst(1.98,2.1,t)));
    const j=sprung(t,3.24,3.66,.42)+sprung(t,3.78,4.16,.34);if(j)luft(r,j,.34*Math.sqrt(j),.6*Math.sqrt(j))},
  v(r,t,p){if(p)return kegel(r,t,p);lauf(r,t,F);
    if(t<A){steh(r,1.34,.25,.95);r.tritt={L:[0,t>.2?.10*Math.max(0,Math.sin(t*13)):0,.05],R:[0,0,0]};return}
    if(t<1.72){const u=cl((t-A)/.56);luft(r,0,.30,.5);strampeln(r,t,.8*sst(.12,.35,u));const h=cl((u-.10)/.90);lage(r,mix(1.34,r.rand+1.5,u*u*.45+u*.55),8.2*h-2*h*h+.5*Math.min(u,.1)*3,mix(.25,-5,h),-PI*2.3*h*mix(.55,1,h),mix(.95,.4,u));r.weg=u>=1;return}
    if(t<WEG+.06){r.frei=true;const u=cl((t-1.80)/(GLAS-1.80)),n=t-GLAS;luft(r,0,.62,.35);
      // Anflug aus der Tiefe, Aufprall mit dem Bauch, kurz kleben, dann in Rucken hinunter
      const x=.35,y=n<0?mix(5.4,1.75,u*u):zahl(t,[[GLAS,1.75],[GLAS+.30,1.72],[2.50,.95,'hart'],[2.62,.88],[2.80,-.50,'hart'],[2.88,-.62],[WEG+.05,-6.4,'zieh'],[9,-6.4]]),z=n<0?mix(-9,5.6,u):5.6;
      lage(r,x,y,z,n<0?mix(1.2,.10,u):.10+.05*Math.sin(n*9)*Math.exp(-n*2)+.10*sst(2.4,3,t),0,0);const q=n>0?Math.exp(-n*7)*Math.cos(n*26):0;r.root.scale.set(1.05+.10*q,1-.08*q,.62);r.weg=t<1.80;if(n>0)r.head.rotation.x-=.05;return}
    const k=sst(3.22,3.46,t);r.weg=t<3.20;rand(r,k,.05*Math.sin((t-3.4)*8)*k*sst(3.75,3.95,t));r.arm.R.h[0]+=Math.sin((t-3.3)*15)*.16*sst(3.6,3.8,t)},
  bau(G,n,kurz){const ring=new T.Mesh(new T.RingGeometry(.72,1,40),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false}));G.add(ring);
    
    // Die Scheibe: zwei helle Streifen blitzen beim Aufprall
    const hell=op=>new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:op,depthWrite:false}),schein=[[-.55,.42],[.10,.16]].map(([x,b])=>{const m=new T.Mesh(new T.PlaneGeometry(b,14),hell(.3));m.rotation.z=-.5;m.position.set(x,2.9,7.1);m.userData.x=x;G.add(m);return m});
    return t=>{const n=t-GLAS;schein.forEach(m=>{m.visible=!kurz&&n>0&&t<WEG+.2;m.material.opacity=.10+.34*Math.exp(-n*5);if(t>WEG)m.material.opacity*=1-(t-WEG)/.2;m.position.x=m.userData.x-.9+Math.min(1,n*3)*.9});
      const u=(t-A)/.34;ring.visible=u>0&&u<1;ring.position.set(.58,1.22,.9);ring.scale.setScalar(.15+.95*u);ring.material.opacity=.95*(1-cl(u));}}}}

/* ---------- 2 Die Falltür ----------
   Erster Druck auf den großen roten Knopf: nichts, der andere lacht. Zweiter Schlag: Klappe auf, er steht noch kurz in der Luft, dann ist er weg */
{const AUF=1.72,FALL=2.22,HOCH=2.86,LX=1.42,ORT=[[LX,0],[.20,-2.5],[2.55,-2.5]],NACH=.20,
 // Der Knopf steht links vor dem Sieger, auf Höhe seines Bauchs. hand: wie hoch die Faust über dem Boden ist
 SX=-2.42,KY=1.34,SZ=.95,
 hand=t=>zahl(t,[[0,2.1],[.40,2.1],[.60,2.35],[.74,KY+.10,'hart'],[.95,KY+.20],[1.34,KY+.22],[1.56,3.15],[AUF,KY+.02,'hart'],[1.95,KY+.06],[2.2,2.0],[9,2.0]]),
 druck=t=>Math.exp(-Math.abs(t-.80)*9)*.6+(t<AUF?0:sst(AUF-.01,AUF+.01,t)*(1-sst(2.0,2.2,t))),
 S={breit:1.2,y:[[0,0],[.5,.03],[.74,-.14,'hart'],[.95,0],[1.42,0],[1.54,.10],[AUF,-.42,'hart'],[1.95,-.30],[2.2,0],[2.72,0],[2.88,-.22],[3.0,.04,'hart'],[9,0]],
  sp:[[0,0],[.74,.10,'hart'],[.95,-.04],[1.54,-.10],[AUF,.24,'hart'],[2.0,.12],[2.40,.04],[2.62,.24],[2.76,.12],[3.02,-.12,'hart'],[9,-.08]],sr:[[0,0],[.74,.08],[.95,0],[1.54,-.06],[AUF,.16,'hart'],[2.1,0],[2.3,-.12],[2.6,-.16],[2.9,0],[9,0]],
  kp:[[0,.06],[.5,.02],[.74,.20],[.98,.16],[1.20,.14],[1.40,.05],[1.54,-.12],[AUF,.22,'hart'],[2.25,.10],[2.6,.24],[2.8,.05],[3.02,-.12],[9,-.06]],kw:[[0,-.35],[.5,-.35],[.95,-.30],[1.20,-.30],[1.36,.25],[AUF,.30],[2.25,.60],[2.65,.65],[2.95,.10],[9,.12]],
  L:[[0,'ruhe'],[.95,'ruhe'],[1.12,'fragt'],[1.28,'fragt'],[1.44,'ruhe'],[2.05,'ruhe'],[2.75,'ruhe'],[3.02,'vau','hart'],[9,'vau']],R:[[0,'huefte'],[.2,'huefte'],[.45,'seit'],[2.0,'seit'],[2.25,'huefte'],[2.65,'huefte'],[2.84,'hol'],[3.02,'vau','hart'],[9,'vau']],
  gl:[[0,.6],[1.1,.1],[1.35,.1],[1.5,.8],[2.8,.8],[3.0,.1],[9,.1]],gr:[[0,.7],[.42,1],[2.7,.8],[3.0,.1],[9,.1]],
  m:[[0,'cool'],[.5,'grinsen'],[.66,'kraft'],[.86,'kraft'],[.98,'staunen'],[1.22,'staunen'],[1.38,'cool'],[1.56,'luft'],[AUF,'kraft','hart'],[1.92,'grinsen'],[2.35,'stolz'],[2.84,'luft'],[3.0,'jubel','hart'],[9,'jubel']]},
 F={breit:1.15,y:[[0,0],[.9,0],[.98,-.06],[1.06,0],[1.14,-.06],[1.22,0],[1.30,-.06],[1.4,0],[9,0]],sp:[[0,-.05],[.9,-.05],[1.02,.14],[1.35,.10],[1.55,-.08],[AUF,-.05],[1.86,.10],[FALL,0],[HOCH,0],[9,.0]],
  kp:[[0,-.08],[.9,-.10],[1.02,-.18],[1.4,-.12],[AUF,-.10],[1.78,.02],[1.88,.44,'hart'],[2.02,.44],[2.12,-.04,'hart'],[FALL,-.18],[2.5,-.3],[HOCH,-.10],[9,-.06]],kr:[[0,.05],[.6,-.05],[1.3,.08],[AUF,0],[3.1,0],[3.4,.12],[9,.06]],kw:[[0,-.30],[1.4,-.35],[AUF,-.10],[1.8,0],[HOCH,-.2],[3.2,-.45],[3.5,-.1],[9,0]],
  L:[[0,'huefte'],[.85,'huefte'],[1.0,'lach'],[1.4,'lach'],[1.58,'huefte'],[AUF,'huefte'],[1.82,'rudL','hart'],[2.0,'rudR'],[2.12,'wink','hart'],[FALL,'wink'],[2.32,'stoss','hart'],[HOCH,'stoss'],[3.0,'ruhe'],[9,'ruhe']],R:[[0,'huefte'],[1.58,'huefte'],[AUF,'huefte'],[1.82,'plumps','hart'],[2.0,'plumps'],[2.12,'ruhe'],[FALL,'ruhe'],[2.32,'stoss','hart'],[HOCH,'stoss'],[3.0,'winkEng'],[9,'winkEng']],
  gl:[[0,.8],[AUF,.8],[1.8,0,'hart'],[9,.1]],gr:[[0,.8],[AUF,.8],[1.8,0,'hart'],[9,.1]],
  m:[[0,'stolz'],[.86,'stolz'],[.96,'jubel','hart'],[1.4,'jubel'],[1.56,'stolz'],[AUF+.02,'stolz'],[AUF+.08,'staunen','hart'],[2.04,'staunen'],[2.12,'ups','hart'],[FALL,'ups'],[FALL+.06,'schreck','hart'],[HOCH,'schmoll'],[3.24,'schmoll'],[3.40,'grinsen'],[9,'jubel']]};
 ART.falltuer={n:'Die Falltür',T:4.2,TITEL:2.95,kurz:[[0,1.30],[2.5,3.80]],wucht:[[.74,.25],[AUF,.8],[2.56,.7]],
  kam:[[0,0,.84,0,0],[.6,-.03,.85,.03,0],[1.5,0,.87,0,0],[AUF,.03,.87,-.03,.02,'hart'],[2.2,.04,.90,-.04,0],[2.5,0,.85,-.03,0,'hart'],[3.0,0,.86,-.06,0],[9,0,.88,-.06,0]],
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.26],[2.05,-1.26],[2.32,-1.40],[2.9,-1.40],[3.1,-1.26],[9,-1.26]]),0,zahl(t,[[0,.12],[2.24,.12],[2.46,.55],[2.66,.55],[2.95,.10],[9,.10]]));
    const j=sprung(t,3.0,3.36,.36)+sprung(t,3.46,3.80,.28);if(j)luft(r,j,.30*Math.sqrt(j),.6*Math.sqrt(j));
    const k=sst(.40,.52,t)*(1-sst(1.92,2.06,t));if(k>0){r.root.updateMatrixWorld(true);greif(r,'R',V(SX,hand(t),SZ),k)}},
  v(r,t,p){const[LX,LZ]=ORT[p];if(p)t-=NACH*p*sst(.9,AUF,t);lauf(r,t,F);
    if(t<AUF){steh(r,LX,LZ,-.12);return}
    if(t<HOCH-.10){const u=Math.max(0,t-FALL);luft(r,0,.16,0);strampeln(r,t,sst(AUF+.04,AUF+.14,t)*(1-sst(2.04,2.12,t)));lage(r,LX,.05*Math.sin((t-AUF)*20)*(t<FALL?1:0)-24*u*u,LZ,0,-.12);if(u){const q=sst(0,.16,u);r.root.scale.set(1-.20*q,1+.12*q,1-.1*q)}r.weg=u>.42;return}
    // Kopf und Hände kommen am Rand der Klappe wieder hoch
    const h=zahl(t,[[HOCH-.1,-4.4],[HOCH+.10,-4.4],[HOCH+.34,-1.72,'hart'],[HOCH+.46,-1.94],[HOCH+.58,-1.86],[9,-1.86]]);luft(r,0,.1,0);lage(r,LX,h+.03*Math.sin(t*5),LZ,0,-.10);r.weg=t<HOCH+.08;
    const k=sst(HOCH+.20,HOCH+.34,t);r.root.updateMatrixWorld(true);greif(r,'L',V(LX+.98,.12,LZ+.62),k);r.arm.R.h[0]+=Math.sin((t-3)*15)*.15*sst(3.3,3.5,t);r.arm.R.h[1]+=.10},
  bau(G,n){// Unter dem Boden sieht man nichts: eine unsichtbare Fläche verdeckt, was tiefer liegt
    const dunkel=new T.MeshBasicMaterial({color:'#070b20'}),deck=new T.Mesh(new T.PlaneGeometry(60,40),new T.MeshBasicMaterial({colorWrite:false}));deck.rotation.x=-PI/2;deck.position.set(0,-.03,0);deck.renderOrder=-5;G.add(deck);
    const B=1.16,D=.98,holz=mat('#d9853b',.6),kante=mat('#ffc93c',.5),K=ORT.slice(0,n).map(([LX,LZ])=>{const q=new T.Group(),loch=new T.Mesh(new T.PlaneGeometry(B*2,D*2),dunkel);q.position.z=LZ;G.add(q);loch.rotation.x=-PI/2;loch.position.set(LX,.006,0);q.add(loch);
    for(const[x,z,b,d]of[[0,D+.06,B*2+.24,.12],[0,-D-.06,B*2+.24,.12],[B+.06,0,.12,D*2],[-B-.06,0,.12,D*2]])q.add(M(new T.BoxGeometry(b,.09,d),kante,[LX+x,.03,z]));
    const fl=[-1,1].map(s=>{const g=new T.Group(),m=M(new T.BoxGeometry(B-.02,.05,D*2-.04),holz,[-s*B/2,0,0]);g.add(m);for(const z of[-.45,.45])g.add(M(new T.BoxGeometry(B-.10,.02,.05),mat('#a85d22',.7),[-s*B/2,.035,z]));g.position.set(LX+s*B,.03,0);g.userData.s=s;q.add(g);return g});return{fl,loch}});
    const z=new T.Group(),kn=new T.Group(),blau=mat('#4a63c9',.5);z.position.set(SX,0,SZ);z.add(M(new T.CylinderGeometry(.44,.52,.14,32),kante,[0,.07,0]),M(new T.CylinderGeometry(.30,.40,.86,32),blau,[0,.55,0]),M(new T.CylinderGeometry(.50,.42,.16,32),kante,[0,1.03,0]));
    const kopf=M(sph(.40,28,18),mat('#e23b3b',.3));kopf.scale.y=.62;kn.add(kopf,M(new T.CylinderGeometry(.40,.40,.10,32),mat('#b3262f',.4),[0,-.03,0]));z.add(kn);G.add(z);
    const wm=mat('#aebcf0',.9),st=Array.from({length:9},()=>{const m=M(sph(1,12,10),wm);G.add(m);return m});
    return t=>{kn.position.y=1.16-.12*druck(t);K.forEach(({fl,loch},i)=>{const w=t-AUF-NACH*i,o=w<0?0:PI*.56*(1-Math.exp(-w*16)*Math.cos(w*22));for(const g of fl)g.rotation.z=g.userData.s*o;loch.visible=w>=0});
      st.forEach((m,i)=>{const u=(t-2.54-(i%3)*.03)/.5,a=i/9*PI*2;m.visible=u>0&&u<1;if(m.visible){const w=1-(1-u)**2;m.position.set(LX+Math.cos(a)*(.5+w*.8),.08+w*(.25+i%3*.12),Math.sin(a)*(.4+w*.5));m.scale.setScalar(.34*(1-u)*(.7+i%3*.25))}})}}};}


/* ---------- Gemeinsames für die übrigen Arten ----------
   Jede endet gleich: der Sieger springt, die anderen schauen am Rand herein, erst schmollend, dann lachend. S_ und F_ hängen diesen Schluss an */
const SCHLUSS={y:[[3.0,0],[3.14,-.24],[3.26,.04,'hart'],[9,0]],sp:[[3.0,0],[3.14,.14],[3.28,-.12,'hart'],[9,-.08]],sr:[[3.0,0],[9,0]],kp:[[3.0,.02],[3.14,.10],[3.3,-.12],[9,-.06]],kw:[[3.0,.1],[9,.1]],L:[[2.94,'ruhe'],[3.12,'hol'],[3.28,'vau','hart'],[9,'vau']],R:[[2.94,'ruhe'],[3.12,'hol'],[3.28,'vau','hart'],[9,'vau']],gl:[[3.1,.9],[3.3,.1],[9,.1]],gr:[[3.1,.9],[3.3,.1],[9,.1]],m:[[2.92,'grinsen'],[3.12,'luft'],[3.26,'jubel','hart'],[9,'jubel']]},
 SCHAUT={y:[[3.0,0],[9,0]],sp:[[3.0,0],[9,.04]],kr:[[3.0,.10],[3.5,0],[9,0]],kp:[[3.0,-.05],[9,.02]],kw:[[3.0,0],[9,0]],L:[[3.0,'ruhe'],[9,'ruhe']],R:[[3.0,'ruhe'],[3.3,'wink'],[9,'wink']],gl:[[3.0,0],[9,0]],gr:[[3.0,0],[9,0]],m:[[3.1,'schmoll'],[3.74,'schmoll'],[3.92,'jubel'],[9,'jubel']]},
 mit=(D,E)=>{const o={...D};for(const k in E)o[k]=[...(D[k]||[]),...E[k]];return o},S_=D=>mit(D,SCHLUSS),F_=D=>mit(D,SCHAUT);
const huepf=(r,t)=>{const j=sprung(t,3.24,3.66,.42)+sprung(t,3.78,4.16,.34);if(j)luft(r,j,.34*Math.sqrt(j),.6*Math.sqrt(j))};
const wieder=(r,t,p,F)=>{lauf(r,Math.max(3.05,t-p*.12),F);const k=sst(3.22+p*.12,3.46+p*.12,t);r.weg=k<=0;rand(r,k,.05*Math.sin((t-3.4)*8+p)*k*sst(3.75,3.95,t));r.arm.R.h[0]+=Math.sin((t-3.3)*15+p)*.16*sst(3.6,3.8,t)};
/* Plätze der anderen, wenn mehrere fliegen: der Erste vorn, zwei dahinter */
const STAND=[[1.55,.15],[.20,-2.4],[2.55,-2.4]],KAMERA=[[0,0,.85,0,0],[1.2,0,.87,0,0],[2.9,0,.86,.02,0],[3.3,0,.88,0,0],[9,0,.90,0,0]];
const stab=(a,b,r,m)=>{const d=b.clone().sub(a),q=M(new T.CylinderGeometry(r,r,1,10),m);q.scale.y=d.length();q.position.copy(a).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return q};

/* ---------- 3 Riesenpfeil ----------
   Ein Pfiff, ein Wink: ein riesiger Pfeil mit Saugnapf fliegt heran, macht Plopp und nimmt den anderen mit. Hinten reitet er winkend noch einmal durchs Bild */
{const PLOPP=1.42,AB=1.72,WEG=2.18,LANG=2.35,
 // Spitze des Pfeils auf dem Hinweg
 spitze=t=>zahl(t,[[0,-9],[.98,-9],[PLOPP,.62],[AB,.70],[WEG,9.5,'zieh'],[9,9.5]]),
 zurueck=t=>mix(9.5,-10.5,cl((t-2.24)/.86)),
 S=S_({breit:1.2,y:[[0,0],[1.0,0],[PLOPP,0],[1.5,-.12,'hart'],[1.72,0]],sp:[[0,-.04],[.5,-.10],[.9,-.02],[1.5,.10],[1.8,0]],sw:[[0,0],[.6,0],[.9,-.2],[1.3,.2],[2.2,.1],[3,0],[9,0]],kp:[[0,0],[.45,-.14],[.8,-.02],[1.6,.04],[2.3,-.14]],kw:[[0,.35],[.5,.2],[.9,-.75],[1.2,-.6],[PLOPP,.55],[2.1,.75],[2.4,.4],[2.95,-.55]],
  L:[[0,'huefte'],[2.7,'huefte']],R:[[0,'ruhe'],[.22,'ruhe'],[.42,'pust'],[.72,'pust'],[.95,'hoch'],[1.15,'hoch'],[1.4,'huefte'],[2.3,'wink'],[2.75,'wink']],
  gl:[[0,.7],[1.8,.7]],gr:[[0,.6],[.4,.9],[.75,.7],[.95,0],[2.7,.1]],m:[[0,'cool'],[.36,'luft'],[.70,'luft'],[.86,'grinsen'],[1.36,'grinsen'],[1.46,'kraft','hart'],[1.7,'jubel'],[2.3,'stolz']]}),
 F=F_({breit:1.2,y:[[0,0],[PLOPP-.02,0],[PLOPP+.05,.05,'hart'],[AB,0]],sp:[[0,-.06],[PLOPP-.02,-.06],[PLOPP+.06,-.40,'hart'],[AB,-.16],[2.2,-.1]],kr:[[0,.06],[.6,-.06],[1.2,.06]],kp:[[0,-.10],[PLOPP,-.12],[PLOPP+.05,.24,'hart'],[AB,-.15]],kw:[[0,.10],[1.1,.1],[PLOPP,.1],[1.6,-.7],[2.0,-.2]],
  L:[[0,'huefte'],[PLOPP,'huefte'],[PLOPP+.08,'rudL','hart'],[1.62,'plumps'],[AB+.1,'vau','hart'],[2.2,'vau']],R:[[0,'huefte'],[PLOPP,'huefte'],[PLOPP+.08,'rudL','hart'],[1.62,'schau'],[AB+.1,'vau','hart'],[2.2,'vau'],[2.3,'wink'],[2.9,'wink']],
  gl:[[0,.8],[PLOPP,.8],[1.5,0,'hart']],gr:[[0,.8],[PLOPP,.8],[1.5,0,'hart']],m:[[0,'stolz'],[PLOPP-.02,'stolz'],[PLOPP+.04,'staunen','hart'],[1.64,'staunen'],[AB,'schreck','hart'],[2.2,'schreck'],[2.32,'jubel'],[3.0,'jubel']]});
 ART.pfeil={n:'Riesenpfeil',T:4.5,TITEL:3.18,kurz:[[0,.92],[1.16,2.24],[1.26,3.16],[2.5,4.25]],luecke:[2.2,3.16],wucht:[[PLOPP,1.1]],kam:KAMERA,
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.38],[9,-1.05]]),mix(.55,0,sst(2.3,3,t)),mix(.25,0,sst(2.5,3,t)));if(t>2.3&&t<2.95)r.arm.R.h[0]+=Math.sin(t*16)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);lauf(r,t-(p?.1+p*.05:0),F);const[X,Z]=STAND[p];
    if(t<AB){steh(r,X,Z,p?.6:PI*.42);return}
    if(t<WEG+.04){const d=spitze(t)-spitze(AB),u=sst(AB,AB+.2,t);luft(r,0,.35,.5);strampeln(r,t,.9*u);lage(r,X+d*(p?.9+p*.12:1),.35*u+(p?u*.9:0),Z,-.30*u-(p?1.4*p*sst(AB,WEG,t):0),PI*.42);r.weg=t>WEG;return}
    // Hinten herum: er sitzt auf dem Pfeil und winkt
    const x=zurueck(t);r.weg=t<2.24||t>3.11;luft(r,0,.62,.95);lage(r,x+1.0+p*1.45,1.95+.14*Math.sin(t*9),-5.2,.05*Math.sin(t*9),-1.0);r.arm.R.h[0]+=Math.sin(t*17+p)*.2},
  bau(G,n,kurz){const q=new T.Group(),rot=mat('#e23b3b',.35),hell=mat('#ffd45e',.35),dun=mat('#26315f',.5),st=M(new T.CylinderGeometry(.13,.13,1.9,16),dun,[-LANG-1.2,0,0]),fa=M(new T.CapsuleGeometry(.27,1.5,8,20),hell,[-1.55,0,0]),sp=M(new T.CylinderGeometry(.09,.12,.5,12),dun,[-.45,0,0]);for(const m of[st,fa,sp])m.rotation.z=PI/2;q.add(st,fa,sp);
    for(const x of[-1.95,-1.55,-1.15]){const m=M(new T.TorusGeometry(.275,.035,8,24),dun,[x,0,0]);m.rotation.y=PI/2;q.add(m)}
    const na=M(new T.LatheGeometry([[.10,0],[.16,-.10],[.30,-.22],[.52,-.30],[.56,-.36],[.50,-.36],[.28,-.27],[0,-.20]].map(([x,y])=>new T.Vector2(x,y)),28),rot);na.material.side=T.DoubleSide;na.rotation.z=PI/2;q.add(na);
    const fl=new T.Shape();fl.moveTo(0,.08);fl.lineTo(.42,.74);fl.lineTo(1.25,.74);fl.lineTo(1.25,.08);const fg=new T.ExtrudeGeometry(fl,{depth:.05,bevelEnabled:false});for(let i=0;i<4;i++){const m=M(fg,i%2?rot:hell),w=new T.Group();m.position.set(-1.25,0,-.025);w.add(m);w.rotation.x=i*PI/2+PI/4;w.position.x=-LANG-1.75;m.scale.x=1;w.scale.x=-1;m.position.x=-.2;m.material.side=T.DoubleSide;q.add(w)}
    G.add(q);const ring=new T.Mesh(new T.RingGeometry(.72,1,40),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false}));G.add(ring);
    return t=>{const n=t-PLOPP,z=t>=WEG+.06;q.visible=t>.9&&(!z||!kurz)&&t<3.12;if(!z){q.position.set(spitze(t)+.30,1.55+(t>AB?.35*sst(AB,AB+.2,t):0),.15);q.rotation.set(t*5*(1-sst(PLOPP-.1,PLOPP,t)),0,(n>0?.10*Math.exp(-n*7)*Math.sin(n*48):0)-.12*sst(AB,AB+.2,t));q.scale.set(1-(n>0?.16*Math.exp(-n*9)*Math.cos(n*36):0),1,1)}
      else{q.position.set(zurueck(t)-.6,2.35+.14*Math.sin(t*9),-5.2);q.rotation.set(0,PI,.05*Math.sin(t*9));q.scale.set(1.25,1.25,1.25)}
      const u=n/.34;ring.visible=u>0&&u<1;ring.position.set(.55,1.55,1.0);ring.scale.setScalar(.15+.95*u);ring.material.opacity=.95*(1-cl(u))}}}}

/* ---------- 9 Ballons ----------
   Er bekommt einen Strauß Ballons geschenkt und freut sich, bis die Füße den Boden verlassen. Dann winkt er und schwebt oben hinaus */
{const NIMM=.72,HEB=1.24,RAUS=2.74,NACH=.14,FARBE=['#ff6b5e','#ffc44d','#4fd6a0','#7cc0ff','#c0a4ff'],
 hoch=t=>{const u=cl((t-HEB)/(RAUS-HEB));return u<=0?0:.35*sst(0,.18,u)+11.5*u*u*(.35+.65*u)},
 // Wo die Schnüre zusammenlaufen: erst beim Sieger, dann beim anderen
 griff=(t,p)=>{const w=t-p*NACH*sst(1,1.3,t),[X,Z]=STAND[p],k=sst(.40,NIMM,t),g=V(X-.95,3.05+.10*sst(1.0,HEB,w)+hoch(w),Z+.75);g.x+=.22*Math.sin((w-HEB)*3.4)*sst(HEB,HEB+.3,w);return p?g:V(-.36,2.35,1.15).lerp(g,k)},
 S=S_({breit:1.2,y:[[0,0],[.45,.03],[.9,0],[1.18,-.10],[1.30,.02],[1.9,0]],sp:[[0,0],[.45,.06],[.9,-.06],[1.16,-.12],[1.32,.10],[1.8,-.06],[2.7,-.12]],sw:[[0,0],[.5,.25],[1.0,.25],[2.0,.2],[3,0],[9,0]],kp:[[0,-.05],[.6,-.02],[1.16,-.08],[1.30,-.06],[1.8,-.26],[2.6,-.40]],kw:[[0,.45],[1.2,.55],[2.0,.45],[2.7,.35]],
  L:[[0,'seit'],[.30,'nach'],[.80,'nach'],[1.05,'huefte'],[2.8,'huefte']],R:[[0,'huefte'],[1.0,'huefte'],[1.18,'pust'],[1.62,'pust'],[1.9,'wink'],[2.8,'wink']],gl:[[0,.9],[.70,.9],[.8,.1],[1.1,.7]],gr:[[0,.7],[1.1,.7],[1.2,.1]],m:[[0,'grinsen'],[.7,'grinsen'],[1.0,'cool'],[1.16,'luft'],[1.30,'luft'],[1.40,'puh'],[1.62,'puh'],[1.80,'jubel'],[2.7,'grinsen']]}),
 F=F_({breit:1.15,y:[[0,0],[.5,-.05],[.66,.05],[.9,0],[1.02,-.05],[1.14,.05],[HEB,.06]],sp:[[0,.02],[.6,-.10],[1.2,-.08],[1.5,.10],[2,0]],kr:[[0,0],[.6,.12],[1.0,-.10],[1.3,0]],kp:[[0,0],[.6,-.18],[1.15,-.20],[1.36,.36,'hart'],[1.60,.34],[1.85,-.05]],kw:[[0,-.45],[.7,-.35],[1.3,0],[2.7,-.3]],
  L:[[0,'ruhe'],[.45,'hoch'],[.95,'hoch'],[1.2,'huefte'],[1.38,'rudL','hart'],[1.7,'rudR'],[1.92,'wink'],[2.8,'wink']],R:[[0,'ruhe'],[.5,'hoch'],[2.8,'hoch']],gl:[[0,.2],[1.3,.4],[1.4,0,'hart']],gr:[[0,.2],[.6,.1],[NIMM,1],[2.9,1]],m:[[0,'grinsen'],[.45,'staunen'],[.74,'jubel'],[1.24,'jubel'],[1.36,'staunen','hart'],[1.46,'schreck'],[1.74,'schreck'],[1.95,'grinsen'],[2.2,'jubel'],[2.9,'jubel']]});
 ART.ballons={n:'Ballons',T:4.5,TITEL:3.18,kurz:[[0,.80],[1.24,2.76],[1.34,3.16],[2.5,4.25]],luecke:[2.76,3.16],wucht:[],kam:[[0,0,.85,0,0],[1.3,0,.86,0,0],[2.2,0,.82,.45,0],[2.9,0,.84,.15,0],[3.3,0,.88,0,0],[9,0,.90,0,0]],
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.35],[2.9,-1.35],[3.2,-1.05],[9,-1.05]]),.05,mix(.35,0,sst(2.6,3,t)));if(t<.86){r.root.updateMatrixWorld(true);greif(r,'L',griff(t,0),1-sst(NIMM-.04,.84,t))}if(t>1.9&&t<2.85)r.arm.R.h[0]+=Math.sin(t*15)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);const w=t-p*NACH*sst(1,1.3,t),h=hoch(w),[X,Z]=STAND[p],a=sst(HEB,HEB+.16,w);lauf(r,w,F);if(a>0){luft(r,0,.16*a,.35*a);strampeln(r,w,.7*a*(1-sst(1.75,2.1,w))+.18*a)}
    lage(r,X+.22*Math.sin((w-HEB)*3.4)*sst(HEB,HEB+.3,w),h,Z,.10*Math.sin((w-HEB)*3.4)*a,mix(-.45,-.15,a));r.weg=h>11.4;if(t>1.92&&!r.weg)r.arm.L.h[0]+=Math.sin(t*16)*.17;const k=p?1:sst(.52,NIMM,t);if(k>0){r.root.updateMatrixWorld(true);greif(r,'R',griff(t,p),k)}},
  bau(G,n){const B=[[0,2.05,-.1],[-.72,1.65,.12],[.70,1.72,.10],[-.38,2.72,-.25],[.48,2.80,-.2]],faden=mat('#f2ecdc',.8),kugel=sph(1,28,22),knopf=new T.ConeGeometry(.10,.14,12),farbe=FARBE.map(c=>mat(c,.22)),L=Array.from({length:n},(_,p)=>{const q=new T.Group();B.slice(0,p?3:5).forEach(([x,y,z],i)=>{const m=farbe[(i+p*2)%5],e=new T.Group(),k=M(kugel,m);k.scale.set(.56,.68,.56);const o=M(knopf,m,[0,-.70,0]);e.add(k,o);e.position.set(x,y,z);e.userData.y=y;q.add(e,stab(V(0,0,0),V(x,y-.72,z),.014,faden))});G.add(q);return q});
    return t=>L.forEach((q,p)=>{q.visible=t<3.0&&hoch(t-p*NACH)<11.4;q.position.copy(griff(t,p));q.rotation.z=.10*Math.sin(t*4.4+p)-.12*(1-sst(.4,.9,t));q.children.forEach((e,i)=>{if(e.userData.y)e.position.y=e.userData.y+.03*Math.sin(t*5+i)})})}}}

/* ---------- 10 Bauchstups ----------
   Tief Luft holen, der Bauch wird riesig, ein Stups, und der andere prallt wie ein Gummiball von Rand zu Rand */
{const A=1.16,RAUS=2.92,
 dick=t=>zahl(t,[[0,0],[.40,0],[.95,.85],[1.02,.80],[A,1,'hart'],[1.30,.45,'hart'],[1.42,.62],[1.60,.05],[9,0]]),
 S=S_({breit:1.3,y:[[0,0],[.35,0],[.90,.05],[1.03,-.16],[A,.04,'hart'],[1.5,0]],sp:[[0,0],[.40,.05],[.92,-.22],[1.03,-.10],[A,-.40,'hart'],[1.45,-.08],[2,0]],sw:[[0,0],[3,0],[9,0]],kp:[[0,0],[.40,.05],[.92,-.10],[A,.16,'hart'],[1.4,.02],[2.0,-.10],[2.7,-.24]],kw:[[0,0],[1.2,0],[1.46,.35],[1.60,.35],[1.92,-1.0],[2.02,-1.0],[2.32,.35],[2.40,.35],[2.70,-.7],[2.86,-.2]],
  L:[[0,'huefte'],[.35,'huefte'],[.92,'hintenL'],[A,'rudL','hart'],[1.5,'huefte'],[2.8,'huefte']],R:[[0,'ruhe'],[.35,'ruhe'],[.92,'hintenL'],[A,'rudL','hart'],[1.6,'huefte'],[2.8,'huefte']],
  gl:[[0,.7],[2.8,.7]],gr:[[0,.7],[2.8,.7]],b:[[0,1],[.4,1],[.95,1.4],[A,1.45],[1.5,1],[9,1]],m:[[0,'cool'],[.34,'grinsen'],[.46,'luft'],[1.05,'luft'],[A,'kraft','hart'],[1.45,'staunen'],[2.0,'grinsen'],[2.8,'stolz']]}),
 F=F_({breit:1.15,y:[[0,0],[.75,0],[.95,.02],[A,0]],sp:[[0,-.04],[.9,-.10],[A-.02,-.16],[A+.05,.30,'hart'],[1.5,0]],kr:[[0,.05],[.5,-.05],[1.0,0]],kp:[[0,-.08],[.6,.10],[.95,.05],[A,.2],[1.4,-.05]],kw:[[0,.0],[1.2,0]],
  L:[[0,'huefte'],[.62,'huefte'],[.92,'achsel'],[A,'achsel'],[A+.07,'rudL','hart'],[1.5,'weit'],[2.9,'weit']],R:[[0,'huefte'],[.62,'huefte'],[.92,'achsel'],[A,'achsel'],[A+.07,'rudL','hart'],[1.5,'weit'],[2.9,'weit']],gl:[[0,.7],[.9,.1]],gr:[[0,.7],[.9,.1]],
  m:[[0,'stolz'],[.52,'stolz'],[.70,'staunen'],[1.0,'staunen'],[A-.02,'ups'],[A+.06,'schreck','hart'],[1.42,'schreck'],[1.50,'ups','hart'],[1.62,'schreck'],[2.9,'schreck']]}),
 // Von Rand zu Rand: Zeit, Seite (1 rechts, -1 links), Höhe, Tiefe, Drehung
 BAHN=[[A,null,0,.15,0],[1.44,1,1.5,-.3,-1.2],[1.86,-1,3.4,-2.6,3.4],[2.28,1,5.0,-1.6,-1.5],[2.62,-1,6.6,-2.2,3.2],[RAUS,1.7,8.6,-2.6,.4]];
 ART.bauch={n:'Bauchstups',T:4.5,TITEL:3.18,kurz:[[0,.62],[.40,A],[1.24,2.94],[1.34,3.16],[2.5,4.25]],luecke:[2.94,3.16],wucht:[[A,1.4],[1.44,.8],[1.86,.8],[2.28,.6],[2.62,.5]],kam:[[0,0,.85,0,0],[.95,0,.88,0,0],[A,0,.86,0,.02,'hart'],[2.0,0,.83,.25,0],[2.8,0,.84,.30,0],[3.3,0,.88,0,0],[9,0,.90,0,0]],
  s(r,t){lauf(r,t,S);const d=dick(t),h=sst(1.5,2.0,t);r.spine.scale.x*=1+.42*d;r.spine.scale.z*=1+.36*d;r.spine.scale.y*=1+.10*d;steh(r,zahl(t,[[0,-1.40],[.95,-1.50],[1.03,-1.56],[A,-.92,'hart'],[1.35,-1.02],[3,-1.0],[9,-.95]]),0,mix(1.15,0,h));huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);const w=t-p*.13,[X,Z]=STAND[p];lauf(r,w,F);r.root.scale.set(1,1,1);if(w<A){steh(r,X,Z,p?-.6:-1.05);return}
    let i=0;while(i<BAHN.length-2&&w>=BAHN[i+1][0])i++;const[a,sa,ya,za,wa]=BAHN[i],[b,sb,yb,zb,wb]=BAHN[i+1],u=cl((w-a)/(b-a)),nah=r.rand-.75,seite=(s,z)=>s==null?X:s*(nah-z*.30),x=mix(seite(sa,za),seite(sb,zb),u),y=mix(ya,yb,u)+(i?.9:.7)*4*u*(1-u)*.7,z=mix(sa==null?Z:za,zb,u);
    luft(r,0,.55,.7);const n=w-a,q=i?Math.exp(-n*13)*Math.cos(n*30):0,e=i<4?Math.exp(-(b-w)*30):0;lage(r,x,y,z-p*.7,mix(wa,wb,u)-p*.4,mix(-1.05,0,sst(0,.3,w-A)));const k=.26*q+.20*e;r.root.scale.set(1-k*.8,1+k*.5,1+k*.3);r.weg=w>=RAUS},
  bau(G){const R=[A,1.44,1.86,2.28,2.62].map(()=>{const m=new T.Mesh(new T.RingGeometry(.74,1,40),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false}));G.add(m);return m});
    return(t,rand=3.3)=>R.forEach((m,i)=>{const[a,s,y,z]=BAHN[i],u=(t-a)/.30;m.visible=u>0&&u<1;m.position.set(s==null?.25:s*(rand-.15-z*.3),y+1.75,z+1.1);m.scale.setScalar(.15+(i?.7:1)*u);m.material.opacity=.9*(1-cl(u))})}}}

/* ---------- 5 Greifarm ----------
   Wie im Spielzeugautomaten: Eine große bunte Klaue kommt neben ihm herunter, greift ihn um den Bauch, legt ihn quer und trägt ihn zur Seite hinaus.
   Der Arm setzt immer seitlich am Bauch an. Über Kopf und Hals ist zu keiner Zeit etwas */
{const KNOPF=.50,DA=1.02,GRIFF=1.18,HEB=1.32,QUER=1.78,LOS=2.10,RAUS=2.74,X=1.30,Z=.15,BAUCH=1.36,
 // Mitte der Figur und Neigung, sobald die Klaue sie hält
 bahn=(t,R)=>{const u=cl((t-LOS)/(RAUS-LOS)),q=sst(HEB,QUER,t);return{x:X+.55*q-.25*sst(1.9,LOS+.06,t)*(1-u)+(R+3.4-X)*u*u,y:2.15*q+.14*Math.sin((t-HEB)*8)*q,a:(PI/2-.12)*q+.13*Math.sin((t-HEB)*9)*q}},
 kippt=p=>2.22+p*.07,HINTEN=[0,[-.25,-2.2],[.50,-3.7]],
 S=S_({breit:1.2,y:[[0,0],[.42,.02],[KNOPF,-.07,'hart'],[.65,0],[1.24,0],[HEB,-.07,'hart'],[1.5,0]],sp:[[0,.03],[KNOPF,.10],[.75,-.05],[HEB,.10],[1.7,-.06],[2.7,-.06]],sw:[[0,.1],[2.5,.1],[3,0],[9,0]],kp:[[0,.16],[.42,.22],[.60,.05],[.8,-.12],[1.05,.05],[1.24,.20],[1.5,-.05],[1.9,-.14],[2.7,-.16]],kw:[[0,.10],[.5,.05],[.8,.55],[1.2,.2],[1.6,.5],[2.7,.6]],
  L:[[0,'hol'],[2.1,'hol'],[2.4,'huefte'],[2.8,'huefte']],R:[[0,'hol'],[2.1,'hol'],[2.4,'wink'],[2.8,'wink']],gl:[[0,.8],[2.8,.7]],gr:[[0,.6],[2.2,.6],[2.4,.1]],m:[[0,'cool'],[.40,'cool'],[.6,'grinsen'],[1.2,'grinsen'],[HEB,'kraft','hart'],[1.6,'jubel'],[2.2,'stolz']]}),
 F=F_({breit:1.1,y:[[0,0],[GRIFF-.02,0],[GRIFF+.05,.06,'hart'],[HEB,0]],sp:[[0,-.05],[GRIFF,-.05],[HEB,.06],[2,0]],kr:[[0,.05],[.6,-.06],[1.0,.05],[HEB,0],[1.6,.10],[1.9,-.10],[2.2,.10],[2.5,-.1]],kp:[[0,-.10],[.9,-.08],[GRIFF,-.05],[1.6,-.1],[2.3,-.06]],kw:[[0,.10],[.70,-.05],[.92,.45],[GRIFF,.40],[1.45,0],[2.3,0]],
  L:[[0,'huefte'],[.86,'huefte'],[1.06,'hoch'],[HEB,'hoch'],[1.5,'vau'],[2.9,'vau']],R:[[0,'huefte'],[.86,'huefte'],[1.06,'hoch'],[HEB,'hoch'],[1.6,'wink'],[2.9,'wink']],
  gl:[[0,.8],[.86,.8],[1.0,0]],gr:[[0,.8],[.86,.8],[1.0,0]],m:[[0,'stolz'],[.86,'stolz'],[.98,'staunen'],[1.44,'staunen'],[1.62,'jubel'],[2.9,'jubel']]});
 ART.greifarm={n:'Greifarm',T:4.5,TITEL:3.18,kurz:[[0,.90],[1.28,2.78],[1.38,3.16],[2.5,4.25]],luecke:[2.78,3.16],wucht:[[GRIFF,.4]],kam:[[0,0,.82,0,0],[1.3,0,.83,0,0],[1.9,0,.82,.10,0],[2.8,0,.84,.05,0],[3.3,0,.88,0,0],[9,0,.90,0,0]],
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.60],[2.8,-1.60],[3.2,-1.05],[9,-1.0]]),.05,mix(.40,0,sst(2.5,2.9,t)));const k=1-sst(2.12,2.3,t);if(k>0){r.root.updateMatrixWorld(true);greif(r,'L',V(-.68,1.55,1.62),k);greif(r,'R',V(-1.40,1.72+.10*(1-Math.exp(-Math.abs(t-KNOPF)*14))*(1-Math.exp(-Math.abs(t-HEB)*14)),1.72),k)}if(t>2.4&&t<2.85)r.arm.R.h[0]+=Math.sin(t*15)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);
    if(p){// Wer dahinter steht, steht links vom Arm und fliegt erst hinterher, wenn der Arm schon weg ist
      const[x,z]=HINTEN[p],L=kippt(p);lauf(r,t<L?Math.min(t,.84):1.7,F);if(t<L){if(t>1.2)r.miene('stolz','jubel',sst(1.3,1.5,t));steh(r,x,z,-.10);return}
      const u=cl((t-L)/.44);luft(r,0,.30,.5);strampeln(r,t,.8);lage(r,mix(x,r.rand+3,u*u*.4+u*.6),3.0*u-1.0*u*u,z-.5*u,-PI*1.2*u,.1);r.weg=u>=1;return}
    lauf(r,t,F);if(t<HEB){steh(r,X,Z,-.06);return}const b=bahn(t,r.rand),q=sst(HEB,QUER,t);luft(r,0,.16*q,.25*q);strampeln(r,t*.62,.7*q);lage(r,b.x,b.y,Z,b.a,-.06);r.weg=t>=RAUS},
  bau(G){const gelb=mat('#ffc44d',.35),rot=mat('#ff6b5e',.35),gruen=mat('#4fd6a0',.35),dun=mat('#26315f',.5),weiss=mat('#f6f1e4',.4);
    // Ein Arm aus dicken bunten Ringen, vom Punkt a zum Punkt b
    const ringe=(n,r)=>Array.from({length:n},(_,i)=>{const m=M(new T.CylinderGeometry(r*(i%2?.86:1),r*(i%2?.86:1),1,24),i%2?rot:gelb);G.add(m);return m}),lege=(L,a,b)=>{const d=b.clone().sub(a),l=d.length()/L.length;d.normalize();L.forEach((m,i)=>{m.position.copy(a).addScaledVector(d,l*(i+.5));m.scale.y=l*1.02;m.quaternion.setFromUnitVectors(V(0,1,0),d)})},
     unten=ringe(3,.27),oben=ringe(18,.30),knie=M(sph(.40,24,18),gruen);G.add(knie);
    // Die Klaue in der Ebene der Figur: Nabe rechts am Bauch, drei gepolsterte Finger vorn und hinten herum
    const K=new T.Group(),nabe=M(sph(.40,24,18),gruen,[1.34,0,0]);nabe.scale.x=.8;K.add(nabe);const F3=[[1,.26],[1,-.26],[-1,0]].map(([s,y])=>{const g=new T.Group(),b=M(new T.TorusGeometry(1.14,.155,14,30,PI*.80),y<0?gelb:rot);b.rotation.x=PI/2*s;b.position.x=-1.24;const e=PI*.80,sp=M(sph(.24,18,14),weiss,[-1.24+1.14*Math.cos(e),0,s*1.14*Math.sin(e)]);g.add(b,sp);g.position.set(1.24,y,0);g.scale.z=1;g.userData.s=s;K.add(g);return g});G.add(K);
    const f=new T.Group(),kn=M(new T.CylinderGeometry(.10,.10,.10,18),rot,[-.12,.17,.05]);f.add(M(new T.BoxGeometry(.82,.26,.50),gelb),M(new T.BoxGeometry(.86,.07,.54),dun,[0,-.12,0]),kn,M(new T.CylinderGeometry(.07,.07,.08,14),gruen,[.20,.16,.05]),M(new T.CylinderGeometry(.018,.018,.55,8),dun,[.34,.38,-.14]),M(sph(.05,12,10),rot,[.34,.67,-.14]));f.position.set(-1.04,1.50,1.62);f.rotation.set(.25,.25,0);G.add(f);
    return(t,R=3.3)=>{const b=bahn(t,R),an=sst(.88,DA+.10,t),ab=zahl(t,[[0,9],[KNOPF,9],[.84,.1],[.92,0],[9,0]]),offen=1-sst(DA,GRIFF,t),da=t<3.05&&t>.4;
      // Die Klaue kommt ganz außen herunter und rückt erst auf Bauchhöhe heran
      const c=Math.cos(b.a),s=Math.sin(b.a),dy=BAUCH-1.75,mx=b.x-dy*s,my=b.y+1.75+dy*c+ab,vor=(1-an)*2.7;K.visible=knie.visible=da;K.position.set(mx+vor*c,my+vor*s,Z);K.rotation.set(0,0,b.a);for(const g of F3)g.rotation.y=-g.userData.s*.62*offen;
      const n=V(mx+(1.55+vor)*c,my+(1.55+vor)*s,Z),e=V(mx+(2.05+vor)*c,my+(2.05+vor)*s,Z-.1);knie.position.copy(e);lege(unten,n,e);lege(oben,e,V(e.x+.5*(1-sst(HEB,QUER,t)),e.y+11,Z-.4));for(const m of[...unten,...oben])m.visible=da;
      const k=sst(2.10,2.36,t);f.visible=k<.9;f.scale.setScalar(1.001-k);kn.position.y=.17-.05*(Math.exp(-Math.abs(t-KNOPF)*14)+Math.exp(-Math.abs(t-HEB)*14))}}}}



/* Beine beim Laufen: ph ist der Schritt, k wie weit */
const schritte=(r,ph,k)=>{for(const[s,g]of[['L',1],['R',-1]]){const a=Math.sin(ph)*g,b=Math.cos(ph)*g;r['leg'+s].rotation.set(-a*k,0,0);r['knee'+s].rotation.set(.35*k+Math.max(0,b)*1.1*k,0,0)}};
const strecke=(t,K)=>{let s=0;for(let i=0;i<K.length-1;i++){const[a,v]=K[i],[b,w]=K[i+1];if(t<=a)break;const e=Math.min(t,b),x=mix(v,w,(e-a)/(b-a));s+=(e-a)*(v+x)/2}return s};

/* ---------- 4 Bierdeckel ----------
   Der andere steht ahnungslos auf einem riesigen Bierdeckel. Ein Schnipser, und er kreiselt hinaus und hinten noch einmal vorbei */
{const A=1.12,LOS=1.62,WEG=2.22,
 dreh=t=>-strecke(t,[[A,0],[1.5,17],[2.3,21],[9,21]]),fahrt=t=>t<LOS?.10*Math.sin((t-A)*9)*sst(A,1.4,t):8.2*((t-LOS)/(WEG-LOS))**2,
 wackel=t=>.09*Math.sin((t-A)*15)*sst(A,A+.12,t),zurueck=t=>mix(9.5,-9.5,cl((t-2.28)/.84)),
 S=S_({breit:1.3,y:[[0,0],[.30,0],[.62,-.40],[1.0,-.42],[A,-.36,'hart'],[1.45,-.30],[1.75,0]],sp:[[0,-.02],[.3,0],[.62,.42],[1.0,.46],[A,.36,'hart'],[1.45,.20],[1.8,-.04]],sw:[[0,.1],[.6,.2],[1.5,.2],[2,0],[3,0],[9,0]],kp:[[0,0],[.3,.12],[.62,-.10],[1.0,-.06],[A,-.20],[1.5,-.22],[2.0,-.05]],kw:[[0,.4],[.6,.25],[1.2,.35],[1.9,.75],[2.3,.45],[3.0,-.5]],
  L:[[0,'huefte'],[.35,'hol'],[.7,'schoepf'],[1.0,'schoepf'],[A,'nach','hart'],[1.45,'nach'],[1.8,'huefte'],[2.8,'huefte']],R:[[0,'ruhe'],[.4,'huefte'],[1.6,'huefte'],[1.9,'wink'],[2.8,'wink']],gl:[[0,.7],[.6,.9],[A-.01,1],[A+.02,.1,'hart'],[1.7,.6]],gr:[[0,.7],[1.7,.7],[1.9,.1]],
  m:[[0,'cool'],[.32,'grinsen'],[.66,'luft'],[1.0,'kraft'],[A+.05,'grinsen','hart'],[1.6,'jubel'],[2.3,'stolz']]}),
 F=F_({breit:1.15,y:[[0,0],[A-.01,0],[A+.06,-.10,'hart'],[1.4,0]],sp:[[0,-.05],[A,-.05],[A+.06,.12,'hart'],[1.45,-.10],[2.1,-.16]],kr:[[0,.06],[.6,-.06],[1.1,.05],[1.5,.18],[2.2,.10]],kp:[[0,-.10],[A,-.10],[1.4,.06],[2.2,-.1]],kw:[[0,.1],[A,-.15],[1.3,.35],[2.2,0]],
  L:[[0,'huefte'],[A,'huefte'],[A+.10,'rudL','hart'],[1.45,'weit'],[2.95,'weit']],R:[[0,'huefte'],[A,'huefte'],[A+.10,'rudR','hart'],[1.45,'weit'],[2.95,'weit']],gl:[[0,.8],[A,.8],[A+.1,0,'hart']],gr:[[0,.8],[A,.8],[A+.1,0,'hart']],
  m:[[0,'stolz'],[A,'stolz'],[A+.06,'staunen','hart'],[1.36,'staunen'],[1.48,'schreck'],[2.2,'schreck'],[2.4,'jubel'],[3.0,'jubel']]}),
 lauf_=(t,p)=>t-p*.10*sst(1.0,A,t);
 ART.deckel={n:'Bierdeckel',T:4.5,TITEL:3.18,kurz:[[0,.78],[1.20,2.26],[1.30,3.16],[2.5,4.25]],luecke:[2.24,3.16],wucht:[[A,.35]],kam:KAMERA,
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.50],[.6,-1.30],[1.5,-1.30],[2.0,-1.35],[3.1,-1.02],[9,-1.0]]),.35,mix(.55,0,sst(1.6,2.1,t)));const k=sst(.60,.80,t)*(1-sst(1.32,1.6,t));if(k>0){r.root.updateMatrixWorld(true);greif(r,'L',V(mix(-.34,.12,sst(A-.02,A+.05,t)),.62,1.05),k)}if(t>1.95&&t<2.85)r.arm.R.h[0]+=Math.sin(t*15)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);const w=lauf_(t,p),[X,Z]=STAND[p];lauf(r,w,F);
    if(t<2.27){const q=wackel(w);lage(r,X+fahrt(w),.13,Z,q-.10*sst(LOS,WEG,w),dreh(w)-.10,q*.6);r.weg=w>WEG;return}
    r.weg=t>3.11;lage(r,zurueck(t)+p*2.4,.45+.3*Math.sin(t*3),-6.5,.10*Math.sin(t*11+p),dreh(t))},
  bau(G,n,kurz){const cr=mat('#f4e6c2',.7),rot=mat('#dc343c',.6),go=mat('#ffc44d',.55),bl=mat('#26315f',.6),R=(a,b,m,y)=>{const q=M(new T.RingGeometry(a,b,56),m,[0,y,0]);q.rotation.x=-PI/2;return q};
    const D=Array.from({length:n},(_,p)=>{const q=new T.Group(),k=p?.86:1;q.add(M(new T.CylinderGeometry(1.36,1.36,.11,56),cr,[0,.055,0]),R(1.12,1.30,rot,.113),R(1.02,1.07,bl,.113),R(0,.40,go,.113));for(let i=0;i<8;i++){const s=M(new T.RingGeometry(.52,.94,10,1,i*PI/4,PI/8),i%2?rot:bl,[0,.113,0]);s.rotation.x=-PI/2;q.add(s)}q.scale.set(k,1,k);G.add(q);return q});
    return t=>{D.forEach((q,p)=>{const w=lauf_(t,p),[X,Z]=STAND[p];q.rotation.order='ZYX';if(t<2.27){const a=wackel(w);q.visible=w<=WEG;q.position.set(X+fahrt(w),.01,Z);q.rotation.set(a*.6,dreh(w),a-.10*sst(LOS,WEG,w))}else{q.visible=!kurz&&t<3.11;q.position.set(zurueck(t)+p*2.4,.33+.3*Math.sin(t*3),-6.5);q.rotation.set(0,dreh(t),.10*Math.sin(t*11+p))}});}}}}

/* ---------- 6 Eingerollt ----------
   Ruck am Teppich: Er wickelt den anderen um den Bauch ein. Gesicht und Arme bleiben frei. Wie ein Kreisel tanzt er hinaus und hüpft hinten winkend noch einmal vorbei */
{const ZUG=.98,ZU=1.50,LOS=1.72,RAUS=2.30,NACH=.10,RAD=1.12,
 zurueck=(t,p,R)=>mix(R*1.5+1.4+p*1.7,-R*1.5-1.4,cl((t-2.34)/.80)),
 wie=(t,p,R)=>{const w=t-p*NACH*sst(.8,ZUG,t),[X,Z]=STAND[p];if(t>2.33){const h=Math.abs(Math.sin(t*10+p));return{w,x:zurueck(t,p,R),z:-5.6,y:.35+.75*h,rz:.10*Math.sin(t*10+p),ry:-.35,zu:1,weg:t>3.12}}
  const u=cl((w-LOS)/(RAUS-LOS)),k=sst(ZU,LOS,w);return{w,x:X-.18*Math.sin(cl((w-ZU)/(LOS-ZU))*PI)+7.5*u*u,z:Z,y:.12*Math.abs(Math.sin((w-ZU)*13))*k,rz:(.16*Math.sin((w-ZU)*17))*k*(1-u)-.22*u,ry:strecke(w,[[ZUG,0],[1.15,15.4],[1.4,15.4],[ZU,2],[LOS,2],[2.0,17],[9,17]]),zu:sst(ZUG+.02,ZU,w),weg:w>=RAUS}},
 S=S_({breit:1.3,y:[[0,0],[.30,0],[.62,-.38],[.90,-.40],[ZUG+.08,-.10,'hart'],[1.5,0]],sp:[[0,-.02],[.3,0],[.62,.46],[.90,.50],[ZUG+.10,-.26,'hart'],[1.5,-.02],[1.62,.06],[1.74,.12],[1.95,-.04]],sw:[[0,.1],[.6,.2],[1.5,.2],[2,0],[3,0],[9,0]],kp:[[0,0],[.62,.05],[.9,-.05],[1.2,.05],[2.0,.10],[2.5,.20],[2.8,.1]],kw:[[0,.4],[.6,.25],[1.2,.35],[1.9,.45],[2.5,.35]],
  L:[[0,'huefte'],[.35,'hol'],[.62,'hol'],[.92,'hol'],[ZUG+.10,'tief','hart'],[1.45,'tief'],[1.60,'hol'],[LOS,'nach','hart'],[2.0,'nach'],[2.2,'huefte'],[2.8,'huefte']],R:[[0,'ruhe'],[.35,'hol'],[.92,'hol'],[ZUG+.10,'tief','hart'],[1.45,'tief'],[1.7,'huefte'],[2.1,'huefte'],[2.3,'wink'],[2.8,'wink']],
  gl:[[0,.7],[.6,.2],[.75,1],[1.4,1],[1.6,.3],[2.2,.7]],gr:[[0,.7],[.6,.2],[.75,1],[1.4,1],[2.2,.7],[2.3,.1]],m:[[0,'cool'],[.32,'grinsen'],[.66,'luft'],[.92,'kraft'],[1.2,'kraft'],[1.36,'jubel'],[1.7,'grinsen'],[2.0,'jubel'],[2.5,'stolz']]}),
 F=F_({breit:1.0,y:[[0,0],[ZUG,0],[ZUG+.06,-.08,'hart'],[1.3,0]],sp:[[0,-.05],[ZUG,-.05],[1.2,0]],kr:[[0,.06],[.6,-.06],[1.0,.05],[1.6,.08],[1.8,-.08],[2.1,0]],kp:[[0,-.10],[ZUG,-.12],[1.3,0]],kw:[[0,.10],[ZUG,-.1],[1.5,0]],
  L:[[0,'huefte'],[ZUG-.02,'huefte'],[ZUG+.12,'hoch','hart'],[1.5,'hoch'],[1.7,'vau'],[2.95,'vau']],R:[[0,'huefte'],[ZUG-.02,'huefte'],[ZUG+.12,'hoch','hart'],[1.5,'hoch'],[1.7,'vau'],[2.33,'vau'],[2.4,'wink'],[2.95,'wink']],gl:[[0,.8],[ZUG,.8],[1.1,0]],gr:[[0,.8],[ZUG,.8],[1.1,0]],
  m:[[0,'stolz'],[ZUG,'stolz'],[ZUG+.05,'staunen','hart'],[1.50,'staunen'],[1.64,'jubel'],[2.9,'jubel']]});
 ART.teppich={n:'Eingerollt',T:4.5,TITEL:3.18,kurz:[[0,.82],[1.24,2.32],[1.34,3.16],[2.5,4.25]],luecke:[2.32,3.16],wucht:[[ZUG+.05,.3]],kam:KAMERA,
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.55],[.6,-1.50],[ZUG,-1.62],[1.3,-1.72,'hart'],[1.6,-1.25],[2.1,-1.25],[2.6,-1.45],[3.1,-1.02],[9,-1.0]]),-.05,mix(.75,0,sst(2.1,2.6,t)));const k=sst(.56,.72,t)*(1-sst(1.30,1.45,t));if(k>0){const g=griff(t);r.root.updateMatrixWorld(true);greif(r,'L',V(g.x,g.y,.62),k);greif(r,'R',V(g.x,g.y,1.12),k)}if(t>2.3&&t<2.85)r.arm.R.h[0]+=Math.sin(t*15)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);const o=wie(t,p,r.rand);lauf(r,o.w,F);if(o.y>.02)luft(r,0,.05,.25);lage(r,o.x,o.y,o.z,o.rz,o.ry-.10*(1-sst(ZUG,1.2,o.w)));if(t>2.4)r.arm.R.h[0]+=Math.sin(t*16+p)*.17;r.weg=o.weg},
  bau(G,n,kurz){const rot=new T.MeshStandardMaterial({color:'#b3262f',roughness:.85,side:T.DoubleSide}),go=new T.MeshStandardMaterial({color:'#f5b93d',roughness:.7,side:T.DoubleSide}),bl=new T.MeshStandardMaterial({color:'#26407f',roughness:.85,side:T.DoubleSide}),H=1.30;
    const band=(r,h,y,m)=>M(new T.CylinderGeometry(r,r,h,48,1,true),m,[0,y,0]),K=Array.from({length:n},()=>{const q=new T.Group(),i=new T.Group();i.add(band(RAD,H,0,rot),band(RAD-.09,H,0,rot),band(RAD+.008,.16,H/2-.22,go),band(RAD+.008,.16,-H/2+.22,go),band(RAD+.008,.46,0,bl),band(RAD+.014,.07,.30,go),band(RAD+.014,.07,-.30,go));for(const y of[H/2,-H/2]){const e=M(new T.RingGeometry(RAD-.09,RAD,48),go,[0,y,0]);e.rotation.x=-PI/2;i.add(e)}
      // Lose Kante, damit man das Rollen sieht
      const l=M(new T.BoxGeometry(.05,H,.30),go,[RAD+.03,0,.05]);l.rotation.y=.25;i.add(l);i.position.y=-.68;q.add(i);G.add(q);return q});
    const L=Array.from({length:n},(_,p)=>{const q=new T.Group(),b=1.95;for(const[z,d,m]of[[0,b,rot],[b/2-.22,.16,go],[-b/2+.22,.16,go],[0,.46,bl]]){const s=M(new T.PlaneGeometry(1,d),m,[.5,m===rot?.012:.02,z]);s.rotation.x=-PI/2;q.add(s)}G.add(q);return q});
    // Das Ende, das der Sieger in der Hand hält
    const kn=new T.Group(),kg=new T.PlaneGeometry(1,1.95);const f1=M(kg,rot);f1.rotation.x=-PI/2;f1.position.x=.5;kn.add(f1);const f2=M(new T.PlaneGeometry(.12,1.95),go,[.06,.012,0]);f2.rotation.x=-PI/2;kn.add(f2);G.add(kn);
    return(t,R=3.3)=>{K.forEach((q,p)=>{const o=wie(t,p,R),k=o.zu;q.visible=k>0&&!o.weg&&!(kurz&&t>2.33);q.rotation.order='ZYX';q.rotation.set(0,o.ry,o.rz);q.position.set(o.x,o.y+1.75,o.z);q.scale.set(mix(1.25,1,k),Math.max(.05,cl(k*2.2)),mix(1.25,1,k))});
      L.forEach((q,p)=>{const w=t-p*NACH*sst(.8,ZUG,t),k=1-sst(ZUG+.04,ZU,w),[X,Z]=STAND[p],r1=X+1.5,l0=p?X-1.5:.05;q.visible=k>.01;q.position.set(mix(X,l0,k),0,Z);q.scale.x=mix(X,r1,k)-mix(X,l0,k)});
      const g=griff(t),u=1-sst(ZUG+.04,ZU-.12,t),e=mix(1.2,.05,u);kn.visible=u>.02;const d=Math.hypot(e-g.x,g.y);kn.position.set(g.x,Math.max(.012,g.y),STAND[0][1]);kn.scale.x=d;kn.rotation.z=-Math.asin(cl(Math.max(0,g.y-.012)/d))}}};
 // Wo der Sieger den Teppich hält
 function griff(t){const k=sst(.66,.88,t),z=sst(ZUG-.05,ZUG+.14,t);return V(mix(-.78,-.98,k)-.15*z,.03+.42*k+.75*z,.6)}}

/* ---------- 7 Laufband ----------
   Er läuft locker mit, der Sieger dreht am Regler, er rennt um sein Leben und verliert */
{const DREH=.86,VOLL=1.30,STOLP=1.98,RAUS=2.50,HOCH=.34,
 weg_=t=>strecke(t,[[0,1.2],[DREH,1.4],[VOLL,5.2],[1.9,6.4],[2.6,6.4],[2.95,0],[9,0]]),ph=t=>weg_(t)*4.2+.6,
 S=S_({breit:1.2,y:[[0,0],[DREH,0],[DREH+.08,-.05,'hart'],[1.2,0]],sp:[[0,.02],[.7,.08],[DREH+.1,.12],[1.5,.02],[2.2,-.08]],sw:[[0,.1],[1.5,.1],[3,0],[9,0]],kp:[[0,0],[.6,.14],[DREH,.12],[1.2,-.02],[2.2,-.08]],kw:[[0,.5],[.55,.15],[.80,.10],[1.05,.5],[2.0,.65],[2.6,.4]],
  L:[[0,'huefte'],[.4,'hol'],[2.0,'hol'],[2.2,'huefte'],[2.8,'huefte']],R:[[0,'ruhe'],[1.3,'ruhe'],[1.6,'huefte'],[2.2,'huefte'],[2.35,'wink'],[2.8,'wink']],gl:[[0,.7],[2.8,.7]],gr:[[0,.7],[2.2,.7],[2.35,.1]],m:[[0,'cool'],[.5,'grinsen'],[DREH,'luft'],[1.2,'grinsen'],[1.6,'jubel'],[2.4,'stolz']]}),
 F=F_({breit:1.0,y:[[0,0],[2.95,0]],sp:[[0,.05],[DREH,.06],[VOLL,.26],[1.8,.36],[STOLP,.42],[2.1,-.2,'hart'],[2.5,-.1]],kr:[[0,0],[1.4,.05],[1.9,-.05]],kp:[[0,-.08],[DREH,-.10],[VOLL,-.12],[1.8,-.34],[STOLP,-.30],[2.1,.2,'hart']],kw:[[0,.35],[1.0,.45],[2.0,.3],[2.4,0]],
  L:[[0,'anker'],[STOLP,'anker'],[2.10,'rudL','hart'],[2.95,'rudL']],R:[[0,'anker'],[STOLP,'anker'],[2.10,'rudR','hart'],[2.95,'rudR']],gl:[[0,.9],[STOLP,.9],[2.1,0,'hart']],gr:[[0,.9],[STOLP,.9],[2.1,0,'hart']],
  m:[[0,'cool'],[DREH+.1,'cool'],[DREH+.25,'staunen'],[1.30,'ups'],[1.6,'kraft'],[1.86,'ups'],[STOLP,'ups'],[STOLP+.07,'schreck','hart'],[2.9,'schreck']]}),
 uhr_=(t,p)=>t-p*.12*sst(DREH,1.2,t),platz=(t,X)=>X-.10+zahl(t,[[0,0],[1.15,.02],[VOLL+.1,.55],[1.55,.15],[1.75,.75],[1.86,.55],[STOLP,1.10,'zieh'],[9,1.1]]);
 const raus=t=>11*sst(2.56,3.12,t)**2;
 ART.laufband={n:'Laufband',T:4.5,TITEL:3.18,kurz:[[0,.80],[1.24,2.54],[1.34,3.16],[2.5,4.25]],luecke:[2.52,3.16],wucht:[[STOLP+.04,.5]],kam:KAMERA,
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.60],[2.6,-1.60],[3.1,-1.02],[9,-1.0]]),.10,mix(.70,0,sst(2.2,2.7,t)));const k=sst(.42,.62,t)*(1-sst(1.95,2.15,t));if(k>0){r.root.updateMatrixWorld(true);const a=mix(-.6,1.2,sst(DREH,DREH+.16,t))+.10*Math.sin(t*20)*sst(VOLL,1.5,t);greif(r,'L',V(-.42+.10*Math.cos(a),2.02+.10*Math.sin(a),1.02),k)}if(t>2.3&&t<2.85)r.arm.R.h[0]+=Math.sin(t*15)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);const w=uhr_(t,p),[X,Z]=STAND[p],s=ph(w)+p*1.3,sc=sst(DREH,VOLL,w);lauf(r,w,F);
    if(w<STOLP+.04){luft(r,0,0,0);schritte(r,s,.62+.38*sc);const sw=Math.sin(s)*(.22+.30*sc);r.arm.L.h[2]+=sw;r.arm.L.e[2]+=sw*.6;r.arm.R.h[2]-=sw;r.arm.R.e[2]-=sw*.6;lage(r,platz(w,X),HOCH+.07*Math.abs(Math.cos(s)),Z,0,-1.12);return}
    const u=cl((w-STOLP-.04)/(RAUS-STOLP-.04)),x0=platz(STOLP,X);luft(r,0,.35,.5);strampeln(r,w,.8);lage(r,mix(x0,r.rand+2.4,u),HOCH+2.6*u-1.0*u*u,mix(Z,Z-.8,u),-PI*1.5*u,mix(-1.12,-.3,u));r.weg=u>=1},
  bau(G,n){const dun=mat('#26315f',.5),go=mat('#ffc44d',.4),gr=mat('#c7d0ee',.35),rot=mat('#e23b3b',.35),band=new T.MeshStandardMaterial({color:'#11162c',roughness:.9}),st=new T.MeshStandardMaterial({color:'#5b6794',roughness:.9}),B=3.1,D=1.9;
    const L=Array.from({length:n},(_,p)=>{const q=new T.Group(),s=[],[X,Z]=STAND[p];q.position.set(X+.10,0,Z);q.add(M(new T.BoxGeometry(B,.20,D-.34),band,[0,.23,0]));for(const z of[-1,1])q.add(M(new T.BoxGeometry(B+.2,.28,.17),go,[0,.20,z*(D/2-.085)]));for(const x of[-1,1]){const w=M(new T.CylinderGeometry(.14,.14,D-.30,20),dun,[x*B/2,.21,0]);w.rotation.x=PI/2;q.add(w)}
      for(let i=0;i<7;i++){const m=M(new T.BoxGeometry(.09,.012,D-.36),st,[0,.336,0]);q.add(m);s.push(m)}
      // Bügel und Pult stehen vor dem Läufer, auf der Seite des Siegers
      if(!p){for(const z of[-1,1])q.add(stab(V(-B/2+.05,.2,z*.86),V(-B/2-.28,1.70,z*.70),.055,gr));const pu=new T.Group();pu.add(M(new T.BoxGeometry(.34,.44,1.70),dun),M(new T.BoxGeometry(.05,.26,.50),mat('#4fd6a0',.4),[.18,.02,0]));pu.position.set(-B/2-.30,1.80,0);pu.rotation.z=-.2;q.add(pu)}G.add(q);q.userData.s=s;q.userData.x=X+.10;return q});
    const kn=new T.Group();kn.add(M(new T.CylinderGeometry(.17,.17,.12,24),rot),M(new T.BoxGeometry(.05,.04,.26),mat('#ffffff',.4),[0,.07,0]));kn.rotation.x=PI/2;kn.position.set(-.42,1.86,1.06);G.add(kn);
    const wi=Array.from({length:7},()=>{const m=new T.Mesh(new T.PlaneGeometry(1,.035),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5,depthWrite:false}));G.add(m);return m});
    return t=>{L.forEach((q,p)=>{const w=uhr_(t,p),a=weg_(w)*1.5;q.userData.s.forEach((m,i)=>{m.position.x=-B/2+.06+((a+i*(B-.1)/7)%(B-.12))});q.position.x=q.userData.x+raus(t);q.position.y=.012*Math.sin(t*70)*sst(VOLL,1.5,w)*(1-sst(2.5,2.8,w))});kn.position.x=-.42+raus(t);kn.rotation.y=mix(.6,-1.6,sst(DREH,DREH+.16,t));
      const k=sst(VOLL,1.5,t)*(1-sst(2.2,2.5,t));wi.forEach((m,i)=>{const u=(t*2.6+i*.37)%1;m.visible=k>0;m.position.set(STAND[0][0]-1.0+u*3.6,.8+(i*1.7%3.1),STAND[0][1]+(i%2?1.0:-.9));m.scale.x=.5+.5*(i%3);m.material.opacity=.45*k*Math.sin(u*PI)})}}}}

/* ---------- 8 Windmaschine ----------
   Der Sieger drückt den Knopf am großen Propeller. Der andere hält sich am Poller fest und weht waagerecht wie eine Fahne, bis die Finger loslassen.
   Der Poller endet unter der Schulter, vor Gesicht und Hals ist nichts */
{const AN=.62,ZIEHT=.98,WAAG=1.34,EINS=1.90,ZWEI=2.12,RAUS=2.52,HOEHE=1.95,PH=2.24,
 wind=t=>sst(AN,WAAG,t)*(1-sst(2.5,2.85,t)),
 S=S_({breit:1.2,y:[[0,0],[AN-.12,.02],[AN,-.07,'hart'],[.85,0]],sp:[[0,0],[.45,.06],[AN,.12],[1.0,-.04],[2.2,-.08]],sw:[[0,0],[.45,-.25],[AN,-.30],[1.0,.1],[3,0],[9,0]],kp:[[0,0],[AN,.05],[1.0,-.04],[2.0,-.06],[2.4,-.10]],kw:[[0,.45],[.40,-.25],[AN,-.35],[.95,.6],[2.6,.55]],
  L:[[0,'huefte'],[2.8,'huefte']],R:[[0,'ruhe'],[.35,'seit'],[AN+.1,'seit'],[1.0,'huefte'],[1.95,'huefte'],[2.2,'wink'],[2.8,'wink']],gl:[[0,.7],[2.8,.7]],gr:[[0,.7],[.4,.9],[2.0,.7],[2.2,.1]],m:[[0,'cool'],[.4,'grinsen'],[AN,'luft'],[.95,'grinsen'],[1.4,'jubel'],[1.9,'staunen'],[2.2,'jubel'],[2.6,'stolz']]}),
 F=F_({breit:1.1,y:[[0,0],[AN+.1,0],[ZIEHT,-.10],[WAAG,0]],sp:[[0,-.04],[AN,-.04],[ZIEHT,.10],[WAAG,.05]],kr:[[0,.06],[.6,-.04],[1.2,0]],kp:[[0,-.08],[ZIEHT,.05],[WAAG,-.05],[ZWEI,.05],[2.3,-.1]],kw:[[0,-.30],[.6,-.30],[ZIEHT,-.35],[WAAG,0],[1.6,.15],[1.8,-.15],[2.1,0]],
  L:[[0,'huefte'],[.75,'huefte'],[ZIEHT,'hol'],[WAAG,'hol'],[WAAG+.15,'rudL'],[1.62,'rudR'],[1.76,'rudL'],[1.9,'rudR'],[ZWEI,'vau'],[2.95,'vau']],R:[[0,'huefte'],[.75,'huefte'],[ZIEHT,'hol'],[ZWEI,'hol'],[ZWEI+.07,'vau','hart'],[2.95,'vau']],gl:[[0,.8],[.9,.1],[1.05,1],[WAAG,.6],[WAAG+.1,0]],gr:[[0,.8],[.9,.2],[1.05,1],[EINS,1],[ZWEI-.03,.5],[ZWEI,0]],
  m:[[0,'stolz'],[AN+.1,'stolz'],[AN+.24,'staunen'],[1.2,'staunen'],[1.40,'jubel'],[1.74,'jubel'],[EINS,'ups'],[ZWEI,'ups'],[ZWEI+.05,'schreck','hart'],[2.9,'schreck']]}),
 uhr_=(t,p)=>t-p*.11*sst(1.6,1.9,t),mast=p=>{const[X,Z]=STAND[p];return V(X-.50,0,Z+.80)};
 ART.wind={n:'Windmaschine',T:4.5,TITEL:3.18,kurz:[[0,.72],[1.26,2.56],[1.36,3.16],[2.5,4.25]],luecke:[2.56,3.16],wucht:[[ZWEI+.02,.3]],kam:KAMERA,
  s(r,t){lauf(r,t,S);steh(r,zahl(t,[[0,-1.50],[2.7,-1.50],[3.1,-1.02],[9,-1.0]]),.45,mix(.15,0,sst(2.2,2.7,t)));const k=sst(.36,.54,t)*(1-sst(.74,.90,t));if(k>0){r.root.updateMatrixWorld(true);greif(r,'R',V(-2.62,1.62-.10*sst(AN-.08,AN,t),.80),k)}if(t>2.15&&t<2.85)r.arm.R.h[0]+=Math.sin(t*15)*.16;huepf(r,t)},
  v(r,t,p){if(t>3.12)return wieder(r,t,p,F);const w=uhr_(t,p),[X,Z]=STAND[p],a=sst(ZIEHT,WAAG,w),m=mast(p);lauf(r,w,F);
    const fl=Math.sin(w*23+p)*.05*a;if(a>0){luft(r,0,.12*a,.15*a);strampeln(r,w,.35*a)}
    if(w<ZWEI){const l=sst(EINS,ZWEI,w)*.18;lage(r,X+(.32+l)*a+.10*sst(AN+.1,ZIEHT,w)*(1-a),mix(0,HOEHE+.10*Math.sin(w*9+p),a),Z,mix(-.06*sst(AN+.1,ZIEHT,w),PI/2-.14,a)+fl,-.12*(1-a));r.root.updateMatrixWorld(true);
      const kL=sst(.86,ZIEHT,w)*(1-sst(WAAG-.02,WAAG+.12,w)),kR=sst(.86,ZIEHT,w);if(kL>0)greif(r,'L',V(m.x+.12,PH+.22,m.z+.05),kL);if(kR>0)greif(r,'R',V(m.x-.08+l*.4,PH+.26,m.z),kR);return}
    const u=cl((w-ZWEI)/(RAUS-ZWEI));luft(r,0,.35,.4);strampeln(r,w,.8);lage(r,mix(X+.50,r.rand+2.8,u*u*.5+u*.5),HOEHE+1.6*u,mix(Z,Z-.6,u),PI/2-.14-PI*1.6*u);r.weg=u>=1},
  bau(G,n){const gr=mat('#c7d0ee',.35),go=mat('#ffc44d',.4),rot=mat('#e23b3b',.35),dun=mat('#26315f',.5),links=new T.Group(),pr=new T.Group();G.add(links);
    const ge=new T.Group();ge.position.set(-2.05,4.05,-1.7);ge.rotation.y=.42;for(const[r,b]of[[1.72,.11],[1.15,.03],[.58,.03]])ge.add(M(new T.TorusGeometry(r,b,10,48),r>1.5?go:gr,[0,0,.22]));for(let i=0;i<12;i++){const a=i/12*PI*2;ge.add(stab(V(Math.cos(a)*.16,Math.sin(a)*.16,.30),V(Math.cos(a)*1.70,Math.sin(a)*1.70,.22),.018,gr))}
    const bs=new T.Shape();bs.moveTo(.10,-.10);bs.quadraticCurveTo(.8,-.62,1.50,-.24);bs.quadraticCurveTo(1.60,.24,1.1,.32);bs.quadraticCurveTo(.5,.28,.10,.10);const bg=new T.ExtrudeGeometry(bs,{depth:.05,bevelEnabled:false});for(let i=0;i<4;i++){const b=M(bg,rot),w=new T.Group();b.rotation.x=.35;w.add(b);w.rotation.z=i*PI/2;pr.add(w)}pr.add(M(sph(.24,20,16),go,[0,0,.08]));const mo=M(new T.CylinderGeometry(.38,.44,.6,24),dun,[0,0,-.38]);mo.rotation.x=PI/2;ge.add(pr,mo);
    links.add(ge,stab(V(-2.05,0,-2.0),V(-2.05,3.9,-2.0),.12,gr),M(new T.CylinderGeometry(.8,.9,.16,32),dun,[-2.05,.08,-1.9]));const ka=new T.Group(),kn=M(new T.CylinderGeometry(.17,.17,.14,20),rot,[0,.28,0]);ka.add(M(new T.BoxGeometry(.50,.42,.46),go),kn,M(new T.CylinderGeometry(.06,.06,1.2,10),gr,[0,-.78,0]),M(new T.CylinderGeometry(.30,.34,.10,24),dun,[0,-1.26,0]));ka.position.set(-2.62,1.30,.70);links.add(ka);
    const po=Array.from({length:n},(_,p)=>{const m=mast(p),q=new T.Group();q.position.copy(m);q.add(M(new T.CylinderGeometry(.15,.19,PH-.1,24),go,[0,(PH-.1)/2,0]),M(new T.CylinderGeometry(.155,.165,.34,24),rot,[0,1.55,0]),M(new T.CylinderGeometry(.17,.18,.34,24),rot,[0,.75,0]),M(sph(.25,22,16),rot,[0,PH,0]),M(new T.CylinderGeometry(.40,.46,.12,28),dun,[0,.06,0]));G.add(q);return q});
    const wi=Array.from({length:12},()=>{const m=new T.Mesh(new T.PlaneGeometry(1,.045),new T.MeshBasicMaterial({color:'#dfe8ff',transparent:true,depthWrite:false}));G.add(m);return m});
    return(t,R=3.3)=>{pr.rotation.z=-strecke(t,[[0,0],[AN,0],[WAAG,30],[2.5,30],[3.0,4],[9,4]]);kn.position.y=.28-.07*Math.exp(-Math.abs(t-AN)*12);const k=wind(t),e=sst(2.62,3.12,t)**2;links.position.x=-(R+3)*e;po.forEach(q=>{q.position.y=0;q.scale.setScalar(1.001-sst(2.62,2.95,t));q.visible=t<2.95});links.visible=t<3.12;
      wi.forEach((m,i)=>{const u=(t*(1.7+i%3*.3)+i*.29)%1;m.visible=k>0;m.position.set(-2+u*(R+3.5),.7+(i*1.37%4.6)+.12*Math.sin(u*9+i),i%2?1.5:-1.3);m.scale.x=.7+.5*(i%3);m.material.opacity=.55*k*Math.sin(u*PI)})}}}}


for(const k in ART){const A=ART[k];JU['rw_'+k]={T:99,kam:A.kam,f(r,t){A.s(r,t)}};JU['rw_'+k+'_v']={T:99,f(r,t){r.weg=r.frei=false;r.root.scale.set(1,1,1);A.v(r,t,r.platz||0)}}}

/* Ruckelt eine Szene auf diesem Gerät (unter 18 Bilder je Sekunde), kommt die nächste mit einer Figur weniger, zuletzt als ruhiges Bild. Gilt, bis die App neu geladen wird */
let grenze=3;const LANGSAM=18;
const linear=(K,t)=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const[a,x]=K[i],[b,y]=K[i+1];return mix(x,y,cl((t-a)/(b-a)))};
function start(rig,sc,cam,o){
  const A=ART[o.art.slice(3)],kurz=o.kurz&&A.kurz&&(f=>A.kurz.map(([z,t])=>[z*f,t]))((o.kurz===true?2.5:o.kurz)/A.kurz.at(-1)[0]),G=new T.Group(),andere=o.andere||[],uh=t=>kurz?linear(kurz,t):t,D=kurz?kurz.at(-1)[0]:A.T;sc.add(G);let bild=0,ruf=false,n0=0,z0=0,z1=0,R=2.82*Math.max(1,innerWidth/Math.min(innerWidth,460,innerHeight*.8));
  andere.forEach((r,i)=>{r.platz=i;r.rand=R});const L=kurz&&A.luecke,takt=A.bau?A.bau(G,andere.length,!!kurz):null;
  const wucht=t=>{let s=0;for(const[a,k]of A.wucht||[])if(t>a&&!(L&&a>L[0]&&a<L[1]))s+=k*Math.exp(-(t-a)*9)*Math.sin((t-a)*62+a*9);return s};
  return{TS:D,T:D,JV:0,JF:1,
    vor(z){if(!n0++)z0=performance.now();z1=performance.now();const t=o.ruhig?A.T-.35:uh(Math.min(z,D-.001));if(!ruf&&(o.ruhig||t>=(kurz?kurz[0][1]:A.TITEL))){ruf=true;o.jubel_?.()}
      A3D_H.spiel(rig,o.art,t);bild++;for(const r of andere){r.rand=R;r.spaet=!o.ruhig&&(bild+r.platz)%2===0;A3D_H.spiel(r,o.art+'_v',t);if(L&&t>L[0]&&t<L[1])r.weg=true;r.root.visible=!r.weg;r.shadow.visible=!r.frei&&r.root.position.y>-.4&&r.root.position.y<1.2&&Math.abs(r.root.rotation.z)<.6}},
    nach(z){takt?.(o.ruhig?A.T-.35:uh(Math.min(z,D-.001)),R)},
    bild(W,H,z){const t=o.ruhig?A.T-.35:uh(Math.min(z,D));R=2.82*W/Math.min(W,460,H*.80)/(o.ruhig?1:kurve(t,A.kam)[1]);A3D_H.kamera(cam,o.art,t,W,H,{ruhig:o.ruhig,wucht:o.ruhig?0:wucht(t)})},
    ende(){const d=(z1-z0)/1000;if(!o.ruhig&&!document.hidden&&d>1&&n0/d<LANGSAM)grenze=Math.min(grenze,andere.length-1);sc.remove(G);const w=new Set();G.traverse(m=>{if(!m.isMesh)return;m.geometry.dispose();for(const x of[].concat(m.material))w.add(x)});for(const x of w)x.dispose()}}}
window.RAUSWURF={get grenze(){return grenze},set grenze(v){grenze=v},ARTEN:Object.keys(ART),kann:a=>!!ART[a].kurz,dauer:(a,kurz)=>kurz&&ART[a].kurz?kurz===true?2.5:kurz:ART[a].T,titelAb:(a,kurz)=>kurz&&ART[a].kurz?0:ART[a].TITEL,name:a=>ART[a].n};
const _start=ZAHLEN.start;ZAHLEN.start=function(rig,sc,cam,o){return(/^rw_/.test(o.art)?start:_start)(rig,sc,cam,o)};
})();
