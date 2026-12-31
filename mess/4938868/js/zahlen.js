/* 180's: zwei kurze Szenen mit der runden Figur und großen Ziffern aus dickem Material.
   sz_180: die Figur schnappt 1, 8 und 0 und schleudert sie nacheinander am Betrachter vorbei.
   sz_fin: Finish ab 100, die Figur springt hoch und zerschlägt die Zahl mit der Faust.
   Danach geht es im selben Bild mit dem gewählten Jubel weiter. js/cheer.js startet, js/avatar3d.js zeichnet (mount mit o.szene).
   Alles ist eine reine Funktion der Zeit, nur Bauch und Haare schwingen über rig.nach() nach. */
(function(){
if(!window.THREE||!window.A3D||!window.A3D_H||!A3D_H.werk)return;
const T=THREE,{lauf,zahl,weg,luft,sprung,arme}=A3D_H.werk,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},rnd=(a,b)=>a+Math.random()*(b-a);
/* Umrisse der Ziffern 0 bis 9 aus der Schrift der App (Sofia Sans Extra Condensed, fetteste Stufe). 500 Einheiten sind die Höhe, x ist mittig. Erst außen, dann Löcher. */
const GL=[[[0,-5,-36,-2,-68,6,-95,19,-117,36,-134,59,-147,87,-154,120,-157,158,-157,340,-154,377,-147,410,-134,438,-117,461,-95,479,-68,492,-36,500,0,502,36,500,68,492,95,479,117,461,134,438,147,410,154,377,157,340,157,158,154,120,147,87,134,59,117,36,95,19,68,6,36,-2],[-29,375,-33,352,-33,146,-29,123,-21,109,-8,102,0,101,8,102,21,109,29,123,33,146,33,352,29,375,25,383,21,389,8,396,-8,396,-15,393,-21,389]],[[-60,369,-127,346,-132,345,-137,348,-139,435,-134,445,11,498,22,500,57,499,62,494,63,489,63,104,131,104,140,101,142,93,142,6,136,1,-131,0,-140,3,-142,11,-142,98,-136,103,-131,104,-60,104]],[[-17,389,-21,375,-20,349,-26,343,-122,343,-130,346,-133,354,-133,386,-128,415,-118,440,-103,462,-83,480,-58,492,-29,500,4,502,37,500,65,494,89,484,109,469,125,451,136,428,143,402,146,372,140,325,134,304,126,286,105,253,93,239,18,167,9,156,0,144,-6,132,-10,118,-11,104,137,103,143,98,143,6,140,3,132,0,-134,0,-143,3,-146,11,-146,82,-144,108,-140,132,-124,173,-114,191,-89,222,-76,236,-9,297,10,322,17,336,21,351,22,366,21,384,17,392,10,398,1,400,-10,397]],[[-29,384,-32,352,-38,346,-138,346,-142,349,-145,357,-145,389,-139,417,-128,442,-112,463,-91,480,-65,492,-35,500,-1,502,31,500,59,494,83,483,104,467,120,448,132,426,139,400,141,370,140,352,134,319,121,291,113,279,92,259,116,240,133,217,139,202,146,168,147,149,145,114,137,83,125,56,108,35,87,17,61,5,30,-2,-4,-5,-41,-2,-72,5,-98,17,-118,34,-133,56,-143,82,-147,112,-146,147,-142,156,-134,159,-39,158,-35,156,-33,152,-31,123,-27,108,-18,101,-12,99,-4,98,8,101,17,109,20,116,23,134,24,157,22,179,16,193,11,198,-2,203,-26,204,-34,206,-37,215,-36,294,-30,299,0,303,6,306,14,318,18,348,15,385,5,397,-7,400,-19,397,-23,394]],[[-21,185,21,185,47,321,49,326,54,331,131,332,140,329,143,321,143,185,165,184,170,178,171,173,171,92,168,83,160,81,143,81,142,6,136,1,131,0,32,0,23,3,21,11,21,81,-165,81,-170,87,-171,92,-171,122,-168,136,-49,490,-44,496,-37,498,70,497,73,494,73,485]],[[-30,111,-21,101,-5,98,3,99,10,101,16,106,24,120,28,157,26,194,20,210,15,216,1,225,-8,227,-31,227,-85,217,-129,204,-140,206,-142,211,-123,491,-120,495,-113,498,116,497,121,491,122,486,122,405,119,396,111,394,-24,394,-28,312,6,321,34,324,71,321,94,314,112,302,127,285,137,263,145,236,150,202,151,163,149,124,142,90,131,61,115,37,94,19,66,6,32,-2,-8,-5,-42,-2,-71,4,-96,15,-116,29,-131,47,-142,68,-149,92,-151,117,-148,148,-146,153,-138,156,-42,155,-37,149,-36,135]],[[-33,297,-23,302,15,314,52,318,78,315,100,309,118,298,132,283,143,263,150,238,155,208,157,173,154,130,147,94,135,63,119,38,97,20,70,6,37,-2,-1,-5,-39,-2,-71,5,-98,18,-119,35,-136,58,-147,86,-154,121,-157,161,-157,340,-154,379,-147,411,-135,439,-118,462,-96,480,-70,492,-38,500,-2,502,31,500,60,494,85,483,106,469,122,450,134,428,141,401,143,371,140,362,131,359,36,360,32,362,30,366,26,389,18,396,0,400,-16,397,-26,389,-32,374],[-33,214,-32,127,-27,110,-17,101,-2,98,8,99,15,101,26,112,32,131,33,186,30,205,23,216,17,220,2,223,-14,221]],[[-49,396,-49,356,-52,347,-60,344,-156,345,-162,351,-162,491,-159,495,-151,498,153,498,162,493,161,471,15,6,9,1,4,0,-105,0,-110,1,-113,5,-114,14,5,396]],[[-96,265,-118,285,-127,297,-140,322,-147,352,-145,400,-138,427,-126,450,-110,468,-89,483,-64,494,-34,500,0,502,34,500,64,494,89,483,110,468,126,450,138,427,145,400,147,352,140,322,128,297,119,285,96,265,111,256,124,245,135,232,144,217,151,199,156,179,160,134,150,74,120,30,70,4,0,-5,-70,4,-120,30,-150,74,-160,134,-159,158,-151,199,-144,217,-135,232,-124,245,-111,256],[-28,106,-17,97,0,94,9,95,24,101,29,106,33,114,37,134,37,178,33,199,24,211,17,215,0,218,-17,215,-28,206,-32,199,-37,178,-37,134,-35,123],[-22,317,-12,305,0,303,12,305,19,312,24,324,24,388,19,400,12,407,0,409,-12,407,-19,400,-24,388,-25,332]],[[-26,109,-18,102,-7,98,0,98,16,101,26,109,32,124,33,134,33,198,-2,184,-28,178,-52,176,-78,178,-100,185,-118,196,-132,211,-143,231,-150,257,-155,288,-157,324,-154,367,-147,404,-136,435,-119,459,-98,478,-71,492,-39,500,-1,502,37,500,70,492,97,480,119,463,135,440,147,411,154,377,157,337,157,157,154,120,147,87,135,59,118,36,96,18,70,6,38,-2,2,-5,-31,-2,-60,4,-85,14,-106,28,-122,47,-134,70,-141,96,-143,127,-142,132,-136,138,-36,138,-32,135],[-26,283,-17,274,-2,271,14,273,33,280,32,371,27,388,17,397,1,400,-8,399,-21,392,-26,386,-32,367,-33,311,-32,300]]];
const HD=2.35,DI=.62,F=HD/500,breite=n=>{let m=0;for(let i=0;i<GL[n][0].length;i+=2)m=Math.max(m,Math.abs(GL[n][0][i]));return m*2*F};
const ringe=n=>GL[n].map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push(new T.Vector2(r[i]*F,(r[i+1]-250)*F));return o});
const geos={};function geo(n){if(geos[n])return geos[n];const[a,...h]=ringe(n),s=new T.Shape(a);s.holes=h.map(p=>new T.Path(p));const b=.055,g=new T.ExtrudeGeometry(s,{depth:DI-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:1});g.translate(0,0,-DI/2+b);
  // Rundungen glatt, Ecken bleiben kantig
  const p=g.attributes.position,N=g.attributes.normal,H={},key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*400)).join();for(let i=0;i<p.count;i++)(H[key(i)]??=[]).push([i,N.getX(i),N.getY(i),N.getZ(i)]);
  for(const k in H)for(const[i,x,y,z]of H[k]){if(Math.abs(z)>.99)continue;let a=0,c=0,d=0;for(const[,u,v,w]of H[k])if(x*u+y*v+z*w>.72&&Math.abs(w)<.99){a+=u;c+=v;d+=w}const l=Math.hypot(a,c,d)||1;N.setXYZ(i,a/l,c/l,d/l)}
  return geos[n]=g}
