/* 180's: Big Fish. Wer 170 auscheckt, angelt: auswerfen, warten, es zieht, der Fisch mit der 170 springt aus dem Wasser in die Arme.
   Danach geht es im selben Bild mit dem gewählten Jubel weiter, der Fisch zappelt vorn auf dem Boden.
   Läuft wie die Szenen in js/zahlen.js: ZAHLEN.start gibt art 'sz_fisch' hierher weiter. Alles ist eine reine Funktion der Zeit. */
(function(){
if(!window.ZAHLEN||!window.A3D_H?.werk)return;
const T=THREE,{lauf,zahl,luft,sprung,sst,cl,mix,mat,M,sph,greif}=A3D_H.werk,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
const WURF=.66,PLOPP=1.06,BISS=1.62,RAUS=2.92,FANG=3.50,TS=4.75,TEICH=V(-1.42,.02,1.25),L=2.75,JV=.2,JF=1.2;
const kurve=(t,K)=>K[0].slice(1).filter(v=>typeof v==='number').map((_,i)=>zahl(t,K.map(k=>[k[0],k[i+1],typeof k.at(-1)==='string'?k.at(-1):undefined])));
const zieht=t=>sst(BISS,BISS+.14,t)*(1-sst(RAUS-.02,RAUS+.05,t)),ruck=t=>zieht(t)*(Math.sin(t*31)*.6+Math.sin(t*19)*.4);

/* ---------- Bewegung der Figur ---------- */
const D={breit:1.35,
  y:[[0,0],[.2,0],[.27,-.14,'hart'],[.44,0],[1.06,0],[1.64,.04,'hart'],[1.85,-.34],[2.35,-.26],[2.72,-.42],[RAUS+.02,.06,'hart'],[3.2,0],[FANG,.02],[FANG+.12,-.34,'hart'],[3.95,-.04],[TS,0]],
  sp:[[0,0],[.27,.08],[.44,0],[.60,-.18],[.76,.24,'hart'],[1.1,.04],[1.55,.06],[1.66,.26,'hart'],[1.9,-.20],[2.3,-.10],[2.74,-.30],[RAUS+.04,-.26],[3.3,-.12],[FANG+.12,.20,'hart'],[3.95,-.12],[TS,-.10]],
  sw:[[0,0],[.44,0],[.60,.30],[.76,-.34,'hart'],[1.6,-.22],[2.7,-.12],[3.2,0],[TS,0]],sr:[[0,0],[1.6,0],[1.9,-.12],[2.7,-.16],[3.1,0],[TS,0]],
  kp:[[0,.04],[.27,.12],[.6,-.04],[.8,.08],[1.5,.10],[1.66,.20,'hart'],[1.9,-.02],[2.74,-.12],[RAUS+.08,-.28,'hart'],[3.35,-.20],[FANG+.12,.12,'hart'],[3.95,-.08],[TS,-.08]],
  kw:[[0,0],[.5,-.1],[.8,-.34],[1.2,-.30],[1.36,.12],[1.5,-.05],[1.66,-.42,'hart'],[2.8,-.36],[3.1,-.1],[FANG,0],[TS,0]],
  R:[[0,'ruhe'],[TS,'ruhe']],L:[[0,'ruhe'],[TS,'ruhe']],gl:[[0,.95],[3.0,.95],[3.1,.1],[TS,.35]],gr:[[0,.95],[3.0,.95],[3.1,.1],[TS,.35]],
  m:[[0,'grinsen'],[.5,'cool'],[.7,'kraft'],[.86,'cool'],[1.58,'cool'],[1.66,'staunen','hart'],[1.84,'staunen'],[1.96,'kraft'],[RAUS,'kraft'],[RAUS+.08,'staunen','hart'],[FANG,'staunen'],[FANG+.10,'puh','hart'],[3.82,'jubel','hart'],[TS,'jubel']]};
const seite=t=>zahl(t,[[0,.72],[RAUS,.72],[3.36,0],[9,0]]),vor=r=>Math.max(1.45,(r.vorn||1)+.42);
/* Rute im Raum der Figur: Griff und Richtung zur Spitze */
const RUTE=[[0,-.05,1.45,1,-.62,.80,.30],[.42,-.05,1.45,1,-.55,.88,.20],[.60,.05,1.85,.8,.62,.84,-.10],[.78,-.10,1.60,1.06,-.78,.42,.42,'hart'],[1.0,-.05,1.45,1,-.72,.62,.34],[1.6,-.05,1.45,1,-.72,.62,.34],[1.68,-.12,1.32,1.06,-.80,.36,.42,'hart'],[1.95,-.02,1.58,.98,-.46,.94,.22],[2.35,-.06,1.50,1,-.58,.80,.28],[2.74,-.02,1.62,.98,-.46,1.0,.20],[RAUS+.04,.06,2.0,.92,.18,1.0,0,'hart'],[9,.06,2,.92,.18,1,0]];
const rute=(r,t)=>{const[x,y,z,a,b,c]=kurve(t,RUTE);return{p:V(x,y,z*(vor(r)-.10)),d:V(a,b,c).normalize()}};
A3D_H.JUBEL.sz_fisch={T:9,kam:[[0,0,1,0,0],[.9,0,1,0,0],[1.5,-.10,1.10,.02,0],[1.7,.06,1.02,0,.02,'hart'],[2.7,.02,1.10,-.06,-.03],[RAUS+.10,0,.92,.25,0,'hart'],[3.4,0,.94,.15,0],[FANG+.14,0,1.12,-.02,.02,'hart'],[TS,0,1.16,.02,0],[9,0,1.16,.02,0]],
  f(r,t){const u=Math.min(t,TS-.01);lauf(r,u,D);const z=ruck(u);
    r.root.position.set(seite(u)+z*.02,-7*(1-sst(0,.17,t))**2,0);r.hips.position.x+=z*.03;r.head.rotation.z+=z*.03;
    const h=sprung(u,RAUS+.02,3.28,.40);if(h)luft(r,h,.3,.5);
    r.root.updateMatrixWorld(true);const w=p=>r.root.localToWorld(p.clone());
    const kr=sst(.22,.40,u)*(1-sst(RAUS+.10,RAUS+.24,u));if(kr>0){const q=rute(r,u);greif(r,'R',w(q.p.clone().addScaledVector(q.d,.30)),kr);greif(r,'L',w(q.p.clone().addScaledVector(q.d,-.16)),kr)}
    const kf=sst(RAUS+.16,FANG-.04,u);if(kf>0){const p=fischOrt(r,Math.max(u,FANG));greif(r,'R',w(p.clone().add(V(-.62,-.44,-.06))),kf);greif(r,'L',w(p.clone().add(V(.56,-.42,-.06))),kf)}}};
/* Der Fisch in den Armen, im Raum der Figur */
const fischOrt=(r,t)=>{const u=t-FANG;return V(0,1.50-.22*Math.exp(-u*9)*Math.sin(cl(u*7)*PI)+Math.sin(t*15)*.03,vor(r)+.18)};

/* ---------- Bauteile ---------- */
function fisch(zahlen){
  const g=new T.Group(),go=mat('#f2a32b',.36),he=mat('#ffd98a',.45),ro=mat('#dc343c',.45),we=mat('#ffffff',.3),na=mat('#121b40',.3);
  const leib=M(sph(1,40,28),go,[0,0,0],[1.36,.70,.46]),bauch=M(sph(1,32,20),he,[-.06,-.17,.015],[1.18,.54,.452]);g.add(leib,bauch);
  const flosse=(P,m,d=.10)=>{const s=new T.Shape();s.moveTo(P[0][0],P[0][1]);for(const q of P.slice(1))q.length===2?s.lineTo(...q):s.quadraticCurveTo(...q);const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:2,curveSegments:10});e.translate(0,0,-d/2);return M(e,m)};
  const sw=new T.Group();sw.position.set(1.20,.02,0);sw.add(flosse([[-.12,.16],[.34,.34,.72,.74],[.86,.70,.80,.50],[.56,.10,.80,-.46],[.86,-.68,.70,-.70],[.34,-.32,-.12,-.16],[-.12,.16]],ro));g.add(sw);
  const ob=flosse([[-.55,0],[-.42,.52,.10,.58],[.50,.46,.66,-.12],[-.55,0]],ro);ob.position.set(.02,.56,0);g.add(ob);
  const un=flosse([[-.2,0],[-.02,-.44,.36,-.44],[.42,-.2,.30,.04],[-.2,0]],ro);un.position.set(.16,-.60,0);g.add(un);
  // Auge, Braue und dicke Lippen, Blick nach vorn
  g.add(M(sph(.21,22,16),we,[-.86,.20,.27],[1,1.12,.62]),M(sph(.115,18,12),na,[-.89,.19,.385],[1,1.15,.5]),M(sph(.036,10,8),we,[-.92,.25,.445]));
  const mund=new T.Group();mund.position.set(-1.30,-.10,.06);const lo=M(new T.TorusGeometry(.17,.075,12,28),ro);lo.scale.set(.8,1,1);lo.rotation.y=-.95;const lh=M(sph(.15,16,12),na,[.05,0,-.02]);mund.add(lh,lo);g.add(mund);
  const kiem=M(new T.TorusGeometry(.40,.028,8,24,PI*.8),mat('#c87b14',.5),[-.78,-.02,.36]);kiem.rotation.z=-PI*.40;g.add(kiem);
  // Die Zahl als dicke Ziffern auf der Seite
  const k=.29,zi=String(zahlen).split('').map(Number),b=zi.map(n=>ZAHLEN.breite(n)*k),lu=.045,ges=b.reduce((a,c)=>a+c,0)+lu*(zi.length-1);let x=-ges/2+.25;zi.forEach((n,i)=>{const m=new T.Mesh(ZAHLEN.geo(n),[we,na]);m.scale.setScalar(k);m.position.set(x+b[i]/2,.01,.46);m.rotation.y=(x+b[i]/2)*.10;g.add(m);x+=b[i]+lu});
  g.schwanz=sw;g.mund=mund;return g}

