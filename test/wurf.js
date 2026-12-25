// Wurfbild lesen (js/wurf.js): node test/wurf.js [http://localhost:8104/]
// Erfundene Spieler mit bekanntem Fehler: Wie oft findet der Coach ihn, wie oft behauptet er einen, den es nicht gibt? Mit Adresse zusätzlich ein echtes Spiel in der App.
// Angenommen: runde Streuung, 5 von 100 Pfeilen Ausreißer, 6 von 100 von der Kamera nicht erkannt, Tagesform und Aufnahme je 3 mm, Kamera fest um 2 mm und je Pfeil um 1,2 mm daneben.
// Dazu ein Spieler wie auf echten Aufnahmen gemessen: Streuung 25 mm, eine Aufnahme liegt als Ganzes um 10 mm daneben
require('../js/wurf.js');let fails=0;const ok=(c,t,x)=>{if(!c)fails++;console.log((c?'  ok   ':'  FEHLER ')+t+(x===undefined?'':' '+JSON.stringify(x)))};
let S=20261225;const r=()=>{S=(S*1664525+1013904223)>>>0;return(S+.5)/4294967296},g=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.28318*r());
const B={sd:16,mx:0,my:0,q:1,d3:1,nl:1,tag:3,auf:3,kam:2,wild:.05},{lies,vergleich,einheit,satz,satzDanach,TEXT,AB}=Wurf;
function einh(o,K,m=10){const D=[g()*o.tag,g()*o.tag],a=[];for(let v=0;v<m;v++){const A=[g()*o.auf,g()*o.auf],w=[];for(let p=1;p<4;p++){if(r()<.06)continue;const s=o.sd*(p===3?o.d3:1)*(1+(o.nl-1)*v/(m-1))*(r()<o.wild?2.5:1);
  w.push([o.mx+D[0]+A[0]+K[0]+g()*1.2+g()*s/Math.sqrt(o.q),o.my+D[1]+A[1]+K[1]+g()*1.2+g()*s*Math.sqrt(o.q),p])}if(w.length)a.push(w)}return{d:1,a,ohne:0,tipp:0}}