let tupf;const tupfer=()=>{if(tupf)return tupf;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return tupf=new T.CanvasTexture(c)};
const stoff=(c,r=.5,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:0,...o});

/* ---------- Bruch: Ziffer in Stücke teilen ----------
   Die Dreiecke der Vorderseite werden an den Zellgrenzen zufälliger Punkte geschnitten. Kanten merken sich, ob sie Umriss (1), Bruch (2) oder innen (0) sind. */
function bruch(n,zahlStk,farben){
  const R=ringe(n),pts=R.flat(),tri=T.ShapeUtils.triangulateShape(R[0],R.slice(1)),nxt=[];let o=0;for(const r of R){r.forEach((_,i)=>nxt[o+i]=o+(i+1)%r.length);o+=r.length}
  const um=(a,b)=>nxt[a]===b||nxt[b]===a?1:0,w=breite(n),S=[];for(let i=0;i<zahlStk;i++){const y=((i+.5)/zahlStk-.5)*HD;S.push([(i%2?.24:-.24)*w+rnd(-.12,.12),y+rnd(-.1,.1)])}
  const risse=[],stk=[];
  S.forEach((s,k)=>{const P=[],N=[],C=[];let mx=0,my=0,ar=0;const teile=[];
    for(const t of tri){let g=t.map((a,i)=>[pts[a].x,pts[a].y,um(a,t[(i+1)%3])]);
      for(let j=0;j<S.length&&g.length;j++){if(j===k)continue;const q=S[j],nx=q[0]-s[0],ny=q[1]-s[1],d=(q[0]*q[0]+q[1]*q[1]-s[0]*s[0]-s[1]*s[1])/2,out=[];
        for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length],da=a[0]*nx+a[1]*ny-d,db=b[0]*nx+b[1]*ny-d,z=()=>{const u=da/(da-db);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]};
          if(da<=0){out.push(db<=0?a:a);if(db>0)out.push([...z(),2])}else if(db<=0)out.push([...z(),a[2]])}g=out}
      if(g.length>2)teile.push(g)}
    for(const g of teile)for(let i=1;i<g.length-1;i++){const a=g[0],b=g[i],c=g[i+1],f=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;ar+=f;mx+=f*(a[0]+b[0]+c[0])/3;my+=f*(a[1]+b[1]+c[1])/3}
    if(ar<.01)return;mx/=ar;my/=ar;const z=DI/2;let rad=0;
    const eck=(p,zz,nn,c)=>{P.push(p[0]-mx,p[1]-my,zz);N.push(...nn);C.push(c.r,c.g,c.b);rad=Math.max(rad,Math.hypot(p[0]-mx,p[1]-my))};
    for(const g of teile){const f=(g[1][0]-g[0][0])*(g[2][1]-g[0][1])-(g[2][0]-g[0][0])*(g[1][1]-g[0][1])<0;if(f){const t=g.map(e=>e[2]);g.reverse();g.forEach((e,i)=>g[i]=[e[0],e[1],t[(2*g.length-2-i)%g.length]])}
      for(let i=1;i<g.length-1;i++){for(const p of[g[0],g[i],g[i+1]])eck(p,z,[0,0,1],farben[0]);for(const p of[g[0],g[i+1],g[i]])eck(p,-z,[0,0,-1],farben[1])}
      for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length];if(!a[2])continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-4)continue;const nn=[(b[1]-a[1])/l,-(b[0]-a[0])/l,0],c=farben[a[2]];
        eck(a,-z,nn,c);eck(b,-z,nn,c);eck(b,z,nn,c);eck(a,-z,nn,c);eck(b,z,nn,c);eck(a,z,nn,c);if(a[2]===2)risse.push([a[0],a[1],b[0],b[1],nn[0],nn[1]])}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));stk.push({g,x:mx,y:my,ar,rad})});
  return{stk,risse}}

