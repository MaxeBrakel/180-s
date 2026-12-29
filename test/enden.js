// Vertauschte Enden: Links auf der Scheibe schaut die Kamera fast von hinten auf den Pfeil, und die Erkennung hielt das Flight für die Spitze. Dann sieht die KI auch am anderen Ende nach (js/ki.js).
// Gezeichnete Pfeile durch die echte Erkennung samt KI, ohne Browser: node test/enden.js
const fs=require('fs'),path=require('path'),L=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),h=L('index.html'),cs=L('test/camshake.js');let ok=0,n=0;const p=(t,w)=>{n++;if(w)ok++;console.log((w?'ok     ':'FEHLER ')+t)};
const Q=new Function('window','var KI;'+h.slice(h.indexOf('/* ---------- Scheibe'),h.indexOf('/* ---------- ENDE ERKENNUNG'))+'\n'+L('js/ki-netz.js')+'\n'+L('js/ki.js')+'\nKI=window.KI;return{ORDER,R,hitAt,lab,Vision,Watcher,KI}')({});
// Bretter und Pfeile aus test/camshake.js, aber mit einer Kamera fast mitten vor der Scheibe und schräg steckenden Pfeilen (r: Neigung)
const welt=r=>{const a=cs.slice(cs.indexOf('/* --- Szene rendern'),cs.indexOf('/* --- künstliche Kamera')),b=a.replace('camera(35,10,1000)','camera(-5,3,500)').replace(/let dir=\[\[.*?\]\]\[k%4\]/,'let dir='+JSON.stringify(r));if(b.split('camera(-5,3,500)').length!==2||!b.includes('let dir='+JSON.stringify(r)))throw Error('Szene in camshake.js nicht gefunden');
  return new Function('V','W','H',b+';return{scene,scenes,truth}')(Q,960,540)};
let blicke=0;const lies=Q.KI.lies;Q.KI.lies=function(...a){blicke++;return lies.apply(this,a)};
const wirf=(Z,x,y)=>{const T=[],w=new Q.Watcher(Q.Vision.calibrate(Z.truth,960,540),{state(){},dart:t=>T.push(t),takeout(){}});let t=1e6;const zeig=(l,k)=>{const d=Z.scenes[Z.scene(l)];for(let i=0;i<k;i++)w.feed(new Uint8ClampedArray(d),null,t+=80)};zeig([],12);blicke=0;zeig([[x,y]],14);return T};
for(const[r,P]of[[[.55,.05,1],[[-190,10],[-205,-5]]],[[.65,.1,1],[[-205,-5]]]]){const Z=welt(r);for(const[x,y]of P){const T=wirf(Z,x,y),t=T[0]||{};
  p(`links daneben (${x}/${y}): ${T.map(t=>Q.lab(Q.hitAt(t.x,t.y)))} statt 0`,T.length===1&&!Q.hitAt(t.x,t.y).m);p('  die Spitze stimmt auf 6 mm und das Ende liegt rechts davon',Math.hypot(t.x-x,t.y-y)<6&&t.sg?.[2]>t.sg?.[0]);p('  die gelernte Verschiebung kommt nicht dazu',t.ki?.neu===1&&t.ki.um===1)}}
// Richtig gelesene Pfeile bleiben, wie sie sind, und kosten keinen zweiten Blick
{const Z=welt([.55,.05,1]);for(const[x,y,so]of[[0,136,'20'],[100,-60,'15'],[-134,-20,'11'],[-90,-105,'7']]){const T=wirf(Z,x,y),t=T[0]||{};const f=T.map(t=>Q.lab(Q.hitAt(t.x,t.y))).join();p(`frei (${x}/${y}): ${f}, ein Blick`,T.length===1&&f===Q.lab(Q.hitAt(x,y))&&!t.ki?.um&&blicke===1)}}
// Die Regel allein: nur tauschen, wenn die Spitze am anderen Ende klar zu sehen ist. Ist die Spitze nur geschätzt, bleibt es bei der Schätzung
{const pr=(a,b,q={})=>{const g=Q.KI.lies;let i=0;Q.KI.lies=(c,A,B,x,y)=>i++?{l:'0',p:b,x,y,neu:.1}:{l:'11',p:a,x,y,neu:.1};const V=Q.Vision,cal=V.calibrate(welt([.55,.05,1]).truth,960,540),im=V.map(cal.H,-130,5),e=V.map(cal.H,q.weit||-190,5),t=Q.KI.pruef({x:-130,y:5,img:im,sg:[0,0,e[0]-im[0],e[1]-im[1]],conf:1,...q},cal,[1],[1]);Q.KI.lies=g;return[Math.round(t.x),t.conf,t.ki.um||0].join()};
 p('klar am anderen Ende: getauscht, aber nie still gezählt '+pr(.02,.99),pr(.02,.99)==='-190,0.5,1');p('eher am anderen Ende: getauscht, aber nachgefragt '+pr(.04,.3),pr(.04,.3)==='-190,0.5,1');p('nirgends zu sehen: bleibt und fragt '+pr(.05,.1),pr(.05,.1)==='-130,0.5,0');
 p('das andere Ende liegt neben dem Brett: kein Tausch '+pr(.02,.99,{weit:-240}),pr(.02,.99,{weit:-240})==='-130,0.5,0');
 p('beide Enden unklar: bleibt und fragt '+pr(.15,.3),pr(.15,.3)==='-130,0.5,0');p('Spitze nur geschätzt: kein Tausch '+pr(.02,.99,{guess:true}),pr(.02,.99,{guess:true})==='-130,0.5,0')}
console.log(`${ok} von ${n} richtig`);process.exit(ok===n?0:1);