const lauf=(o,k)=>{o={...B,...o};const q=[g()*o.kam,g()*o.kam];return Array.from({length:k},()=>einh(o,q))};
const wie=(o,k,f,N=1500)=>{let c=0;for(let i=0;i<N;i++)if(f(lies(lauf(o,k)).muster))c++;return+(c/N*100).toFixed(1)},erst=(...id)=>l=>id.includes(l[0]?.id);
console.log('Falscher Alarm, von 100 (Streuung in mm, Übungen zu 30 Pfeilen)');
for(const sd of[8,16,22,30])for(const k of[2,5]){const f=wie({sd},k,l=>l.length);ok(f<=1.5,`Streuung ${sd}, ${k} Übungen: höchstens 1,5`,f)}
{let c=0;const N=500;for(let i=0;i<N;i++){const o={...B,sd:[8,12,16,22,30][i%5]},q=[g()*2,g()*2],l=[];let t=0;for(let k=0;k<40;k++){l.push(einh(o,q));if(lies(l.slice(-6)).muster.length)t=1}c+=t}ok(c/N<=.1,'nach jeder von 40 Übungen nachgesehen, irgendwann falsch: höchstens 10',+(c/N*100).toFixed(1))}
for(const k of[2,5]){const f=wie({sd:25,auf:10},k,l=>l.length);ok(f<=1.5,`echte Streuung, ${k} Übungen: höchstens 1,5`,f)}
{const f=wie({kam:4},5,l=>l.length);ok(f<=9,'Kamera doppelt so schief: höchstens 9',f)}
console.log('Gefunden, von 100 (Streuung 16)');
for(const[n,o,k,id,min]of[['20 mm zu tief',{my:-20},2,['tief','eng'],85],['15 mm zu tief',{my:-15},5,['tief','eng'],90],['15 mm nach rechts',{mx:15},5,['rechts','eng'],90],['doppelt so viel hoch und tief',{q:2},2,['hochkant'],65],['doppelt so viel links und rechts',{q:.5},5,['quer'],95]]){const f=wie(o,k,erst(...id));ok(f>=min,`${n}, ${k} Übungen: mindestens ${min}`,f)}
ok(wie({sd:8,my:-15},2,erst('eng'))>=65,'enge Gruppe 15 mm zu tief heißt Zielen, nicht Wurf');
for(const[o,k,min]of[[{my:-20},5,85],[{my:-30},2,90]]){const f=wie({sd:25,auf:10,...o},k,erst('tief','eng'));ok(f>=min,`echte Streuung, ${-o.my} mm zu tief, ${k} Übungen: mindestens ${min}`,f)}
console.log('Besser geworden?');
const vgl=(a,b,k,N=1200)=>{const c={besser:0,schlechter:0,offen:0,frueh:0};let n=0;for(let i=0;i<N;i++){const q=[g()*2,g()*2],l=Array.from({length:3},()=>einh({...B,...a},q));if(lies(l).muster[0]?.id!=='tief')continue;n++;c[vergleich(l,Array.from({length:k},()=>einh({...B,...b},q)),'tief').stand]++}for(const x in c)c[x]=+(c[x]/n*100).toFixed(1);return c};
{const f=vgl({my:-13},{my:-13},1);ok(f.besser<=4&&f.schlechter<=4,'nichts geändert: höchstens 4 von 100 „besser“',f)}{const f=vgl({my:-16},{},2);ok(f.besser>=70,'ganz behoben, 2 Übungen: mindestens 70 von 100 „besser“',f)}
console.log('Schweigen');
const G1=lauf({my:-30},1),G3=lauf({my:-30},3);
ok(lies([]).grund==='leer'&&lies([{a:[],tipp:60,ohne:0}]).grund==='tippen','ohne Kamera: sagt, dass er sie braucht');
ok(!lies(G1).reif&&lies(G1).grund==='wenig','eine Übung reicht nie, auch bei grobem Fehler');ok(lies([einh({...B,my:-30},[0,0],25)]).grund==='tage','viele Pfeile an einem Tag reichen nicht');
ok(lies(G3.map(e=>({...e,ohne:9}))).grund==='unklar','zu viele Pfeile ohne Ort: kein Urteil');ok(lies(G3.map((e,k)=>({...e,a:e.a.map((w,v)=>v%5<2?w.map(([x,y,p])=>[x+140,y,p]):w)}))).grund==='unklar','viele Pfeile auf ein anderes Ziel: kein Urteil');
console.log('Worte');
const alle=[];for(const w of['H','J']){for(const id of Object.keys(TEXT))alle.push(satz({reif:true,n:90,muster:[{id,wert:14,...(TEXT[id].kopf?{}:{ri:id})}]},w));for(const ri of['tief','hoch','links','rechts'])alle.push(satz({reif:true,n:90,muster:[{id:'eng',ri,wert:14}]},w));alle.push(satz({reif:true,n:90,muster:[]},w));
  for(const q of[{grund:'tippen'},{grund:'leer'},{grund:'wenig',fehlt:1},{grund:'tage',fehlt:1},{grund:'unklar'}])alle.push(satz({reif:false,...q},w));for(const stand of['besser','schlechter','offen','frueh','unklar'])alle.push(satzDanach({stand,fehlt:12,davor:14,jetzt:5},'tief',null,w))}