/* ---------- Greifen ----------
   Rechnet aus, wie Ellenbogen und Schulter stehen müssen, damit die Handfläche am Punkt P (Weltmaß) liegt. k blendet von der Haltung zum Griff. */
const inv=new T.Matrix4();
function greif(r,s,P,k,aussen=1){if(k<=0)return;r.root.updateMatrixWorld(true);const g=s==='L'?1:-1,A=r['arm'+s].position,v=P.clone().applyMatrix4(inv.copy(r.spine.matrixWorld).invert()),Z=V((v.x-A.x)*g,v.y-A.y,v.z);
  let e=V(.5,-.3,.3),h=Z.clone(),f=h.clone().sub(e).normalize();
  for(let i=0;i<5;i++){const hb=sst(-.35,.75,e.y/e.length()),auf=V(-.05*hb,.20*hb,.05*sst(.2,.9,e.z/e.length()));h=Z.clone().sub(auf).addScaledVector(f,-.17);const d=Math.min(h.length(),1.84),u=h.clone().normalize();h=u.clone().multiplyScalar(d);
    const a=cl(d*.515,.74,1),b=cl(d*.5,.76,.88),x=cl((d*d+a*a-b*b)/(2*d),-a,a),q=Math.sqrt(Math.max(0,a*a-x*x)),p=V(.8*aussen,-.55,-.15);p.addScaledVector(u,-p.dot(u)).normalize();e=u.clone().multiplyScalar(x).addScaledVector(p,q);f=h.clone().sub(e).normalize()}
  const o=r.arm[s];['x','y','z'].forEach((c,i)=>{o.e[i]=mix(o.e[i],e[c],k);o.h[i]=mix(o.h[i],h[c],k)});o.d=mix(o.d||0,20,k)}
A3D_H.werk.greif=greif;
const hand=(r,s)=>r['hand'+s].localToWorld(V(0,-.17,.02));

Object.assign(arme,{zeig:{e:[.34,-.16,.66],h:[.30,.10,1.34],d:0},durch:{e:[.30,-.30,.62],h:[-.05,-.72,1.0],d:0},reck:{e:[.52,.60,-.22],h:[.56,1.30,-.12],d:0},faust:{e:[.30,-.10,.70],h:[.12,-.70,1.02],d:0},schrei:{e:[.80,-.16,.14],h:[1.06,.52,.40],d:60}});
const K6=(t,K)=>{const[a,b,u]=weg(t,K);return a.map((v,i)=>mix(v,b[i],u))};
const kopfX=r=>r._kx||(r._kx=cl(r.mass().breit+.10,1.22,1.55)),vor=r=>Math.max(1.62,(r.vorn||1)+DI/2+.24);
const auftritt=t=>-7*(1-sst(0,.17,t))**2;

