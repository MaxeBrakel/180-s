// Prüfstand Texte: geht alle Ansichten und Fenster in fünf Bildschirmgrößen durch und misst, was der Spieler liest und antippt.
// Meldet: Schrift unter 13 px, abgeschnittenen Text, Auslassungspunkte, Text neben dem Knopf oder der Karte, übereinander liegenden Text,
// seitliches Scrollen, zu schwachen Kontrast (4,5:1, große Schrift 3:1) und Tippflächen unter 40 px.
// Aufruf: python3 -m http.server 8107 &  dann  node test/texte.js [http://localhost:8107/] [Ordner für Bilder oder -] [Größe,Größe] [Teil,Teil]
// Teile: menue, spiel, konto, kamera, online. Ohne Angabe läuft alles. Endet mit Fehlercode, wenn etwas übrig ist.
// Nichts geht an den echten Server: supabase.co ist gesperrt, der Online-Raum läuft über test/online-nachbildung.js.
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL_=process.argv[2]||'http://localhost:8107/',SHOTS=process.argv[3]&&process.argv[3]!=='-'?process.argv[3]:null;
const ALLE=[[320,568],[390,844],[844,390],[768,1024],[1180,820]],NUR=process.argv[4]&&process.argv[4]!=='-'?process.argv[4].split(','):null;
const SIZES=ALLE.filter(([w,h])=>!NUR||NUR.includes(w+'x'+h)),TEILE=(process.argv[5]||'menue,spiel,konto,kamera,online').split(',');
const LANG='Maximilian Lange',GAST=['Wolfgang Schmidt','Christopher Wamm','Bernadette Moor','Ommo Winnewumme','Jo','Annegret Hammer','Willy'];   // bis 16 Zeichen, mit breiten Buchstaben

/* Begründete Ausnahmen. min: kleinste erlaubte Schrift. tipp: kleinste erlaubte Kante */
const AUSNAHMEN=[
  {sel:'.dgrid small,.dgrid span',min:12,warum:'Zahlen in den kleinen Kacheln der Doppelquote'},
  {sel:'svg.chart text',min:9,warum:'Achsenzahlen im Diagramm, die Werte stehen groß darüber'},
  {sel:'svg.scat text',min:9,warum:'Feldnummern im Streubild'},
  {sel:'#camFine svg *',nurBild:1,warum:'kleine Zeichnung der Scheibe, erklärt der Text daneben'},
  {sel:'#legBild .neu i',nurBild:1,warum:'alte Zahl, rollt gerade aus dem Zählwerk'},
  {sel:'.pv,.pv *,svg.avatar *,.hub-av *,.kit-fig *,.kit-an *,#board *,.tr-sb *,#buB *,#loupe *,.st-b *,.ew-b *',nurBild:1,warum:'Zeichnung, kein Text zum Lesen'},
  {sel:'#pad .quick button',tippB:26,warum:'Neun Schnelltasten nebeneinander, dafür 44 px hoch'},
  {sel:'.camdiag',min:11,warum:'Technische Angaben nur für die Fehlersuche'}];