const T=JSON.stringify(alle);ok(!/[–—]|undefined|null|\bNaN\b|\bdu machst\b|dein Ellbogen (fällt|sinkt|geht)/i.test(T.replace(/"(ri|zeig)":null/g,'')),'keine Striche, keine Lücken, keine Behauptung über den Körper',alle.length);
ok(alle.every(q=>q.kopf&&q.klein!=null&&(!q.kann||q.kann.length<=2&&q.achte))&&Object.values(Wurf.TIPPS).flat().every(q=>q.probier.split(' ').length<=8),'ein Muster, höchstens zwei Gründe, eine Sache mit höchstens acht Wörtern');
console.log('  '+['tief','eng'].map(id=>{const q=satz({reif:true,n:84,muster:[{id,ri:'tief',wert:14}]});return[q.kopf,q.klein,q.achte].join(' | ')}).join('\n  '));
console.log('Lernt er, welcher Tipp hilft? Ganzer Ablauf wie in der App, Übung für Übung. Zahl: mm, die der gewählte Tipp im Schnitt wirklich bringt');
{const{danach,tipp,TIPPS,sauber}=Wurf,ids=TIPPS.tief.map(q=>q.id),U=40;
 // wirk: was die drei Tipps bei diesem Spieler bringen. Der Tipp wirkt nur in den Aufnahmen, in denen er gilt
 const spiel=(wirk,art,b,N)=>{const sum=Array(U).fill(0),anz=Array(U).fill(0);let sagt=0,falsch=0,ges=0,gut=0,urt=0,bes=0;for(let i=0;i<N;i++){const W=wirk(),st={},K=[g()*2,g()*2],o={...B,...b};let u=0,s1=0;for(let v=0;v<150&&u<U;v++){const t=tipp(st),e=einh(o,K);
   if(t&&st.wurf.h.id==='tief'){const w=W[ids.indexOf(t.id)];e.a=e.a.map((a,k)=>k>=5?a.map(([x,y,p])=>[x,y+w,p]):a);sum[u]+=w;anz[u]++;u++;if(u>20){ges++;if(w===Math.max(...W))gut++}}if(t)e.t=t.id;const tief=t&&st.wurf.h.id==='tief';
   if(b.warm)e.a=e.a.map((a,k)=>k>=5?a.map(([x,y,p])=>[x,y+b.warm,p]):a);
   const s=danach(st,e,'H',r),h=st.wurf.h;if(tief){urt++;if(s.stand==='besser')bes++}if(!s1&&h?.id==='tief'&&/^Bei dir hilft/.test(s.kopf)){s1=1;sagt++;const n=TIPPS.tief.map((x,k)=>[s.kopf.indexOf(x.name),W[k]]).filter(x=>x[0]>=0).sort((x,y)=>x[0]-y[0]);if(n[0][1]<=n[1][1])falsch++}
   if(h?.id==='tief'&&!h.z){if(art==='fest')h.t=ids[0];if(art==='zufall')h.t=ids[Math.floor(r()*3)]}}}
  const av=(a,z)=>+(sum.slice(a,z).reduce((x,y)=>x+y,0)/Math.max(1,anz.slice(a,z).reduce((x,y)=>x+y,0))).toFixed(1);return{'1-10':av(0,10),'11-20':av(10,20),'21-40':av(20,40),sagt:+(sagt/N*100).toFixed(0),falsch:+(falsch/N*100).toFixed(1),richtig:Math.round(gut/ges*100),besser:+(bes/urt*100).toFixed(1)}};
 // Wo der Tipp aus den Quellen meist schon stimmt, kostet das Ausprobieren in den ersten zehn Übungen etwas. Mit echter Streuung lohnt es sich dann erst ab Übung 21 (gemessen, nicht versteckt)
 const mix=(l,p)=>()=>{const k=r()<p?0:r()<.5?1:2,o=l.slice(1);o.splice(k,0,l[0]);return o};
 for(const[n,b]of[['Streuung 16',{my:-20}],['echte Streuung',{my:-30,sd:25,auf:10}]])for(const[l,p]of[[[10,0,0],1/3],[[10,0,0],.6],[[10,5,-3],.6]]){const e={};for(const a of['fest','zufall','lern'])e[a]=spiel(mix(l,p),a,b,300);
  const knapp=b.sd&&l[1];ok((knapp||e.lern['11-20']>e.fest['11-20'])&&e.lern['21-40']>e.fest['21-40']&&e.lern['21-40']>e.zufall['21-40'],`${n}, Nutzen ${l}, erster Tipp stimmt bei ${Math.round(p*100)}: ab Übung ${knapp?21:11} besser als fest und Zufall`,e);ok(e.lern.falsch<=1,'fast nie falsch „bei dir hilft“',e.lern.falsch)}
 // Warmwerfen: Die zweite Hälfte ist von allein um so viele mm besser. Darf weder als Erfolg gelten noch den ersten Tipp festhalten
 for(const w of[0,4,8]){const e=spiel(()=>[0,8,0],'lern',{my:-20,warm:w},300),k=spiel(()=>[0,0,0],'lern',{my:-20,warm:w},300);ok(e.richtig>=70&&k.besser<=3,`Warmwerfen ${w} mm: der zweite Tipp hilft, ab Übung 21 mindestens 70 von 100 richtig. Hilft keiner, höchstens 3 von 100 „besser“`,[e.richtig,k.besser])}
 const f=spiel(()=>[0,0,0],'lern',{my:-20},500);ok(f.sagt<=5,'hilft gar kein Tipp, behauptet er es in höchstens 5 von 100',f.sagt);
 // Rückfall zum Mittel: Hinweis nur nach zufällig schlechten Tagen, der Tipp bringt nichts
 let d=0,n=0;for(let i=0;i<4000;i++){const o={...B,my:-10,tag:12},e=einh(o,[0,0]).a.flat();if(e.reduce((x,q)=>x+q[1],0)/e.length>-20)continue;const z=Wurf.nutzen(einh(o,[0,0]),'tief');if(z){d+=z.d;n++}}ok(Math.abs(d/n)<1,'nach schlechten Tagen kein geschenktes Lob, mm',+(d/n).toFixed(2));
 ok(['x',{e:[{nr:1,a:[[['1',2,3]]]}],h:{id:'tief',t:'quatsch',nr:1},m:{tief:{durch:[1,'a',2]}}},[],null].every(q=>{const s=sauber(q);return!s.e.length&&!s.h&&!Object.keys(s.m).length}),'kaputter Speicher wird verworfen');
 const st={};for(let i=0;i<40;i++)danach(st,einh({...B,my:-25},[0,0]),'H',r);ok(st.wurf.e.length<=12&&JSON.stringify(st.wurf).length<20000,'Speicher bleibt klein, Zeichen',JSON.stringify(st.wurf).length)}