function start(rig,sc,cam,o){
  const TJ=o.TJ||2.05,G=new T.Group(),Z=vor(rig),geoF=new Set(String(o.zahl).split('').map(n=>ZAHLEN.geo(+n)));sc.add(G);
  // Teich mit hellem Rand und zwei Wellenringen
  const teich=new T.Group();teich.position.copy(TEICH);G.add(teich);const plan=(ge,c,y,op=1)=>{const m=new T.Mesh(ge,new T.MeshBasicMaterial({color:c,transparent:op<1,opacity:op,depthWrite:op===1}));m.rotation.x=-PI/2;m.position.y=y;teich.add(m);return m};
  plan(new T.CircleGeometry(1.16,48),'#e9f3ff',0);plan(new T.CircleGeometry(1.06,48),'#1d6fd0',.012);plan(new T.CircleGeometry(.74,40),'#2f8fe8',.018);
  const wellen=[0,1,2].map(i=>plan(new T.RingGeometry(.86,1,40),'#d8efff',.03+i*.004,.8));
  // Rute, Schnur, Pose
  const holz=mat('#c8323a',.4),kork=mat('#e2b77a',.8),dunkel=mat('#1a2862',.4),N=16,ru=new T.Group(),glied=Array.from({length:N},(_,i)=>{const m=M(new T.CylinderGeometry(.046-.030*(i+1)/N,.046-.030*i/N,1,10),holz);ru.add(m);return m});
  const griff=M(new T.CylinderGeometry(.075,.085,.80,16),kork),rolle=M(new T.CylinderGeometry(.17,.17,.16,20),dunkel);ru.add(griff,rolle);G.add(ru);
  const schnur=M(new T.CylinderGeometry(.012,.012,1,6),new T.MeshBasicMaterial({color:'#ffffff'})),pose=new T.Group();pose.add(M(sph(.13,18,14),mat('#dc343c',.35),[0,.03,0]),M(new T.CylinderGeometry(.132,.10,.11,18),mat('#ffffff',.4),[0,-.05,0]),M(new T.CylinderGeometry(.018,.018,.26,8),dunkel,[0,.22,0]));G.add(schnur,pose);
  const f=fisch(o.zahl);G.add(f);
  // Tropfen: beim Plopp, beim Ziehen, beim Sprung, beim Fangen
  const wm=mat('#8fd0ff',.15),tr=[],kugel=sph(1,10,8);const zu=(i,n)=>(Math.sin(i*127.1+n*311.7)*43758.5453%1+1)%1;
  for(let i=0;i<64;i++){const m=M(kugel,wm);G.add(m);const a=zu(i,1)*PI*2,gr=i<8?0:i<22?1:i<52?2:3,k=[.5,.7,1.5,1.3][gr];tr.push({m,gr,t0:[PLOPP,BISS+.1+(i-8)*.085,RAUS+(i%5)*.025,FANG+.03][gr],vx:Math.cos(a)*k*(.4+zu(i,2)),vz:Math.sin(a)*k*(.3+zu(i,3)*.7),vy:[2.0,2.6,4.6,2.4][gr]+zu(i,4)*[.8,1.2,3.6,1.6][gr],s:.035+zu(i,5)*[.03,.04,.075,.04][gr]})}
  const q=new T.Quaternion(),OBEN=V(0,1,0),stab=(m,a,b)=>{const d=b.clone().sub(a),l=d.length()||.001;m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(OBEN,d.multiplyScalar(1/l))};
  const wucht=t=>{let s=0;for(const[a,k]of[[.2,.5],[BISS+.04,.6],[RAUS,1.2],[FANG,1.3],[TS+.42,.6]])if(t>a)s+=k*Math.exp(-(t-a)*9)*Math.sin((t-a)*62+a*9);return s+ruck(t)*.10};
  let ueber=null,ruf=false;const am=t=>{const x=zahl(t,[[0,0],[BISS,0],[2.0,.18],[2.3,-.20],[2.6,.12],[RAUS,0],[9,0]]);return TEICH.clone().add(V(x,.05,x*.5+.1))};
  return{TS,T:TS+TJ,JV,JF,
    vor(t){
      if(o.ruhig){A3D_H.werk.ruheStand(rig);rig.root.updateMatrixWorld(true);const p=fischOrt(rig,FANG+1);greif(rig,'R',p.clone().add(V(-.62,-.44,-.06)),1);greif(rig,'L',p.clone().add(V(.56,-.42,-.06)),1);return}
      // Titel, Publikum und Konfetti kommen mit dem Fang
      if(t>=FANG&&!ruf){ruf=true;o.jubel_?.()}
      if(t<TS){A3D_H.spiel(rig,'sz_fisch',t);return}
      if(!ueber){ueber={};for(const s of['L','R'])ueber[s]=JSON.parse(JSON.stringify(rig.arm[s]));ueber.sp=-.10;ueber.kp=-.08;rig.root.position.set(0,0,0)}
      A3D_H.spiel(rig,o.jubel,JV+(t-TS)*JF);const k=1-sst(0,.26,t-TS);if(k>0){for(const s of['L','R']){const a=rig.arm[s],b=ueber[s];if(a&&b)for(const c of['e','h'])a[c]=a[c].map((v,i)=>mix(v,b[c][i],k))}rig.spine.rotation.x+=ueber.sp*k;rig.head.rotation.x+=ueber.kp*k}},
    nach(t){if(o.ruhig){ru.visible=schnur.visible=pose.visible=teich.visible=false;for(const d of tr)d.m.visible=false;f.position.copy(fischOrt(rig,FANG+1));return}
      rig.root.updateMatrixWorld(true);const w=p=>rig.root.localToWorld(p.clone()),z=ruck(t);
      const da=sst(.02,.22,t)*(1-sst(TS-.2,TS+.05,t));teich.visible=da>.01;teich.scale.setScalar(Math.max(.01,da));
      wellen.forEach((m,i)=>{const st=t<BISS?PLOPP+i*.22:t<RAUS?BISS+((t-BISS-i*.2)>0?Math.floor((t-BISS-i*.2)/.6)*.6:0)+i*.2:RAUS+i*.13,u=(t-st)/(t<RAUS?.7:.6),an=t>PLOPP&&u>0&&u<1;m.visible=an;if(an){m.scale.setScalar(.12+(t<RAUS?.70:.95)*u);m.material.opacity=.85*(1-u)}});
      // Rute: hängt an den Händen, fliegt nach dem Anhieb nach hinten weg
      const R=rute(rig,Math.min(t,RAUS+.10)),weg=Math.max(0,t-RAUS-.10);let A=w(R.p),d=R.d.clone();if(weg>0){A.add(V(2.4*weg,3.4*weg-5*weg*weg,-5*weg));d.applyAxisAngle(V(0,0,1),-7*weg)}
      ru.visible=t>.2&&weg<.75;const b=zieht(t)*(.62+.10*z)+(t>.62&&t<.95?.25*Math.sin((t-.62)/.33*PI):0),zug=am(t).sub(A.clone().addScaledVector(d,L)).normalize();
      const P=s=>A.clone().addScaledVector(d,s*L).addScaledVector(zug,b*L*.62*s*s*s);for(let i=0;i<N;i++)stab(glied[i],P(i/N),P((i+1)/N+.004));const wuchs=sst(.2,.34,t);ru.scale.setScalar(1);if(wuchs<1)for(const m of glied)m.visible=wuchs>.5;else for(const m of glied)m.visible=true;
      griff.position.copy(A).addScaledVector(d,.04);griff.quaternion.setFromUnitVectors(OBEN,d);rolle.position.copy(A).addScaledVector(d,.60).add(V(0,-.12,.10));rolle.rotation.set(PI/2,t>BISS?t*14:0,0);
      // Pose: hängt, fliegt, schwimmt, taucht ab
      const sp=P(1),zi=am(t);let p;if(t<WURF+.06)p=sp.clone().add(V(0,-.55,0));else if(t<PLOPP){const u=(t-WURF-.06)/(PLOPP-WURF-.06);p=sp.clone().add(V(0,-.55,0)).lerp(zi,u*u*(3-2*u)*.6+u*.4);p.y+=Math.sin(u*PI)*.9}else p=zi.clone().add(V(0,Math.sin(t*8)*.03-(t>1.42&&t<1.54?.10:0)-.5*sst(BISS,BISS+.08,t),0));
      pose.visible=t>.3&&t<BISS+.035;pose.position.copy(p);schnur.visible=t>.3&&t<RAUS+.04;if(t>=BISS+.08)p.y=.02;stab(schnur,sp,p);
      // Fisch: springt im Bogen aus dem Teich in die Arme, fällt am Ende nach vorn und zappelt
      f.visible=t>=RAUS;if(f.visible){const ziel=w(fischOrt(rig,Math.max(t,FANG)));let zap=Math.sin(t*15);
        if(t<FANG){const u=(t-RAUS)/(FANG-RAUS);f.position.set(mix(TEICH.x,ziel.x,u),mix(.15,ziel.y,u)+4*2.55*u*(1-u),mix(TEICH.z,ziel.z,u));f.rotation.set(0,0,-PI/2*(1-sst(.1,.62,u))-PI*2*sst(.30,1,u));f.scale.setScalar(mix(.42,1,sst(0,.42,u)))}
        else if(t<TS){f.position.copy(ziel);f.rotation.set(zap*.04,0,zap*.06);f.scale.setScalar(1)}
        else{const u=t-TS,fa=.42,hop=Math.max(0,u-fa),n=hop/.46,m=n%1,h=hop>0?.42*4*m*(1-m)*Math.max(.35,1-hop*.3):0,k=cl(u/fa);const y0=1.50,yl=.50;f.position.set(mix(0,.15,k),(u<fa?mix(y0,yl,k*k)+Math.sin(k*PI)*.12:yl+h),mix(Z+.18,Z+1.0,k));f.rotation.set(0,0,hop>0?Math.sin(n*PI)*.22:-.25*k);f.scale.setScalar(mix(1,.82,k));zap=Math.sin(t*22)}
        f.schwanz.rotation.y=zap*.55;f.mund.scale.setScalar(1+.18*Math.sin(t*11))}
      for(const s of tr){const u=t-s.t0,o_=s.gr===3?w(fischOrt(rig,FANG)):TEICH,y=o_.y+s.vy*u-6.4*u*u,an=u>0&&y>(s.gr===3?.03:0)&&u<1.5;s.m.visible=an;if(an){s.m.position.set(o_.x+s.vx*u,y,o_.z+s.vz*u);s.m.scale.setScalar(s.s)}}},
    bild(W,H,t){const J=!o.ruhig&&t>=TS&&A3D_H.JUBEL[o.jubel]?.kam;if(J)return A3D_H.kamera(cam,o.jubel,JV+(t-TS)*JF,W,H,{k:sst(0,.35,t-TS),wucht:wucht(t)});A3D_H.kamera(cam,'sz_fisch',Math.min(t,TS),W,H,{ruhig:o.ruhig,k:1-sst(TS-.25,TS,t),wucht:o.ruhig?0:wucht(t)})},
    ende(){sc.remove(G);G.traverse(m=>{if(!m.isMesh)return;if(!geoF.has(m.geometry))m.geometry.dispose();for(const x of[].concat(m.material))x.dispose()});for(const x of geoF)x.dispose()}}}
window.FISCH={start,TS,FANG};
const _start=ZAHLEN.start;ZAHLEN.start=function(rig,sc,cam,o){return(o.art==='sz_fisch'?start:_start)(rig,sc,cam,o)};
ZAHLEN.dauer.sz_fisch=TS;ZAHLEN.titelAb.sz_fisch=FANG;
})();
