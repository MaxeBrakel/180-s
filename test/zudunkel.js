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
// Grenze: einmal an, geht der Hinweis erst bei deutlich mehr Licht wieder aus, sonst blinkt er
const lauf=(w,q,f,n,t)=>{const d=mal(q,p=>p.map(v=>v*f));for(let k=0;k<n;k++)w.feed(d.slice(),null,t.v+=140)},neu=q=>{const w=new V.Watcher(q.cal,{state(){},dart(){},takeout(){}});w.sure=true;return w},CamD=(src.match(/^  dunkel\(\)\{(.*)\},$/m)||[])[1],dunkel=w=>new Function(CamD).call({on:true,w});
{const q=P[0],w=neu(q),t={v:1e6},r=[];lauf(w,q,.45,100,t);r.push(!!dunkel(w));for(let i=0;i<4;i++){lauf(w,q,i%2?.51:.535,100,t);r.push(!!dunkel(w))}ok(r.every(v=>v),`an der Grenze kein Blinken: ${r.map(v=>v?'an':'aus').join(' ')}`);lauf(w,q,.8,100,t);ok(!dunkel(w),'deutlich mehr Licht: Hinweis geht weg')}
// Kamerastart: Das erste Bild ist oft dunkel, bis die Belichtung steht. Erst mehrere dunkle Messungen hintereinander zählen
{const q=P[0],w=neu(q),t={v:1e6};let an=0;lauf(w,q,.4,6,t);for(let i=0;i<60;i++){lauf(w,q,1,1,t);if(dunkel(w))an++}ok(!an,`Kamerastart mit dunklem ersten Bild: ${an} Bilder lang Hinweis`);const x=neu(q);lauf(x,q,.4,70,{v:1e6});ok(dunkel(x),'bleibt es dunkel, kommt der Hinweis')}
// Kamera-Ampel: weggetippt bleibt weggetippt, auch wenn der Bot wirft und die Ampel dabei grün ist. Erst wenn es wieder hell war, darf der Hinweis neu kommen
for(const fern of[false,true]){const vm=require('vm');let balken=null,du=true,mensch=true,uhr=1e12;class D2 extends Date{static now(){return uhr}}const Licht={anzeige:()=>'',pegel(){}};const el=()=>({setAttribute(){},style:{setProperty(){}},dataset:{},remove(){balken=null},isConnected:true,innerHTML:''});
  const st=()=>({k:'st',armed:true,w:'ready',...(du?{dunkel:1}:{dunkel:0})}),M={room:'x',conn:'on',peer:true,get stT(){return uhr},get st(){return st()}},c=vm.createContext({console,Date:D2,Licht,setTimeout(){},setInterval(){},requestAnimationFrame(){},addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}}),
    document:{getElementById:i=>i==='camAlarm'?balken:null,querySelector:()=>null,createElement:()=>balken=el(),body:{append(){}},addEventListener(){},hidden:false},G:{over:null},view:'game',human:()=>mensch,judge:()=>({done:false}),$:()=>null,esc:x=>x,sfx(){},ACT:{},updPlay(){},drawPill(){},go(){},closeModal(){},openModal(){},
    Cam:fern?{}:{on:true,stream:{},st:'ready',dunkel:()=>du,licht:()=>du?[2,.2]:[0,1]}});c.window=c;if(fern)c.CamLink={main:M};for(const d of['kamzeichen.js','camlicht.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',d),'utf8'),c);
  const T=()=>c.CamLicht.takt(),wo=fern?'Kamera-Handy':'eigene Kamera';T();T();ok(balken,`${wo}: Balken kommt`);c.ACT.camZu();T();ok(!balken,`${wo}: wegtippen wirkt`);mensch=false;T();T();mensch=true;T();T();ok(!balken,`${wo}: bleibt nach dem Zug des Bots weg`);du=false;T();T();du=true;T();T();ok(!balken,`${wo}: nur kurz heller, kein neuer Hinweis`);
  du=false;T();T();uhr+=21000;T();du=true;T();T();ok(balken,`${wo}: war es eine Weile hell, darf er neu kommen`);
  du=false;T();ok(/reicht das Licht/.test(balken?.innerHTML),`${wo}: Licht an, die Kamera sagt es sofort`);uhr+=9000;T();T();ok(!balken,`${wo}: danach ist der Balken weg`);
  uhr+=21000;T();du=true;T();T();const da=!!balken;uhr+=16000;T();T();ok(da&&!balken,`${wo}: ohne Antippen geht der Hinweis nach 15 Sekunden von selbst`)}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
