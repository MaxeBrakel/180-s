// Netz der Kamera, direkt am Wächter mit gerenderten Bildern (ohne Browser): Handy steht nach einem Stoß anders, Netz liegt daneben, während Pfeile stecken,
// und Bild für Bild zitterndes Handy über viele Spiele. Szene aus test/camshake.js
// Aufruf: node test/netz.js [index.html]
const fs=require('fs'),path=require('path'),DATEI=process.argv[2]||path.join(__dirname,'..','index.html');const lade=f=>{const s=fs.readFileSync(f,'utf8');return new Function(s.slice(s.indexOf('/* ---------- Scheibe'),s.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision,Watcher,Stab}')()};
const V=lade(DATEI),Vi=V.Vision,W=960,H=540;
{const s=fs.readFileSync(DATEI,'utf8'),a=s.indexOf('Watcher.relocate=(d,cal,r)=>'),b=s.indexOf('// Arbeitsbild: volle',a);new Function('Watcher','Vision',s.slice(a,b))(V.Watcher,Vi)}
const cs=fs.readFileSync(path.join(__dirname,'camshake.js'),'utf8');
const teil=cs.slice(cs.indexOf('function boardColor'),cs.indexOf('const bases={}'))+cs.slice(cs.indexOf('function capsule'),cs.indexOf('const scenes={}'));
const{boardColor,drawDart}=new Function('V','W','H',teil+';return{boardColor,drawDart}')(V,W,H);
function cam({az=25,el=8,D=1000,F=900,tz=0,tx=0,yaw=0}){const r=Math.PI/180,C0=[D*Math.sin(az*r)*Math.cos(el*r),D*Math.sin(el*r),D*Math.cos(az*r)*Math.cos(el*r)],n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
 let f=n(C0.map(v=>-v)),R=n([-f[2],0,f[0]]);const u=[R[1]*f[2]-R[2]*f[1],R[2]*f[0]-R[0]*f[2],R[0]*f[1]-R[1]*f[0]];const C=C0.map((v,i)=>v+tz*f[i]+tx*R[i]);
 const c=Math.cos(yaw*r),s=Math.sin(yaw*r),f2=f.map((v,i)=>v*c+R[i]*s),R2=R.map((v,i)=>v*c-f[i]*s);f=f2;R=R2;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return{C,F,proj(P){const d=P.map((v,i)=>v-C[i]),z=dot(d,f);return[W/2+F*dot(d,R)/z,H/2-F*dot(d,u)/z,z]},ray(px,py){const x=(px-W/2)/F,y=-(py-H/2)/F;return[0,1,2].map(i=>f[i]+x*R[i]+y*u[i])}}}
let seed=5;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
const bild=(o,darts=[])=>{const c=cam(o),im=new Float32Array(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=[0,0,0];for(const[a,b]of[[-.25,-.25],[.25,.25]]){const d=c.ray(x+a,y+b),s=-c.C[2]/d[2],k=boardColor(c.C[0]+s*d[0],c.C[1]+s*d[1]);q=q.map((v,i)=>v+k[i]/2)}const i=(y*W+x)*3;im[i]=q[0];im[i+1]=q[1];im[i+2]=q[2]}
 darts.forEach((d,k)=>drawDart(c,im,d,k));return[0,1,2,3].map(()=>{const o=new Uint8ClampedArray(W*H*4);for(let i=0,j=0;j<o.length;i+=3,j+=4){for(let k=0;k<3;k++)o[j+k]=im[i+k]+(rnd()-.5)*8;o[j+3]=255}return o})};
const truth=o=>{const c=cam(o);return Vi.ref.map(([x,y])=>c.proj([x,y,0]).slice(0,2))};
const err=(cal,o)=>{const c=cam(o);let m=0;for(let a=0;a<360;a+=10)for(const r of[103,166]){const x=r*Math.sin(a*Math.PI/180),y=r*Math.cos(a*Math.PI/180),p=c.proj([x,y,0]),q=Vi.map(cal.inv,p[0],p[1]);m=Math.max(m,Math.hypot(q[0]-x,q[1]-y))}return m};
const at=(n,r,da=0)=>{const a=(V.ORDER.indexOf(n)*18+da)*Math.PI/180;return[r*Math.sin(a),r*Math.cos(a)]};
class Lauf{constructor(pts){this.t=1e6;this.st='';this.darts=[];this.notes=[];this.out=0;this.w=new V.Watcher(Vi.calibrate(pts,W,H),{state:s=>this.st=s,dart:t=>this.darts.push(t),takeout:()=>this.out++,note:i=>this.notes.push(i.k)})}
 feed(f,n,stop){for(let i=0;i<n;i++){this.t+=100;this.w.feed(f[i%4],undefined,this.t);if(stop&&stop())return i}return n}}
const hand=f=>f.map(b=>{const o=b.slice();for(let y=0;y<H;y++)for(let x=W*.45|0;x<W*.65;x++){const i=(y*W+x)*4;o[i]=150;o[i+1]=110;o[i+2]=90}return o});
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++};
for(const[n,B]of[['seitlich 30 mm',{tx:30}],['20 mm näher',{tz:20}],['30 mm näher',{tz:30}],['20 mm weiter',{tz:-20}]]){const L=new Lauf(truth({}));L.feed(bild({}),40);L.feed(bild(B),120);const e=err(L.w.cal,B);ok(e<.5,`leere Scheibe, Kamera ${n}: Netz folgt (${e.toFixed(2)} mm daneben)`)}
{let n=0,f=0;for(const az of[10,35])for(const ds of[[at(20,103)],[at(20,166)],[at(6,166)],[at(3,166),at(11,166)],[at(20,169)],[at(18,60)],[[0,2]]]){const o={az},L=new Lauf(truth(o).map(([x,y],i)=>[x+3*(i%2?1:-1),y+3*(i<2?1:-1)]));n++;if(L.feed(bild(o,ds),150,()=>L.st==='ready')<150)f++}
 ok(!f,`Netz daneben und Pfeile stecken: ${f} von ${n} schalten von selbst weiter`)}
{const o={az:25},L=new Lauf(truth(o).map(([x,y],i)=>[x+5*(i%2?1:-1),y+5*(i<2?1:-1)])),b=bild(o);L.feed(b,120);ok(L.st==='voll'&&!!L.w.frag&&err(L.w.cal,o)<.5,'leere Scheibe, Netz daneben: Netz berichtigt, wartet auf die Antwort');
 L.feed(b,200);ok(L.st==='voll','ohne Antwort geht es nicht weiter');L.w.sure=true;L.feed(b,30);ok(L.st==='ready','Antwort „ja“: bereit')}
{const P=[...Array(6)].map(()=>({az:35,el:10,D:1000,F:912,yaw:(rnd()*2-1)*.13,tx:(rnd()*2-1)*2})),J=ds=>P.map(o=>bild(o,ds)[0]),A=J([]),B=[J([at(20,103)]),J([at(20,103),at(5,136)])],L=new Lauf(truth({az:35,el:10,D:1000,F:912}));
 const lauf=(f,n,stop)=>{for(let i=0;i<n;i++){L.t+=100;L.w.feed(f[rnd()*6|0],undefined,L.t);if(stop&&stop())return true}return false};let hang=0,mx=0,weg=0;const R=24;
 for(let r=0;r<R;r++){L.w.reset();L.st='';if(!lauf(A,80,()=>L.st==='ready')){hang++;if(process.env.LAUT)console.log("Rückfrage in Spiel",r);L.w.sure=true;lauf(A,20,()=>L.st==='ready');L.w.sure=false}mx=Math.max(mx,Math.min(...P.map(o=>err(L.w.cal,o))));const k=L.darts.length;for(const b of B)lauf(b,40);if(L.darts.length-k!==2)weg++;lauf(A,40)}
 ok(mx<.6,`zitterndes Handy, ${R} Spiele: Netz höchstens ${mx.toFixed(2)} mm daneben`);ok(hang<=2,`Rückfragen: ${hang} von ${R}`);ok(!weg,`Spiele mit fehlendem Pfeil: ${weg}`)}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
