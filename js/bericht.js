/* 180's: Spielbericht als Bild. Nach einem X01-Spiel zu zweit (auch gegen Bot und online) steht im Ergebnis ein Knopf zum Teilen.
   Das Bild entsteht auf dem Gerät, sobald das Ergebnis zu sehen ist, nichts wird hochgeladen. Verschickt wird es über das Menü des Geräts, sonst gespeichert.
   Kein Knopf: Cricket, Training, ab drei Spielern, nach einem Aufgeben, und wenn beim letzten Pfeil noch gefragt wird. */
(function(){
const MARKE={"weiss":"M34 0Q22 0 22 -12V-94Q22 -106 34 -106H126L127 -524L38 -491Q33 -490 30 -492Q26 -494 26 -500V-581Q26 -591 36 -594L197 -655Q204 -658 210 -658H235Q247 -658 247 -647V-106H334Q346 -106 346 -94V-12Q346 0 334 0ZM562 6Q377 6 377 -176Q377 -241 398 -285Q419 -329 459 -349Q426 -373 411 -407Q395 -441 395 -490Q395 -573 437 -617Q480 -661 562 -661Q644 -661 686 -617Q728 -573 728 -490Q728 -441 713 -407Q698 -373 665 -349Q705 -329 725 -285Q746 -241 746 -176Q746 6 562 6ZM562 -95Q595 -95 610 -115Q624 -136 624 -183V-204Q624 -256 610 -279Q595 -302 562 -302Q529 -302 514 -279Q499 -256 499 -204V-183Q499 -136 514 -115Q529 -95 562 -95ZM562 -390Q586 -390 597 -408Q608 -426 608 -463V-494Q608 -531 597 -548Q586 -565 562 -565Q537 -565 526 -548Q515 -531 515 -494V-463Q515 -426 526 -408Q538 -390 562 -390ZM977 6Q889 6 843 -45Q798 -96 798 -194V-461Q798 -560 843 -610Q889 -661 977 -661Q1065 -661 1111 -610Q1156 -560 1156 -461V-194Q1156 -96 1111 -45Q1065 6 977 6ZM977 -101Q1007 -101 1021 -124Q1034 -147 1034 -197V-458Q1034 -508 1021 -531Q1007 -554 977 -554Q947 -554 934 -531Q920 -508 920 -458V-197Q920 -147 934 -124Q947 -101 977 -101ZM1503 6Q1423 6 1390 -33Q1356 -71 1363 -148Q1364 -160 1374 -160H1463Q1474 -160 1473 -148Q1471 -114 1478 -99Q1485 -84 1504 -84Q1536 -84 1536 -128Q1536 -151 1528 -165Q1519 -179 1499 -194L1426 -248Q1396 -271 1379 -301Q1363 -330 1363 -372Q1363 -435 1398 -467Q1434 -500 1506 -500Q1582 -500 1617 -464Q1652 -429 1650 -362Q1650 -350 1639 -350H1550Q1545 -350 1542 -353Q1539 -356 1540 -364Q1542 -387 1535 -399Q1528 -411 1511 -411Q1482 -411 1482 -376Q1482 -357 1490 -344Q1497 -332 1515 -317L1585 -266Q1621 -239 1638 -209Q1655 -179 1655 -134Q1655 -64 1618 -29Q1580 6 1503 6Z","rot":"M1211.0 -367.3L1227.0 -421.1C1235.1 -427.4 1241.8 -434.1 1245.0 -447.7L1258.5 -506.2C1259.8 -512.0 1257.3 -518.8 1253.3 -523.8L1265.0 -574.5L1259.1 -575.8L1253.3 -577.2L1241.6 -526.5C1235.8 -523.7 1230.6 -518.8 1229.2 -512.9L1215.7 -454.5C1212.6 -440.8 1215.7 -431.9 1220.2 -422.6L1211.0 -367.3ZM1256.0 -562.2C1278.5 -579.6 1304.1 -610.6 1322.9 -647.3C1308.3 -646.6 1289.4 -644.8 1274.0 -640.1C1262.1 -651.1 1246.0 -661.0 1233.2 -668.0C1234.0 -626.8 1243.4 -587.6 1256.0 -562.2Z"};
const F={nacht:'#22337a',flaeche:'#304798',hell:'#d3dbfa',rot:'#dc343c',gelb:'#ffc44d',mint:'#4fd6a0',himmel:'#7cc0ff',flieder:'#c0a4ff',tinte:'#121b40',weiss:'#fff'};
const FORM=o=>{const l=o.bo?'Best of '+o.bo:o.legs>1?'First to '+o.legs:'1 Leg';return o.sets?'Sätze: First to '+o.sets:l};
function zahlen(G){
  const S=G.ps.map((p,i)=>({...gameStats(G,i),name:p.name})),stand=G.ps.map(p=>G.o.sets?p.sets||0:p.legs),s=G.over,v=1-s,ziel=G.o.sets||G.o.legs;
  // Lange Namen: in den kleinen Kacheln reicht der Vorname, solange er eindeutig ist
  const vor=n=>n.split(' ')[0],kurz=n=>n.length>12&&vor(n).length>2&&G.ps.filter(q=>vor(q.name)===vor(n)).length===1?vor(n):n;
  const wer=l=>l.map(x=>kurz(x.name)),k=[];
  const hv=Math.max(...S.map(x=>x.hiV)),n180=S.reduce((a,x)=>a+x.v180,0);
  // Eine 180 ist immer auch die höchste Aufnahme: dann eine Kachel mit Anzahl statt zweimal derselben Zahl
  if(hv)k.push({f:'gelb',z:hv,t:['Höchste','Aufnahme'],w:hv===180?S.filter(x=>x.v180).map(x=>kurz(x.name)+(x.v180>1?', '+x.v180+' Mal':'')):wer(S.filter(x=>x.hiV===hv))});
  const hc=Math.max(...S.map(x=>x.hiCo));if(hc)k.push({f:'mint',z:hc,t:['Höchstes','Finish'],w:wer(S.filter(x=>x.hiCo===hc))});
  const bl=G.legLog.length?Math.min(...G.legLog.map(l=>l.darts)):0;if(bl)k.push({f:'flieder',z:bl,t:['Pfeile im','besten Leg'],w:wer(G.ps.filter((p,i)=>G.legLog.some(l=>l.p===i&&l.darts===bl)))});
  return{sieger:G.ps[s].name,gegner:G.ps[v].name,stand:[stand[s],stand[v]],knapp:ziel>1&&stand[v]===ziel-1,art:G.o.sets?'Satz':'Leg',form:G.o.start+' · '+FORM(G.o),k,n180}}
function rund(x,a,b,w,h,r,f){x.beginPath();x.roundRect(a,b,w,h,r);x.fillStyle=f;x.fill()}
function text(x,t,a,b,o){let g=o.g;const s=()=>x.font=`${o.d?400:o.w||600} ${g}px ${o.d?'BildAnton':'BildFigtree'}`;s();if(o.max)while(x.measureText(t).width>o.max&&g>14){g-=2;s()}
  x.fillStyle=o.f;x.textAlign=o.a||'left';x.textBaseline='alphabetic';x.fillText(t,a,b);return{b:x.measureText(t).width,g}}
/* Name groß. Lange Namen mit Leerzeichen stehen in zwei Zeilen, y ist die Grundlinie eines einzeiligen Namens */
function name(x,n,a,y,g,max,f){n=n.toUpperCase();x.font=`400 ${g}px BildAnton`;const i=n.indexOf(' '),mitte=y-g*.43;
  if(x.measureText(n).width>max*1.35&&i>0){const l=[n.slice(0,i),n.slice(i+1)],z=Math.min(g*.62,...l.map(t=>{x.font=`400 ${g}px BildAnton`;return g*max/x.measureText(t).width}))|0;l.forEach((t,j)=>text(x,t,a,mitte+(j?z*1.02:-z*.2),{d:1,g:z,f}));return}
  const w=x.measureText(n).width,z=w>max?g*max/w|0:g;text(x,n,a,mitte+z*.43,{d:1,g:z,f})}
/* Ringe wie auf der großen Kachel der Startseite */
function ringe(x,a,b,w,h,r,cx,cy,R){x.save();x.beginPath();x.roundRect(a,b,w,h,r);x.clip();x.strokeStyle='rgba(255,255,255,.15)';x.lineWidth=R*.074;for(let q=R*.05;q<R;q+=R*.156){x.beginPath();x.arc(cx,cy,q,0,7);x.stroke()}x.restore()}
function figur(x,im,a,b,w,h,r,mx,H){if(!im)return;const W=im.width*H/im.height;x.save();x.beginPath();x.rect(a,b-300,w,h+300-r);x.roundRect(a,b,w,h,r);x.clip();x.drawImage(im,mx-W/2,b+h-H,W,H);x.restore()}
function zeichne(c,D,fig,beispiel){
  c.width=1080;c.height=1350;const x=c.getContext('2d'),M=56,B=968;x.fillStyle=F.nacht;x.fillRect(0,0,1080,1350);
  // Kopf: Schriftzug, rechts das Spiel
  const m=new Path2D(MARKE.weiss),d=new Path2D(MARKE.rot);x.save();x.translate(M,126);x.scale(.098,.098);x.fillStyle=F.weiss;x.fill(m);x.fillStyle='#ff5a60';x.fill(d);x.restore();
  text(x,D.form,1080-M,beispiel?88:112,{g:44,f:F.weiss,a:'right'});if(beispiel)text(x,'Beispiel, erfundenes Spiel',1080-M,136,{g:40,f:F.gelb,a:'right'});
  const T=166,H=724;
  if(D.knapp){
    const h1=404,h2=290,y2=T+h1+30;
    rund(x,M,T,B,h1,52,F.rot);ringe(x,M,T,B,h1,52,1080-M-150,T+h1/2,430);figur(x,fig.sieger,M,T,B,h1,52,M+190,390);
    text(x,'Sieg für',M+378,T+92,{g:48,f:F.weiss});name(x,D.sieger,M+374,T+258,138,322,F.weiss);
    text(x,String(D.stand[0]),1080-M-150,T+328,{d:1,g:312,f:F.weiss,a:'center',max:230});
    rund(x,M,y2,B,h2,52,F.himmel);figur(x,fig.gegner,M,y2,B,h2,52,M+190,270);
    name(x,D.gegner,M+374,y2+196,104,322,F.tinte);text(x,String(D.stand[1]),1080-M-150,y2+236,{d:1,g:216,f:F.tinte,a:'center',max:230});
    const t=`Entschieden im letzten ${D.art}`;x.font='600 40px BildFigtree';const w=x.measureText(t).width+72;rund(x,1080-M-w-36,T+h1-23,w,76,38,F.weiss);text(x,t,1080-M-36-w/2,T+h1+29,{g:40,f:F.tinte,a:'center'});
  }else{
    rund(x,M,T,B,H,52,F.rot);ringe(x,M,T,B,H,52,1080-M-245,T+H-250,560);const im=fig.sieger;figur(x,im,M,T,B,H,52,1080-M-250,im?Math.min(640,480*im.height/im.width):0);
    text(x,'Sieg für',M+48,T+66,{g:46,f:F.weiss});name(x,D.sieger,M+44,T+296,200,450,F.weiss);
    text(x,D.stand.join(':'),M+44,T+598,{d:1,g:280,f:F.weiss,max:420});text(x,'gegen '+D.gegner,M+48,T+676,{g:50,f:F.weiss,max:430});
  }
  // Kacheln: nur was es in diesem Spiel wirklich gab. Schrift mindestens 40 px, das sind 12 px auf einem 320 px breiten Chatbild
  const n=D.k.length,L=20,w=(B-L*(n-1))/n,y=T+H+20,h=1294-y;D.k.forEach((k,i)=>{const a=M+i*(w+L);rund(x,a,y,w,h,40,F[k.f]);
    text(x,String(k.z),a+26,y+150,{d:1,g:138,f:F.tinte,max:w-52});k.t.forEach((t,j)=>text(x,t,a+26,y+206+j*46,{g:44,f:F.tinte,max:w-44}));
    let W=k.w.slice(0,2);x.font='400 42px BildFigtree';const gr=l=>Math.min(42,...l.map(t=>42*(w-44)/x.measureText(t).width))|0,nur=W.map(t=>t.replace(/, \d+ Mal$/,''));/* „2 Mal“ fällt weg, wenn die Namen dadurch kleiner würden. Zwei Namen immer gleich groß */if(gr(W)<gr(nur))W=nur;const g=gr(W);W.forEach((t,j)=>text(x,t,a+26,y+(W.length>1?306:316)+j*46,{g,w:400,f:F.tinte}))});
}

/* ---------- Wann es einen Bericht gibt ---------- */
// Der Sieger muss sein Ziel wirklich geworfen haben: Online kann ein Spiel auch durch Aufgeben enden
const passt=G=>{
  // VORLÄUFIG, nur bis Karls Siegfrage (js/siegfrage.js) mit Update 3 live ist: online kein Knopf. Dort geht die Sicherheit des letzten Pfeils
  // im Protokoll verloren, g.frag greift nicht. Wer den Raum verlässt, verliert G.online, aber q.net bleibt an den Spielern. Zum Freischalten genau die nächste Zeile löschen und in test/bericht.js den Block und die Zeile mit ONLINE-SPERRE anpassen
  if(G?.online||G?.ps?.some(q=>q.net))return false;
  if(!G||G.mode!=='x01'||G.over==null||G.ps.length!==2||G.frag||!G.visits?.length||window.SiegFrage?.offen())return false;const w=G.ps[G.over],o=G.o;return o.sets?(w.sets||0)>=o.sets:w.legs>=(o.legs||1)};
// Alles, was im Bild steht. Ändert eine Korrektur etwas daran, wird das Bild neu gerechnet
const stand=G=>JSON.stringify([G.t0,G.over,G.o,G.ps.map(p=>[p.name,p.legs,p.sets,p.pid]),G.visits.map(v=>[v.p,v.sum,v.n,v.co]),G.legLog]);
// Zählt das Spiel, obwohl der letzte Pfeil noch ein Fragezeichen hatte, gibt es kein Bild
const _next=next;next=function(){const g=G,u=!!g&&g.over===null&&g.turn.some(unsure),r=_next.apply(this,arguments);if(u&&G===g&&g.over!==null){g.frag=1;saveG();if(view==='summary')zeige()}return r};

/* ---------- Bild vorbereiten, Schritt für Schritt, damit das Spielende nicht stockt ---------- */
const luft=(ms=0)=>new Promise(r=>setTimeout(r,ms));
const frist=(p,ms)=>Promise.race([p,luft(ms)]);
const aussehen=q=>{if(q.kind==='bot')return{av:BOTS[q.bot].av,eq:{shirt:BOTS[q.bot].sh}};const p=q.kind==='p'&&prof(q.pid);return p||window.OnBild?.look(q)||Gaeste.figur(q)};
// Der Helfer zeichnet den Kopf groß. Gibt es ihn nicht, nimmt der Bericht das kleine Bild, das die App ohnehin schon hat
async function kopf(q){try{const g=aussehen(q);let u=await frist(A3D.gross(g.av,g.eq),15000);
  for(let i=0;!u&&i<12;i++){const k=A3D.snap(g.av,g.eq,'bust');if(!k)return null;if(k.startsWith('data:image/png'))u=k;else await luft(300)}
  if(!u)return null;const im=new Image();im.src=u;await im.decode();const n=im.width,m=im.height,c=document.createElement('canvas');c.width=n;c.height=m;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  const d=x.getImageData(0,0,n,m).data;let l=n,o=m,r=-1,b=-1;for(let j=3;j<d.length;j+=4)if(d[j]>8){const e=(j>>2)%n,f=(j>>2)/n|0;if(e<l)l=e;if(e>r)r=e;if(f<o)o=f;b=f}
  if(r<0)return null;const z=document.createElement('canvas');z.width=r-l+1;z.height=b-o+1;z.getContext('2d').drawImage(c,-l,-o);return z}catch(e){console.warn('Bericht',e);return null}}
/* Eigene Namen für die Schriften: Die App verkleinert Anton per size-adjust, das würde das Bild verändern */
let schr=null;const schrift=()=>schr||(schr=Promise.all([['BildAnton','Anton','400'],['BildFigtree','Figtree-400','400'],['BildFigtree','Figtree-600','600']].map(([n,d,w])=>new FontFace(n,`url(css/fonts/${d}.woff2)`,{weight:w}).load().then(f=>document.fonts.add(f)))).catch(e=>{schr=null;throw e}));
let datei=null,fuer='',aus='';   // fuer: Stand, zu dem das Bild gehört. aus: Stand, für den es nicht geklappt hat
async function vor(g){
  if(!passt(g)){datei=null;fuer='';return null}const k=stand(g);if(fuer===k)return datei;fuer=k;datei=null;const nochGut=()=>fuer===k;
  try{if(!await frist(schrift().then(()=>1),8000))throw new Error('Schrift fehlt');const D=zahlen(g),s=await kopf(g.ps[g.over]);if(!nochGut())return null;await luft(30);const v=D.knapp?await kopf(g.ps[1-g.over]):null;if(!nochGut())return null;await luft(30);
    const c=document.createElement('canvas');zeichne(c,D,{sieger:s,gegner:v},false);await luft();const b=await new Promise(r=>c.toBlob(r,'image/png'));if(!nochGut())return null;if(!b)throw new Error('kein Bild');
    datei=new File([b],'180s-spielbericht.png',{type:'image/png'});return datei}
  catch(e){console.warn('Bericht',e);if(nochGut()){fuer='';aus=k}return null}}

/* ---------- Teilen. Der Aufruf kommt ohne Warten direkt aus dem Tipp, sonst lehnt das iPhone ab ---------- */
const kann=(()=>{try{return!!navigator.canShare?.({files:[new File([''],'a.png',{type:'image/png'})]})}catch{return false}})();
const bereit=()=>!!datei&&passt(G)&&fuer===stand(G);
let laeuft=false;
async function teilen(){
  if(laeuft)return'fehlt';if(!bereit()){nachsehen();return'fehlt'}const f=datei,o={files:[f],text:'Spiel mit: '+location.origin+location.pathname};
  if(kann){laeuft=true;try{await navigator.share(o);return'geteilt'}catch(e){if(e?.name==='AbortError')return'abgebrochen'}finally{laeuft=false}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);melde();return'gespeichert'}

/* ---------- Knopf im Ergebnis, unter dem Spielstand ---------- */
const wort=kann?'Bild teilen':'Bild speichern';
// Rückmeldung im Knopf selbst, damit nichts über „Revanche“ liegt
let gesp=0,gespUhr=0;const melde=()=>{gesp=1;zeige();clearTimeout(gespUhr);gespUhr=setTimeout(()=>{gesp=0;zeige()},1800)};
const knopf=()=>`<button class="be-knopf" data-act="bericht"${bereit()?'':' disabled aria-busy="true"'}>${ICON('share',20)}<span role="status">${!bereit()?'Bild wird gemacht':gesp?'Gespeichert':wort}</span></button>`;
const _vs=vSummary;vSummary=function(){const h=_vs.apply(this,arguments);if(!passt(G)||aus===stand(G))return h;const i=h.indexOf('</section>');return i<0?h:h.slice(0,i)+knopf()+h.slice(i)};
function zeige(){const b=document.querySelector('.be-knopf');if(!b)return;if(!passt(G)||aus===stand(G))return b.remove();const d=document.createElement('div');d.innerHTML=knopf();const n=d.firstChild;b.disabled=n.disabled;n.disabled?b.setAttribute('aria-busy','true'):b.removeAttribute('aria-busy');b.lastElementChild.textContent=n.lastElementChild.textContent}
// Erst wenn der Jubel fertig ist. Bis dahin steht der Knopf schon an seinem Platz, damit nichts springt
let uhr=0;
function plane(){clearTimeout(uhr);if(view!=='summary'||!passt(G)||bereit())return;
  uhr=setTimeout(async()=>{if(view!=='summary'||!passt(G))return;if(document.getElementById('cheer'))return plane();await vor(G);nachsehen()},500)}
// Online legt nach einer Netzunterbrechung das Spiel neu an oder ändert den Stand, während das Ergebnis offen ist: Knopf anpassen und das Bild bei Bedarf neu machen
function nachsehen(){if(view!=='summary'||!G)return;zeige();if(passt(G)&&!bereit()&&aus!==stand(G))plane()}
const _set=store.set;store.set=function(k){const r=_set.apply(this,arguments);if(k==='game'&&view==='summary')nachsehen();return r};
const _go=go;go=function(v){const r=_go.apply(this,arguments);clearTimeout(uhr);if(v==='summary')plane();else if(G&&G.over===null){datei=null;fuer=''}return r};
ACT.bericht=()=>{teilen()};
window.Bericht={vor,teilen,bereit,passt,zahlen,datei:()=>datei};
if(view==='summary')go('summary');
})();
