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
console.log(`${ok} von ${n} richtig`);process.exit(ok===n?0:1);
