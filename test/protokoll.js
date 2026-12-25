// Spielt die Bilder eines echten Kamera-Protokolls nach (liegen nur lokal): richtige Felder, keine erfundenen Pfeile, Ziehen trotz falschem Leerbild erkannt
const SOLL=['(14|11) 13 12 Z','11 T3','Z','','Z 11 T3 Z (14|11)( Z)?','','11 T3 Z (14|11)( Z)?'];
const {chromium}=require('playwright'),fs=require('fs'),D=__dirname+'/bench/real/log/';if(!fs.existsSync(D)){console.log('ÜBERSPRUNGEN: keine echten Bilder vorhanden, nichts geprüft');process.exit(77)}let bad=0;
const Q=[['A Runde 1',[[985,-78],[1483,736],[809,1389],[208,552]],['04','04','01','02','03','04']],
 ['B 11,T3,oben abgeschnitten,Zittern',[[985,-78],[1483,736],[809,1389],[208,552]],['04','05','06','07','08','09','10','11','12']],
 ['C leer wackelt',[[990,-67],[1485,745],[814,1397],[216,561]],['12','13','14']],
 ['D leer verwischt',[[984,-61],[1479,750],[810,1401],[211,566]],['14','15','14']],['E mit Pfeilen übernommen',[[990,-67],[1485,745],[814,1397],[216,561]],['12','14','05','06','14','01','14']]];
// C und E: der Spieler sagt trotz Pfeilen „Scheibe ist leer“ (sure), dann repariert der Watcher nach dem Ziehen. Ohne sure wartet er mit dem Leerbild gleich, bis die Pfeile gezogen sind
for(const i of[2,4])Q.push([Q[i][0]+', Pfeile bemerkt',Q[i][1],Q[i][2],1]);
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto(process.argv[2]||process.env.U||'http://localhost:8121/');await p.waitForFunction(()=>typeof Watcher!=='undefined');
for(const[qi,[n,pts,s,merkt]]of Q.entries()){const im={};for(const k of new Set(s))im[k]='data:image/jpeg;base64,'+fs.readFileSync(D+k+'.jpg').toString('base64');
 const r=await p.evaluate(async([pts,s,im,merkt])=>{const I={};for(const k in im){const m=new Image;m.src=im[k];await m.decode();const c=document.createElement('canvas');c.width=1920;c.height=1440;const x=c.getContext('2d');x.drawImage(m,0,0);I[k]=x.getImageData(0,0,1920,1440).data}
  let j='';const o=[];const w=new Watcher(Vision.calibrate(pts,1920,1440),{state(){},dart:t=>o.push(j+' PFEIL '+lab(hitAt(t.x,t.y))+' '+[t.x,t.y].map(v=>v.toFixed(1))+' c'+t.conf.toFixed(2)),takeout(){o.push(j+' gezogen')},blind(){o.push(j+' unklar')}});w.sure=!merkt;let t=1e6;for(j of s)for(let q=0;q<9;q++)w.feed(I[j].slice(),null,t+=140);return o},[pts,s,im,merkt]);const ist=r.map(x=>/PFEIL (\S+)/.exec(x)?.[1]||(/gezogen/.test(x)?'Z':'?')).join(' '),ok=new RegExp('^'+SOLL[qi]+'$').test(ist);if(!ok)bad++;console.log((ok?'ok   ':'FAIL ')+n+': '+ist)}
await b.close();process.exit(bad?1:0)})()