(async()=>{if(process.argv[2]){console.log('Echtes Spiel in der App');const{chromium}=require('playwright'),b=await chromium.launch(),p=await(await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage();await p.route(/supabase/,q=>q.abort());
  await p.goto(process.argv[2]);await p.waitForSelector('#eName');await p.addScriptTag({url:'js/wurf.js'});
  const o=await p.evaluate(()=>{$('eName').value='Test';ACT.esave();closeModal();const me_=me(),neu=(m,q)=>startGame(m,q,[{kind:'p',pid:me_.id,name:'Test'}]),wirf=(t,x,y,src)=>{const[a,b]=aimPoint(t);throwDart({...hitAt(a+x,b+y)},src)},o={};
    neu('dfocus',{n:16});for(let i=0;i<3;i++){for(const[x,y]of[[2,-12],[-3,-9],[4,-15]])wirf({n:16,m:2},x,y,'cam');if(i<2)next()}o.d16=Wurf.einheit(G,0,5);
    neu('dfocus',{n:25});wirf({n:25,m:2},6,-8,'cam');wirf({n:25,m:2},1,1,'tap');throwDart({n:0,m:0},'cam');next();o.bull=Wurf.einheit(G,0,5);
    neu('dfocus',{n:20});for(let i=0;i<4;i++){for(let k=0;k<3;k++)wirf({n:20,m:2},k,5,i===2?'tap':'cam');next()}o.luecke=Wurf.einheit(G,0,5).a.map(w=>w.length);
    neu('seg',{n:20});wirf({n:20,m:3},7,-4,'cam');o.t20=Wurf.einheit(G,0,5);neu('x01',{start:501,out:2,legs:1});wirf({n:20,m:3},6,-8,'cam');o.x01=Wurf.einheit(G,0,5);
    neu('dfocus',{n:20});for(let i=0;i<10;i++){for(let k=0;k<3;k++)wirf({n:20,m:2},k,-20,'cam');if(G.over===null)next()}const q=Wurf.einheit(G,0,5);o.ganz=[q.a.length,q.a.flat().length,G.over!==null];const st={};o.s=[Wurf.danach(st,q,'H'),Wurf.danach(st,q,'H')];return o});await b.close();
  ok(JSON.stringify(o.d16?.a)===JSON.stringify(Array(3).fill([[2,-12,1],[-3,-9,2],[4,-15,3]]))&&o.d16.z[0]==='D16','D16: unten auf der Scheibe bleibt unten, Aufnahmen und Plätze stimmen',o.d16);
  ok(JSON.stringify(o.bull?.a)==='[[[6,-8,1]]]'&&o.bull.tipp===1&&o.bull.ohne===1,'Bull: getippt zählt getrennt, Pfeil ohne Ort auch',o.bull);
  ok(JSON.stringify(o.luecke)==='[3,3,0,3]','Aufnahme 3 nur getippt: die vierte bleibt die vierte',o.luecke);ok(o.t20===null&&o.x01===null,'andere Spiele zählen nicht');ok(JSON.stringify(o.ganz)==='[10,30,true]','ganze Übung: 10 Aufnahmen, 30 Pfeile',o.ganz);
  ok(o.s[0].kopf==='Noch zu früh.'&&!o.s[0].probier&&o.s[1].ri==='tief'&&o.s[1].probier&&o.s[0].punkte.length===30&&o.s[1].punkte.length===60&&o.s[1].mitte[1]===-20,'erste Übung schweigt, zweite nennt das Muster mit allen Pfeilen',o.s.map(q=>[q.kopf,q.probier,q.mitte]))}
console.log(fails?`\n${fails} FEHLER`:'\nALLES GRÜN');process.exit(fails?1:0)})();