/* Läuft im Browser */
const PRUEFE=(AUS)=>{
  const W=innerWidth,H=innerHeight,r=[],cv=PRUEFE_.cv||(PRUEFE_.cv=document.createElement('canvas').getContext('2d')),tk=PRUEFE_.tk;
  const m=document.getElementById('modal'),st=document.getElementById('pcStage');
  // Was über allem liegt, wird für sich geprüft
  const wurzeln=st?[st]:!m.hidden?[m]:[document.body];
  const name=e=>{const p=e.closest('[id]')?.id,k=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')+(e.dataset?.act?'['+e.dataset.act+']':'');return(p&&!e.id?'#'+p+' ':'')+k};
  const aus=(e,k)=>AUS.find(a=>a[k]!=null&&e.matches(a.sel));
  const melde=(art,e,t,wie)=>r.push({art,e:name(e),t:String(t||'').replace(/\s+/g,' ').trim().slice(0,48),wie});
  const farbe=s=>{const c=(s.match(/[\d.]+/g)||[]).map(Number);if(/^color\(srgb/.test(s))return[c[0]*255,c[1]*255,c[2]*255,c[3]??1];return[c[0]||0,c[1]||0,c[2]||0,c.length>3?c[3]:1]};
  const ueber=(o,u)=>[0,1,2].map(i=>o[i]*o[3]+u[i]*(1-o[3])).concat(1);
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
  const kon=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  // Mögliche Hintergründe hinter einem Element: von innen nach außen, bis etwas deckt
  const grund=e=>{const L=[];let bild=false;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x),bi=s.backgroundImage,c=farbe(s.backgroundColor);
      if(/url\(/.test(bi)){bild=true;break}
      if(bi!=='none'){const f=(bi.match(/(rgba?\([^)]*\)|color\(srgb[^)]*\))/g)||[]).map(farbe),d=f.filter(q=>q[3]>=.99);L.push(f);if(f.length&&d.length===f.length)return zus(L,null)}
      if(c[3]>=.99)return zus(L,c);if(c[3]>0)L.push([c])}
    return bild?null:zus(L,farbe(getComputedStyle(document.documentElement).backgroundColor))};
  const zus=(L,u)=>{let S=u?[u]:null;for(let i=L.length-1;i>=0;i--){const f=L[i];if(!f.length)continue;if(!S){S=f;continue}const n=[];for(const s of S)for(const q of f)n.push(ueber(q,s));if(f.some(q=>q[3]<.99))n.push(...S);S=n.slice(0,24)}return S};
  const schicht=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const p=getComputedStyle(x).position;if(p==='fixed'||p==='sticky')return x}return null};
  const T=[];
  for(const w of wurzeln){const it=document.createTreeWalker(w,NodeFilter.SHOW_TEXT);let n;
    while(n=it.nextNode()){const roh=n.nodeValue;if(!roh.trim())continue;const e=n.parentElement;if(!e||/^(SCRIPT|STYLE|TITLE|OPTION|NOSCRIPT)$/i.test(e.tagName)||e.closest('[hidden]'))continue;
      if(!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;if(e.closest('#fx,.flash,.rz'))continue;
      if(aus(e,'nurBild'))continue;
      const R=document.createRange();R.selectNodeContents(n);const rs=[...R.getClientRects()].filter(b=>b.width>1&&b.height>1);if(!rs.length)continue;
      const cs=getComputedStyle(e),svg=e.closest('svg'),k=svg?(e.getScreenCTM?.()?.a||1):1;let px=parseFloat(cs.fontSize)*k;if(!px)continue;
      let t=roh.replace(/\s+/g,' ').trim();if(cs.textTransform==='uppercase')t=t.toUpperCase();
      const a=aus(e,'min'),min=a?a.min:13;if(px<min-.05)melde('zu klein',e,t,px.toFixed(1)+' px');
      if(svg)continue;
      // Wirkliche Höhe der Buchstaben statt der Zeilenhöhe
      const f=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,key=f+'|'+t;let q=tk.get(key);if(!q){cv.font=f;const z=cv.measureText(t);q=[z.fontBoundingBoxAscent,z.fontBoundingBoxDescent,z.actualBoundingBoxAscent,z.actualBoundingBoxDescent];tk.set(key,q)}
      const tinte=rs.map(b=>{const s=b.height/(q[0]+q[1])||1,g=b.top+q[0]*s;return{l:b.left,r:b.right,t:g-q[2]*s,b:g+q[3]*s}});
      // Für die Überlappung zählt nur, was nicht in einem Rollbereich weggescrollt ist
      const sicht=tinte.map(b=>({...b}));for(let x=e.parentElement;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(!/auto|scroll|hidden|clip/.test(s.overflowY+s.overflowX))continue;const b=x.getBoundingClientRect();for(const q of sicht){q.l=Math.max(q.l,b.left);q.r=Math.min(q.r,b.right);q.t=Math.max(q.t,b.top);q.b=Math.min(q.b,b.bottom)}}
      T.push({e,t,tinte:sicht.filter(q=>q.r>q.l&&q.b>q.t),s:schicht(e)});
      // Abgeschnitten: der Text ragt aus einem Kasten, der nicht scrollt
      const I={l:Math.min(...tinte.map(b=>b.l)),r:Math.max(...tinte.map(b=>b.r)),t:Math.min(...tinte.map(b=>b.t)),b:Math.max(...tinte.map(b=>b.b))};let weg=false;
      for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='inline')continue;const b=x.getBoundingClientRect();
        const hx=/hidden|clip/.test(s.overflowX),hy=/hidden|clip/.test(s.overflowY);
        if(hx&&(I.l<b.left-1.5||I.r>b.right+1.5)){melde('abgeschnitten',e,t,`${Math.round(Math.max(b.left-I.l,I.r-b.right))} px zu breit für ${name(x)}`);weg=true;break}
        if(hy&&(I.t<b.top-1.5||I.b>b.bottom+1.5)){melde('abgeschnitten',e,t,`${Math.round(Math.max(b.top-I.t,I.b-b.bottom))} px zu hoch für ${name(x)}`);weg=true;break}
        if(/auto|scroll/.test(s.overflowX+s.overflowY)||s.position==='fixed')break}
      if(!weg)for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(s.textOverflow==='ellipsis'&&s.overflowX!=='visible'&&(x.scrollWidth>x.clientWidth||x===e&&!s.transform.includes('matrix')&&!x.closest('#legBild')&&Math.max(...rs.map(b=>b.right))-Math.min(...rs.map(b=>b.left))>x.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+.6)){melde('Auslassungspunkte',x,t,`${x.scrollWidth} statt ${x.clientWidth} px`);weg=true;break}if(s.webkitLineClamp!=='none'&&x.scrollHeight>x.clientHeight+2){melde('Auslassungspunkte',x,t,'zu viele Zeilen');weg=true;break}if(s.display!=='inline')break}
      // Ragt aus Knopf oder Karte
      if(!weg){const x=e.closest('button,.btn,.chip,.card,.li,.ps,.item,.tile,.hub-row,.hub-lead,.pc,label,[role=dialog],td,th,.toast');if(x&&x.checkVisibility()){let sc=false;for(let y=e;y!==x&&y;y=y.parentElement)if(/auto|scroll/.test(getComputedStyle(y).overflowX))sc=true;const b=x.getBoundingClientRect();
        if(!sc&&b.width>1&&(I.l<b.left-1||I.r>b.right+1||I.t<b.top-1||I.b>b.bottom+1&&!/auto|scroll/.test(getComputedStyle(x).overflowY)))melde('ragt heraus',e,t,'aus '+name(x))}
        if(!schicht(e)&&I.r>W+1&&wurzeln[0]===document.body){let sc=false;for(let y=e;y&&y!==document.body;y=y.parentElement)if(/auto|scroll/.test(getComputedStyle(y).overflowX))sc=true;if(!sc)melde('ragt heraus',e,t,'aus dem Schirm')}}
      // Kontrast. Gesperrte Knöpfe sind absichtlich blasser
      if(!e.closest(':disabled')){const g=grund(e);if(g){let o=1;for(let x=e;x&&x!==document.body;x=x.parentElement)o*=+getComputedStyle(x).opacity;const c=farbe(cs.color),fett=+cs.fontWeight>=700,soll=px>=24||px>=18.66&&fett?3:4.5;
          const v=Math.min(...g.map(b=>kon(ueber([c[0],c[1],c[2],c[3]*o],b),b)));if(v<soll-.05)melde('Kontrast',e,t,v.toFixed(1)+':1')}}
    }}
  // Text über Text in derselben Ebene
  const F=T.flatMap((x,i)=>x.tinte.map(b=>({...b,i})));F.sort((a,b)=>a.t-b.t);
  for(let i=0;i<F.length;i++)for(let k=i+1;k<F.length&&F[k].t<F[i].b-2;k++){const a=F[i],b=F[k];if(a.i===b.i)continue;const A=T[a.i],B=T[b.i];if(A.s!==B.s||A.e.contains(B.e)&&A.e===B.e.parentElement&&getComputedStyle(B.e).position==='static'&&false)continue;
    const x=Math.min(a.r,b.r)-Math.max(a.l,b.l),y=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(x>2.5&&y>2.5)melde('überlappt',A.e,A.t,`mit „${B.t.slice(0,30)}“ (${Math.round(x)}x${Math.round(y)} px)`)}
  // Seitliches Scrollen
  if(document.documentElement.scrollWidth>W)r.push({art:'seitlich',e:'Seite',t:'',wie:document.documentElement.scrollWidth+' statt '+W+' px'});
  if(!m.hidden){const d=m.firstElementChild;if(d&&d.scrollWidth>d.clientWidth+1)r.push({art:'seitlich',e:'Fenster',t:d.querySelector('h2')?.textContent||'',wie:d.scrollWidth+' statt '+d.clientWidth+' px'})}
  // Tippflächen
  for(const w of wurzeln)for(const e of w.querySelectorAll('button,a[href],input,select,textarea,[role=button]')){if(e.type==='hidden'||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
    const z=/checkbox|radio|color/.test(e.type)?e.closest('label')||e:e,b=z.getBoundingClientRect();if(!b.width)continue;const a=AUS.find(a=>a.tippB&&e.matches(a.sel)),mb=a?a.tippB:39.5,
      // Ausnahme nur für die Zeilen, die das Blatt mit den Werten öffnen (js/blatt.js): Die Anzeige im Spiel geht vor, höher werden sie nicht. Ein Tipp auf den Nachbarn ändert nichts am Spiel, und im Blatt blättern große Pfeile zu jedem.
      // Untergrenze 28 px. Nur mit sechs bis acht Spielern auf dem kleinsten Handy oder am Handy quer sind es 20 px, dort liegen die Zeilen lückenlos aneinander. Noch niedriger ist ein Fehler
      zeile=e.matches('#play #scores .ps[data-act=spBlatt],#play #extra .crk .who[data-act=spBlatt]'),eng=document.querySelectorAll('#play #scores .ps').length>5&&(innerWidth<=360||innerWidth>innerHeight&&innerHeight<=500),mh=zeile?eng?19.5:27.5:39.5;
    if(b.height<mh||b.width<mb)melde('Tippfläche',e,e.textContent||e.getAttribute('aria-label')||e.id,`${Math.round(b.width)}x${Math.round(b.height)}`);
    if(/INPUT/.test(e.tagName)&&e.placeholder&&!e.value){const s=getComputedStyle(e);cv.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;let tw=cv.measureText(e.placeholder).width;tw+=e.placeholder.length*(parseFloat(s.letterSpacing)||0);const pl=e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight);if(tw>pl+1)melde('abgeschnitten',e,e.placeholder,`Platzhalter ${Math.round(tw)} statt ${Math.round(pl)} px`)}}
  return r};
