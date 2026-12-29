// Licht-Check: Reicht das Licht für dunkle Pfeile? (Vision.licht mit Rauschen, Watcher.messLicht)
// Aufruf: node test/licht.js [index.html]
const fs=require('fs'),path=require('path'),src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','index.html'),'utf8');
const{R,Vision,Watcher}=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{R,Vision,Watcher}')();
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++};
const ac=fs.readFileSync(path.join(__dirname,'autocal.js'),'utf8'),W=960,H=720;let seed=7;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>(rnd()+rnd()+rnd()-1.5)*2;
const{camera,render}=new Function('V','W','H','gauss',ac.slice(ac.indexOf('function camera('),ac.indexOf('const cases=[]'))+';return{camera,render}')({R,Vision},W,H,gauss);
const cam=camera(30,10,900,0,.9),B=render(cam,1,0,[],0),cal=Vision.calibrate(Vision.ref.map(([x,y])=>cam.proj([x,y,0])),W,H),g0=Vision.licht(cal,B);
// Bild mit bestimmter Helligkeit der hellen und schwarzen Felder und Rauschen
const bild=(hell,schwarz,rau)=>{const d=B.slice(),m=(hell-schwarz)/g0.abstand,c=hell-g0.hell*m;for(let i=0;i<d.length;i+=4){const n=rau?gauss()*rau:0;for(let k=0;k<3;k++)d[i+k]=d[i+k]*m+c+n}return d};
// Gemessen an echten Aufnahmen: helle Felder, Abstand, Rauschen
for(const[n,l,soll]of[['dunkler Abend',[[161,140,1.97],[155,137,2.09],[160,140,2.33],[157,139,1.97]],1],['mittleres Licht, schwarze Pfeile gehen auch hier unter',[[177,153,2.28],[185,157,2.05],[188,158,2.26],[188,158,1.85]],1],
 ['gutes Licht am selben Abend',[[190,144,.9],[191,144,1.66],[193,145,1.42],[189,149,1.19],[190,149,1.69]],0],['gutes Licht an einem anderen Tag, auch bei starkem Rauschen',[[199,147,3],[196,142,3]],0],['sehr dunkel',[[80,60,3]],2],['tiefschwarze Scheibe bei gutem Licht, ruhiges Bild',[[200,176,.9]],0]])
 ok(l.every(([h,a,r])=>Vision.licht(cal,bild(h,h-a),null,r)?.stufe===soll),`${n}: Stufe ${soll}`);
ok(Vision.licht(cal,bild(160,20),null)?.stufe===0,'ohne gemessenes Rauschen wird nichts behauptet');
{const r=[1,2.5,5].map(s=>Vision.rauschen?.(bild(160,20,s),bild(160,20,s),cal));ok(r[0]<=r[1]&&r[1]<r[2]&&r[1]>=2&&r[1]<=4,'gemessenes Rauschen steigt mit dem im Bild (ganze Zahlen): '+r.map(v=>v?.toFixed(2)))}
{const[x0,y0,x1,y1]=cal.roi,b=[x0,y0,x1-x0,y1-y0],d=bild(160,20),a=new Uint8ClampedArray(b[2]*b[3]*4);for(let y=0;y<b[3];y++)a.set(d.subarray(((y+y0)*W+x0)*4,((y+y0)*W+x1)*4),y*b[2]*4);const p=Vision.licht(cal,d,null,2),q=Vision.licht(cal,a,null,2,b);ok(q&&p.hell===q.hell&&p.stufe===q.stufe,'Ausschnitt misst dasselbe wie das ganze Bild')}
// Im laufenden Spiel: Lampe aus und wieder an
{const w=new Watcher(cal,{state(){},dart(){},takeout(){}});w.sure=true;let t=1e6;const F=[],lauf=(h,s,r,sek)=>{const L=[0,1,2,3].map(()=>bild(h,s,r));for(let k=0;k<sek*7;k++){w.feed(L[k%4].slice(),null,t+=143);F.push(w.lichtSt?.fest??null)}return w.lichtSt};
 let l=lauf(191,46,.8,8);ok(l?.fest===0,'gutes Licht: kein Hinweis');l=lauf(160,20,2.2,25);ok(l?.fest===1,'Lampe aus: Stufe 1');const p0=l?.pegel;l=lauf(191,46,.8,10);ok(l?.fest===0&&l.pegel===1&&p0<.8,`Lampe wieder an: Hinweis weg, Pegel ${p0?.toFixed(2)} auf ${l?.pegel}`);
 const wechsel=F.filter((v,i)=>i&&v!==F[i-1]).length;ok(wechsel===3,'dabei schaltet er genau einmal an und einmal aus ('+wechsel+' Wechsel mit dem Start)')}
{const w=new Watcher(cal,{state(){},dart(){},takeout(){}});w.sure=true;let t=1e6;const lauf=(h,s,r,bis)=>{const L=[0,1,2,3].map(()=>bild(h,s,r)),t0=t;for(let k=0;k<200;k++){w.feed(L[(k>>1)%4].slice(),null,t+=143);if(bis!=null&&w.lichtSt?.fest===bis)return(t-t0)/1000;if(bis==null&&k>60)return 0}return 99};
 lauf(191,46,.8);const a=lauf(160,20,2.6,1),b=lauf(191,46,.8,0);ok(a<=12,`jedes Bild doppelt geliefert: Lampe aus wird trotzdem bemerkt, nach ${a.toFixed(1)} s`);ok(b<=5,`Lampe an: nach ${b.toFixed(1)} s bestätigt`)}
{const w=new Watcher(cal,{state(){},dart(){},takeout(){}});w.sure=true;let t=1e6;const L=[0,1,2,3].map(()=>bild(160,20,2.2));for(let k=0;k<56;k++)w.feed(L[k%4].slice(),null,t+=143);ok(w.lichtSt?.fest===1&&w.empty,'von Anfang an dunkel: nach 8 Sekunden sicher, die Kamera zählt trotzdem')}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
