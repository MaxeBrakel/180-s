// Versatz der Fotos für die Lernbilder (tools/ki/export.js): auf gleichförmigem Grund nie schieben, einen wirklichen Versatz ausgleichen
// Aufruf: node test/versatz.js [export.js]
const fs=require('fs'),path=require('path'),s=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','tools','ki','export.js'),'utf8');
const lage=new Function('N','O','P','m','a','X','Y','let dx=0,dy=0;{'+s.slice(s.indexOf('const kost='),s.indexOf('  vs.push('))+'\nreturn[dx,dy]');
let q=3,bad=0;const r=()=>(q=(Math.imul(q,1103515245)+12345)&0x7fffffff)/0x7fffffff,a={w:600,h:500},m={width:300,height:240},X=150,Y=120,P=[];
for(let k=0;k<2500;k++)P.push([14+(k*7919)%(m.width-28),14+(k*104729)%(m.height-28)]);const T=[...Array(490000)].map(()=>r());
for(const[n,grund,korn,sx,sy]of[['ganz schwarzer Rand',()=>0,0,0,0],['einfarbige Wand ohne Rauschen',()=>120,0,0,0],['einfarbige Wand mit Rauschen',()=>120,10,0,0],['Scheibe, nicht verschoben',1,10,0,0],['Scheibe, 5/-3 verschoben',1,10,5,-3]]){
  const g=grund===1?(x,y)=>60+120*T[(y>>2)*700+(x>>2)]:grund,bild=(w,h,ox,oy)=>{const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)d[(y*w+x)*4+c]=g(x+ox,y+oy)+(r()-.5)*korn;return d};
  const[dx,dy]=lage(bild(m.width,m.height,X+sx,Y+sy),bild(a.w,a.h,0,0),P,m,a,X,Y),ok=Math.hypot(dx-sx,dy-sy)<.3;if(!ok)bad++;console.log((ok?'ok   ':'FEHLER ')+`${n}: verschoben um ${dx.toFixed(1)}/${dy.toFixed(1)}, richtig ${sx}/${sy}`)}
console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0);
