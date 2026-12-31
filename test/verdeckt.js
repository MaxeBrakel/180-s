// Verdeckte Spitze: Vision.lage lernt aus freien Pfeilen, wo das Pfeilende bei welcher Spitze erscheint. Ohne Browser: node test/verdeckt.js
const fs=require('fs'),path=require('path'),vm=require('vm');const h=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),a=h.indexOf('Vision.lage='),e=h.indexOf('\nVision.HART=');
if(a<0||e<a)throw Error('Vision.lage nicht gefunden');const V={map:(H,x,y)=>[x*3+500,y*-3+500]};vm.runInNewContext(h.slice(a,e),{Vision:V,Math});let ok=0,n=0;const p=(t,w)=>{n++;if(w)ok++;else console.log('FEHLER',t)};
// Kamera seitlich unten, alle Pfeile gleich lang und gleich schräg: Das Ende erscheint dort, wo der Strahl durch das echte Ende die Scheibe trifft
const C=[500,-150,1100],D=[12,55,135],ende=(x,y)=>{const T=[x+D[0],y+D[1],D[2]],k=C[2]/(C[2]-T[2]);return[C[0]+(T[0]-C[0])*k,C[1]+(T[1]-C[1])*k]};
const frei=[[0,100],[-30,110],[40,-90],[-80,20],[100,40],[10,60],[-50,-100],[70,120],[5,-140],[-120,60]].map(([x,y])=>[x,y,...ende(x,y)]);
p('zu wenige Pfeile: keine Rechnung',V.lage(frei.slice(0,5))===null&&V.lage(undefined)===null);
const L=V.lage(frei);for(const[x,y]of[[20,130],[-60,80],[60,-60]]){const q=ende(x,y),s=L.spitze(q);p(`Spitze ${x}/${y} aus dem Ende: ${s.map(z=>z.toFixed(1))}`,Math.hypot(s[0]-x,s[1]-y)<8);p('Länge',Math.abs(L([x,y],q)-Math.hypot(q[0]-x,q[1]-y))<8)}
const cal={H:0},t=(q)=>{const e=ende(20,130);return{ende:e,img:[0,0],sg:[0,0,9,9],conf:.9,nah:null,vis:60,...q}},w=t({x:20,y:130}),kurz=t({x:60,y:140,nah:9});
p('freier Pfeil bleibt unverändert',V.hinten({enden:frei},cal,w)===w&&w.x===20&&w.conf===.9&&!w.guess);
p('kurz, aber kein Pfeil in der Nähe: unverändert',V.hinten({enden:frei},cal,kurz).x===60&&kurz.conf===.9);
p('sicher gelesene Spitze bleibt',V.hinten({enden:frei},cal,t({x:0,y:170,nah:1,vis:30})).x===0);
const g=V.hinten({enden:frei},cal,t({x:0,y:170,nah:1,vis:30,conf:.5}));p('verdeckt: rückt zur Spitze und fragt nach',Math.hypot(g.x-20,g.y-130)<20&&g.guess&&g.conf<=.4&&g.gerechnet);
// Frei zu sehende Scheibe am berechneten Ort: Dort kann keine Spitze verdeckt sein, die erste Lesung bleibt. Liegt dort ein anderer Pfeil, wird gerechnet
{const W=1000,Hh=1000,D=(x,y)=>{const m=new Uint8Array(W*Hh);if(x!=null)for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++)m[(500-y*3+v)*W+500+x*3+u]=2;return{enden:frei,occ:m,x0:0,y0:0,W,Hh}},q=()=>t({x:0,y:170,nah:1,vis:30,conf:.5}),a=V.hinten(D(),cal,q()),b=V.hinten(D(Math.round(g.x),Math.round(g.y)),cal,q());
  p('freie Scheibe am berechneten Ort: bleibt',a.x===0&&a.y===170&&!a.gerechnet&&a.conf===.5);{const c=mm=>V.hinten(D(Math.round(g.x)+mm,Math.round(g.y)),cal,q()).gerechnet;p('ein Pfeil 15 mm daneben zählt noch, 30 mm daneben nicht mehr',c(15)===true&&!c(30))}
  p('dort steckt etwas davor: gerechnet und gefragt',b.gerechnet&&b.conf<=.4&&Math.hypot(b.x-g.x,b.y-g.y)<.01)}