/* ---------- 180: Bewegung der Figur ---------- */
const W1=1.36,W2=2.02,W3=2.76;
const D180={breit:1.35,
  y:[[0,0],[.22,0],[.29,-.15,'hart'],[.46,0],[.78,0],[.95,-.26],[1.20,-.16],[W1,.05,'hart'],[1.58,-.24],[1.84,-.32],[W2,.06,'hart'],[2.20,-.22],[2.38,-.20],[W3,.03],[2.98,-.26],[3.10,.04,'hart'],[3.45,0]],
  x:[[0,0],[.78,0],[.95,-.22],[1.20,-.04],[W1,-.14,'hart'],[1.58,0],[1.84,-.20],[W2,.12,'hart'],[2.20,.20],[2.40,0],[3.45,0]],
  hz:[[0,0],[.95,.05],[1.20,-.08],[W1,.05,'hart'],[1.58,0],[1.84,-.07],[W2,.06,'hart'],[2.3,0],[3.45,0]],
  sp:[[0,0],[.29,.08],[.5,0],[.78,0],[.95,.34],[1.20,-.24],[W1,.40,'hart'],[1.58,.30],[1.84,.12],[W2,-.06,'hart'],[2.20,.26],[2.40,.02],[W3,0],[2.98,.28],[3.12,-.26,'hart'],[3.45,-.20]],
  sw:[[0,0],[.78,0],[.95,-.08],[1.20,-.46],[W1,.40,'hart'],[1.58,0],[1.84,-.66],[W2,.34,'hart'],[2.20,-.12],[2.40,.12],[W3,-.2],[3.0,0],[3.45,0]],
  sr:[[0,0],[.95,.06],[1.20,-.12],[W1,.10,'hart'],[1.58,0],[1.84,.08],[W2,-.08,'hart'],[2.20,-.08],[2.45,.12],[3.0,0],[3.45,0]],
  kp:[[0,.04],[.29,.12],[.5,.06],[.95,.12],[1.20,-.10],[W1,.02],[1.58,.12],[1.84,.02],[W2,-.10,'hart'],[2.2,.10],[2.9,.10],[3.12,-.16,'hart'],[3.45,-.14]],
  kw:[[0,0],[.78,-.12],[.95,-.30],[1.20,.30],[W1,-.24,'hart'],[1.58,0],[1.84,.40],[W2,-.16,'hart'],[2.20,.28],[2.5,.1],[3.0,0],[3.45,0]],
  R:[[0,'ruhe'],[.24,'ruhe'],[.32,'plumps'],[.55,'ruhe'],[.8,'ruhe'],[W1,'ruhe'],[W1+.10,'durch','hart'],[W2,'durch'],[W2+.10,'weit','hart'],[2.45,'ring'],[W3,'ring'],[3.0,'hol'],[3.12,'schrei','hart'],[3.45,'schrei']],
  L:[[0,'ruhe'],[.24,'ruhe'],[.32,'plumps'],[.55,'ruhe'],[.95,'seit'],[1.20,'zeig'],[W1,'tief','hart'],[W2,'tief'],[W2+.10,'weit','hart'],[W3,'weit'],[W3+.12,'zeig','hart'],[3.0,'hol'],[3.12,'schrei','hart'],[3.45,'schrei']],
  gl:[[0,.5],[1.1,.2],[1.3,.6],[1.5,.10],[1.62,.55],[W2,.5],[W2+.05,0],[2.18,.1],[2.28,.75],[W3,.7],[W3+.05,0],[2.95,.9],[3.45,.95]],gr:[[0,.5],[.8,.1],[.95,.65],[W1,.65],[W1+.05,0],[1.5,.10],[1.62,.55],[W2,.5],[W2+.05,0],[2.4,.3],[2.95,.9],[3.45,.95]],
  m:[[0,'staunen'],[.34,'staunen'],[.5,'grinsen'],[.86,'grinsen'],[.98,'luft'],[1.18,'luft'],[W1,'kraft','hart'],[1.5,'kraft'],[1.6,'luft'],[1.86,'luft'],[W2,'kraft','hart'],[2.12,'kraft'],[2.25,'luft'],[2.4,'kraft'],[2.9,'kraft'],[3.0,'luft'],[3.10,'jubel','hart'],[3.45,'jubel']]};
/* Bahnen der Ziffern, solange sie stehen oder gehalten werden: x, y, z, Kippen, Drehen, Rollen im Raum der Figur */
function bahn180(r,X,t,i){const Z=vor(r),y=HD/2,k=kopfX(r);
  if(i===0){const c=seite(1.2)-k-.90;return K6(t,[[0,[X[0],y,Z,0,0,0]],[.95,[X[0],y,Z,0,0,0]],[1.07,[mix(X[0],c,.7),y+1.15,Z*.72,-.15,0,.08],'zieh'],[1.20,[c,3.62,.05,-.50,0,-.06],'hart'],[1.27,[c,3.68,-.05,-.58,0,-.08]],[W1,[c+.12,3.50,1.35,.40,0,-.10],'zieh'],[9,[c+.12,3.5,1.35,.4,0,-.1]]])}
  if(i===1)return K6(t,[[0,[X[1],y,Z,0,0,0]],[1.60,[X[1],y,Z,0,0,0]],[1.84,[-.72,1.78,Z-.02,-.06,-.58,.16]],[1.89,[-.76,1.76,Z-.04,-.06,-.62,.18]],[W2,[.05,2.55,Z+.16,-.20,.30,-.10],'zieh'],[9,[.05,2.55,Z+.16,-.2,.3,-.1]]]);
  const c=(r.W||1)*.62+1.52;return K6(t,[[0,[X[2],y,Z,0,0,0]],[2.22,[X[2],y,Z,0,0,0]],[2.42,[c,2.10,.55,-1.38,0,0]],[9,[c,2.18,.40,-1.42,0,0]]])}
