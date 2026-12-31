// Handy umgestellt, während Pfeile stecken oder die Scheibe leer ist: Pfeile ragen 15 cm aus der Scheibe und sehen von der neuen Stelle aus wie neue. Daraus darf kein Wurf werden,
// und ein echter Wurf dabei darf nicht still verschwinden. Schwingt das Handy nur, zählt alles wie immer. Gezeichnete Pfeile durch die echte Erkennung samt KI, ohne Browser: node test/verschoben.js
const fs=require('fs'),path=require('path'),L=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),h=L('index.html'),cs=L('test/camshake.js');let ok=0,n=0;const p=(t,w)=>{n++;if(w)ok++;console.log((w?'ok     ':'FEHLER ')+t)};
const Q=new Function('window','var KI;'+h.slice(h.indexOf('/* ---------- Scheibe'),h.indexOf('/* ---------- ENDE ERKENNUNG'))+'\n'+L('js/ki-netz.js')+'\n'+L('js/ki.js')+'\nKI=window.KI;return{ORDER,R,hitAt,lab,Vision,Watcher,KI}')({});
// Suche nach der Scheibe, wenn das Bild zu weit weg ist, wie in der App
{const a=h.indexOf('Watcher.relocate=(d,cal,r)=>');new Function('Watcher','Vision',h.slice(a,h.indexOf('// Arbeitsbild: volle',a)))(Q.Watcher,Q.Vision)}
// Szene aus test/camshake.js. s: Kamera an anderer Stelle (Winkel, Höhe, Abstand), t: Bild zusätzlich verschoben und gedreht
const teil=cs.slice(cs.indexOf('/* --- Szene rendern'),cs.indexOf('/* --- künstliche Kamera')),W=960,H=540,V0=[20,8,1100],welten={};
const welt=(s=V0)=>welten[s]||(()=>{const b=teil.replace('camera(35,10,1000)',`camera(${s})`);if(b===teil)throw Error('Szene in camshake.js nicht gefunden');return welten[s]=new Function('V','W','H',b+';return{scene,scenes,truth,at}')(Q,W,H)})();
const Z0=welt(),at=Z0.at,P=[at(20,1,3),at(7,1,-3),at(3,3,1)],lab=t=>Q.lab(Q.hitAt(t.x,t.y));
let sd=5;const rn=()=>(sd=(sd*48271)%2147483647)/2147483647,NN=Int8Array.from({length:1<<16},()=>Math.round((rn()+rn()+rn()+rn()-2)*3));
const spiel=()=>{const E=[],o={t:1e6,E,st:'',w:null,weit:0};
  o.w=new Q.Watcher(Q.Vision.calibrate(Z0.truth,W,H),{state:s=>o.st=s,dart:t=>E.push(lab(t)),takeout(){E.push('gezogen')},blind(){E.push('?')},prall(){E.push('?')},hand(){E.push('Hand?')}});
  o.zeig=(l,ms,s=V0,t={},schwung=0)=>{const Z=welt(s);for(const e=o.t+ms;o.t<e;){o.t+=90;const k=schwung?Math.round(schwung*Math.sin(o.t/1000*2*Math.PI*1.6)):0,d=new Uint8ClampedArray(Z.scenes[Z.scene(l,{...t,dx:(t.dx||0)+k})]);let j=rn()*65536|0;for(let i=0;i<d.length;i+=4){const v=NN[j=(j+1)&65535];d[i]+=v;d[i+1]+=v;d[i+2]+=v}o.w.feed(d,null,o.t)}return E.splice(0)};
  o.zeig([],3000);return o};
// Neue Stelle: 8 bis 15 cm daneben, wieder auf die Scheibe gerichtet, das Bild sitzt 3 bis 5 cm woanders
const NEU=[[[25,8,1100],{dx:28,dy:6}],[[13,8,1090],{dx:-34,rot:1}],[[27,10,1120],{dx:-30,dy:-12}]];
const mitte=([s,t])=>[[V0.map((v,i)=>v+(s[i]-v)*.5),{dx:(t.dx||0)*.5,dy:(t.dy||0)*.5,rot:(t.rot||0)*.5}],[s,t]];
const stell=(o,l,z,neu)=>{const[m,e]=mitte(z);return[...o.zeig(l,180,...m),...o.zeig(neu||l,90,...e)]};
const legen=(o,k)=>{const v=[];for(let i=1;i<=k;i++)v.push(...o.zeig(P.slice(0,i),2200));return v};
for(const[i,z]of NEU.entries())for(const k of[0,1,2]){const o=spiel(),l=P.slice(0,k),v=legen(o,k),e=[...stell(o,l,z),...o.zeig(l,9000,...z)],f=o.zeig(P.slice(0,k+1),4000,...z),g=o.zeig([],3500,...z);
  // Nachfragen darf die Kamera höchstens einmal, und nur, wenn Pfeile stecken
  p(`Stelle ${i+1}, ${k} Pfeile stecken (${v}): kein Wurf und kein „gezogen“ erfunden: ${e.join()||'nichts'}`,v.length===k&&(!e.length||k>0&&e.join()==='?'));p(`  der nächste Wurf zählt (${f}), Ziehen auch (${g})`,f.length===1&&f[0]!=='?'&&g.join()==='gezogen')}
// Wurf genau während des Umstellens (-90) und kurz danach (Millisekunden): Er zählt oder die Kamera fragt nach, still verschwinden darf er nicht
for(const[i,z]of NEU.entries())for(const ms of[-90,300,1200,2500])for(const k of[0,1]){const o=spiel(),l=P.slice(0,k),m=P.slice(0,k+1),v=legen(o,k),e=stell(o,l,z,ms<0?m:l);if(ms>0)e.push(...o.zeig(l,ms,...z));e.push(...o.zeig(m,9000,...z));const soll=['20','7'][k];
  p(`Stelle ${i+1}, Wurf bei ${ms} ms, ${k} steckt schon: ${e.join()||'nichts'}`,v.length===k&&e.length===1&&(e[0]==='?'||e[0]===soll))}
// Nur schwingen, die Stelle bleibt: Es gilt nie als umgestellt, alles zählt wie immer
for(const sw of[6,12,18]){const o=spiel();let um=0;o.w.note=(k,x)=>{if(k==='umgestellt'||x.umz)um++};const e=[];o.zeig([],2000,V0,{},sw);for(let i=1;i<=3;i++)e.push(...o.zeig(P.slice(0,i),4000,V0,{},sw));e.push(...o.zeig([],4000,V0,{},sw));
  p(`Schwingen um ${sw} Bildpunkte: ${e.join()}`,e.join()==='20,7,T3,gezogen');p('  gilt nicht als umgestellt',!um)}
console.log(ok+'/'+n);process.exit(ok===n?0:1);