const RAHMEN=`window.PRUEFE_={tk:new Map()};window.__pruefe=${PRUEFE.toString()}`;

// Gemalte Scheibe als Kamera
const CAM=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');
  const draw=()=>{const p=innerHeight>innerWidth,w=p?1080:1440,h=p?1440:1080;if(c.width!==w){c.width=w;c.height=h}
    x.fillStyle='#96897a';x.fillRect(0,0,w,h);x.save();x.translate(w/2,h/2);const s=Math.min(w,h)*.47/225;x.scale(s,s);x.fillStyle='#161412';x.beginPath();x.arc(0,0,225,0,7);x.fill();x.strokeStyle='#bebeb9';
    for(let i=0;i<20;i++){const a=(i*18-99)*Math.PI/180;for(const[r,ring]of[[170,1],[162,0],[107,1],[99,0]]){x.fillStyle=ring?(i%2?'#1e8246':'#c82823'):(i%2?'#ebdcb4':'#191714');x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a,a+Math.PI/10);x.fill();x.stroke()}}
    for(const[r,f]of[[15.9,'#1e8246'],[6.35,'#c82823']]){x.fillStyle=f;x.beginPath();x.arc(0,0,r,0,7);x.fill()}x.restore()};
  draw();setInterval(draw,200);Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>c.captureStream(10),enumerateDevices:async()=>[],addEventListener(){}}})};