const seite=t=>zahl(t,[[0,0],[.92,0],[1.18,.95],[W1,.85],[1.60,0],[9,0]]);
const drehung=t=>PI*2*zahl(t,[[0,0],[2.30,0],[2.46,.16,'zieh'],[W3,.745,'x'],[3.0,1,'hart'],[9,1]]);
const GRIFF=[{R:V(breite(1)/2-.02,-.16*HD,0)},{R:V(-breite(8)/2-.04,.02,-.05),L:V(breite(8)/2+.04,.02,-.05)},{L:V(-breite(0)/2-.02,0,0)}];
const GK={R:[[0,0],[.80,0],[.95,1],[W1,1],[W1+.09,0],[1.46,0],[1.60,1],[W2,1],[W2+.08,0],[9,0]],L:[[0,0],[1.42,0],[1.58,1],[W2,1],[W2+.06,0],[2.08,0],[2.22,1],[W3,1],[W3+.08,0],[9,0]]};
const setz=(o,a)=>{o.position.set(a[0],a[1],a[2]);o.rotation.set(a[3],a[4],a[5])},hilf=new T.Object3D();
A3D_H.JUBEL.sz_180={T:9,f(r,t){lauf(r,Math.min(t,3.44),D180);r.root.position.y=auftritt(t);r.root.position.x=seite(t);r.root.rotation.y=drehung(t);const a=sprung(t,3.08,3.42,.42);if(a)luft(r,a,.35*Math.sqrt(a/.42),.8*Math.sqrt(a/.42));
  if(t>2.36&&t<2.92)luft(r,.02,.12,.35);
  const X=r._zx;if(X)for(const s of['R','L']){const k=zahl(t,GK[s]);if(k<=0)continue;const i=s==='R'?(t<1.45?0:1):(t<2.07?1:2);setz(hilf,bahn180(r,X,Math.min(t,[W1,W2,W3][i]),i));hilf.updateMatrix();const P=GRIFF[i][s].clone().applyMatrix4(hilf.matrix);r.root.updateMatrixWorld(true);greif(r,s,i===2?P.applyMatrix4(r.root.matrixWorld):P,k)}
  const z=t>3.12?Math.sin(t*70)*.012:0;r.head.rotation.z+=z;for(const s of['L','R'])r.arm[s].h[1]+=z}};

/* ---------- Finish: Bewegung der Figur ---------- */
const HIT=1.40,BR=1.56;
const DF={breit:1.35,
  y:[[0,0],[.2,0],[.27,-.14,'hart'],[.44,0],[.66,0],[.96,-.38],[1.06,.05,'hart'],[HIT,.03],[BR,.0],[1.68,-.42,'zieh'],[1.96,-.38],[2.14,.05,'hart'],[2.5,0],[2.58,-.20,'hart'],[2.76,0],[3.15,0]],
  sp:[[0,0],[.27,.08],[.44,0],[.66,-.04],[.96,.30],[1.18,-.30,'hart'],[HIT,.42,'zieh'],[BR,.44],[1.68,.50],[1.96,.44],[2.16,-.24,'hart'],[2.5,-.16],[2.6,.10],[2.8,-.10],[3.15,-.08]],
  sw:[[0,0],[.5,0],[.96,-.24],[1.18,-.30],[HIT,.26,'zieh'],[1.96,.24],[2.16,0,'hart'],[3.15,0]],sr:[[0,0],[.96,0],[1.18,-.10],[HIT,.10,'zieh'],[1.96,.08],[2.16,0],[3.15,0]],
  kp:[[0,.05],[.27,.12],[.5,.05],[.96,.02],[1.18,-.02],[HIT,-.06],[1.68,-.10],[1.96,-.16],[2.16,-.14,'hart'],[3.15,-.08]],kr:[[0,0],[.44,.08],[.66,.08],[.96,0],[3.15,0]],kw:[[0,0],[HIT,-.1],[1.96,-.1],[2.16,0],[3.15,0]],
  R:[[0,'ruhe'],[.22,'ruhe'],[.30,'plumps'],[.44,'ruhe'],[.62,'seit'],[.96,'tief'],[1.16,'reck','hart'],[HIT,'reck'],[BR+.02,'faust'],[1.96,'faust'],[2.16,'vau','hart'],[2.52,'vau'],[2.66,'seit'],[2.84,'schrei','hart'],[3.15,'schrei']],
  L:[[0,'ruhe'],[.22,'ruhe'],[.30,'plumps'],[.44,'ruhe'],[.62,'hol'],[.96,'tief'],[1.16,'weit','hart'],[HIT,'weit'],[1.68,'weit'],[1.96,'tief'],[2.16,'vau','hart'],[2.52,'vau'],[2.66,'seit'],[2.84,'schrei','hart'],[3.15,'schrei']],
  m:[[0,'staunen'],[.30,'staunen'],[.44,'cool'],[.70,'cool'],[.92,'luft'],[1.10,'luft'],[1.22,'kraft'],[1.94,'kraft'],[2.12,'jubel','hart'],[3.15,'jubel']]};
