// Drei Wege, auf denen ohne Wurf eine 0 entstand: Beim Lernen der leeren Scheibe steckte neben den Ringen noch ein Pfeil und wurde dann gezogen, oder das Bild wurde heller und die Wand in der Ecke überstrahlte, oder jemand stützte sich neben der Scheibe ab und hielt still.
// Ein echter Wurf neben die Ringe muss weiter zählen, auch der erste nach dem Lernen. Gezeichnete Bilder durch die echte Erkennung samt KI, ohne Browser: node test/erfunden.js
const fs=require('fs'),path=require('path'),L=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),h=L(process.env.SEITE||'index.html'),cs=L('test/camshake.js');let ok=0,n=0;const p=(t,w)=>{n++;if(w)ok++;console.log((w?'ok     ':'FEHLER ')+t)};
const Q=new Function('window','var KI;'+h.slice(h.indexOf('/* ---------- Scheibe'),h.indexOf('/* ---------- ENDE ERKENNUNG'))+'\n'+L('js/ki-netz.js')+'\n'+L('js/ki.js')+'\nKI=window.KI;return{ORDER,R,hitAt,lab,Vision,Watcher,KI}')({});
// Szene aus test/camshake.js, dazu eine graue Umrandung, dahinter eine helle Wand, und schwarze Flights
const W=960,H=540,um=(s,a,b)=>{const z=s.replace(a,b);if(z===s)throw Error('In camshake.js nicht gefunden: '+a);return z};let teil=cs.slice(cs.indexOf('/* --- Szene rendern'),cs.indexOf('/* --- künstliche Kamera'));
teil=um(teil,'camera(35,10,1000)','camera(20,8,1100)');teil=um(teil,'if(rr>225)return[150,140,125]','if(rr>272)return[252,226,166];if(rr>225)return[74,70,66]');teil=um(teil,'[[40,180,230],[230,200,40],[240,240,240],[200,40,160]][k%4]','[16,16,18]');
const Z=new Function('V','W','H',teil+';return{scene,scenes,truth,at}')(Q,W,H),lab=t=>Q.lab(Q.hitAt(t.x,t.y));
const aus=(n,r)=>{const a=Q.ORDER.indexOf(n)*Math.PI/10;return[+(r*Math.sin(a)).toFixed(1),+(r*Math.cos(a)).toFixed(1)]},T20=Z.at(20,3);
let sd=5;const rn=()=>(sd=(sd*48271)%2147483647)/2147483647,NN=Int8Array.from({length:1<<16},()=>Math.round((rn()+rn()+rn()+rn()-2)*3));
// g: So viel heller belichtet die Kamera, sehr Helles läuft auf 255 zu
const spiel=l=>{const E=[],o={t:1e6,w:new Q.Watcher(Q.Vision.calibrate(Z.truth,W,H),{state(){},dart:t=>E.push(lab(t)),takeout(){E.push('gezogen')},blind(){E.push('?')},prall(){},hand(){}})};
  o.zeig=(l,ms,g=1,hand)=>{const K=Uint8ClampedArray.from({length:256},(_,v)=>{const q=v*g;return g>1&&q>215?215+40*(1-Math.exp((215-q)/40)):q});for(const e=o.t+ms;o.t<e;){o.t+=90;const s=hand?hand(Z.scenes[Z.scene(l)]):Z.scenes[Z.scene(l)],d=new Uint8ClampedArray(s.length);let j=rn()*65536|0;for(let i=0;i<d.length;i+=4){const v=NN[j=(j+1)&65535];d[i]=K[s[i]]+v;d[i+1]=K[s[i+1]]+v;d[i+2]=K[s[i+2]]+v;d[i+3]=255}o.w.feed(d,null,o.t)}return E.splice(0)};
  o.zeig(l,3000);return o},wurf=e=>e.filter(x=>x!=='gezogen'&&x!=='?');