// Der umgekehrte Fall: Die Spitze der D8 ist frei zu sehen, aber ihr Ende ragt links aus dem ausgewerteten Ausschnitt. Die Rechnung hielt die Spitze für verdeckt und machte daraus eine 16. Gezeichnet, gestoßen und gelesen wie am Ende des Legs in test/camshake.js
{const cs=fs.readFileSync(path.join(__dirname,'camshake.js'),'utf8'),q=new Function(h.slice(h.indexOf('/* ---------- Scheibe'),h.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision,Watcher}')();
  const Z=new Function('V','W','H',cs.slice(cs.indexOf('/* --- Szene rendern'),cs.indexOf('/* --- künstliche Kamera'))+';return{scene,scenes,at,truth}')(q,960,540),L=[];let T=1e6;
  const w=new q.Watcher(q.Vision.calibrate(Z.truth,960,540),{state(){},dart:t=>L.push(t),takeout(){}}),zeig=(l,k,v)=>{const d=Z.scenes[Z.scene(l,v)];for(let i=0;i<k;i++)w.feed(new Uint8ClampedArray(d),null,T+=80)};zeig([],12);
  // Was die Kamera im Leg bis dahin aus sechs freien Pfeilen gelernt hatte (Spitze und Ende in mm)
  const vorher=()=>{w.enden=[[1,102,-134,110],[11,102,-151,123],[-44,-130,-179,-181],[1,-136,-158,-176],[40,-130,-87,-197],[-31,-98,-166,-142]];w.lens=w.enden.map(e=>Math.hypot(e[2]-e[0],e[3]-e[1]))};vorher();
  // Im Browser lag der nächste geänderte Punkt 4,4 mm neben der Spitze, hier ohne Videobild 6,1 mm, knapp über der Grenze: auf den gemessenen Wert setzen
  const hv=q.Vision.hinten;q.Vision.hinten=function(D,c,t){if(t?.nah!=null)t.nah=Math.min(t.nah,4.4);return hv.call(this,D,c,t)};
  const P=[[19,3],[16,3],[8,2]].map(([a,b])=>Z.at(a,b)),G={dx:-2,dy:6,rot:-.4};zeig(P.slice(0,1),14);zeig(P.slice(0,1),22,G);vorher();zeig(P.slice(0,2),14,G);zeig(P,14,G);
  const F=L.map(t=>{const f=q.hitAt(t.x,t.y);return(f.m===3?'T':f.m===2?'D':'')+f.n}).join();if(process.env.ZEIG)console.log(L.map(t=>[t.x,t.y,t.conf,t.vis,t.kurz,t.nah,t.ende,t.guess,t.gerechnet]));
  p('Ende abgeschnitten, Spitze frei: '+F+' statt T19,T16,D8',F==='T19,T16,D8');p('nichts gerechnet, das abgeschnittene Ende gilt nicht',L.length===3&&!L[2].gerechnet&&!L[2].ende&&!!L[0].ende)}
// Der ganze Weg am gezeichneten Brett samt KI: erst freie Pfeile (beim allerersten kennt die App die Größe noch nicht, er zählt hier nicht mit), dann einer, dessen Spitze hinter dem Flight des vorigen steckt. Der vordere Pfeil wird zuletzt gezeichnet, die Flights sind so breit wie echte
{const L=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),cs=L('test/camshake.js'),Q=new Function('window','var KI;'+h.slice(h.indexOf('/* ---------- Scheibe'),h.indexOf('/* ---------- ENDE ERKENNUNG'))+'\n'+L('js/ki-netz.js')+'\n'+L('js/ki.js')+'\nKI=window.KI;return{ORDER,R,hitAt,lab,Vision,Watcher,KI}')({});
  let z=cs.slice(cs.indexOf('/* --- Szene rendern'),cs.indexOf('/* --- künstliche Kamera'));for(const[a,b]of[['camera(35,10,1000)','camera(-28,0,900)'],[/let dir=\[\[.*?\]\]\[k%4\]/,'let dir=[.12,.3,1]'],['darts.forEach((d,k)=>drawDart(cam,img,d,k))','for(let k=darts.length;k--;)drawDart(cam,img,darts[k],k)'],['at(112),at(150),9,','at(112),at(150),21,']]){const v=z;z=z.replace(a,b);if(v===z)throw Error('Szene in camshake.js nicht gefunden: '+a)}
  const Z=new Function('V','W','H',z+';return{scene,scenes,truth}')(Q,960,540);let lens,enden;
  const wirf=l=>{const T=[],w=new Q.Watcher(Q.Vision.calibrate(Z.truth,960,540),{state(){},dart:t=>T.push(t),takeout(){}});let t=1e6;w.lens=lens?.slice();w.enden=enden?.slice();const zeig=q=>{const d=Z.scenes[Z.scene(q)];for(let i=0;i<14;i++)w.feed(new Uint8ClampedArray(d),null,t+=80)};zeig([]);l.forEach((_,i)=>zeig(l.slice(0,i+1)));lens=w.lens;enden=w.enden;return T};
  const F=[[0,100],[-30,-110],[60,-90],[-80,20],[100,40],[40,70],[-60,-60],[80,120],[-90,60],[-20,-60],[-100,-40],[-40,130],[10,-130],[-70,100],[0,40],[-10,70],[30,30]],G=F.map(p=>[p,wirf([p])]);
  p('16 freie Pfeile: jeder einmal gemeldet, nichts gerechnet',G.slice(1).every(([q,T])=>T.length===1&&!T[0].gerechnet));p('genug Pfeilenden gelernt: '+enden?.length,enden?.length>5);const l0=lens,e0=enden;
  for(const[a,b]of[[[-16,43],[63,98]]]){lens=l0;enden=e0;const T=wirf([a,b]),t=T[1]||{},f=T.map(t=>Q.lab(Q.hitAt(t.x,t.y))).join();if(process.env.ZEIG)console.log(f,t.x,t.y,t.conf);p(`verdeckt ${b}: ${f}`,T.length===2&&Math.hypot(t.x-b[0],t.y-b[1])<8&&Q.lab(Q.hitAt(t.x,t.y))===Q.lab(Q.hitAt(...b)));p('und immer mit Nachfrage',t.gerechnet&&t.conf<=.5)}
  // Ein Pfeil direkt daneben und die KI nur halb sicher: nachfragen. Klar sicher oder weit weg: still zählen. Die Antwort der KI ist hier vorgegeben, ihre Meinung ist immer dieselbe wie die der Erkennung
  const kl=Q.KI.lies,lies=p=>{Q.KI.lies=(c,A,B,x,y)=>({l:Q.lab(Q.hitAt(x,y)),p,x,y,neu:.1})},zwei=(p,b)=>{lens=l0;enden=e0;lies(p);const T=wirf([[60,-90],b]);if(process.env.ZEIG)console.log(p,b,T.map(t=>[t.conf,t.nah,t.kurz]));return T};
  {const n=[66,-92],w=[-60,60],x=zwei(.8,n),y=zwei(.95,n),z=zwei(.8,w);p('Nachbar und KI halb sicher: fragt',x.length===2&&x[1].nah!=null&&x[1].conf<=.5);p('Nachbar und KI klar sicher: still',y.length===2&&y[1].conf>=.65);p('kein Nachbar: still',z.length===2&&z[1].nah==null&&z[1].conf>=.65)}Q.KI.lies=kl}
console.log(`${ok} von ${n} richtig`);process.exit(ok===n?0:1);