const treffer=r=>V(-.18,HD+.10,vor(r));
A3D_H.JUBEL.sz_fin={T:9,f(r,t){const u=Math.min(t,3.14);lauf(r,u,DF);const w=t>HIT&&t<BR?Math.sin(t*110)*.014:0;
  r.root.position.set(w,auftritt(t),-1.25*(1-sst(.94,1.34,t))-.25*(t<.7?0:Math.sin(cl((t-.7)/.3)*PI)));
  const h=zahl(t,[[0,0],[1.0,0],[1.20,1.25,'hart'],[HIT,.42,'zieh'],[BR,.42],[1.66,0,'zieh'],[9,0]])+sprung(t,2.12,2.50,.62);if(h>.01)luft(r,h,.30+.25*cl(h),t<1.6?.95*cl(h*1.6):.6*cl(h*2));
  const k=zahl(t,[[0,0],[1.20,0],[HIT-.02,1,'zieh'],[1.70,1],[1.92,0],[9,0]]);if(k>0){const P=treffer(r);P.y=mix(P.y,.50,sst(BR,1.66,t));P.z-=.45*sst(BR,1.66,t);greif(r,'R',P,k)}
  if(t>2.16){const z=Math.sin(t*70)*.010;r.head.rotation.z+=z;for(const s of['L','R'])r.arm[s].h[1]+=z}}};

