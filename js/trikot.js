/* 180's: eigenes Trikot. Hier stehen Daten, Prüfung fremder Eingaben und das Zeichnen. Die Oberfläche ist js/werkstatt.js.
   Gespeichert wird im Figur-Feld des Profils, damit Konto, Backup und Onlinespiel es ohne Umbau mitnehmen:
   av.tr = getragenes Trikot, av.ts = bis zu drei gespeicherte. Beides sind kurze Texte, siehe text() und lesen(). */
(function(){
const FAMS={
  M:[['uni','Einfarbig'],['laengs','Längsstreifen'],['quer','Querstreifen'],['halb','Halb und halb'],['balken','Schrägbalken'],['aermel','Ärmel abgesetzt'],['karo','Karo'],['verlauf','Verlauf']],
  K:[['rund','Rund'],['v','V-Ausschnitt'],['polo','Polo']],
  F:[['ohne','Ohne'],['schild','Schild'],['kreis','Kreis'],['raute','Raute'],['wimpel','Wimpel']],
  S:[['pfeil','Dartpfeil'],['scheibe','Scheibe'],['schlaegel','Schlägel und Eisen'],['blitz','Blitz'],['krone','Krone'],['krug','Bierkrug'],['stern','Stern'],['anker','Anker']]};
const FARBEN=['#f7f4ec','#0f0f0e','#6f7378','#d3262f','#7d1420','#e8722a','#f2c21a','#c9a14a','#17885a','#0d4a30','#7cc4ea','#1f4fb4','#14224d','#5d34a8','#d9548c'];
/* Farbpaare nach Gegend oder Charakter, nie nach Vereinen */
const PAARE=[['Königsblau','1f4fb4','f7f4ec','14224d','uni','v','schild','schlaegel','f7f4ec','1f4fb4','f7f4ec','1f4fb4'],['Schwarzgelb','f2c21a','0f0f0e','0f0f0e','quer','rund','schild','krug','0f0f0e','f2c21a','0f0f0e','f2c21a'],
  ['Rot-Weiß','d3262f','f7f4ec','f7f4ec','aermel','polo','schild','krone','f7f4ec','d3262f','f7f4ec','d3262f'],['Grün-Weiß','17885a','f7f4ec','0d4a30','laengs','rund','raute','stern','f7f4ec','17885a','f7f4ec','17885a'],
  ['Himmelblau','7cc4ea','f7f4ec','14224d','halb','v','wimpel','anker','14224d','f7f4ec','14224d','7cc4ea'],['Kneipe','0f0f0e','d3262f','efe7d4','balken','polo','kreis','pfeil','efe7d4','d3262f','0f0f0e','efe7d4'],
  ['Altgold','7d1420','c9a14a','c9a14a','verlauf','polo','schild','krone','c9a14a','7d1420','0f0f0e','c9a14a'],['Karohemd','0d4a30','d3262f','efe7d4','karo','polo','kreis','scheibe','efe7d4','0d4a30','0f0f0e','']];
const hat=(l,v)=>FAMS[l].some(x=>x[0]===v),HEX=/^[0-9a-f]{6}$/,hx=v=>{v=String(v??'').replace('#','').toLowerCase();return HEX.test(v)?v:null};
const name=v=>[...String(v??'').normalize('NFC').replace(/[^\p{L}\p{N} .'&-]/gu,'').replace(/\s+/g,' ')].slice(0,12).join('').trimStart();
/* Feste Reihenfolge, der freie Name steht am Ende und kann kein Trennzeichen enthalten. Leere Hose: eigene Hose. Leere Stutzen: lange Hose */
const text=o=>['1',o.c1,o.c2,o.c3,o.m,o.k,o.b?1:0,o.f,o.s,o.w1,o.w2,o.h||'',o.u||'',o.x?1:0,o.z??'',name(o.n).trim()].join('|');
const merk=new Map();
function lesen(s){
  if(typeof s!=='string'||s.length>160)return null;if(merk.has(s))return merk.get(s);
  const a=s.split('|');let o=null;
  if(a.length===16&&a[0]==='1'&&[1,2,3,9,10].every(i=>HEX.test(a[i]))&&hat('M',a[4])&&hat('K',a[5])&&hat('F',a[7])&&hat('S',a[8])&&[11,12].every(i=>!a[i]||HEX.test(a[i]))&&/^(|\d|[1-9]\d|1[0-7]\d|180)$/.test(a[14]))
    o=Object.freeze({c1:a[1],c2:a[2],c3:a[3],m:a[4],k:a[5],b:a[6]==='1',f:a[7],s:a[8],w1:a[9],w2:a[10],h:a[11],u:a[12],x:a[13]==='1',z:a[14]===''?null:+a[14],n:name(a[15]).trim()});
  if(merk.size>200)merk.clear();merk.set(s,o);return o}
/* Für cleanAv: nur gültige Trikots kommen durch, immer neu zusammengesetzt */
const rein=s=>{const o=lesen(s);return o?text(o):null};
function putzen(av,o){const t=rein(av.tr);if(t)o.tr=t;if(Array.isArray(av.ts)){const l=av.ts.slice(0,3).map(x=>rein(x)||'');while(l.length&&!l.at(-1))l.pop();if(l.length)o.ts=l}return o}
const ohne=(av,k=['tr','ts'])=>{if(!av)return av;const o={...av};for(const x of k)delete o[x];return o};
/* Profil vom Server: kennt er die Trikots (noch) nicht oder ist hier etwas ungesendet, bleibt der Stand dieses Geräts */
const zusammen=(alt,neu,offen)=>{if(!alt||!neu||!(alt.ts||alt.tr)||!(offen||!neu.ts))return neu;const o=ohne(neu);if(alt.tr)o.tr=alt.tr;if(alt.ts)o.ts=alt.ts;return o};
const paar=(i,n='',z=null)=>{const p=PAARE[i];return{c1:p[1],c2:p[2],c3:p[3],m:p[4],k:p[5],b:true,f:p[6],s:p[7],w1:p[8],w2:p[9],h:p[10],u:p[11],x:false,z,n:name(n)}};
const ein=l=>l[Math.random()*l.length|0];
function zufall(alt){const f=FARBEN.map(c=>c.slice(1)),c1=ein(f),c2=ein(f.filter(c=>kontrast(c,c1)>2.2)),c3=ein(f.filter(c=>c!==c1&&kontrast(c,c1)>1.8)),w1=ein([c2,c3]);
  return{...alt,c1,c2,c3,m:ein(FAMS.M)[0],k:ein(FAMS.K)[0],b:true,f:ein(FAMS.F.slice(1))[0],s:ein(FAMS.S)[0],w1,w2:ein(f.filter(c=>kontrast(c,w1)>3)),h:ein([c1,c2,'0f0f0e','f7f4ec']),u:ein([c1,c2,c3]),x:Math.random()<.3}}

/* ---------- Farben ---------- */
const lin=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4,rgb=c=>[0,2,4].map(i=>parseInt(c.substr(i,2),16)),hell=c=>{const[r,g,b]=rgb(c).map(lin);return .2126*r+.7152*g+.0722*b};
const kontrast=(a,b)=>{const x=hell(a),y=hell(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function familie(c){const[r,g,b]=rgb(c).map(v=>v/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2,s=d?d/(1-Math.abs(2*l-1)):0;if(l>.86)return'weiss';if(l<.13)return'schwarz';if(s<.18)return'grau';
  const h=(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)*60;return h<18||h>335?'rot':h<34?'orange':h<68?'gelb':h<170?'gruen':h<255?(l>.58?'hellblau':'blau'):'lila'}
const DERBY=[['blau weiss','gelb schwarz'],['rot weiss','gruen weiss'],['rot weiss','blau weiss'],['hellblau weiss','rot weiss'],['gelb schwarz','rot weiss'],['gruen weiss','blau weiss']];
const farbpaar=t=>{const o=lesen(t);return o?[familie(o.c1),familie(o.c2)].sort().join(' '):''};
const derby=(a,b)=>{const x=farbpaar(a),y=farbpaar(b);return!!x&&!!y&&DERBY.some(([p,q])=>x===p&&y===q||x===q&&y===p)};
/* Schrift auf dem Rücken: die Farbe des Trikots, die sich am besten abhebt, sonst Weiß oder Schwarz. Dazu ein Rand in der Gegenfarbe */
function schrift(o){const g=o.m==='halb'||o.m==='verlauf'||o.m==='balken'?[o.c1,o.c2]:[o.c1],w=c=>Math.min(...g.map(x=>kontrast(c,x)));let f=[o.c2,o.c3].sort((a,b)=>w(b)-w(a))[0];if(w(f)<4)f=['ffffff','0f0f0e'].sort((a,b)=>w(b)-w(a))[0];
  return{f,r:w(f)<4||g.length>1?(hell(f)>.3?'0f0f0e':'ffffff'):null}}

/* ---------- Wappen, 100 mal 100 ---------- */
const stern=(n,r1,r2)=>{let d='';for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,r=i%2?r2:r1;d+=(i?'L':'M')+(50+Math.cos(a)*r).toFixed(1)+' '+(50+Math.sin(a)*r).toFixed(1)}return d+'Z'},ring=(...r)=>r.map(q=>`M${50-q} 50a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0Z`).join('');
const FORM={schild:'M10 8Q50 -2 90 8V52Q88 82 50 98Q12 82 10 52Z',kreis:ring(47),raute:'M50 1L95 50L50 99L5 50Z',wimpel:'M8 6H92V62L50 98L8 62Z'};
// [Pfad, Drehung]
const SYM={pfeil:[['M50 96L47 74H53ZM45 46H55L54 74H46ZM48 32H52V46H48ZM50 34L33 23V4L50 15L67 4V23Z',45]],scheibe:[[ring(42,33,24,15)+ring(7),0]],
  schlaegel:[['M46 30H54V94H46ZM28 10H72V31H28Z',45],['M46 30H54V94H46ZM26 12H60L78 21L60 30H26Z',-45]],blitz:[['M60 4L22 56H45L36 96L78 42H54Z',0]],
  krone:[['M16 70L9 26L32 48L50 16L68 48L91 26L84 70ZM16 76H84V87H16Z',0]],krug:[['M22 34H64V90H22ZM66 42H78Q88 42 88 52V68Q88 78 78 78H66V69H76Q79 69 79 66V54Q79 51 76 51H66Z',0],['M18 32Q10 16 26 14Q32 2 46 9Q60 2 64 14Q78 18 68 32Z',0]],
  stern:[[stern(5,48,19),0]],anker:[['M50 4a11 11 0 1 0 .1 0ZM50 10a5 5 0 1 1 -.1 0Z',0],['M46 25H54V88H46ZM32 34H68V42H32ZM8 58L28 58L22 65Q32 80 50 82Q68 80 78 65L72 58L92 58L90 78L84 73Q71 93 50 95Q29 93 16 73L10 78Z',0]]};
const lage={schild:[50,46,.60],kreis:[50,50,.62],raute:[50,50,.50],wimpel:[50,44,.58],ohne:[50,50,1]};
function wappen(x,cx,cy,sx,sy,o){if(o.f==='ohne')return;const q=s=>new Path2D(s);x.save();x.translate(cx-sx/2,cy-sy/2);x.scale(sx/100,sy/100);const p=q(FORM[o.f]);x.fillStyle='#'+o.w1;x.fill(p);x.save();x.clip(p);x.lineWidth=11;x.strokeStyle='#'+o.w2;x.stroke(p);x.restore();
  const[a,b,k]=lage[o.f];x.translate(a,b);x.scale(k,k);x.fillStyle='#'+o.w2;for(const[d,r]of SYM[o.s]){x.save();x.rotate(r*Math.PI/180);x.translate(-50,-50);x.fill(q(d),'evenodd');x.restore()}x.restore()}
const symSvg=(s,f)=>f?`<svg viewBox="0 0 100 100" aria-hidden="true">${FORM[s]?`<path d="${FORM[s]}" fill="currentColor"/>`:'<path d="M20 20L80 80M80 20L20 80" stroke="currentColor" stroke-width="7" fill="none"/>'}</svg>`:`<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor" fill-rule="evenodd">${SYM[s].map(([d,r])=>`<path d="${d}" transform="rotate(${r} 50 50)"/>`).join('')}</svg>`;

/* ---------- Stoff ----------
   Das Bild wickelt sich einmal um den Rumpf: Mitte ist vorn, die Ränder treffen sich hinten. Alles, was an der Naht hinten liegt, wird deshalb zweimal gezeichnet.
   q ist die Breite einer Bildeinheit gegenüber der Höhe, damit Wappen und Zahlen auf dicken wie dünnen Figuren nicht verzerren. */
const W=1536,H=768,SF='"Sofia Sans Extra Condensed","Arial Narrow",sans-serif';
function muster(x,o){const c1='#'+o.c1,c2='#'+o.c2;x.fillStyle=c1;x.fillRect(0,0,W,H);x.fillStyle=c2;const m=o.m;
  if(m==='laengs'){const n=14,b=W/n;for(let i=0;i<n;i++)x.fillRect((i+.25)*b,0,b/2,H)}
  if(m==='quer')for(let y=H*.10;y<H;y+=H*.24)x.fillRect(0,y,W,H*.12);
  if(m==='halb')x.fillRect(W/2,0,W/2,H);
  if(m==='verlauf'){const g=x.createLinearGradient(0,H*.15,0,H*.95);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,W,H)}
  if(m==='karo'){const n=24,b=W/n;for(let r=0;r*b<H;r++)for(let i=r%2;i<n;i+=2)x.fillRect(i*b,r*b,b,b)}
  if(m==='balken')for(const k of[-.5,.5,1.5]){const a=k*W;x.beginPath();x.moveTo(a-W*.27,H*.10);x.lineTo(a-W*.13,H*.10-H*.12);x.lineTo(a+W*.27,H*.86);x.lineTo(a+W*.13,H*.98);x.fill()}}
function malen(c,o,q,tief){const x=c.getContext('2d');muster(x,o);const c3='#'+o.c3;
  /* Kragen vorn */
  const X=u=>W/2+u*q;
  if(o.k==='v'){x.lineJoin='miter';x.beginPath();x.moveTo(X(-165),0);x.lineTo(X(0),H*.33);x.lineTo(X(165),0);x.fillStyle='#e0b08c';x.fill();x.strokeStyle=c3;x.lineWidth=30*Math.sqrt(q);x.stroke()}
  if(o.k==='polo'){x.fillStyle='#'+o.c1;x.strokeStyle=c3;x.lineWidth=6;x.fillRect(X(-26),0,X(26)-X(-26),H*.42);x.strokeRect(X(-26),-9,X(26)-X(-26),H*.42);x.fillStyle=c3;for(const y of[.30,.375]){x.beginPath();x.ellipse(X(0),H*y,11*q,11,0,0,7);x.fill()}
    for(const s of[-1,1]){x.beginPath();x.moveTo(X(0),H*.13);x.lineTo(X(s*120),H*.27);x.lineTo(X(s*235),H*.10);x.lineTo(X(s*220),0);x.lineTo(X(0),0);x.fill()}}
  /* Wappen auf der Herzseite */
  wappen(x,X(152),H*.42,205*q,205,o);
  /* Rücken: bei unruhigen Mustern ein glattes Feld, darauf Name und Nummer */
  if(o.n||o.z!=null){const{f,r}=schrift(o),feld=['laengs','quer','karo'].includes(o.m);
    for(const m of[0,W]){x.save();x.beginPath();x.rect(m?W/2:0,0,W/2,H);x.clip();if(feld){x.fillStyle='#'+o.c1;x.fillRect(m-W*.155,0,W*.31,H)}
      x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';
      const t=(s,y,h,br)=>{x.font=`900 ${h}px ${SF}`;const b=x.measureText(s).width,k=Math.min(1,br/b);x.save();x.translate(m,y);x.scale(q*k,1);if(r){x.lineWidth=h*.10;x.strokeStyle='#'+r;x.strokeText(s,0,0)}x.fillStyle='#'+f;x.fillText(s,0,0);x.restore()};
      const N=o.n.toUpperCase(),z=o.z!=null?String(o.z):'';
      if(tief){if(z)t(z,H*(N?.66:.74),N?230:300,430/q);if(N)t(N,z?H*.83:H*.68,z?122:170,430/q)}
      else{if(N)t(N,H*(z?.365:.52),z?168:200,410/q);if(z)t(z,H*(N?.835:.78),N?440:500,500/q)}x.restore()}}}
const flaechen=new Map();
function flaeche(o,q,tief){q=Math.round(q*20)/20;const k=text(o)+'|'+q+(tief?'t':'');let e=flaechen.get(k);if(e){flaechen.delete(k);flaechen.set(k,e);return e.t}
  const c=document.createElement('canvas');c.width=W;c.height=H;malen(c,o,q,tief);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;t.encoding=THREE.sRGBEncoding;flaechen.set(k,{t,neu:()=>{malen(c,o,q,tief);t.needsUpdate=true}});
  while(flaechen.size>8){const a=flaechen.keys().next().value;flaechen.get(a).t.dispose();flaechen.delete(a)}return t}
if(document.fonts?.load)document.fonts.load('900 60px "Sofia Sans Extra Condensed"','AZ180').then(()=>flaechen.forEach(e=>e.neu())).catch(()=>{});
/* Kleines Bild für die Musterwahl */
function probe(o,w=96,h=72){const a=document.createElement('canvas');a.width=W;a.height=H;muster(a.getContext('2d'),{...o});const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),aus=o.m==='aermel';x.imageSmoothingQuality='high';x.drawImage(a,W*.27,H*.05,W*.46,H*.85,0,0,w,h);if(aus){x.fillStyle='#'+o.c2;x.fillRect(0,0,w*.2,h);x.fillRect(w*.8,0,w*.2,h)}return c.toDataURL()}
/* Für die bisherige Figur (FIGUR='mensch') und das Notbild ohne 3D: nächstes vorhandenes Muster */
const alsShirt=o=>({id:'tr '+text(o),c1:'#'+o.c1,c2:'#'+o.c2,c3:'#'+o.c3,pat:{laengs:'stripes',karo:'check',balken:'sash',verlauf:'grad'}[o.m]||'uni',tr:o});
window.Trikot={LISTE:FAMS,FARBEN,PAARE,paar,zufall,text,lesen,rein,putzen,ohne,zusammen,name,hx,derby,familie,kontrast,symSvg,flaeche,probe,alsShirt,dabei:av=>lesen(av?.tr)};
})();
