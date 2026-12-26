// Aufruf: node test/fotoabend.js http://localhost:8099/ [Störung], die Adresse geht auch als U=. Die Fotos liegen nur lokal (test/bench/real).
// Ganzer Abend mit echten Fotos: Runde für Runde ziehen und wieder werfen, dazwischen Störungen. Zählt geschluckte Pfeile und verpasstes Ziehen.
// Bekannt rot, Stand 26.12.2026: „schnell“ bemerkt 47 von 48 Pfeilen, in runde3 fehlt in der letzten Runde eine 11. Jeder weitere Fehler ist neu
const fs=require('fs'),{chromium}=require('playwright'),R=require('path').join(__dirname,'bench/real/');const ARG=process.argv.slice(2),URL=ARG.find(a=>/^https?:/.test(a))||process.env.U||'http://localhost:8099/',only=ARG.find(a=>!/^https?:/.test(a));if(!fs.existsSync(R+'runde2.json')){console.log('ÜBERSPRUNGEN: keine echten Fotos vorhanden, nichts geprüft');process.exit(77)}
// Stand vom 25.12.2026. Weniger richtig oder mehr falsch ist ein Fehler, wird die Erkennung besser, bitte nachziehen
const STAND={ruhig:{gut:33,falsch:11},schnell:{gut:32,falsch:11},wackelt:{gut:33,falsch:11},licht:{gut:33,falsch:11},verschoben:{gut:34,falsch:10},stoss:{gut:33,falsch:11},reste:{gut:33,falsch:11}};
const KIND=['ruhig','schnell','wackelt','licht','verschoben','stoss','reste'];
(async()=>{const b=await chromium.launch(),js=['runde2','runde3','runde4','runde5'];const jobs=[];for(const r of js)for(const k of KIND)if(!only||k===only)jobs.push([r,k]);const tot={};let bad=0;if(!jobs.length){console.log('FEHLER: keine Störung heißt '+only+', es gibt '+KIND.join(', '));process.exit(2)}
const work=async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(URL);await p.waitForFunction(()=>typeof Watcher!=='undefined');
 for(let q;q=jobs.shift();){const[r,k]=q,j=JSON.parse(fs.readFileSync(R+r+'.json'));const us=[j.leer,...j.pfeile.map(x=>x.bild)].map(n=>'data:image/jpeg;base64,'+fs.readFileSync(R+n).toString('base64'));
 const o=await p.evaluate(async({us,k,soll})=>{let sd=11;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};const im=[];let W,H;for(const u of us){const i=new Image;i.src=u;await i.decode();const s=1100/i.height;W=Math.round(i.width*s);H=1100;im.push(i)}
  const pat=[null];
  let off=[0,0];const OFF=[[20,95],[75,40],[-60,-50],[45,-70]];
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});let view={dx:0,dy:0,rot:0,g:1,holes:[]};
  const base=(n,o={})=>{x.setTransform(1,0,0,1,0,0);x.filter='none';x.fillStyle='#777';x.fillRect(0,0,W,H);x.filter=view.g!==1?`brightness(${view.g})`:'none';const t=o.t||0;x.translate(W/2+view.dx+(rnd()-.5)*t,H/2+view.dy+(rnd()-.5)*t);x.rotate(view.rot);if(off[0]||off[1]){x.drawImage(im[0],-W/2,-H/2,W,H);for(let q=1;q<=n;q++)x.drawImage(pat[q],-W/2+off[0],-H/2+off[1])}else x.drawImage(im[n],-W/2,-H/2,W,H);x.filter='none';for(const h of view.holes){x.fillStyle=h[2];x.fillRect(h[0]-W/2,h[1]-H/2,h[3],h[3])}
    if(o.hand){x.setTransform(1,0,0,1,0,0);x.fillStyle='#b98a6a';x.beginPath();x.ellipse(W*(.3+rnd()*.4),H*.7,W*.18,H*.4,0,0,7);x.fill()}
    const d=x.getImageData(0,0,W,H).data;for(let y=0;y<d.length;y+=4){const n=(rnd()-.5)*5;d[y]+=n;d[y+1]+=n;d[y+2]+=n}return d};
  const d0=base(0),a=Vision.auto(d0,W,H);if(!a.ok)return{err:a.why};let ev=[],neu=null,orte=[];const notes=[],cal0=Vision.calibrate(a.pts,W,H),spitze=[];Watcher.relocate=window.__rel||Watcher.relocate;let nw=0;const T0=1e6;let t=T0;
  const w=new Watcher(Vision.calibrate(a.pts,W,H),{state(){},dart:h=>{ev.push(lab(hitAt(h.x,h.y)));neu=[h.x,h.y];orte.push(neu)},takeout(){ev.push('Z')},blind(){ev.push('?')},note:(i)=>notes.push([i.k,i.e,i.D,i.af,i.darts,i.frisch])});
  const f=(n,m,o)=>{for(let i=0;i<m;i++){w.feed(base(n,o),null,t);t+=140}};f(0,8);const out=[];
  {const od=Vision.dart;Vision.dart=function(D,cal,IA,IB){if(pat.length<4){const C=8,gw=Math.ceil(D.W/C),gh=Math.ceil(D.Hh/C),g=new Uint16Array(gw*gh);for(let y=0;y<D.Hh;y++)for(let x=0;x<D.W;x++)if(D.m[y*D.W+x]===2)g[(y>>3)*gw+(x>>3)]++;
    const seen=new Uint8Array(g.length);let best=[];for(let i=0;i<g.length;i++)if(g[i]>7&&!seen[i]){const st=[i],c=[];seen[i]=1;while(st.length){const k=st.pop();c.push(k);const X=k%gw,Y=k/gw|0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const m=(Y+v)*gw+X+u;if(X+u>=0&&X+u<gw&&Y+v>=0&&Y+v<gh&&g[m]>7&&!seen[m]){seen[m]=1;st.push(m)}}}if(c.length>best.length)best=c}
    const o=new ImageData(W,H),ce=new Set(best);for(const k of best)for(const q of[k,k-1,k+1,k-gw,k+gw])ce.add(q);for(const q of ce){const X=q%gw,Y=q/gw|0;for(let y=Y*C;y<Math.min(D.Hh,Y*C+C);y++)for(let x=X*C;x<Math.min(D.W,X*C+C);x++)if(D.m[y*D.W+x]===2){const i=((y+D.y0)*W+x+D.x0)*4;for(let c=0;c<4;c++)o.data[i+c]=IB[i+c]}}
    const cc=document.createElement('canvas');cc.width=W;cc.height=H;cc.getContext('2d').putImageData(o,0,0);pat.push(cc)}return od.apply(this,arguments)};
   for(let i=1;i<=3;i++){neu=null;f(i,6);spitze.push(neu&&{l:lab(hitAt(...neu)),p:Vision.map(cal0.H,...neu)})}Vision.dart=od;w.reset();f(0,8);if(pat.length<4)return{err:'Muster '+pat.length}}
  for(let v=0;v<(k==='ruhig'?4:4);v++){ev=[];orte=[];notes.length=0;off=OFF[v];
    for(let i=1;i<=3;i++){f(i,1,{t:14});f(i,6)}
    f(3,2,{hand:1});f(0,2,{hand:1});
    if(v<3){if(k==='licht')view.g=[.8,1.2,.88][v];if(k==='verschoben'){view.dx+=[5,-9,6][v];view.dy+=[4,3,-8][v];view.rot+=[.004,-.006,.003][v]}
      if(k==='stoss'){view.dx+=[34,-50,40][v];view.dy+=[20,-10,-30][v]}
      if(k==='reste')for(let q=0;q<9;q++)view.holes.push([W*(.35+rnd()*.3),H*(.35+rnd()*.3),rnd()<.5?'#111':'#cbb98f',4+rnd()*8])}
    if(k==='wackelt')f(0,10,{t:9});else f(0,k==='schnell'?2:14);out.push([ev.slice(),notes.slice(),spitze.map((q,i)=>q&&q.l===soll[i]?lab(hitAt(...Vision.map(cal0.inv,q.p[0]+off[0],q.p[1]+off[1]))):null),orte.map(h=>Math.min(...spitze.filter(Boolean).map(q=>{const w=Vision.map(cal0.inv,q.p[0]+off[0],q.p[1]+off[1]);return Math.hypot(w[0]-h[0],w[1]-h[1])})))])}
  off=OFF[2];base(3);const pic=c.toDataURL('image/jpeg',.7);return{out,pic}},{us,k,soll:j.pfeile.map(x=>String(x.feld))});
 if(o.err){console.log(r,k,'FEHLER',o.err);bad++;continue}const s=tot[k]=tot[k]||{n:0,da:0,gut:0,falsch:0,unklar:0,ohne:0,mehr:0,z:0,zn:0,zmehr:0,mm:[]};let line='';
 // Je Runde: Wie viele Pfeile bemerkt, im richtigen Feld, im falschen, unklar („?“), erfunden (mehr als drei)? Das richtige Feld kommt aus dem Foto: Spitze plus Verschiebung
 o.out.forEach(([e,n,soll,mm])=>{const l=e.filter(q=>q!=='Z'),felder=l.filter(q=>q!=='?'),rest=soll.slice();s.n+=3;s.da+=Math.min(3,l.length);s.mehr+=Math.max(0,l.length-3);
  const offen=l.filter(q=>{const i=q==='?'?-1:rest.indexOf(q);if(i<0)return true;rest.splice(i,1);s.gut++;return false});for(const q of offen)if(q==='?')s.unklar++;else if(rest.includes(null)){rest.splice(rest.indexOf(null),1);s.ohne++}else{s.falsch++;s.mm.push(mm[felder.indexOf(q)])}
  line+=' ['+e.join(' ')+' | '+soll.map(q=>q??'-').join(' ')+']';if(process.env.V&&l.length!==3)line+=' '+JSON.stringify(n)});
 // Drei Mal wird gezogen, bevor die nächste Runde kommt. Ein Ziehen darf auch erst mit dem nächsten Pfeil auffallen. Nach der letzten Runde ist es frei
 const alle=o.out.flatMap(([e])=>e),teile=alle.join(' ').split('Z').map(q=>q.trim().split(' ').filter(Boolean).length);if(!teile.at(-1))teile.pop();const z=teile.length-1;s.zn+=3;s.z+=Math.min(3,z);s.zmehr+=Math.max(0,z-3)+teile.filter(q=>!q).length;
 console.log(r.padEnd(7),k.padEnd(10),line)}
 await p.close()};await Promise.all([work(),work(),work()]);
for(const[k,s]of Object.entries(tot)){const m=STAND[k]||{},f=[];if(s.da<s.n*(k==='licht'?.85:1))f.push('Pfeile verpasst');if(s.mehr)f.push('Pfeile erfunden');if(s.z<s.zn)f.push('Ziehen verpasst');if(s.zmehr)f.push('Ziehen erfunden');if(!(s.gut>=m.gut))f.push('weniger richtig als '+m.gut);if(!(s.falsch<=m.falsch))f.push('mehr falsch als '+m.falsch);if(f.length)bad++;
 console.log(`${k.padEnd(10)} bemerkt ${s.da}/${s.n}, richtig ${s.gut}, falsch ${s.falsch}${s.mm.length?` (${Math.min(...s.mm).toFixed(0)} bis ${Math.max(...s.mm).toFixed(0)} mm daneben)`:''}, unklar ${s.unklar}, ohne Vergleich ${s.ohne}, erfunden ${s.mehr}, Ziehen ${s.z}/${s.zn}`+(f.length?'  FEHLER: '+f.join(', '):''))}
await b.close();process.exit(bad?1:0)})();
