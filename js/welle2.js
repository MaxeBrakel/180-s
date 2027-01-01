/* 180's: Stücke für die Saisons Winter-Gala und Kneipen-Karneval. Baut auf js/stuecke.js und js/welle1.js auf.
   Gilt für App und Server: Nach jeder Änderung tools/artikel-sql.js laufen lassen. wo: 'P' nur im Pack und ohne Preis, 'S' Shop und Pack mit Preis p. */
(function(){
const X=window.Stuecke?.werk;if(!X?.schaft)return;
const{T,V,PI,TEIL,MUSTER,DEKO,FLUG,mix,sst,mat,M,sph,tube,bend,ball,fill,smooth,ring,wulst,metall,leucht,trag,bildchen,bekleben,zufall,auf,bahn,schale,krempe,fuesse,schaft,quer1,hoch,blaetter,leeren,runde,kreise,streu}=X;

Stuecke.WELLE2=[
  // Winter-Gala
  {id:'bd_eisblume',t:'board',n:'Eisblume',c:'gala',r:2,wo:'P',th:{dark:'#1c4f86',light:'#dff3fb',red:'#58b4e0',green:'#8fd8e8',wire:'#f4fcff',rim:'#0f2f5c',num:'#ffffff',deko:'eisblume'}},
  {id:'bd_lebkuchen',t:'board',n:'Lebkuchen',c:'gala',r:1,wo:'S',p:3400,th:{dark:'#7a3f1c',light:'#d9954f',red:'#c8202f',green:'#2f8a4b',wire:'#fff6ea',rim:'#5a2b12',num:'#fff6ea',deko:'lebkuchen'}},
  {id:'ac_kugel',t:'acc',n:'Schneekugel',c:'gala',r:2,wo:'P',k:'kugel',c1:'#b3122e',c2:'#e9b04a'},
  {id:'ac_faust',t:'acc',n:'Fäustlinge',c:'gala',r:0,wo:'S',p:500,k:'faust',c1:'#c41a32',c2:'#fbf6ea'},
  {id:'sx_fell',t:'shoes',n:'Fellstiefel',c:'gala',r:1,wo:'S',p:2400,k:'fell',c1:'#8a5630',c2:'#fbf3e4'},
  {id:'sx_schlitt',t:'shoes',n:'Schlittschuhe',c:'gala',r:2,wo:'P',k:'schlitt',c1:'#f4f7fb',c2:'#c41a32'},
  {id:'hd_geweih',t:'head',n:'Rentiergeweih',c:'gala',r:1,wo:'S',p:2400,k:'geweih',c1:'#9a6234',c2:'#c41a32'},
  {id:'hd_schnee',t:'head',n:'Schneemannmütze',c:'gala',r:2,wo:'P',k:'schneemann',c1:'#f6fafd',c2:'#c41a32'},
  {id:'fl_zucker',t:'flight',n:'Zuckerstange',c:'gala',r:0,wo:'S',p:700,k:'zucker',c1:'#fffaf2',c2:'#d3262f'},
  {id:'fl_kristall',t:'flight',n:'Eiskristall',c:'gala',r:2,wo:'P',k:'kristall',c1:'#d8f2fd',c2:'#58b4e0'},
  {id:'sh_rentier',t:'shirt',n:'Rentierpulli',c:'gala',r:2,wo:'P',c1:'#a31a2c',c2:'#fbf3e4',c3:'#17482f',pat:'rentier'},
  // Kneipen-Karneval
  {id:'bd_regen',t:'board',n:'Konfettiregen',c:'karneval',r:1,wo:'S',p:3200,th:{dark:'#5a2a9a',light:'#fff4dd',red:'#ff4f7a',green:'#1fa8a0',wire:'#ffe08a',rim:'#2f1460',num:'#ffffff',deko:'konfetti'}},
  {id:'sx_clown',t:'shoes',n:'Clownsschuhe',c:'karneval',r:2,wo:'P',k:'clown',c1:'#d3262f',c2:'#ffd23c'},
  {id:'hd_spitz',t:'head',n:'Konfettihut',c:'karneval',r:1,wo:'S',p:2200,k:'spitz',c1:'#2f7fe0',c2:'#ff4fa0'},
  {id:'fl_herz',t:'flight',n:'Herzass',c:'karneval',r:1,wo:'S',p:2000,k:'herz',c1:'#d3262f',c2:'#fff8ee'},
  {id:'sh_frack',t:'shirt',n:'Flickenfrack',c:'karneval',r:2,wo:'P',c1:'#6b35b8',c2:'#ffd23c',c3:'#22a55b',pat:'frack'}];
if(typeof ITEMS!=='undefined')for(const i of Stuecke.WELLE2)if(!ITEMS.some(q=>q.id===i.id))ITEMS.push(i);

/* ---------- Kopf ---------- */
const ast=(P,r0,r1,m)=>{const g=tube(24,12);bend(g,new T.CatmullRomCurve3(P.map(p=>V(...p))),0,1,t=>mix(r0,r1,t)*Math.min(1,(1-t)*7+.25));const o=M(g,m);return o};
TEIL.head.geweih=(i,G)=>{const b=tube(64,12),m=mat(i.c1,.65),A=[-1,1].map(q=>{const g=new T.Group();g.add(ast([[0,-.10,0],[q*.10,.26,-.02],[q*.34,.56,-.04],[q*.44,.92,.02]],.085,.050,m),ast([[q*.13,.30,-.02],[q*.02,.50,.08],[q*.02,.70,.14]],.060,.038,m),ast([[q*.31,.52,-.04],[q*.55,.62,.02],[q*.70,.82,.06]],.060,.038,m),ast([[q*.40,.74,-.02],[q*.27,.90,.04],[q*.24,1.06,.08]],.050,.034,m));const o=M(sph(1,20,14),m,[q*.34,.02,.06],[.23,.115,.07]),i2=M(sph(1,16,12),mat('#f0c8a4',.8),[q*.35,.015,.115],[.16,.07,.035]);o.rotation.z=i2.rotation.z=q*.30;g.add(o,i2);G.steht.add(g);return{q,g}});G.put(b,mat(i.c2,.7));const gl=metall('#ffcb45',.25),B=[-.16,.16].map(x=>{const g=new T.Group();g.add(M(sph(1,18,14),gl,null,[.095,.095,.095]),M(new T.BoxGeometry(.11,.022,.03),mat('#3a2416',.6),[0,-.03,.085]));G.skull.add(g);return{x,g}});
  return H=>{const rk=bahn(H);bend(b,new T.CatmullRomCurve3(ring(44,0,a=>rk(a,.10)),true),0,1,()=>.075,.6);for(const{q,g}of A){g.position.copy(rk(q*.95,.06,.60));g.rotation.set(-.10,0,-q*.06)}for(const{x,g}of B)g.position.copy(rk(x,.20))}};
TEIL.head.schneemann=(i,G)=>{const w=mat(i.c1,.9),sw=mat('#23252c',.6),ro=mat(i.c2,.8),s=schale(G,w,d=>.13+.03*Math.sin(d.x*9)*Math.sin(d.z*8)),r=G.put(tube(64,12),w),g=new T.Group(),k=(y,q)=>M(sph(1,30,22),w,[0,y,0],[q,q*.94,q]);g.add(k(.24,.42),k(.78,.31));
  for(const u of[-1,1])g.add(M(sph(1,12,10),sw,[u*.11,.86,.275],[.038,.045,.025]));for(let n=0;n<5;n++){const a=(n-2)*.30;g.add(M(sph(1,8,8),sw,[Math.sin(a)*.17,.70-.05*Math.cos(a)+.0,.29-.02*Math.abs(n-2)],[.018,.018,.014]))}for(const y of[.18,.34])g.add(M(sph(1,12,10),sw,[0,y,.415],[.038,.038,.025]));
  const mo=M(new T.ConeGeometry(.055,.30,14),mat('#f08a24',.6),[0,.79,.42]);mo.rotation.x=PI/2;const sc=wulst(.245,.555,.062,ro),za=M(new T.CapsuleGeometry(.050,.20,6,12),ro,[.16,.40,.32]);za.rotation.set(-.15,0,.2);g.add(mo,sc,za,M(new T.CylinderGeometry(.34,.34,.035,32),sw,[0,1.04,0]),M(new T.CylinderGeometry(.215,.20,.34,30),sw,[0,1.21,0]),M(new T.CylinderGeometry(.213,.208,.08,30),ro,[0,1.09,0]));
  for(const u of[-1,1])g.add(ast([[u*.36,.30,.02],[u*.58,.44,.05],[u*.72,.62,.08]],.028,.020,mat('#6b421f',.8)),ast([[u*.60,.47,.05],[u*.70,.46,.09],[u*.78,.50,.12]],.020,.014,mat('#6b421f',.8)));G.steht.add(g);
  return H=>{s(H);const rk=bahn(H,.20);bend(r.geometry,new T.CatmullRomCurve3(ring(48,0,a=>rk(a,.12,.44)),true),0,1,()=>.10);g.position.copy(H(V(0,1,0),.08));g.scale.setScalar(.76);g.rotation.set(.03,0,-.05)}};
TEIL.head.spitz=(i,G)=>{const s=schale(G,mat(i.c1,.8),()=>.13),F=['#ffd23c','#ff4fa0','#ffffff','#22a55b','#ff7a3c'],tx=bildchen(512,256,(x,w,h)=>{x.fillStyle=i.c1;x.fillRect(0,0,w,h);for(let k=0;k<74;k++){x.fillStyle=F[k%5];x.save();x.translate(zufall(k,1)*w,zufall(k,2)*h);x.rotate(k);k%2?x.fillRect(-9,-6,18,12):(x.beginPath(),x.arc(0,0,9,0,7),x.fill());x.restore()}}),g=new T.Group(),q=mat(i.c2,.9);g.add(M(new T.ConeGeometry(.62,1.40,48,1,true),mat('#ffffff',.7,{map:tx}),[0,.62,0]));
  // Krause unten und Quaste oben aus einzelnen Bändern
  ring(22,0,a=>g.add(M(sph(1,12,8),a*22/(PI*2)%2<1?q:mat('#ffd23c',.9),[Math.sin(a)*.64,-.05,Math.cos(a)*.64],[.115,.10,.115])));for(let n=0;n<16;n++){const a=n*2.4,u=.25+.75*zufall(n,3),o=M(new T.CapsuleGeometry(.022,.20,4,8),mat(F[n%5],.8),[Math.sin(a)*.10*u,1.40+.06*(1-u),Math.cos(a)*.10*u]);o.rotation.set(Math.cos(a)*u,0,-Math.sin(a)*u);g.add(o)}g.add(M(sph(1,14,10),q,[0,1.31,0],[.07,.07,.07]));G.steht.add(g);
  return H=>{s(H);g.scale.set(1,.80,1);g.position.copy(H(V(0,1,0),.0)).add(V(0,-.12,0));g.rotation.set(.06,0,-.15)}};

/* ---------- Zubehör ---------- */
// Das Glas ist innen gemalt (nur die Rückwand), so bleibt der Blick auf den Baum frei
TEIL.acc.kugel=(i,G)=>{const g=new T.Group(),go=metall(i.c2,.28),w=mat('#f7fbff',.9),gr=mat('#2f8a4b',.75),y=.17,R=.27;g.add(M(new T.CylinderGeometry(.19,.24,.15,32),mat(i.c1,.45),[0,-.13,0]),wulst(.24,-.20,.022,go),wulst(.195,-.055,.022,go));
  g.add(M(sph(1,36,26),mat('#8fcdea',.3,{side:T.BackSide}),[0,y,0],[R,R,R]),M(sph(1,30,16),w,[0,y-.19,0],[.205,.075,.205]));for(const[h,r,k]of[[-.05,.125,.15],[.04,.10,.13],[.12,.072,.12]])g.add(M(new T.ConeGeometry(r,k,18),gr,[0,y+h,0]));g.add(M(new T.OctahedronGeometry(.035),leucht('#ffd23c'),[0,y+.20,0]));const gl=M(new T.TorusGeometry(R*.86,.014,8,20,.9),leucht('#ffffff'),[0,y,.10]);gl.rotation.z=1.9;g.add(gl);
  const fl=Array.from({length:16},(_,n)=>{const o=M(sph(1,8,6),leucht('#ffffff'),null,[.014,.014,.014]);g.add(o);return{o,a:n*2.4,r:.07+.14*zufall(n,1),h:zufall(n,2)}});trag(G,g,{p:[0,-.24,.12],arm:{e:[.16,-.52,.08],h:[.14,-.36,.62]}});
  G.S.push(()=>{const t=performance.now()/1000;for(const{o,a,r,h}of fl){const u=(h+1-t*.16%1)%1;o.position.set(Math.sin(a+t*.5)*r,y-.14+.33*u,Math.cos(a+t*.5)*r*.9)}})};
TEIL.acc.faust=(i,G)=>{const m=mat(i.c1,.95),w=mat(i.c2,.95),tx=bildchen(128,64,x=>{x.fillStyle=i.c2;x.fillRect(0,0,128,64);x.fillStyle='rgba(120,90,60,.25)';for(let k=0;k<16;k++)x.fillRect(k*8,0,3,64)});for(const h of[G.rig.handL,G.rig.handR]){const[,...F]=h.children;h.add(M(sph(1,28,20),m,[0,-.12,0],[.180,.215,.232]),M(new T.CylinderGeometry(.205,.175,.17,30),mat('#ffffff',.95,{map:tx}),[0,.10,0]),wulst(.185,.03,.024,w));F.slice(0,3).forEach((f,n)=>f.add(M(new T.CapsuleGeometry(.112,.14,8,16),m,[0,-.08,(n-1)*-.012])));F[3]?.add(M(new T.CapsuleGeometry(.102,.11,8,16),m,[0,-.07,0]));
  // Kleiner Stern aus Strick auf dem Handrücken
  for(const u of[-1,1])for(let k=0;k<3;k++){const o=M(new T.CapsuleGeometry(.013,.12,4,6),w,[u*.180,-.10,0]);o.rotation.x=k*PI/3;h.add(o)}}};

/* ---------- Schuhe ---------- */
TEIL.shoes.fell=(i,G)=>fuesse(G,f=>{const m=mat(i.c1,.9),w=mat(i.c2,.98),B=ring(13,0,a=>{const o=M(sph(1,14,10),w);f.add(o);return{o,a}}),t=new T.Object3D();schaft(G,f,m,.38,null,[[.97,t]]);G.S.push(()=>{const r=.262*G.W+.045,c=t.position.clone().add(V(0,0,-r));for(const{o,a}of B){o.position.set(c.x+Math.sin(a)*r,c.y+.02*Math.sin(a*5),c.z+Math.cos(a)*r);o.scale.setScalar(.105)}});for(const u of[-1,1]){const b=M(sph(1,14,10),w,[u*.07,.17,.36],[.055,.055,.055]);f.add(b)}const n=M(new T.TorusGeometry(.20,.022,8,28,PI),w,[0,.03,.17]);n.rotation.set(-PI/2+.25,0,0);n.scale.set(1.12,1.5,1);f.add(n)});
TEIL.shoes.schlitt=(i,G)=>fuesse(G,f=>{const m=f.children[0].material,o=mat(i.c2,.5),st=metall('#dfe8f0',.18);hoch(f,.10);f.children[2].scale.set(.225,.045,.36);f.children[2].material=o;schaft(G,f,m,.44,o,[.50,.66,.82].map((u,n)=>[u,quer1(o,.14,n%2?.25:-.25),.01]));
  // Kufe mit zwei Stegen, vorn hochgezogen
  const s=new T.Shape();s.moveTo(-.26,0);s.lineTo(.46,0);s.quadraticCurveTo(.60,.01,.60,.13);s.quadraticCurveTo(.53,.06,.44,.055);s.lineTo(-.26,.055);const g=new T.ExtrudeGeometry(s,{depth:.034,bevelEnabled:false});g.translate(0,0,-.017);const k=M(g,st,[0,-.125,.0]);k.rotation.y=-PI/2;f.add(k);for(const z of[-.08,.30])f.add(M(new T.BoxGeometry(.04,.09,.10),st,[0,-.05,z]))});
TEIL.shoes.clown=(i,G)=>fuesse(G,(f,q)=>{const a=mat(i.c1,.3),b=mat(i.c2,.35);f.children[0].material=b;f.children[1].material=a;f.children[2].material=mat('#fff8ee',.6);f.children[0].scale.set(.225,.175,.36);f.children[2].scale.set(.27,.07,.56);f.children[2].position.z=.30;f.add(M(sph(1,32,22),a,[q*.03,.035,.62],[.285,.225,.27]));for(let n=0;n<3;n++){const o=M(sph(1,14,10),mat('#fff8ee',.6),[q*.03+[-.12,.09,.0][n],[.21,.225,.13][n],[.62,.70,.86][n]],[.055,.035,.055]);f.add(o)}
  // Schleife statt Senkel
  for(const u of[-1,1]){const o=M(new T.TorusGeometry(.075,.026,8,20),mat('#22a55b',.6),[u*.09,.21,.22]);o.scale.set(1.2,.8,1);o.rotation.set(-.6,0,u*.35);f.add(o)}f.add(M(sph(1,12,10),mat('#22a55b',.6),[0,.21,.23],[.045,.045,.045]))});

/* ---------- Flights ---------- */
const flach=(q,s,m,z=0,d=.02)=>q.add(M(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),m,[0,0,z-d/2]));
TEIL.flight.zucker=(i,G)=>{const tx=bildchen(256,32,x=>{x.fillStyle=i.c1;x.fillRect(0,0,256,32);x.fillStyle=i.c2;for(let k=-1;k<9;k++){x.beginPath();x.moveTo(k*32,0);x.lineTo(k*32+15,0);x.lineTo(k*32+31,32);x.lineTo(k*32+16,32);x.fill()}});tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.center.set(.5,.5);tx.rotation=PI/2;for(const q of blaetter(G)){leeren(q);for(const u of[-1,1]){const g=tube(40,12);bend(g,new T.CatmullRomCurve3([[.03,-.24],[.05,-.06],[.055,.14],[.09,.27],[.18,.30],[.25,.22],[.245,.12]].map(([a,b])=>V(u*a,b,0))),0,1,()=>.042);q.add(M(g,mat('#ffffff',.35,{map:tx})))}}};
const herz=k=>{const s=new T.Shape();s.moveTo(0,-.24*k);s.bezierCurveTo(-.10*k,-.10*k,-.30*k,0,-.30*k,.13*k);s.bezierCurveTo(-.30*k,.30*k,-.06*k,.32*k,0,.16*k);s.bezierCurveTo(.06*k,.32*k,.30*k,.30*k,.30*k,.13*k);s.bezierCurveTo(.30*k,0,.10*k,-.10*k,0,-.24*k);return s};
TEIL.flight.herz=(i,G)=>{for(const q of blaetter(G)){leeren(q);flach(q,herz(1),mat(i.c1,.4));flach(q,herz(.48),mat(i.c2,.5),0,.034)}};
TEIL.flight.kristall=(i,G)=>{blaetter(G).forEach((q,n)=>{leeren(q);const a=mat(i.c1,.15),b=mat(i.c2,.25),d=.030+.002*n;for(let k=0;k<6;k++){const g=new T.Group();g.rotation.z=k*PI/3;g.add(M(new T.BoxGeometry(.034,.27,d),a,[0,.135,0]),M(new T.OctahedronGeometry(.036),b,[0,.275,0]));for(const[y,l]of[[.13,.10],[.205,.075]])for(const u of[-1,1]){const o=M(new T.BoxGeometry(.024,l,d),a,[u*l*.36,y+l*.36,0]);o.rotation.z=-u*PI/4;g.add(o)}q.add(g)}const s=M(new T.CylinderGeometry(.062,.062,d+.012,6),b);s.rotation.x=PI/2;q.add(s)})};
FLUG.zucker=i=>`<g fill="none" stroke-linecap="round">${[-1,1].map(u=>{const d=`M${50+u*3} 39L${50+u*4.5} 14Q${50+u*5} 3 ${50+u*13} 3Q${50+u*22} 4 ${50+u*21} 13`;return`<path d="${d}" stroke="${i.c1}" stroke-width="7.5"/><path d="${d}" stroke="${i.c2}" stroke-width="7.5" stroke-linecap="butt" stroke-dasharray="4.5 4.5"/>`}).join('')}</g>`;
FLUG.herz=i=>`<path d="M50 41C44 30 24 24 24 12C24 0 45 -3 50 9C55 -3 76 0 76 12C76 24 56 30 50 41Z" fill="${i.c1}"/><path d="M50 28C47 22 38 19 38 13C38 7 48 6 50 12C52 6 62 7 62 13C62 19 53 22 50 28Z" fill="${i.c2}"/>`;
FLUG.kristall=i=>`<g transform="translate(50 19)" stroke-linecap="round" fill="none">${Array.from({length:6},(_,k)=>`<g transform="rotate(${k*60})"><path d="M0 0V-21M0 -9L-6 -14.5M0 -9L6 -14.5M0 -15L-4 -19M0 -15L4 -19" stroke="${i.c1}" stroke-width="3"/><circle cy="-22" r="2.3" fill="${i.c2}"/></g>`).join('')}<circle r="5" fill="${i.c2}"/></g>`;

/* ---------- Trikots: hinten bei x=128, vorn bei x=384 ---------- */
const TIER=['#.#.#........','#.#.#........','.###.........','..#..........','####.........','.###.........','..##........#','..##########.','...#########.','...#########.','...##....##..','...#......#..','...#......#..'],FLOCKE=['...#...','.#.#.#.','..###..','#######','..###..','.#.#.#.','...#...'];
MUSTER.rentier=(x,i,W,H)=>{const q=4,P=(B,a,b,c,sp)=>{x.fillStyle=c;B.forEach((z,r)=>[...z].forEach((k,s)=>{if(k==='#')x.fillRect((a+(sp?z.length-1-s:s))*q,(b+r)*q,q-.5,q-.5)}))},band=(y,h,c)=>{x.fillStyle=c;x.fillRect(0,y*q,W,h*q)};x.fillStyle=i.c1;x.fillRect(0,0,W,H);
  band(6,9,i.c3);for(let a=0;a<128;a+=8)P(FLOCKE,a,7,i.c2);for(const y of[4,16,37,52])for(let a=0;a<128;a+=2){x.fillStyle=i.c2;x.fillRect(a*q,(y+(a/2)%2)*q,q-.5,q-.5)}
  for(let a=0,n=0;a<128;a+=16,n++)P(TIER,a+1,21,i.c2,n%2);band(40,10,i.c3);for(let a=0;a<128;a+=8)for(let r=0;r<7;r++){x.fillStyle=i.c2;const l=r<6?r:0;x.fillRect((a+3-l*.5)*q,(41+r)*q,(l+1)*q,q-.5)}
  for(let y=55;y<62;y+=3)for(let a=(y%2)*2;a<128;a+=4){x.fillStyle=i.c2;x.fillRect(a*q,y*q,q-.5,q-.5)}
  // Maschen
  x.fillStyle='rgba(0,0,0,.07)';for(let a=0;a<W;a+=q)x.fillRect(a,0,1,H)};
const FLECK=['#ff7a3c','#22a55b','#ffd23c','#2f7fe0','#ff4fa0'];
MUSTER.frack=(x,i,W,H)=>{x.fillStyle=i.c1;x.fillRect(0,0,W,H);for(let k=0;k<17;k++){const a=(k*61+20)%W,b=26+(k*83)%(H-50),s=30+18*zufall(k,1);x.save();x.translate(a,b);x.rotate((zufall(k,2)-.5)*.6);x.fillStyle=FLECK[k%5];x.fillRect(-s/2,-s/2,s,s);if(k%2){x.fillStyle='rgba(255,255,255,.55)';for(let u=0;u<9;u++){x.beginPath();x.arc(-s/2+s*(u%3+.5)/3,-s/2+s*(Math.floor(u/3)+.5)/3,2.4,0,7);x.fill()}}x.strokeStyle='#fff8ee';x.lineWidth=2;x.setLineDash([5,4]);x.strokeRect(-s/2+1,-s/2+1,s-2,s-2);x.restore()}
  // Hemdbrust vorn zwischen den Revers
  x.fillStyle='#fff8ee';x.beginPath();x.moveTo(340,0);x.lineTo(428,0);x.lineTo(400,H);x.lineTo(368,H);x.fill();x.fillStyle=i.c2;for(const u of[-1,1]){x.beginPath();x.moveTo(384+u*30,0);x.lineTo(384+u*64,0);x.lineTo(384+u*70,64);x.lineTo(384+u*50,78);x.lineTo(384+u*56,92);x.lineTo(384+u*18,190);x.fill()}for(const[y,c]of[[70,'#d3262f'],[118,'#22a55b'],[166,'#2f7fe0']]){x.fillStyle=c;x.beginPath();x.arc(384,y,9,0,7);x.fill()}};
// Die Schöße hängen hinten an der Hüfte, schwingen beim Gehen mit und lassen die Beine frei
TEIL.shirt.frack=(i,G)=>{const W=G.W,tx=bildchen(128,256,(x,w,h)=>{x.fillStyle=i.c1;x.fillRect(0,0,w,h);for(let k=0;k<7;k++){x.save();x.translate(24+(k*53)%84,24+k*34);x.rotate((zufall(k,5)-.5)*.6);x.fillStyle=FLECK[k%5];x.fillRect(-17,-17,34,34);x.strokeStyle='#fff8ee';x.lineWidth=2;x.setLineDash([5,4]);x.strokeRect(-16,-16,32,32);x.restore()}x.strokeStyle=i.c2;x.lineWidth=10;x.strokeRect(0,-20,w,h+20)}),m=mat('#ffffff',.85,{map:tx,side:T.DoubleSide});
  const Q=[-1,1].map(u=>{const g=new T.PlaneGeometry(1,1,12,18),p=g.attributes.position,b=G.fem?.76:.70;for(let k=0;k<p.count;k++){const s=p.getX(k)+.5,v=.5-p.getY(k),a=PI-u*(.03+s*mix(1.0,.42,v*v)),r=1.09+.18*v;p.setXYZ(k,Math.sin(a)*b*W*r*-1*-1,.34-v*(1.02-.18*s*s),Math.cos(a)*.60*W*r)}g.computeVertexNormals();const h=new T.Group(),o=M(g,m);h.add(o);G.hips.add(h);return{h,u}});
  const k=metall(i.c2,.3);for(const u of[-1,1])G.hips.add(M(sph(1,14,10),k,[u*.15*W,.30,-.665*W],[.055,.055,.03]));
  G.S.push(()=>{const t=G.rig._t||0;for(const{h,u}of Q)h.rotation.x=.05+.03*Math.sin(t*2.2+u)})};

/* ---------- Boards ---------- */
const flocke=(r,s)=>Array.from({length:6},(_,k)=>`<path transform="rotate(${k*60})" d="M0 0V${-r}M0 ${-r*.45}L${-r*.28} ${-r*.72}M0 ${-r*.45}L${r*.28} ${-r*.72}M0 ${-r*.72}L${-r*.18} ${-r*.92}M0 ${-r*.72}L${r*.18} ${-r*.92}" ${s}/>`).join('');
const ort=(r,w)=>auf(r,w).split(' ').map(Number);
DEKO.eisblume=()=>`<g fill="none" stroke="#fff" stroke-linecap="round"><g stroke-opacity=".5" stroke-width="3">${flocke(158,'')}</g><g stroke-opacity=".9" stroke-width="1.5">${runde(20,.5,w=>{const[x,y]=ort(199,w);return`<g transform="translate(${x} ${y}) rotate(${w})">${flocke(7.5,'')}</g>`})}</g>${kreises(223,176)}</g>`;
function kreises(a,b){return`<circle r="${a}" stroke-width="2.4"/><circle r="${b}" stroke-width="1.4"/>`}
DEKO.lebkuchen=th=>{let p='';for(let a=0;a<=360;a+=3)p+=(a?'L':'M')+auf(219+4*Math.sin(a*PI/180*30),a%360);const F=['#ff5a6e','#7fd06a','#ffd23c','#7fc8f0'];return`<path d="${p}Z" fill="none" stroke="#fff6ea" stroke-width="5" stroke-linejoin="round"/>${runde(20,.5,(w,i)=>{const[x,y]=ort(196,w);return`<circle cx="${x}" cy="${y}" r="6.6" fill="${F[i%4]}" stroke="#fff6ea" stroke-width="1.6"/>`})}<g fill="none" stroke="#fff6ea" stroke-width="3" stroke-linejoin="round" stroke-opacity=".9">${runde(10,.5,w=>{const[x,y]=ort(134,w);return`<path transform="translate(${x} ${y}) rotate(${w})" d="M0 11C-5 5 -12 2 -12 -4C-12 -11 -2 -11 0 -4C2 -11 12 -11 12 -4C12 2 5 5 0 11Z"/>`})}</g>`};
DEKO.konfetti=()=>{const F=['#ff4f7a','#ffd23c','#22c08a','#3fa0ff','#ffffff','#ff8a3c'];let s='';for(let k=0;k<96;k++){const a=k*3.75+2*zufall(k,3),d=((a+9)%18)-9;if(Math.abs(d)<4.4)continue;const[x,y]=ort(182+34*zufall(k,1),a);s+=`<rect x="-4" y="-2.6" width="8" height="5.2" rx="${k%3?1:2.6}" fill="${F[k%6]}" transform="translate(${x} ${y}) rotate(${(k*47)%180})"/>`}for(let k=0;k<34;k++){const[x,y]=ort(30+120*zufall(k,7),k*41);s+=`<rect x="-3.4" y="-2.2" width="6.8" height="4.4" rx="1" fill="${F[k%6]}" fill-opacity=".85" transform="translate(${x} ${y}) rotate(${(k*67)%180})"/>`}return s+`<circle r="221" fill="none" stroke="#ffd23c" stroke-width="3" stroke-dasharray="10 7"/>`};
})();
