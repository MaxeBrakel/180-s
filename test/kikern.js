// Rechenkern der Pfeil-KI (js/ki.js, Quelle tools/ki/faltung.ts): rechnet er dasselbe wie JavaScript, und geht es ohne ihn genauso weiter?
// Ältere Handys kennen ihn nicht, oder die Schutzregel der Seite verbietet ihn. Dann muss die KI still in JavaScript rechnen. Aufruf: node test/kikern.js
const fs=require('fs'),path=require('path'),J=f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8'),netz=J('ki-netz.js'),ki=J('ki.js');
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++};
let gebaut=0;const zaehl=W=>({Module:W.Module,Instance:class{constructor(m){const i=new W.Instance(m);gebaut++;return{exports:{memory:i.exports.memory,conv(...a){rief++;return i.exports.conv(...a)}}}}}});let rief=0;
// Je Fall eine eigene KI. WebAssembly wird hineingereicht, wie der jeweilige Browser es hätte
const bau=WA=>{const window={},meld=[],console={log:(...a)=>meld.push(a),warn:(...a)=>meld.push(a),error:(...a)=>meld.push(a)};new Function('window','WebAssembly','console',netz+'\n'+ki)(window,WA,console);window.KI.meld=meld;return window.KI};
const N=96,bild=s=>{let r=s*7919+1;const f=()=>(r=(r*48271)%2147483647)/2147483647,x=new Float32Array(N*N*9),a=f()*96,b=f()*96;for(let i=0;i<N*N;i++){const d=Math.hypot(i%N-a,(i/N|0)-b);for(let k=0;k<9;k++)x[i*9+k]=s%5===0&&k>5?0:(f()-.4)*(d<12?1:.3)}return x};
const kern=bau(zaehl(WebAssembly)),js=bau(undefined),R=[];let ab=0,platz=0;for(let s=1;s<=12;s++){const x=bild(s),p=kern.netz(x.slice()),q=js.netz(x.slice());R.push(q);let m=0,n=0;for(let i=0;i<p.length;i++){ab=Math.max(ab,Math.abs(p[i]-q[i]));if(p[i]>p[m])m=i;if(q[i]>q[n])n=i}if(m!==n)platz++}
ok(gebaut===1&&rief===192,`der Kern rechnet mit (${rief} Aufrufe, einmal gebaut)`);ok(ab<1e-4&&!platz,`12 Bilder: größte Abweichung ${ab.toExponential(1)}, gleiche Stelle vorn`);
// Safari 16.4 bis 17.1 überschreibt bei v128.any_true (fd 53) den Eingangswert: Der Kern rechnete dort falsch, ohne Fehlermeldung. Der Befehl darf nicht vorkommen
{const u=Buffer.from(ki.match(/const WA='([^']+)'/)[1],'base64');let z=0;for(let i=0;i<u.length-1;i++)if(u[i]===0xfd&&u[i+1]===0x53)z++;ok(u.length>300&&!z,`v128.any_true kommt im Kern ${z}-mal vor`)}
// Zu kurze Eingabe: abbrechen statt mit den Resten der vorigen Rechnung weiterzumachen
for(const[t,K]of[['mit Kern',kern],['in JavaScript',js]]){let e='';try{K.netz(bild(1).slice(0,5000))}catch(z){e=z.message}ok(/zu kurz/.test(e),`zu kurze Eingabe ${t}: ${e||'wurde gerechnet'}`)}
// Knappes Ja der KI: dicht am Draht oder bei verdeckter Spitze fragt die App nach, sonst zählt sie
{const K=bau(undefined),pr=(p,rand,neu)=>{K.lies=()=>({l:'20',p,x:0,y:130,neu});const g=globalThis;g.lab=()=>'20';g.hitAt=()=>({n:20,m:1});g.edgeDist=()=>rand;return K.pruef({x:0,y:130,conf:.9},{},[1],[1]).conf};
 ok(pr(.6,2,.1)===.5&&pr(.6,20,.01)===.5&&pr(.6,20,.1)===.9&&pr(.95,2,.1)===.9&&pr(.95,20,.01)===.9,'knappes Ja am Draht oder bei verdeckter Spitze: Nachfrage, sonst nicht')}
// Fälle, in denen der Kern ausfällt
const F={'WebAssembly fehlt':undefined,'Schutzregel verbietet ihn':{Module:class{constructor(){throw new WebAssembly.CompileError('blocked by CSP')}},Instance:WebAssembly.Instance},
  'Handy ohne vier Kanäle auf einmal':{Module:class{constructor(){throw new WebAssembly.CompileError('invalid opcode 0xfd')}},Instance:WebAssembly.Instance},'kein Speicher frei':{Module:WebAssembly.Module,Instance:class{constructor(){throw new RangeError('could not allocate memory')}}}};
for(const[t,W]of Object.entries(F)){let g=true,e='',K;try{K=bau(W);for(let s=1;s<=3;s++){const p=K.netz(bild(s));for(let i=0;i<p.length;i++)if(p[i]!==R[s-1][i])g=false}}catch(z){e=String(z);g=false}ok(g&&!K.meld.length&&!K.err,`${t}: rechnet still in JavaScript, gleiches Ergebnis ${e}`)}
// Ein Abend: viele Pfeile hintereinander, der Speicher des Kerns darf nicht wachsen
{let mem;const K=bau({Module:WebAssembly.Module,Instance:class{constructor(m){const i=new WebAssembly.Instance(m);mem=i.exports.memory;return i}}});const x=bild(3);K.netz(x.slice());const v=mem.buffer.byteLength,a=K.netz(x.slice());for(let i=0;i<150;i++)K.netz(bild(i%7+1));const b=K.netz(x.slice());ok(mem.buffer.byteLength===v&&a.every((z,i)=>z===b[i]),`150 Rechnungen weiter: Speicher unverändert ${v/1048576} MB, gleiches Ergebnis`)}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