const ENDE={sz_180:3.45,sz_fin:3.15},JV=.2,JF=1.2;
/* ---------- Bühne ---------- */
function start(rig,sc,cam,o){
  const art=o.art,TS=ENDE[art],TJ=o.TJ||2.05,G=new T.Group(),weg_=[],Z=vor(rig),zi=String(art==='sz_180'?180:o.zahl).split('').map(Number),q=new T.Quaternion();sc.add(G);
  const merk=x=>(weg_.push(x),x),neu=(g,m,wo=G)=>{const x=new T.Mesh(g,m);wo.add(x);return x};
  const gold=art!=='sz_180',mV=merk(stoff(gold?'#c9a14a':'#efe7d4',.42)),mS=merk(stoff(gold?'#6f4d17':'#d3262f',.5));
  const br=zi.map(breite),L=.10,ges=br.reduce((a,b)=>a+b,0)+L*(zi.length-1);let x=-ges/2;const X=br.map(b=>{const m=x+b/2;x+=b+L;return m});rig._zx=X;
  const zf=zi.map((n,i)=>{const m=neu(geo(n),[mV,mS]);m.position.set(X[i],HD/2,Z);return m});
  const fl=merk(new T.PlaneGeometry(1,1)),bm=(c,op)=>merk(new T.MeshBasicMaterial({map:tupfer(),color:c,transparent:true,opacity:op,depthWrite:false}));
  const mSch=bm('#000000',.5),sch=zi.map((_,i)=>{const s=neu(fl,mSch);s.rotation.x=-PI/2;s.position.set(X[i],.012,Z);return s});
  const st_=Array.from({length:gold?16:7},(_,i)=>{const m=bm(gold?'#d9c9a4':'#bfb59c',0),p=neu(fl,m);p.renderOrder=5;const auf=i<7,a=auf?(i/6-.5)*2:rnd(-1,1);return{p,m,t0:auf?.18+.02*i:BR+rnd(0,.08),d:auf?.5:rnd(.7,1.15),x:a*(auf?ges*.52:1.7),y:auf?.1:rnd(.3,1.7),z:Z+rnd(.3,.6),vx:a*(auf?.5:1.3),vy:auf?.25:rnd(.2,.7),r:auf?.8:rnd(1.3,2.2),op:auf?.35:.55}});
  /* Trümmer vorab bauen */
  let B=null;if(gold){const P=treffer(rig),f=[new T.Color('#c9a14a'),new T.Color('#6f4d17'),new T.Color('#efe7d4')],mB=merk(stoff('#ffffff',.55,{vertexColors:true})),R=[];B={g:new T.Group(),s:[]};B.g.visible=false;G.add(B.g);
    zi.forEach((n,i)=>{const b=bruch(n,8,f);for(const r of b.risse)R.push([r,X[i]]);for(const s of b.stk){merk(s.g);const m=neu(s.g,mB,B.g);B.s.push({m,r:s.rad,ar:s.ar,p:V(X[i]+s.x,HD/2+s.y,Z)})}});
    const kg=merk(new T.TetrahedronGeometry(.10,0)),mK=[merk(stoff('#efe7d4',.8)),mV];for(let i=0;i<22;i++)B.s.push({m:neu(kg,mK[i%2],B.g),r:.1,ar:0,kl:rnd(.6,1.3),p:V(rnd(-.45,.45)*ges,rnd(.4,1)*HD,Z+rnd(-.2,.3))});
    // Landeplätze vor den Füßen verteilen, damit nichts ineinander liegt
    const gr=B.s.filter(s=>s.ar).sort((a,b)=>a.ar-b.ar);gr.forEach((s,i)=>{s.vorbei=i%2===1&&i<18;const l=Math.abs(s.p.x)>.9;s.zx=s.p.x*1.05+rnd(-.35,.35);s.zz=l&&Math.random()<.5?rnd(-.6,Z):Z+rnd(-.1,1.1)});const lg=gr.filter(s=>!s.vorbei);
    for(let k=0;k<60;k++)for(let i=0;i<lg.length;i++){const a=lg[i];for(let j=0;j<i;j++){const b=lg[j],dx=a.zx-b.zx,dz=a.zz-b.zz,d=Math.hypot(dx,dz)||.01,m=(a.r+b.r)*.72-d;if(m>0){a.zx+=dx/d*m*.5;a.zz+=dz/d*m*.5;b.zx-=dx/d*m*.5;b.zz-=dz/d*m*.5}}a.zx=cl(a.zx,-2.9,2.9);a.zz=cl(a.zz,Math.abs(a.zx)>1.45?-.8:Z-.15,Z+1.5)}
    // Jedes vierte Stück bleibt schräg auf einem anderen liegen
    lg.forEach((s,i)=>{s.lage=rnd(-.22,.22);if(i%4===2&&i>2){const b=lg[i-2];s.zx=b.zx+rnd(-.2,.2);s.zz=b.zz+rnd(-.2,.1);s.hoch=DI*.92;s.lage=rnd(.25,.5)*(b.zx>0?1:-1)}});
    for(const s of B.s){const e=s.p.clone().sub(P),nah=Math.exp(-e.length()*.5);s.vy=s.ar?rnd(2.2,4.2)+4*nah*rnd(.5,1):rnd(3,8);s.yl=s.ar?DI/2+(s.hoch||0)+Math.abs(s.lage||0)*.12:.05;if(s.zx==null){s.zx=s.p.x*1.5+rnd(-.9,.9);s.zz=Z+rnd(.1,2.8)}const g=15;s.tf=(s.vy+Math.sqrt(s.vy*s.vy+2*g*Math.max(0,s.p.y-s.yl)))/g;s.ax=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();s.n=Math.random()<.5?1:-1;
      s.q=new T.Quaternion().setFromEuler(new T.Euler(-PI/2+rnd(-.12,.12),s.lage||0,rnd(-1.4,1.4)));s.e=V(Math.sign(s.p.x||1)*rnd(1.6,2.4),rnd(2.2,5.6),13.8);s.rs=V(s.p.x-P.x,s.p.y-P.y,0).normalize()}
    // Risse laufen vom Einschlag weg
    R.sort((a,b)=>Math.hypot(a[0][0]+a[1]-P.x,a[0][1]+HD/2-P.y)-Math.hypot(b[0][0]+b[1]-P.x,b[0][1]+HD/2-P.y));const p=[];for(const[[ax,ay,bx,by,nx,ny],dx]of R){const w=.026;p.push(ax+dx,ay,0,bx+dx,by,0,bx+dx-nx*w,by-ny*w,0,ax+dx,ay,0,bx+dx-nx*w,by-ny*w,0,ax+dx-nx*w,ay-ny*w,0)}
    const g=merk(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(p,3));B.n=p.length/3;B.ri=neu(g,merk(new T.MeshBasicMaterial({color:'#1a1006',side:T.DoubleSide})),B.g);B.ri.position.set(0,HD/2,Z+DI/2+.008)}
  const los=[W1,W2,W3],ab=[];let uebergang=null;
  const E=[[V(.55,4.9,13.7),new T.Quaternion().setFromEuler(new T.Euler(.1,.25,.12)),V(1,0,0)],[V(1.7,2.5,13.7),new T.Quaternion().setFromEuler(new T.Euler(0,-.25,-.2)),V(0,1,0)],[V(-.35,5.2,13.7),new T.Quaternion().setFromEuler(new T.Euler(-.25,0,.3)),V(0,0,1)]];
  const wucht=t=>{let s=0;for(const[a,k]of gold?[[.2,.5],[HIT,.9],[BR,1.5],[1.68,.5],[2.5,.3]]:[[.22,.5],[W1,.7],[W1+.42,1],[W2,.8],[W2+.42,1.1],[W3,.8],[W3+.42,1.2]])if(t>a)s+=k*Math.exp(-(t-a)*9)*Math.sin((t-a)*62+a*9);return s};
  const api={TS,T:TS+TJ,JV,JF,
    vor(t){if(o.ruhig){A3D_H.werk.ruheStand(rig);return}
      if(t<TS){A3D_H.spiel(rig,art,t);return}
      if(!uebergang){uebergang={};for(const s of['L','R'])uebergang[s]=JSON.parse(JSON.stringify(rig.arm[s]));uebergang.sp=D(art,'sp');uebergang.kp=D(art,'kp');rig.root.position.set(0,0,0);o.jubel_?.()}
      A3D_H.spiel(rig,o.jubel,JV+(t-TS)*JF);const k=1-sst(0,.26,t-TS);if(k>0){for(const s of['L','R']){const a=rig.arm[s],b=uebergang[s];if(a&&b)for(const c of['e','h'])a[c]=a[c].map((v,i)=>mix(v,b[c][i],k))}rig.spine.rotation.x+=uebergang.sp*k;rig.head.rotation.x+=uebergang.kp*k}},
    nach(t){if(o.ruhig)return;
      zf.forEach((m,i)=>{const fall=.20+i*.05,h=t<fall?9*(1-(t/fall)**2):0,sq=t>fall?-.16*Math.exp(-(t-fall)*11)*Math.cos((t-fall)*30):.08;let da=true;
        m.scale.set(1-sq*.5,1+sq,1);
        if(!gold&&t<los[i]){setz(m,bahn180(rig,X,t,i));m.position.y+=h+(t<1?sq*HD/2:0);const hs=i===0?['R']:i===1?['R','L']:['L'],k=Math.min(...hs.map(s=>zahl(t,GK[s])));if(i===2)m.position.applyAxisAngle(V(0,1,0),rig.root.rotation.y),m.quaternion.premultiply(q.setFromAxisAngle(V(0,1,0),rig.root.rotation.y));
          // Restfehler der Hände ausgleichen: die Ziffer liegt genau in der Hand
          if(t>[.95,1.6,2.22][i]){m.updateMatrixWorld(true);const d=V();for(const s of hs)d.add(hand(rig,s).sub(GRIFF[i][s].clone().applyMatrix4(m.matrixWorld)));const anf=sst(0,.10,t-[.95,1.6,2.22][i]);m.position.addScaledVector(d,anf*cl(k)/hs.length)}ab[i]={p:m.position.clone(),q:m.quaternion.clone()}}
        else if(!gold){const u=(t-los[i])/.46;da=u<1;if(da){if(!ab[i]){setz(m,bahn180(rig,X,los[i],i));if(i===2){const w=drehung(los[i]);m.position.applyAxisAngle(V(0,1,0),w);m.quaternion.premultiply(q.setFromAxisAngle(V(0,1,0),w))}ab[i]={p:m.position.clone(),q:m.quaternion.clone()}}
            const[p,qe,ax]=E[i],a=ab[i],v=Math.pow(u,1.12),e=1-(1-u)**2.1;m.position.set(mix(a.p.x,p.x,v),mix(a.p.y,p.y,v)+Math.sin(u*PI)*.35,mix(a.p.z,p.z,v));m.quaternion.copy(a.q).slerp(qe,e).multiply(q.setFromAxisAngle(ax,PI*2*e*(i===1?-1:1)))}}
        else{m.position.y=HD/2+h+sq*HD/2;da=t<HIT}
        m.visible=da;sch[i].visible=da&&(gold||t<los[i]);sch[i].position.x=m.position.x;sch[i].position.z=m.position.z;const k=1/(1+Math.max(0,m.position.y-HD/2)*.5);sch[i].scale.set(br[i]*1.5*k,1.5*k,1)});
      for(const s of st_){const u=(t-s.t0)/s.d,an=u>0&&u<1;s.p.visible=an;if(an){const e=1-(1-u)**2.4;s.p.position.set(s.x+s.vx*e,s.y+s.vy*e,s.z+.25*e);s.p.scale.setScalar(s.r*(.45+.8*e));s.m.opacity=s.op*Math.min(1,u*8)*(1-u)**1.3}}
      if(B){B.g.visible=t>=HIT;if(t>=HIT){const c=t-HIT,ri=t<BR;B.ri.visible=ri;if(ri){B.ri.geometry.setDrawRange(0,Math.floor(cl(c/.10)*B.n/6)*6)}
          const druck=ri?-.05*Math.exp(-c*14):0;B.g.scale.y=1+druck;
          for(const s of B.s){const u=t-BR;s.m.visible=u>0||!!s.ar;if(u<=0){s.m.position.copy(s.p).addScaledVector(s.rs,.030*sst(.02,.16,c)*(1+s.r*0));s.m.quaternion.set(0,0,0,1);continue}
            if(s.vorbei){const w=u/.62;s.m.visible=w<1;if(w<1){const v=w**1.15;s.m.position.set(mix(s.p.x,s.e.x,v),mix(s.p.y,s.e.y,v),mix(s.p.z,s.e.z,v));s.m.quaternion.setFromAxisAngle(s.ax,w*7*s.n)}continue}
            const a=cl(u/s.tf),nx=(u-s.tf)/.22;s.m.position.set(mix(s.p.x,s.zx,a),u<s.tf?s.p.y+s.vy*u-7.5*u*u:s.yl+(nx<1?.5*nx*(1-nx)*(s.ar?.45:.8):0),mix(s.p.z,s.zz,a));if(s.kl)s.m.scale.setScalar(s.kl);
            s.m.quaternion.set(0,0,0,1).slerp(s.q,sst(0,1,a)).premultiply(q.setFromAxisAngle(s.ax,PI*2*s.n*a*(1.6-.6*a)))}}}},
    /* Gleicher Maßstab und gleiche Stelle wie beim Jubel ohne Szene, nur über den ganzen Bildschirm */
    bild(W,H,t){
      // Beim Jubel fährt die Kamera mit, eingeblendet über eine Drittelsekunde
      if(!o.ruhig&&t>=TS&&A3D_H.kamera&&A3D_H.JUBEL[o.jubel]?.kam)return A3D_H.kamera(cam,o.jubel,JV+(t-TS)*JF,W,H,{k:sst(0,.35,t-TS),wucht:wucht(t)});
      const w=Math.min(W,460,H*.80),h=w*1.25,y=2.86,hh=3.52,un=H*.04+Math.min(H*.08,Math.max(0,(H-h)*.16));cam.fov=2*Math.atan(hh/15)*180/PI;cam.aspect=.8;cam.position.set(0,y+.25,15);cam.lookAt(0,y,0);const s=o.ruhig?0:wucht(t);cam.setViewOffset(w,h,-(W-w)/2+s*w*.012,-(H-h-un)+s*w*.020,W,H)},
    ende(){sc.remove(G);rig._zx=null;for(const x of weg_)if(!(o.probe&&x.isMaterial))x.dispose();   // probe: Die Stoffe behalten, mit ihnen die übersetzten Shader
      for(const n of zi)geos[n].dispose()}};
  const D=(a,k)=>zahl(a==='sz_180'?3.44:3.14,(a==='sz_180'?D180:DF)[k]);
  return api}
window.ZAHLEN={start,geo,breite,dauer:ENDE,titelAb:{...ENDE},bereit:()=>window.FIGUR==='rund'||!window.FIGUR,vorab(z){try{for(const n of new Set(String(z)))geo(+n)}catch(e){}}};
})();