(async()=>{
  const br=await pw.chromium.launch(),FUND=new Map(),fehler=[];let szenen=0;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const auf=async(w,h,o={})=>{const ctx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:SHOTS?2:1,hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
    await ctx.route(/supabase\.co|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());if(o.netz)await o.netz.anschliessen(ctx);
    const pg=await ctx.newPage();pg.setDefaultTimeout(30000);pg.on('pageerror',e=>fehler.push(`${w}x${h} ${e.message}`));pg.on('dialog',d=>d.accept());
    await pg.addInitScript(RAHMEN);if(o.cam)await pg.addInitScript(CAM);
    await pg.addInitScript(o=>{if(!localStorage.getItem('180.tips'))localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
      if(o.tor)localStorage.setItem('180.torTest','1');
      if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:false,cheer:false,intro:false}))},{tor:!!o.tor});
    await pg.goto(URL_+(o.q||''),{waitUntil:'load'});await pg.addStyleTag({content:'.flash{display:none!important}'});
    const K=w+'x'+h,E=(f,a)=>pg.evaluate(f,a);
    const schau=async(n,ms=60)=>{await sleep(ms);szenen++;await E(()=>document.fonts.ready.then(()=>1));const l=await E(a=>window.__pruefe(a),AUSNAHMEN);
      if(SHOTS)await pg.screenshot({path:`${SHOTS}/${K}_${n.replace(/[^\wäöüÄÖÜß]+/g,'-')}.png`});
      for(const x of l){const k=[x.art,x.e,x.t.replace(/\d+/g,'0')].join('|'),f=FUND.get(k)||{...x,wo:new Map()};if(!f.wo.has(K))f.wo.set(K,{n:new Set(),wie:x.wie});f.wo.get(K).n.add(n);FUND.set(k,f)}};
    const los=async name=>{await pg.waitForSelector('#eName');await pg.fill('#eName',name||LANG);await pg.click('[data-act=esave]');await pg.waitForFunction(()=>typeof me==='function'&&me());await E(()=>{closeModal();window.D=s=>{s=String(s);if(s==='0')return{n:0,m:0};if(s==='Bull')return{n:25,m:2};if(s==='25')return{n:25,m:1};const m=s[0]==='T'?3:s[0]==='D'?2:1;return{n:+(m>1?s.slice(1):s),m}}})};
    return{ctx,pg,E,schau,los,K,w,h}};
  // Eine Szene darf scheitern, ohne den Rest mitzureißen
  const szene=async(p,n,f,a,ms)=>{try{await p.E(f,a);await p.schau(n,ms)}catch(e){fehler.push(`${p.K} ${n}: ${e.message.split('\n')[0]}`)}};
  const FERTIG=n=>{// Spielstand mit vielen Werten, damit Statistik, Coach und Erfolge voll sind
    const p=me(),s=p.st;Object.assign(s,{m:1284,w:761,xd:48210,darts:51234,pts:996540,f9d:9000,f9p:205000,coA:1510,coH:612,hiCo:170,best:11,hiV:180,v180:47,v140:612,v100:2280,prN:148});s.vb=[1204,2210,3312,1804,1690,612,47];
    s.avgs=Array.from({length:30},(_,i)=>[Date.now()-i*864e5,48+i*.9+(i%5)*3]);for(const[k,v]of Object.entries({T20:3120,'20':4120,'1':2100,'5':1980,D20:512,D16:480,T19:612,'19':800,Bull:120}))s.seg[k]=v;s.cr={...s.cr,rounds:210,marks:512};s.heat=Array.from({length:200},(_,i)=>[(i*37%200)-100,(i*53%200)-60]);
    s.dbl={};for(const n of[20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,25])s.dbl[n]=[40+n*9,8+n*3];Object.assign(s.prac,{atc_any:38,bobs:1287,co121:139,cotrain:7,scoring:88.8,halve:640,bull:475,seg20:41,df16:12,quiz:9});
    s.co={T20:{n:260,ex:20,sg:120,st:-1400,sr:1900,st2:30000,sr2:40000,nb:{20:120,1:60,5:70},pts:Array.from({length:60},(_,i)=>[(i*7%50)-25,(i*11%40)-20,1,1,0,1])}};
    p.xp=1284000;p.coins=128450;p.streak={d:dayKey(),n:128};p.ach={};ACH.slice(0,20).forEach(a=>p.ach[a.id]=1);p.own=[...new Set([...p.own,...ITEMS.slice(0,40).map(i=>i.id),'ti_pro'])];p.eq.title='ti_pro';
    p.hist=Array.from({length:12},(_,i)=>({t:Date.now()-i*3e7,label:i%3?'501 · Double Out · Sätze: First to 7 · Legs je Satz: First to 3':'Cricket · 20 Runden',vs:'Christopher Wamm, Wolfgang Schmidt',avg:i%3?88.88:null,res:['Sieg','Niederlage','Ø 88,8'][i%3]}));
    p.gear={nick:'The Hammer Maker 1',model:'Target Phil Taylor Power 9Five Gen 10',w:22.5,mat:'w95',form:'torpedo',shaft:'medium',shaftMat:'Titan mit Carbon',flight:'kite',hand:'r',music:'Chase the Sun, Planet Funk, Radio Edit'};saveP()};

  for(const[w,h]of SIZES){const K=w+'x'+h,t0=Date.now();
    if(TEILE.includes('menue')){const p=await auf(w,h);await p.schau('Erstanlage Figur',400);await p.los();
      await szene(p,'Start neu',()=>go('home'));for(const k of['home','play','shop','train','game','pad'])await szene(p,'Erklärung '+k,k=>{store.set('tips',{});if(k==='game')startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name}]);if(!['game','pad'].includes(k))go(k);tip(k)},k,350);
      await p.E(()=>{document.getElementById('coach')?.remove();store.set('tips',{home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1});G=null;go('home')});
      await szene(p,'Profil neu',()=>go('profile'));await p.E(FERTIG);await szene(p,'Start voll',()=>go('home'));
      await szene(p,'Start mit laufendem Spiel',N=>{startGame('x01',{start:501,out:2,legs:5,sets:7},[{kind:'p',pid:me().id,name:me().name},...N.slice(0,3).map(name=>({kind:'g',name}))]);go('home')},GAST);
      await szene(p,'Spielen X01',N=>{G=null;SETUP={...defSetup(),lm:'bo',ln:21,sets:3,parts:[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:N[0],hc:200}]};go('play')},GAST);
      await szene(p,'Spielen acht Spieler',N=>{SETUP.parts=[SETUP.parts[0],...N.map((name,i)=>({kind:'g',name,hc:i%2?150:0}))];SETUP.fmt='ko';go('play')},GAST);
      await szene(p,'Spielen Meldung',()=>{SETUP.parts.length=2;ACT.start()});await szene(p,'Spielen Cricket',()=>{SETUP.mode='cricket';SETUP.first='bull';go('play')});
      await szene(p,'Botauswahl',()=>botModal());await p.E(()=>closeModal());
      await szene(p,'Training',()=>go('train'));await szene(p,'Coach-Chat',()=>ACT.cfAuf());await szene(p,'Coach-Chat Antwort',()=>{for(const t of['werfe ich eher links oder rechts neben die doppel 20','ich will doppel 8 üben','wie oft 40']){$('cfT').value=t;$('cfT').form.requestSubmit()}});await p.E(()=>closeModal());for(const id of['atc','seg','dfocus'])await szene(p,'Übung '+id,id=>ACT.prac({dataset:{id}}),id);
      await szene(p,'Quiz',()=>{closeModal();ACT.quiz()});await szene(p,'Coach voll',()=>{closeModal();ACT.coach()});await p.E(()=>closeModal());
      const kat=await p.E(()=>{go('shop');return[...document.querySelectorAll('[data-act=shopcat]')].map(b=>b.dataset.v)});for(const c of kat)await szene(p,'Shop '+c,c=>{shopCat=c;go('shop')},c,120);
      await szene(p,'Shop Teil',()=>itemModal(ITEMS.find(i=>i.r===3&&!me().own.includes(i.id)).id),null,200);await szene(p,'Shop Teil im Besitz',()=>itemModal('sh_black'),null,200);
      await szene(p,'Münzhilfe',()=>ACT.coinhelp());await p.E(()=>closeModal());
      for(const t of['stats','ach','ward','hist'])await szene(p,'Profil '+t,t=>{profTab=t;go('profile')},t,120);
      await szene(p,'Einstellungen',()=>{settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});await szene(p,'Spieler wechseln',()=>switchModal());await szene(p,'Mein Setup',()=>ACT.pcEdit());
      await szene(p,'Figur bearbeiten',()=>{closeModal();ACT.edit()},null,200);for(const v of['face','hair'])await szene(p,'Figur '+v,v=>ACT.edtab({dataset:{v}}),v);
      await szene(p,'Neuer Spieler Outfit',()=>{closeModal();ACT.newprof();ACT.edtab({dataset:{v:'fit'}})});
      await szene(p,'Ansagestimme',()=>{closeModal();ACT.callerPick()});await szene(p,'Caller-Studio',()=>{closeModal();ACT.cStudio?.()});await szene(p,'Installieren',()=>{closeModal();window.installModal?.()});
      await szene(p,'Spielerkarte',()=>{closeModal();ACT.pcShow({dataset:{id:me().id}})},null,300);await p.E(()=>PlayerCard.close());await sleep(260);
      await szene(p,'Shop Jubel',()=>itemModal(ITEMS.find(i=>i.t==='cel').id),null,300);await szene(p,'Jubel wählen',()=>{closeModal();ACT.celWahl({dataset:{i:1}})},null,300);await p.E(()=>closeModal());
      await szene(p,'Werkstatt',()=>ACT.werkstatt?.(),null,300);
      for(const k of[1,2,3,4])await szene(p,'Werkstatt Teil '+(k+1),k=>document.querySelectorAll('#tw .tw-tabs button')[k]?.click(),k,200);await p.E(()=>{closeModal();document.getElementById('tw')?.remove();go('home')});
      await szene(p,'Kurzer Hinweis',()=>toast('<b>Erfolg: Trainingsweltmeister</b> +2000 Münzen',900));await sleep(900);
      await p.ctx.close()}

    if(TEILE.includes('spiel')){const p=await auf(w,h);await p.los();await p.E(FERTIG);
      const start=(mode,o,n,bot)=>p.E(([mode,o,n,N,bot])=>{const q=me();closeModal();G=null;SET.pad=false;startGame(mode,o,[{kind:'p',pid:q.id,name:q.name},...(bot?[{kind:'bot',bot:20,name:BOTS[20].n}]:[]),...N.map(name=>({kind:'g',name}))].slice(0,n));clearTimeout(botTimer);document.getElementById('legBild')?.remove()},[mode,o,n,GAST,bot]);
      const wurf=l=>l.forEach(s=>s==='>'?next():throwDart(D(s),'tap'));
      for(let n=1;n<=8;n++){await start('x01',{start:701,out:2,legs:3},n);await szene(p,`X01 ${n} Spieler`,([n,f])=>{for(let i=0;i<n;i++){for(let k=0;k<3;k++)throwDart(D('T20'),'tap');next()}for(let i=0;i<n;i++){throwDart(D('T19'),'tap');throwDart(D('5'),'tap');throwDart(D('1'),'tap');next()}throwDart(D('T20'),'tap')},[n]);
        if([1,2,4].includes(n))await szene(p,`X01 ${n} Spieler Finish`,()=>{G.turn=[];cur().rem=167;updPlay()})}
      await start('x01',{start:701,out:2,legs:3,sets:7},2);await szene(p,'X01 Sätze',()=>{G.ps.forEach((q,i)=>{q.sets=6-i;q.legs=2;q.rem=132+i*8;q.pts=5000;q.darts=170});throwDart(D('Bull'),'tap')});
      await szene(p,'Pfeil korrigieren',()=>{sel=0;updPlay()});await szene(p,'Unsicher erkannt',()=>{sel=null;G.turn=[{n:20,m:3,x:0,y:99.5,src:'cam',conf:.3}];sel=0;updPlay()});await szene(p,'Unsicher Hinweis',()=>{sel=null;updPlay()});
      await szene(p,'Überworfen',()=>{G.turn=[];cur().rem=20;throwDart(D('T20'),'tap')});await szene(p,'Kein Finish',()=>{G.turn=[];cur().rem=169;updPlay()});
      await szene(p,'Zahleneingabe',()=>{G.turn=[];cur().rem=170;SET.pad=true;updPlay();ACT.padk({dataset:{v:'1'}});ACT.padk({dataset:{v:'4'}});ACT.padk({dataset:{v:'0'}})});await szene(p,'Gecheckt Frage',()=>{cur().rem=40;updPlay();ACT.padcheck()});await p.E(()=>{closeModal();SET.pad=false;updPlay()});
      await szene(p,'Menü im Spiel',()=>ACT.quitGame());await p.E(()=>closeModal());
      await szene(p,'Wurfuhr',()=>{SET.clock=30;G.turn=[];updPlay()},null,700);await p.E(()=>{SET.clock=0});
      await start('x01',{start:501,out:2,legs:3},2,true);await szene(p,'Bot wirft',()=>{for(const s of['T20','T20','T20'])throwDart(D(s),'tap');next();clearTimeout(botTimer);throwDart(D('T20'),'bot');clearTimeout(botTimer)});
      await szene(p,'Leg gewonnen',()=>LegBild.zeig({satz:false,i:0,pfeile:12,finish:170,stand:[2,1]}),null,500);await szene(p,'Satz gewonnen',()=>{document.getElementById('legBild')?.remove();LegBild.zeig({satz:true,i:1,pfeile:15,finish:0,stand:[2,6]})},null,500);await p.E(()=>document.getElementById('legBild')?.remove());
      await szene(p,'Nichts erkannt',()=>{Leer.t=0;Leer.k='';const c=G.cur;G.cur=0;Leer.sync();Leer.t=0;Leer.zeig();G.cur=c});await p.E(()=>Leer.weg());
      for(const n of[2,3,4,6,8]){await start('cricket',{rounds:20},n);await szene(p,`Cricket ${n} Spieler`,n=>{G.ps.forEach((q,i)=>{q.sc=225+i*37;q.mk[20]=3;q.mk[19]=i%4;q.mk[18]=2;q.mk[25]=1});throwDart(D('T20'),'tap');throwDart(D('T19'),'tap')},n)}
      for(const m of['atc','bobs','co121','cotrain','scoring','halve','bull','seg','dfocus']){await start(m,{v:'any',n:m==='dfocus'?16:20},1);await szene(p,'Übung läuft '+m,()=>{throwDart(D('T20'),'tap');throwDart(D('5'),'tap')});if(m==='scoring'){await szene(p,'Übung Ergebnis',()=>{G.turn=[];for(let i=0;i<10&&G.over===null;i++){for(let k=0;k<3;k++)throwDart(D('T20'),'tap');next()}go('summary')},null,300)}}
      for(const n of[2,8]){await start('x01',{start:501,out:2,legs:2},n);await szene(p,`Ergebnis X01 ${n} Spieler`,n=>{for(let l=0;l<2;l++){G.cur=0;for(const s of['T20','T20','T20'])throwDart(D(s),'tap');next();G.ps.forEach((q,i)=>{if(i){G.cur=i;for(const s of['T19','5','20'])throwDart(D(s),'tap');next()}});if(G.over===null){G.cur=0;cur().rem=170;for(const s of['T20','T20','Bull'])throwDart(D(s),'tap');next()}}if(view!=='summary')go('summary');document.getElementById('legBild')?.remove()},n,300)}
      await start('cricket',{rounds:20},4);await szene(p,'Ergebnis Cricket',()=>{G.ps.forEach(q=>{q.rounds=9;q.marks=20;q.sc=300});CR.forEach(n=>G.ps[0].mk[n]=3);G.ps[0].mk[25]=2;G.ps[0].sc=900;throwDart(D('Bull'),'tap');next();if(view!=='summary')go('summary')},null,300);
      await szene(p,'Einlauf',()=>{SET.intro=true;G=null;startGame('x01',{start:501,out:2,legs:3,sets:3},[{kind:'p',pid:me().id,name:me().name},{kind:'bot',bot:20,name:BOTS[20].n}])},null,350);await p.E(()=>{SET.intro=false;PlayerCard.close();clearTimeout(botTimer)});await sleep(260);
      for(const f of['ko','rr'])await szene(p,'Turnier '+f,([f,N])=>{G=null;T=null;SETUP={...defSetup(),lm:'ft',ln:3,sets:0,fmt:f,parts:[{kind:'p',pid:me().id,name:me().name},...N.slice(0,f==='ko'?6:4).map(name=>({kind:'g',name}))]};startSetup();const g=f==='ko'?T.rounds[0].find(g=>g.a&&g.b&&!g.w):T.games[0];if(g){g.w=g.a;g.sa=3;g.sb=2}go('tour')},[f,GAST]);
      await szene(p,'Turnier einstellen',()=>ACT.tuEin());await p.E(()=>closeModal());await szene(p,'Turniere',()=>{T=null;G=null;go('turniere')});
      await szene(p,'Turnier anpassen',()=>ACT.tuEdit(document.querySelector('[data-act=tuEdit]')||{dataset:{}}));
      await szene(p,'Ausbullen',([N])=>{T=null;G=null;SETUP={...defSetup(),first:'bull',fmt:'single',parts:[{kind:'p',pid:me().id,name:me().name},...N.slice(0,3).map(name=>({kind:'g',name}))]};startSetup()},[GAST],200);
      await p.ctx.close()}

    if(TEILE.includes('konto')){const p=await auf(w,h,{tor:1});await p.pg.waitForSelector('.st');await p.schau('Registrieren',300);for(const v of['in','reset'])await szene(p,'Anmeldung '+v,v=>ACT.stTab({dataset:{v}}),v);
      await szene(p,'Anmeldung Fehler',()=>{ACT.stTab({dataset:{v:'in'}});$('aMsg').textContent='Keine Verbindung zum Server. Prüf dein Internet und versuch es nochmal.'});await p.ctx.close();
      const q=await auf(w,h);await q.los();for(const v of['in','up','reset'])await szene(q,'Konto '+v,v=>{ACT.cloud();ACT.cAuth({dataset:{v}})},v);await szene(q,'Konto E-Mail',()=>ACT.cMail());await szene(q,'Konto Passwort',()=>ACT.cPw());await szene(q,'Konto PIN',()=>ACT.cPin());await szene(q,'Stationscode',()=>ACT.cCode());
      await q.ctx.close()}

    if(TEILE.includes('kamera')){const p=await auf(w,h,{cam:1});await p.los('Bernadette Moor');await szene(p,'Kamera aus',()=>{camFrom='home';go('camera')});
      await szene(p,'Zweites Handy',()=>CamLink.pair(),null,400);await p.E(()=>{ACT.clEnd?.();closeModal();document.querySelectorAll('#toast>*').forEach(e=>e.remove());go('camera')});
      await p.E(()=>ACT.camOn());try{await p.pg.waitForFunction(()=>/erkannt/.test($('camMsg').textContent),null,{timeout:15000})}catch{}await p.schau('Kamera einrichten',200);
      await szene(p,'Kamera verrutscht',()=>{Cam.st='shift';camDiag()});await szene(p,'Kamera wartet',()=>{Cam.st='init';camDiag()});
      await szene(p,'Kamera Warnbalken',()=>{closeModal();const e=document.createElement('div');e.id='camAlarm';e.className='rot';e.innerHTML='<div><b>Kamera sieht die Scheibe nicht</b><span>Steht jemand im Bild? Mach die Sicht frei, dann zählt sie weiter.</span></div><button>Neu einrichten</button>';CamLicht.platz(e)});await p.E(()=>document.getElementById('camAlarm')?.remove());
      await szene(p,'Einwerfen',()=>{Cam.arm();SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:me().name}]};go('einwerfen')},null,200);await p.ctx.close();
      const c=await auf(w,h,{cam:1,q:'?cam=123456#k=AAAAAAAAAAAAAAAAAAAAAA'});await c.schau('Kamera-Handy',900);await c.ctx.close()}

    if(TEILE.includes('online')){const netz=require('./online-nachbildung.js')(),a=await auf(w,h,{netz}),b=await auf(390,844,{netz});await a.los();await b.los(GAST[1]);
      try{await szene(a,'Online Start',()=>go('online'));await a.E(()=>ACT.onCreate());await a.pg.waitForFunction(()=>Online.state().conn==='on');const code=await a.E(()=>Online.state().code);await a.schau('Warteraum allein',150);
        await b.pg.goto(URL_+'?join='+code);await a.pg.waitForFunction(()=>Online.state().room?.order.length===2,null,{timeout:12000});await a.schau('Warteraum zu zweit',250);
        await a.E(()=>ACT.onStart());await a.pg.waitForFunction(()=>G?.online,null,{timeout:12000});await a.schau('Online-Spiel',400);
        // Wer anfängt, ist Zufall: Der eigene Name muss auch auf der schmalen Karte des Wartenden passen
        await a.E(()=>{G.cur=1-G.cur;updPlay()});await a.schau('Online-Spiel, andere Karte dran',400);await a.E(()=>{G.cur=1-G.cur;updPlay()});await szene(a,'Online Menü',()=>ACT.quitGame())}catch(e){fehler.push(`${K} online: ${e.message.split('\n')[0]}`)}
      await a.ctx.close();await b.ctx.close()}
    console.log(`${K} fertig (${Math.round((Date.now()-t0)/1000)} s)`)}
  await br.close();
  const ORD=['zu klein','abgeschnitten','Auslassungspunkte','ragt heraus','überlappt','seitlich','Kontrast','Tippfläche'],L=[...FUND.values()].sort((a,b)=>ORD.indexOf(a.art)-ORD.indexOf(b.art)||a.e.localeCompare(b.e));
  for(const art of ORD){const l=L.filter(x=>x.art===art);if(!l.length)continue;console.log(`\n${art.toUpperCase()}: ${l.length}`);
    for(const f of l)console.log(`  ${f.e} „${f.t}“  `+[...f.wo].map(([k,v])=>`${k}: ${v.wie} (${[...v.n].slice(0,2).join(', ')}${v.n.size>2?' +'+(v.n.size-2):''})`).join(' | '))}
  if(fehler.length)console.log('\nABLAUFFEHLER:\n  '+[...new Set(fehler)].join('\n  '));
  console.log(`\n${szenen} Bilder geprüft, ${L.length} Stellen offen${ORD.map(a=>[a,L.filter(x=>x.art===a).length]).filter(x=>x[1]).map(([a,n])=>`, ${a} ${n}`).join('')}, ${new Set(fehler).size} Ablauffehler`);
  process.exit(L.length||fehler.length?1:0)})();
