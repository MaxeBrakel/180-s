// Hinweis „zu dunkel“ (Vision.licht): kommt bei schwachem Licht, nie bei gutem, auch nicht bei Schatten, warmem Licht oder abgenutzter Scheibe
// Aufruf: node test/zudunkel.js [index.html]. Echte Aufnahmen vom Chef: helle Felder im Median 188 bis 202, Abstand zu den schwarzen mindestens 139 (306 leere Scheiben, 0 Meldungen)
const fs=require('fs'),path=require('path'),src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','index.html'),'utf8');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{R,Vision,Watcher}')(),{Vision}=V;
const ac=fs.readFileSync(path.join(__dirname,'autocal.js'),'utf8'),W=960,H=720;let seed=7;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>(rnd()+rnd()+rnd()-1.5)*2;
const{camera,render}=new Function('V','W','H','gauss',ac.slice(ac.indexOf('function camera('),ac.indexOf('const cases=[]'))+';return{camera,render}')(V,W,H,gauss);
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++};
const P=[[0,5,900],[30,10,900],[-40,15,1000]].map(a=>{const c=camera(a[0],a[1],a[2],0,.9);return{img:render(c,1,3,[],0),cal:Vision.calibrate(Vision.ref.map(([x,y])=>c.proj([x,y,0])),W,H)}});
const mal=(q,f)=>{const d=q.img.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,p=f([d[i],d[i+1],d[i+2]],x,y);for(let c=0;c<3;c++)d[i+c]=p[c]}return d};
const L=(f)=>P.map(q=>Vision.licht(q.cal,mal(q,f)));
const z=l=>l.map(v=>v.hell.toFixed(0)+'/'+v.abstand.toFixed(0)).join(' ');
for(const[n,f,soll]of[['gutes Licht',p=>p,false],['etwas schwächer',p=>p.map(v=>v*.8),false],['warmes Licht',(p,x)=>[p[0]*(.9+x/5000),p[1]*.9,p[2]*.68],false],['Schatten über einem Drittel der Scheibe',(p,x)=>p.map(v=>v*(x<W/3+60?.4:1)),false],
 ['dunkel',p=>p.map(v=>v*.35),true],['sehr dunkel',p=>p.map(v=>v*.15),true],['flau: aufgehellt ohne Kontrast',p=>p.map(v=>120+v*.2),true]]){const l=L(f);ok(l.every(v=>v&&v.dunkel===soll),`${n}: ${soll?'Hinweis':'kein Hinweis'} (hell/Abstand ${z(l)})`)}
{const q=P[0],w=new V.Watcher(q.cal,{state(){},dart(){},takeout(){}}),d=mal(q,p=>p.map(v=>v*.35));w.sure=true;for(let k=0;k<12;k++)w.feed(d.slice(),null,1e6+k*140);ok(w.empty&&w.lichtSt?.dunkel,'Wächter merkt es beim Übernehmen der leeren Scheibe');w.reset();ok(!w.lichtSt,'nach dem Neustart ist die Messung weg')}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
