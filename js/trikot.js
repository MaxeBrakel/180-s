/* 180's: eigenes Trikot. Hier stehen Daten, Prüfung fremder Eingaben und das Zeichnen. Die Oberfläche ist js/werkstatt.js.
   Gespeichert wird im Figur-Feld des Profils, damit Konto, Backup und Onlinespiel es ohne Umbau mitnehmen:
   av.tr = getragenes Trikot, av.ts = bis zu drei gespeicherte. Beides sind kurze Texte, siehe text() und lesen(). */
(function(){
const FAMS={
  M:[['uni','Einfarbig'],['laengs','Längsstreifen'],['quer','Querstreifen'],['halb','Halb und halb'],['balken','Schrägbalken'],['aermel','Ärmel abgesetzt'],['karo','Karo'],['verlauf','Verlauf'],['nadel','Nadelstreifen'],['brust','Brustring'],['winkel','Winkel'],['schraeg','Schrägstreifen'],['zacken','Zacken'],['strahlen','Scheibe']],
  K:[['rund','Rund'],['v','V-Ausschnitt'],['polo','Polo'],['knopf','Knopfleiste'],['steh','Stehkragen']],
  F:[['ohne','Ohne'],['schild','Schild'],['kreis','Kreis'],['raute','Raute'],['wimpel','Wimpel'],['sechseck','Sechseck'],['flight','Flight']],
  S:[['pfeil','Dartpfeil'],['scheibe','Scheibe'],['schlaegel','Schlägel und Eisen'],['blitz','Blitz'],['krone','Krone'],['krug','Bierkrug'],['stern','Stern'],['anker','Anker'],['flamme','Flamme'],['klee','Kleeblatt'],['buchstabe','Buchstabe']],
  /* Seit Fassung 2. Der leere Wert ist immer das bisherige Aussehen */
  AE:[['','Wie Muster'],['zweit','Zweitfarbe'],['akzent','Akzent'],['naht','Streifen'],['ringe','Ringe']],
  E:[['','Schmal'],['breit','Breit'],['doppel','Doppelt']],
  SN:[['','Ohne'],['seite','Seiten'],['passe','Schultern'],['saum','Saum']],
  WP:[['','Herz'],['mitte','Mitte'],['gross','Groß']],
  SF:[['','Schmal'],['kraft','Kräftig'],['rund','Rund']],
  SO:[['','Glatt'],['rand','Mit Rand'],['hohl','Umriss'],['schatten','Schatten']]};
/* Stand der Fassung 1. Alles andere wird als Fassung 2 gespeichert, damit ältere Apps es sauber ablehnen statt falsch zu zeichnen */
const ALT={m:['uni','laengs','quer','halb','balken','aermel','karo','verlauf'],k:['rund','v','polo'],f:['ohne','schild','kreis','raute','wimpel'],s:['pfeil','scheibe','schlaegel','blitz','krone','krug','stern','anker']},
  ZUS=[['ae','AE'],['e','E'],['sn','SN'],['wp','WP'],['nv',null],['sf','SF'],['so','SO'],['nf',null]];
const FARBEN=['#f7f4ec','#0f0f0e','#6f7378','#d3262f','#7d1420','#e8722a','#f2c21a','#c9a14a','#17885a','#0d4a30','#7cc4ea','#1f4fb4','#14224d','#5d34a8','#d9548c'];
/* Farbpaare nach Gegend oder Charakter, nie nach Vereinen */
const PAARE=[['Königsblau','1f4fb4','f7f4ec','14224d','uni','v','schild','schlaegel','f7f4ec','1f4fb4','f7f4ec','1f4fb4'],['Schwarzgelb','f2c21a','0f0f0e','0f0f0e','quer','rund','schild','krug','0f0f0e','f2c21a','0f0f0e','f2c21a'],
  ['Rot-Weiß','d3262f','f7f4ec','f7f4ec','aermel','polo','schild','krone','f7f4ec','d3262f','f7f4ec','d3262f'],['Grün-Weiß','17885a','f7f4ec','0d4a30','laengs','rund','raute','stern','f7f4ec','17885a','f7f4ec','17885a'],
  ['Himmelblau','7cc4ea','f7f4ec','14224d','halb','v','wimpel','anker','14224d','f7f4ec','14224d','7cc4ea'],['Kneipe','0f0f0e','d3262f','efe7d4','balken','polo','kreis','pfeil','efe7d4','d3262f','0f0f0e','efe7d4'],
  ['Altgold','7d1420','c9a14a','c9a14a','verlauf','polo','schild','krone','c9a14a','7d1420','0f0f0e','c9a14a'],['Karohemd','0d4a30','d3262f','efe7d4','karo','polo','kreis','scheibe','efe7d4','0d4a30','0f0f0e','']];
const hat=(l,v)=>FAMS[l].some(x=>x[0]===v),HEX=/^[0-9a-f]{6}$/,hx=v=>{v=String(v??'').replace('#','').toLowerCase();return HEX.test(v)?v:null};
const name=v=>[...String(v??'').normalize('NFC').replace(/[^\p{L}\p{N} .'&-]/gu,'').replace(/\s+/g,' ')].slice(0,12).join('').trimStart();
/* Feste Reihenfolge, der freie Name steht am Ende und kann kein Trennzeichen enthalten. Leere Hose: eigene Hose. Leere Stutzen: lange Hose */
const text=o=>{const n2=Object.keys(ALT).some(k=>!ALT[k].includes(o[k]))||ZUS.some(([k])=>o[k]);
  return[n2?'2':'1',o.c1,o.c2,o.c3,o.m,o.k,o.b?1:0,o.f,o.s,o.w1,o.w2,o.h||'',o.u||'',o.x?1:0,o.z??'',...(n2?ZUS.map(([k])=>k==='nv'?o.nv?1:'':o[k]||''):[]),name(o.n).trim()].join('|')};
const merk=new Map(),LEER={ae:'',e:'',sn:'',wp:'',nv:false,sf:'',so:'',nf:''};
function lesen(s){
  if(typeof s!=='string'||s.length>200)return null;if(merk.has(s))return merk.get(s);
  const a=s.split('|'),neu=a[0]==='2';let o=null;
  if(a.length===(neu?24:16)&&(neu||a[0]==='1')&&[1,2,3,9,10].every(i=>HEX.test(a[i]))&&[['m',4],['k',5],['f',7],['s',8]].every(([k,i])=>neu?hat(k.toUpperCase(),a[i]):ALT[k].includes(a[i]))&&[11,12].every(i=>!a[i]||HEX.test(a[i]))&&/^(|\d|[1-9]\d|1[0-7]\d|180)$/.test(a[14])
    &&(!neu||/^[01]$/.test(a[6])&&/^[01]$/.test(a[13]))&&(!neu||ZUS.every(([k,L],i)=>L?hat(L,a[15+i]):k==='nv'?a[15+i]===''||a[15+i]==='1':!a[15+i]||HEX.test(a[15+i])))){
    o={c1:a[1],c2:a[2],c3:a[3],m:a[4],k:a[5],b:a[6]==='1',f:a[7],s:a[8],w1:a[9],w2:a[10],h:a[11],u:a[12],x:a[13]==='1',z:a[14]===''?null:+a[14],...LEER,n:name(a[neu?23:15]).trim()};
    if(neu)ZUS.forEach(([k],i)=>o[k]=k==='nv'?a[15+i]==='1':a[15+i]);Object.freeze(o)}
  if(merk.size>200)merk.clear();merk.set(s,o);return o}
// Feste Liste statt Katalog: Profile werden schon geprüft, bevor js/cheer.js seine Artikel anmeldet
const JUBELN='fist nod jump spin flex crowd slide fire ice snow crown tanz prost trikot mikro ritt pokal konfetti funken besen puff drei leinen platten kissen hammer kufen bienen limbo'.split(' ').map(x=>'cel_'+x);
/* Für cleanAv: nur gültige Trikots kommen durch, immer neu zusammengesetzt */
const rein=s=>{const o=lesen(s);return o?text(o):null};
function putzen(av,o){const t=rein(av.tr);if(t)o.tr=t;if(Array.isArray(av.ts)){const l=av.ts.slice(0,3).map(x=>rein(x)||'');while(l.length&&!l.at(-1))l.pop();if(l.length)o.ts=l}if(typeof av.ju==='string'&&/^(\w{0,16},){4}\w{0,16}$/.test(av.ju)){const j=av.ju.split(',').map(x=>JUBELN.includes(x)?x:'').join();if(j!==',,,,')o.ju=j}if(av.ab===0)o.ab=0;return o}
const ohne=(av,k=['tr','ts','ju','ab'])=>{if(!av)return av;const o={...av};for(const x of k)delete o[x];return o};
/* Profil vom Server: kennt er die Trikots (noch) nicht oder ist hier etwas ungesendet, bleibt der Stand dieses Geräts */
const zusammen=(alt,neu,offen)=>{if(!alt||!neu)return neu;let o=neu;if((alt.ts||alt.tr)&&(offen||!neu.ts)){o=ohne(neu,['tr','ts']);if(alt.tr)o.tr=alt.tr;if(alt.ts)o.ts=alt.ts}if(offen||alt.ju&&!neu.ju){o={...o};if(alt.ju)o.ju=alt.ju;else delete o.ju}if(offen||alt.ab===0&&!('ab'in neu)){o={...o};if(alt.ab===0)o.ab=0;else delete o.ab}return o};
const paar=(i,n='',z=null)=>{const p=PAARE[i];return{c1:p[1],c2:p[2],c3:p[3],m:p[4],k:p[5],b:true,f:p[6],s:p[7],w1:p[8],w2:p[9],h:p[10],u:p[11],x:false,z,...LEER,n:name(n)}};
const ein=l=>l[Math.random()*l.length|0];
/* Zufallsentwurf: abgestimmte Dreiklänge, dazu Regeln, damit Wappen, Name und Muster immer lesbar bleiben */
const KLANG=['1f4fb4 f7f4ec f2c21a','14224d 7cc4ea f7f4ec','14224d f2c21a f7f4ec','d3262f f7f4ec 14224d','7d1420 c9a14a f7f4ec','0f0f0e f2c21a f7f4ec','0f0f0e d3262f f7f4ec','17885a f7f4ec f2c21a','0d4a30 c9a14a f7f4ec','7cc4ea 14224d f7f4ec','f2c21a 14224d d3262f','f7f4ec d3262f 14224d','f7f4ec 1f4fb4 d3262f','5d34a8 f7f4ec f2c21a','5d34a8 7cc4ea 0f0f0e','e8722a 14224d f7f4ec','d9548c f7f4ec 14224d','14224d d9548c f7f4ec','f7f4ec 17885a 0f0f0e','0d4a30 f7f4ec d3262f'];
function zufall(alt){const[c1,c2,c3]=ein(KLANG).split(' '),t=(p,a,b='')=>Math.random()<p?ein(a):b,m=ein(FAMS.M)[0],ruhig=['uni','aermel','verlauf','brust','winkel','halb'].includes(m),w1=ein([c2,c3]),w2=[c1,c2,c3,'0f0f0e','f7f4ec'].filter(c=>c!==w1).sort((a,b)=>kontrast(b,w1)-kontrast(a,w1)).find((c,i)=>c===c1&&kontrast(c,w1)>3||i>0&&kontrast(c,w1)>4)||(kontrast('0f0f0e',w1)>4?'0f0f0e':'f7f4ec');
  return{...alt,...LEER,c1,c2,c3,m,k:ein(FAMS.K)[0],b:true,f:ein(FAMS.F.slice(1))[0],s:ein(FAMS.S)[0],w1,w2,h:ein([c1,c2,c2,'0f0f0e']),u:ein([c1,c2,c3]),x:Math.random()<.12,
    ae:ruhig&&m!=='aermel'?t(.55,['zweit','akzent','naht','ringe']):'',e:t(.4,['breit','doppel']),sn:ruhig?t(.4,['seite','passe','saum']):'',wp:t(.22,['mitte','gross']),nv:Math.random()<.2&&alt.z!=null,sf:t(.6,['kraft','rund']),so:t(.45,['rand','schatten'])}}

/* ---------- Farben ---------- */
const lin=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4,rgb=c=>[0,2,4].map(i=>parseInt(c.substr(i,2),16)),hell=c=>{const[r,g,b]=rgb(c).map(lin);return .2126*r+.7152*g+.0722*b};
const kontrast=(a,b)=>{const x=hell(a),y=hell(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function familie(c){const[r,g,b]=rgb(c).map(v=>v/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2,s=d?d/(1-Math.abs(2*l-1)):0;if(l>.86)return'weiss';if(l<.13)return'schwarz';if(s<.18)return'grau';
  const h=(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)*60;return h<18||h>335?'rot':h<34?'orange':h<68?'gelb':h<170?'gruen':h<255?(l>.58?'hellblau':'blau'):'lila'}
const DERBY=[['blau weiss','gelb schwarz'],['rot weiss','gruen weiss'],['rot weiss','blau weiss'],['hellblau weiss','rot weiss'],['gelb schwarz','rot weiss'],['gruen weiss','blau weiss']];
const farbpaar=t=>{const o=lesen(t);return o?[familie(o.c1),familie(o.c2)].sort().join(' '):''};
const derby=(a,b)=>{const x=farbpaar(a),y=farbpaar(b);return!!x&&!!y&&DERBY.some(([p,q])=>x===p&&y===q||x===q&&y===p)};
/* Schrift auf dem Rücken: die Farbe des Trikots, die sich am besten abhebt, sonst Weiß oder Schwarz. Dazu ein Rand in der Gegenfarbe */
function schrift(o){const g=['halb','verlauf','balken','brust','winkel'].includes(o.m)?[o.c1,o.c2]:[o.c1],w=c=>Math.min(...g.map(x=>kontrast(c,x)));let f=[o.c2,o.c3].sort((a,b)=>w(b)-w(a))[0];if(w(f)<4)f=['ffffff','0f0f0e'].sort((a,b)=>w(b)-w(a))[0];if(o.nf){f=o.nf;return{f,r:w(f)<3?(hell(f)>.3?'0f0f0e':'ffffff'):null}}
  return{f,r:w(f)<4||g.length>1?(hell(f)>.3?'0f0f0e':'ffffff'):null}}

/* ---------- Wappen, 100 mal 100 ---------- */
const stern=(n,r1,r2)=>{let d='';for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,r=i%2?r2:r1;d+=(i?'L':'M')+(50+Math.cos(a)*r).toFixed(1)+' '+(50+Math.sin(a)*r).toFixed(1)}return d+'Z'},ring=(...r)=>r.map(q=>`M${50-q} 50a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0Z`).join('');
const FORM={schild:'M10 8Q50 -2 90 8V52Q88 82 50 98Q12 82 10 52Z',kreis:ring(47),raute:'M50 1L95 50L50 99L5 50Z',wimpel:'M8 6H92V62L50 98L8 62Z',sechseck:'M50 1L93 25V75L50 99L7 75V25Z',flight:'M50 99L27 84L5 42Q1 10 26 3L50 13L74 3Q99 10 95 42L73 84Z'};
// [Pfad, Drehung]
const SYM={pfeil:[['M50 96L47 74H53ZM45 46H55L54 74H46ZM48 32H52V46H48ZM50 34L33 23V4L50 15L67 4V23Z',45]],scheibe:[[ring(42,33,24,15)+ring(7),0]],
  schlaegel:[['M46 30H54V94H46ZM28 10H72V31H28Z',45],['M46 30H54V94H46ZM26 12H60L78 21L60 30H26Z',-45]],blitz:[['M60 4L22 56H45L36 96L78 42H54Z',0]],
  krone:[['M16 70L9 26L32 48L50 16L68 48L91 26L84 70ZM16 76H84V87H16Z',0]],krug:[['M22 34H64V90H22ZM66 42H78Q88 42 88 52V68Q88 78 78 78H66V69H76Q79 69 79 66V54Q79 51 76 51H66Z',0],['M18 32Q10 16 26 14Q32 2 46 9Q60 2 64 14Q78 18 68 32Z',0]],
  stern:[[stern(5,48,19),0]],anker:[['M50 4a11 11 0 1 0 .1 0ZM50 10a5 5 0 1 1 -.1 0Z',0],['M46 25H54V88H46ZM32 34H68V42H32ZM8 58L28 58L22 65Q32 80 50 82Q68 80 78 65L72 58L92 58L90 78L84 73Q71 93 50 95Q29 93 16 73L10 78Z',0]],
  flamme:[['M52 3Q58 22 74 38Q90 54 84 72Q78 94 50 97Q22 94 16 72Q12 54 28 40Q30 52 38 54Q34 26 52 3ZM51 52Q50 64 41 70Q33 80 50 88Q67 82 62 68Q56 62 51 52Z',0]],klee:[...[0,90,180,270].map(a=>['M50 48Q22 40 27 20Q33 6 50 18Q67 6 73 20Q78 40 50 48Z',a])]};
const brief=n=>([...(n||'')].find(c=>/[\p{L}\p{N}]/u.test(c))||'D').toUpperCase().slice(0,1);
const lage={schild:[50,46,.60],kreis:[50,50,.62],raute:[50,50,.50],wimpel:[50,44,.58],sechseck:[50,50,.60],flight:[50,50,.58],ohne:[50,50,1]};
function wappen(x,cx,cy,sx,sy,o){if(o.f==='ohne')return;const q=s=>new Path2D(s);x.save();x.translate(cx-sx/2,cy-sy/2);x.scale(sx/100,sy/100);const p=q(FORM[o.f]);x.fillStyle='#'+o.w1;x.fill(p);x.save();x.clip(p);x.lineWidth=11;x.strokeStyle='#'+o.w2;x.stroke(p);x.restore();
  const[a,b,k]=lage[o.f];x.translate(a,b);x.scale(k,k);x.fillStyle='#'+o.w2;if(o.s==='buchstabe'){x.font='900 118px "Anton 180","Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';const t=brief(o.n),b=x.measureText(t),k=Math.min(1,86/b.width);x.scale(k,1);x.fillText(t,0,(b.actualBoundingBoxAscent-b.actualBoundingBoxDescent)/2)}else for(const[d,r]of SYM[o.s]){x.save();x.rotate(r*Math.PI/180);x.translate(-50,-50);x.fill(q(d),'evenodd');x.restore()}x.restore()}
const symSvg=(s,f,n)=>s==='buchstabe'?`<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="86" text-anchor="middle" font-size="100" font-family="Anton 180" font-weight="900" fill="currentColor">${brief(n)}</text></svg>`:f?`<svg viewBox="0 0 100 100" aria-hidden="true">${FORM[s]?`<path d="${FORM[s]}" fill="currentColor"/>`:'<path d="M20 20L80 80M80 20L20 80" stroke="currentColor" stroke-width="7" fill="none"/>'}</svg>`:`<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor" fill-rule="evenodd">${SYM[s].map(([d,r])=>`<path d="${d}" transform="rotate(${r} 50 50)"/>`).join('')}</svg>`;

/* ---------- Stoff ----------
   Das Bild wickelt sich einmal um den Rumpf: Mitte ist vorn, die Ränder treffen sich hinten. Alles, was an der Naht hinten liegt, wird deshalb zweimal gezeichnet.
   q ist die Breite einer Bildeinheit gegenüber der Höhe, damit Wappen und Zahlen auf dicken wie dünnen Figuren nicht verzerren. */
const W=1536,H=768,SF='"Sofia Sans Extra Condensed","Arial Narrow",sans-serif',SCHR={'':SF,kraft:'"Anton 180","Arial Narrow",sans-serif',rund:'"Figtree 180",Arial,sans-serif'};
function muster(x,o){const c1='#'+o.c1,c2='#'+o.c2;x.fillStyle=c1;x.fillRect(0,0,W,H);x.fillStyle=c2;const m=o.m;
  if(m==='laengs'){const n=14,b=W/n;for(let i=0;i<n;i++)x.fillRect((i+.25)*b,0,b/2,H)}
  if(m==='quer')for(let y=H*.10;y<H;y+=H*.24)x.fillRect(0,y,W,H*.12);
  if(m==='halb')x.fillRect(W/2,0,W/2,H);
  if(m==='verlauf'){const g=x.createLinearGradient(0,H*.15,0,H*.95);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,W,H)}
  if(m==='karo'){const n=24,b=W/n;for(let r=0;r*b<H;r++)for(let i=r%2;i<n;i+=2)x.fillRect(i*b,r*b,b,b)}
  if(m==='balken')for(const k of[-.5,.5,1.5]){const a=k*W;x.beginPath();x.moveTo(a-W*.27,H*.10);x.lineTo(a-W*.13,H*.10-H*.12);x.lineTo(a+W*.27,H*.86);x.lineTo(a+W*.13,H*.98);x.fill()}
  const c3='#'+o.c3,teil=(f)=>{for(const m of[0,W/2,W]){x.save();x.beginPath();x.rect(m-W/4,0,W/2,H);x.clip();x.translate(m,0);f();x.restore()}};
  if(m==='nadel'){const n=30,b=W/n;for(let i=0;i<n;i++)x.fillRect((i+.44)*b,0,b*.13,H)}
  if(m==='brust'){x.fillRect(0,H*.36,W,H*.26);x.fillStyle=c3;x.fillRect(0,H*.33,W,H*.03);x.fillRect(0,H*.62,W,H*.03)}
  if(m==='winkel')teil(()=>{const v=(y,d)=>{x.beginPath();x.moveTo(-W*.26,y);x.lineTo(0,y+H*.34);x.lineTo(W*.26,y);x.lineTo(W*.26,y+d);x.lineTo(0,y+d+H*.34);x.lineTo(-W*.26,y+d);x.fill()};v(H*.10,H*.17);x.fillStyle=c3;v(H*.31,H*.035)});
  if(m==='schraeg'){const n=9,b=W/n;for(let i=-4;i<n+1;i++){x.beginPath();x.moveTo(i*b,H);x.lineTo(i*b+b*3,0);x.lineTo(i*b+b*3.46,0);x.lineTo(i*b+b*.46,H);x.fill()}}
  if(m==='zacken'){const n=16,b=W/n;for(let r=0;r<4;r++){const y=H*(.10+r*.24);x.beginPath();for(let i=0;i<=n*2;i++)x.lineTo(i*b/2,y+(i%2?H*.10:0));for(let i=n*2;i>=0;i--)x.lineTo(i*b/2,y+H*.105+(i%2?H*.10:0));x.fill()}}
  if(m==='strahlen')teil(()=>{const y=H*.46;for(let i=0;i<20;i+=2){x.beginPath();x.moveTo(0,y);x.arc(0,y,W,(i-.5)*Math.PI/10,(i+.5)*Math.PI/10);x.fill()}x.scale(.74,1);for(const[q,c]of[[.160,c3],[.142,'#'+o.c1],[.092,'#'+o.c2],[.076,'#'+o.c1],[.026,c3]]){x.beginPath();x.arc(0,y,W*q,0,7);x.fillStyle=c;x.fill()}})
  if(o.sn==='seite')for(const u of[.25,.75]){x.fillStyle=c3;x.fillRect(W*(u-.052),0,W*.104,H);x.fillStyle='#'+o.c2;x.fillRect(W*(u-.034),0,W*.068,H)}
  if(o.sn==='passe'){x.fillStyle=c3;teil(()=>{x.beginPath();x.moveTo(-W*.26,0);x.lineTo(-W*.26,H*.36);x.quadraticCurveTo(-W*.10,H*.16,0,H*.15);x.quadraticCurveTo(W*.10,H*.16,W*.26,H*.36);x.lineTo(W*.26,0);x.fill()})}
  if(o.sn==='saum'){x.fillStyle=c3;x.fillRect(0,H*.80,W,H*.20);x.fillStyle='#'+o.c2;x.fillRect(0,H*.77,W,H*.03)}}
const g_=o=>o.m==='halb'||kontrast(o.c1,schrift(o).f)<1.5?(hell(schrift(o).f)>.3?'0f0f0e':'ffffff'):o.c1;
function malen(c,o,q,tief){const x=c.getContext('2d');muster(x,o);const c3='#'+o.c3;
  /* Kragen vorn */
  const X=u=>W/2+u*q;
  if(o.k==='v'){x.lineJoin='miter';x.beginPath();x.moveTo(X(-165),0);x.lineTo(X(0),H*.33);x.lineTo(X(165),0);x.fillStyle='#e0b08c';x.fill();x.strokeStyle=c3;x.lineWidth=30*Math.sqrt(q);x.stroke()}
  if(o.k==='polo'){x.fillStyle='#'+o.c1;x.strokeStyle=c3;x.lineWidth=6;x.fillRect(X(-26),0,X(26)-X(-26),H*.42);x.strokeRect(X(-26),-9,X(26)-X(-26),H*.42);x.fillStyle=c3;for(const y of[.30,.375]){x.beginPath();x.ellipse(X(0),H*y,11*q,11,0,0,7);x.fill()}
    for(const s of[-1,1]){x.beginPath();x.moveTo(X(0),H*.13);x.lineTo(X(s*120),H*.27);x.lineTo(X(s*235),H*.10);x.lineTo(X(s*220),0);x.lineTo(X(0),0);x.fill()}}
  if(o.k==='knopf'){x.fillStyle=c3;x.fillRect(X(-30),0,X(30)-X(-30),H*.44);x.fillStyle='#'+o.c1;for(const y of[.18,.28,.38]){x.beginPath();x.ellipse(X(0),H*y,12*q,12,0,0,7);x.fill()}}
  if(o.k==='steh'){x.fillStyle=c3;x.fillRect(X(-150),0,X(150)-X(-150),H*.115);x.fillStyle='#'+(kontrast(o.c3,'0f0f0e')>5?'0f0f0e':'f7f4ec');x.fillRect(X(-5),0,X(5)-X(-5),H*.36);x.fillStyle='#c4c9d2';x.fillRect(X(-11),H*.33,X(11)-X(-11),H*.075)}
  /* Wappen auf der Herzseite, in der Mitte oder groß auf der Brust */
  if(o.wp==='gross')wappen(x,X(0),H*.56,330*q,330,o);else if(o.wp==='mitte')wappen(x,X(0),H*(o.k==='rund'?.43:.56),225*q,225,o);else wappen(x,X(152),H*.42,205*q,205,o);
  if(o.nv&&o.z!=null&&o.wp!=='gross'){const{f,r}=schrift(o),y=H*.42,feld=['laengs','quer','karo','schraeg','zacken','strahlen'].includes(o.m);x.save();x.translate(X(-150),y+58);x.scale(q,1);x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';x.font=`900 168px ${SCHR[o.sf||'']}`;const b=Math.min(1,170/x.measureText(o.z).width);x.scale(b,1);if(r||feld){x.lineWidth=26;x.strokeStyle='#'+(r||o.c1);x.strokeText(o.z,0,0)}x.fillStyle='#'+f;x.fillText(o.z,0,0);x.restore()}
  /* Rücken: bei unruhigen Mustern ein glattes Feld, darauf Name und Nummer */
  if(o.n||o.z!=null){const{f,r}=schrift(o),feld=['laengs','quer','karo','schraeg','zacken','strahlen'].includes(o.m),gr=o.sf==='kraft'?.90:o.sf==='rund'?.92:1;
    for(const m of[0,W]){x.save();x.beginPath();x.rect(m?W/2:0,0,W/2,H);x.clip();if(feld){x.fillStyle='#'+o.c1;x.fillRect(m-W*.155,0,W*.31,H)}
      x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';
      const t=(s,y,h,br)=>{h*=gr;x.font=`900 ${h}px ${SCHR[o.sf||'']}`;const b=x.measureText(s).width,k=Math.min(1,br/b);x.save();x.translate(m,y);x.scale(q*k,1);
        const anders=[o.c3,o.c2,'0f0f0e','ffffff'].find(c=>kontrast(c,f)>2.4&&kontrast(c,o.c1)>1.5)||(hell(f)>.3?'0f0f0e':'ffffff');
        if(o.so==='schatten'){x.fillStyle=x.strokeStyle='#'+anders;x.lineWidth=h*.03;x.fillText(s,h*.055/k,h*.05);x.strokeText(s,h*.055/k,h*.05)}
        if(o.so==='rand'){x.lineWidth=h*.13;x.strokeStyle='#'+anders;x.strokeText(s,0,0)}else if(r){x.lineWidth=h*.10;x.strokeStyle='#'+r;x.strokeText(s,0,0)}
        if(o.so==='hohl'){x.lineWidth=h*.10;x.strokeStyle='#'+f;x.strokeText(s,0,0);x.fillStyle='#'+(g_(o));x.fillText(s,0,0)}else{x.fillStyle='#'+f;x.fillText(s,0,0)}x.restore()};
      const N=o.n.toUpperCase(),z=o.z!=null?String(o.z):'';
      if(tief){if(z)t(z,H*(N?.66:.74),N?230:300,430/q);if(N)t(N,z?H*.83:H*.68,z?122:170,430/q)}
      else{if(N)t(N,H*(z?.365:.52),z?168:200,410/q);if(z)t(z,H*(N?.835:.78),N?440:500,500/q)}x.restore()}}}
const flaechen=new Map();
function flaeche(o,q,tief){q=Math.round(q*20)/20;const k=text(o)+'|'+q+(tief?'t':'');let e=flaechen.get(k);if(e){flaechen.delete(k);flaechen.set(k,e);return e.t}
  const c=document.createElement('canvas');c.width=W;c.height=H;malen(c,o,q,tief);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;t.encoding=THREE.sRGBEncoding;flaechen.set(k,{t,neu:()=>{malen(c,o,q,tief);t.needsUpdate=true}});
  while(flaechen.size>8){const a=flaechen.keys().next().value;flaechen.get(a).t.dispose();flaechen.delete(a)}return t}
if(document.fonts?.load)Promise.all(['Sofia Sans Extra Condensed','Anton 180','Figtree 180'].map(n=>document.fonts.load(`900 60px "${n}"`,'AZ180'))).then(()=>flaechen.forEach(e=>e.neu())).catch(()=>{});
/* Kleines Bild für die Musterwahl */
const probeAlt=new Map();function probe(o,w=96,h=72){const key=[o.c1,o.c2,o.c3,o.m,o.ae,o.sn,w,h].join();let u=probeAlt.get(key);if(!u){if(probeAlt.size>120)probeAlt.clear();probeAlt.set(key,u=probe_(o,w,h))}return u}
function probe_(o,w,h){const a=document.createElement('canvas');a.width=W;a.height=H;muster(a.getContext('2d'),{...o});const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),aus=o.m==='aermel'||o.ae==='zweit';x.imageSmoothingQuality='high';x.drawImage(a,W*.27,H*.05,W*.46,H*.85,0,0,w,h);if(aus){x.fillStyle='#'+o.c2;x.fillRect(0,0,w*.2,h);x.fillRect(w*.8,0,w*.2,h)}return c.toDataURL()}
/* Für die bisherige Figur (FIGUR='mensch') und das Notbild ohne 3D: nächstes vorhandenes Muster */
const alsShirt=o=>({id:'tr '+text(o),c1:'#'+o.c1,c2:'#'+o.c2,c3:'#'+o.c3,pat:{laengs:'stripes',karo:'check',balken:'sash',verlauf:'grad'}[o.m]||'uni',tr:o});
window.Trikot={LISTE:FAMS,LEER,schrift,hell,FARBEN,PAARE,paar,zufall,text,lesen,rein,putzen,ohne,zusammen,name,hx,derby,familie,kontrast,symSvg,flaeche,probe,alsShirt,dabei:av=>lesen(av?.tr)};
})();