const STELLEN=[[5,195],[12,200],[9,200],[14,205],[11,200]];
for(const[f,r]of STELLEN){const P=aus(f,r);
  {const o=spiel([P]),e=o.zeig([],5000),g=o.zeig([T20],3000);p(`Neben der ${f} steckte beim Lernen ein Pfeil und wird gezogen: ${e.join()||'nichts'}`,!wurf(e).length);p(`  der nächste Wurf zählt: ${g.join()}`,g.join()==='T20')}
  {const o=spiel([]),e=o.zeig([P],4000),g=o.zeig([],4000);p(`Erster Wurf nach dem Lernen geht neben die ${f}: ${e.join()||'nichts'}, Ziehen: ${g.join()}`,e.join()==='0'&&g.join()==='gezogen')}
  {const B=aus(f===12?11:12,200),o=spiel([P]),e=o.zeig([P,B],4000);p(`  neben der ${f} steckt schon einer, ein zweiter geht daneben: ${e.join()||'nichts'}`,e.join()==='0')}}
for(const g of[1.08,1.1,1.12,1.14,1.16,1.2,1.25,1.3]){const o=spiel([]),e=o.zeig([],6000,g),f=o.zeig([T20],3000,g),z=o.zeig([],3000,g),a=o.zeig([aus(12,215)],4000,g);
  p(`Das Bild wird ${g}-mal so hell, sonst ändert sich nichts: ${e.join()||'nichts'}`,!e.length);p(`  danach zählt alles: ${f.join()}, ${z.join()}, weit daneben ${a.join()}`,f.join()==='T20'&&z.join()==='gezogen'&&a.join()==='0')}
// Hand oder Arm vom Bildrand: Kapsel von a (weit draußen, Bildpunkte neben der Mitte) bis b, davor ein weicher Schatten. nur: bloß der Schatten, kräftig
const arm=(a,b,r,nur)=>{const M=new Map;return s=>{if(M.has(s))return M.get(s);const d=Buffer.from(s),dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x-W/2-a[0],v=y-H/2-a[1],t=Math.max(0,Math.min(1,(u*dx+v*dy)/L)),q=Math.hypot(u-t*dx,v-t*dy)-r,i=(y*W+x)*4;
  if(q<0&&!nur){d[i]=205-q*.4;d[i+1]=140+q*.5;d[i+2]=112+q*.5}else if(q<14){const k=q<0?.18:.18+.82*q/14;d[i]*=k;d[i+1]*=k;d[i+2]*=k}}M.set(s,d);return d}};
const ARME=[['rechts unten in der Ecke',arm([330,330],[225,205],22)],['rechts',arm([420,60],[205,40],20)],['links',arm([-420,-60],[-205,-30],20)],['oben',arm([60,-400],[50,-195],20)],['unten',arm([-90,400],[-60,198],20)],['als Schatten rechts unten',arm([330,330],[215,190],26,1)]];
for(const[wo,A]of ARME){
  {const o=spiel([]),e=o.zeig([],5000,1,A),f=o.zeig([],3000),g=o.zeig([T20],3000);p(`Hand ${wo}, Scheibe leer: ${e.join()||'nichts'}, weg: ${f.join()||'nichts'}`,!e.length&&!f.length);p(`  der nächste Wurf zählt: ${g.join()}`,g.join()==='T20')}
  {const o=spiel([]);o.zeig([T20],3000);const e=o.zeig([],4000,1,A),f=o.zeig([],3000),g=o.zeig([aus(12,200)],4000);p(`  gezogen und dabei abgestützt: ${[...e,...f].join()}, dann daneben ${g.join()}`,[...e,...f].join()==='gezogen'&&g.join()==='0')}
  {const o=spiel([]);o.zeig([T20],3000);const e=o.zeig([T20],4000,1,A),f=o.zeig([T20],2000),g=o.zeig([T20,Z.at(7,1)],3000);p(`  während einer steckt: ${[...e,...f].join()||'nichts'}, danach ${g.join()}`,!e.length&&!f.length&&g.join()==='7')}
  {const o=spiel([]);o.w.reset();o.zeig([],3000,1,A);const e=[...o.zeig([],2000),...o.zeig([T20],3000),...o.zeig([],4500)];p(`  schon beim Lernen da und dann weg: ${e.join()}`,wurf(e).join()==='T20'&&e[e.length-1]==='gezogen')}
  {const o=spiel([]),e=[...o.zeig([],3000),...o.zeig([],12000,1,A),...o.zeig([],3000),...o.zeig([T20],3000)];p(`  zwölf Sekunden lang: ${e.join()}`,wurf(e).join()==='T20')}}
console.log(ok+'/'+n);process.exit(ok===n?0:1);
