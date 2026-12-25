// Steckende Pfeile in einem einzelnen Bild (Vision.stuck): leere Scheiben mit Schatten, Abnutzung, Fusseln und Lichtfleck dürfen nie Alarm geben, Pfeile müssen auffallen
// Aufruf: node test/leer.js [index.html]
const fs=require('fs'),path=require('path'),src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','index.html'),'utf8');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{R,Vision}')();
const ac=fs.readFileSync(path.join(__dirname,'autocal.js'),'utf8'),W=960,H=720;let seed=7;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>(rnd()+rnd()+rnd()-1.5)*2;
const{camera,render}=new Function('V','W','H','gauss',ac.slice(ac.indexOf('function camera('),ac.indexOf('const cases=[]'))+';return{camera,render}')(V,W,H,gauss);
const st=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const flecke=(n,r0,r1)=>[...Array(n)].map(()=>{const a=(rnd()-.5)*.9+(rnd()<.5?0:3.3),r=65+rnd()*60;return[r*Math.sin(a),r*Math.cos(a),r0+rnd()*(r1-r0)]});
const LEER={'neu':()=>p=>p,'dunkel':()=>p=>p.map(v=>v*.3),'warmes Licht':()=>(p,X)=>[p[0]*(.75+X/800),p[1]*.85*(.75+X/800),p[2]*.6*(.75+X/800)],
 'harter Schatten':()=>{const a=rnd()*6.3,o=(rnd()-.5)*120;return(p,X,Y)=>p.map(v=>v*(1-.45*st(-2,2,X*Math.cos(a)+Y*Math.sin(a)-o)))},
 'Schatten vom Lichtbügel':()=>{const a=rnd()*6.3,o=(rnd()-.5)*150,w=5+rnd()*12;return(p,X,Y)=>p.map(v=>v*(.5+.5*st(w-2,w+2,Math.abs(X*Math.cos(a)+Y*Math.sin(a)-o))))},
 'abgenutzt':()=>{const B=flecke(60,2,7);return(p,X,Y)=>{let k=0;for(const[x,y,r]of B)k=Math.max(k,1-st(r*.6,r,Math.hypot(X-x,Y-y)));k*=.3+.12*gauss();return p.map((v,c)=>v*(1-k)+[120,108,90][c]*k)}},
 'Fussel':()=>{const B=flecke(12,1,3);return(p,X,Y)=>B.some(([x,y,r])=>Math.hypot(X-x,Y-y)<r)?[215,212,205]:p},
 'Lichtfleck':()=>{const x=(rnd()-.5)*200,y=(rnd()-.5)*200;return(p,X,Y)=>{const k=Math.exp(-((X-x)*(X-x)+(Y-y)*(Y-y))/1800);return p.map(v=>v*(1+.2*k)+15*k)}}};
const FARBE={weiß:[238,238,240],blau:[40,110,220],rot:[215,40,50],gelb:[235,200,40]};
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++};
const cams=[[0,5,900],[30,10,900],[-40,15,1000],[25,25,1100],[-20,0,1500]].map(a=>camera(a[0],a[1],a[2],0,.9)),prep=cams.map(c=>({cam:c,img:render(c,1,3,[],0),cal:V.Vision.calibrate(V.Vision.ref.map(([x,y])=>c.proj([x,y,0])),W,H)}));
const mal=(q,f)=>{const d=q.img.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const[X,Y]=V.Vision.map(q.cal.inv,x,y);if(Math.hypot(X,Y)>175)continue;const i=(y*W+x)*4,p=f([d[i],d[i+1],d[i+2]],X,Y);for(let c=0;c<3;c++)d[i+c]=p[c]+gauss()*2}return d};
for(const[n,mk]of Object.entries(LEER)){let k=0;for(const q of prep)for(let z=0;z<2;z++)if(V.Vision.stuck(q.cal,mal(q,mk())).hit)k++;ok(!k,`leer, ${n}: ${k} von ${prep.length*2} Fehlalarme`)}
// Pfeil: Barrel als Strich, Flight als Raute, ragt zur Kamera
const pfeil=(q,x,y,col)=>{const d=q.img.slice(),P=(k)=>q.cam.proj([x+k*.12,y+k*.2,k]),m=Math.sqrt(q.cal.area/90792),seg=(a,b,w,c)=>{for(let y=Math.floor(Math.min(a[1],b[1])-w);y<=Math.max(a[1],b[1])+w;y++)for(let x=Math.floor(Math.min(a[0],b[0])-w);x<=Math.max(a[0],b[0])+w;x++){if(x<0||y<0||x>=W||y>=H)continue;const L=(b[0]-a[0])**2+(b[1]-a[1])**2||1,t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/L));if(Math.hypot(x-a[0]-t*(b[0]-a[0]),y-a[1]-t*(b[1]-a[1]))>w)continue;const i=(y*W+x)*4;for(let c1=0;c1<3;c1++)d[i+c1]=c[c1]+gauss()*3}};
  seg(P(0),P(30),1.2*m,[170,170,175]);seg(P(30),P(80),3.5*m,[110,110,116]);seg(P(80),P(112),2*m,[60,60,64]);seg(P(118),P(142),15*m,col);return d};
for(const[n,col]of Object.entries(FARBE)){let k=0,t=0;for(const q of prep)for(const[x,y]of[[0,100],[60,-60],[-90,20],[5,5]]){t++;if(V.Vision.stuck(q.cal,pfeil(q,x,y,col)).hit)k++}ok(k>=t*.9,`Pfeil, Flight ${n}: ${k} von ${t} bemerkt`)}
// Double-Rand: Der Pfeil deckt innen kaum etwas ab und ragt nach außen (früher übersehen)
{let k=0,t=0;for(const q of prep)for(let i=0;i<20;i+=2){const a=(i*18+4)*Math.PI/180;t++;if(V.Vision.stuck(q.cal,pfeil(q,166*Math.sin(a),166*Math.cos(a),FARBE.weiß)).hit)k++}ok(k>=t*.8,`Pfeil im Double-Rand: ${k} von ${t} bemerkt`)}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
