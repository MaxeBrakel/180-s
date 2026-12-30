// Vollbart: Seine Hülle darf bei keinem Jubel durch Stirn oder Nacken stoßen. Gemessen am Kopf ohne Haare, Kamera fest am Kopf.
// Aufruf: node test/bart.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/';let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch(),err=[],p=await b.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(U);await p.waitForFunction(()=>window.A3D_H?.JUBEL?.cel_konfetti&&window.CL,null,{timeout:60000});
const r=await p.evaluate(()=>{const Z=64,r=new THREE.WebGLRenderer({preserveDrawingBuffer:true}),g=r.getContext(),px=new Uint8Array(Z*Z*4),aus={},J=A3D_H.JUBEL;r.setPixelRatio(1);r.setSize(Z,Z,false);
 const rig=A3D.build({g:'m',hair:'glatze',beard:'voll',skin:'#efb488',hc:'#1d1512',w:.5,h:.5},{shirt:'sh_black'}),s=new THREE.Scene(),sk=rig.teile.kopf,bart=sk.children.filter(c=>!c.matrixAutoUpdate)[2].children[0];s.add(rig.root);let kopf=null;sk.traverse(m=>{if(!kopf&&m.isMesh&&m.material.vertexColors)kopf=m});
 kopf.material=new THREE.MeshBasicMaterial({color:0});bart.material=new THREE.MeshBasicMaterial({color:'#ff00ff'});
 const cam=(k,y,z)=>{const c=new THREE.OrthographicCamera(-k,k,k,-k,.1,20),m=new THREE.Matrix4();if(z<0)m.makeRotationY(Math.PI);m.setPosition(0,y,z);c.matrixAutoUpdate=false;return()=>{c.matrix.multiplyMatrices(sk.matrixWorld,m);c.updateMatrixWorld(true);r.render(s,c);g.readPixels(0,0,Z,Z,g.RGBA,g.UNSIGNED_BYTE,px);let n=0;for(let i=0;i<px.length;i+=4)if(px[i]>250&&px[i+1]<5&&px[i+2]>250)n++;return n/Z/Z*100}},stirn=cam(.42,.78,6),nacken=cam(.28,-.42,-6);
 const mess=()=>{rig.sync();rig.root.traverse(m=>{if(m.isMesh)m.visible=m===kopf||m===bart});rig.root.updateMatrixWorld(true);return[stirn(),nacken()]};
 // Gegenprobe: Ohne Kopf sieht man die Hülle
 mess();kopf.visible=false;const probe=[stirn(),nacken()];
 for(const id in J){const T=J[id].T>20?4:J[id].T,m=[0,0];for(let t=0;t<T;t+=1/30){rig.root.position.set(0,0,0);A3D_H.spiel(rig,id,t);const q=mess();for(const i of[0,1])m[i]=Math.max(m[i],q[i])}aus[id]=m.map(v=>+v.toFixed(1))}return{probe,aus}});
ok(r.probe[0]>5&&r.probe[1]>50,'Gegenprobe: ohne Kopf ist die Hülle zu sehen',r.probe);
for(const[id,m]of Object.entries(r.aus))ok(m[0]<1&&m[1]<1,`${id}: Stirn und Nacken frei`,{stirn:m[0],nacken:m[1]});
ok(Object.keys(r.aus).length>15,'alle Jubel geprüft');ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})();
