// Finish-Wege (js/pro.js) gegen eine feste Tabelle: Aufruf node test/finish.js http://localhost:8099/
// Je Rest stehen die üblichen Wege, für drei, zwei und einen Pfeil in der Hand. Mehrere mit | getrennt: alle üblich, einer davon muss es sein.
const{chromium}=require('playwright');let fails=0;const ok=(c,t,x)=>{if(!c)fails++;console.log((c?'  ok   ':'  FEHLER ')+t+(c?'':' '+JSON.stringify(x)))};
// eine Zahl, dann Doppel (zwei und drei Pfeile)
const EIN={3:'1 D1',5:'1 D2|3 D1',7:'3 D2',9:'1 D4|5 D2',11:'3 D4',13:'5 D4',15:'7 D4',17:'1 D8|9 D4',19:'3 D8|11 D4',21:'5 D8',23:'7 D8',25:'9 D8',27:'11 D8|19 D4',29:'13 D8',31:'15 D8|7 D12',33:'1 D16|17 D8',35:'3 D16',37:'5 D16|1 D18',39:'7 D16',
  41:'9 D16|1 D20',42:'10 D16|2 D20',43:'3 D20|11 D16',44:'12 D16|4 D20',45:'13 D16|5 D20',46:'6 D20',47:'15 D16|7 D20',48:'16 D16|8 D20',49:'17 D16|9 D20',50:'10 D20',51:'19 D16|11 D20',52:'20 D16|12 D20',53:'13 D20',54:'14 D20',55:'15 D20',56:'16 D20',57:'17 D20',58:'18 D20',59:'19 D20',60:'20 D20'};
const ZWEI={61:'25 D18|T15 D8',62:'T10 D16',63:'T13 D12',64:'T16 D8',65:'25 D20|T19 D4',66:'T10 D18|T16 D9',67:'T17 D8',68:'T20 D4|T18 D7',69:'T19 D6',70:'T18 D8|T20 D5',71:'T13 D16',72:'T16 D12',73:'T19 D8',74:'T14 D16',75:'T17 D12',76:'T20 D8',77:'T19 D10',78:'T18 D12',79:'T19 D11|T13 D20',80:'T20 D10|T16 D16',
  81:'T19 D12',82:'T14 D20|Bull D16',83:'T17 D16',84:'T20 D12',85:'T15 D20|T19 D14',86:'T18 D16',87:'T17 D18',88:'T20 D14|T16 D20',89:'T19 D16',90:'T18 D18|T20 D15',91:'T17 D20',92:'T20 D16',93:'T19 D18',94:'T18 D20',95:'T19 D19',96:'T20 D18',97:'T19 D20',98:'T20 D19',100:'T20 D20',101:'T17 Bull',104:'T18 Bull',107:'T19 Bull',110:'T20 Bull'};
const DREI={61:'T15 D8',66:'T10 D18',99:'T19 10 D16',101:'T20 9 D16|T17 10 D20',102:'T20 10 D16',103:'T19 6 D20|T19 10 D18',104:'T18 18 D16|T18 10 D20',105:'T20 13 D16',106:'T20 6 D20|T20 14 D16',107:'T19 10 D20',108:'T20 16 D16',109:'T20 17 D16|T20 9 D20',110:'T20 10 D20',111:'T20 19 D16|T20 11 D20',112:'T20 20 D16|T20 12 D20',113:'T20 13 D20',114:'T20 14 D20',115:'T20 15 D20',116:'T20 16 D20',117:'T20 17 D20',118:'T20 18 D20',119:'T19 T10 D16|T19 T12 D13',120:'T20 20 D20',
  121:'T20 T11 D14',122:'T18 T20 D4|T18 T18 D7',123:'T19 T16 D9',124:'T20 T16 D8',125:'25 T20 D20|T20 T15 D10',126:'T19 T19 D6',127:'T20 T17 D8',128:'T18 T14 D16',129:'T19 T16 D12',130:'T20 T18 D8|T20 T20 D5',131:'T20 T13 D16',132:'T20 T16 D12',133:'T20 T19 D8',134:'T20 T14 D16',135:'T20 T17 D12',136:'T20 T20 D8',137:'T20 T19 D10',138:'T20 T18 D12',139:'T20 T13 D20',140:'T20 T20 D10',
  141:'T20 T19 D12',142:'T20 T14 D20',143:'T20 T17 D16',144:'T20 T20 D12',145:'T20 T15 D20',146:'T20 T18 D16',147:'T20 T17 D18',148:'T20 T20 D14',149:'T20 T19 D16',150:'T20 T18 D18',151:'T20 T17 D20',152:'T20 T20 D16',153:'T20 T19 D18',154:'T20 T18 D20',155:'T20 T19 D19',156:'T20 T20 D18',157:'T20 T19 D20',158:'T20 T20 D19',160:'T20 T20 D20',161:'T20 T17 Bull',164:'T20 T18 Bull',167:'T20 T19 Bull',170:'T20 T20 Bull'};
const BOGEY=[159,162,163,165,166,168,169],w=t=>t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t,sum=r=>r.reduce((a,t)=>a+w(t),0),dop=t=>t==='Bull'||t[0]==='D';
const soll=(r,k)=>r===50&&k===1?'Bull':r<=40&&r%2===0?'D'+r/2:k<2?null:EIN[r]||k>2&&DREI[r]||ZWEI[r]||null;
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({serviceWorkers:'block'})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.argv[2]||'http://localhost:8099/');await p.waitForSelector('#eName');await p.evaluate(()=>{$('eName').value='Test';ACT.esave();closeModal();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:'Test'},{kind:'g',name:'Gast'}])});
// alles auf einmal holen, je nach eigener Doppelquote und Average
const hol=(dbl,avg=55)=>p.evaluate(([dbl,avg])=>{const st=prof(G.ps[0].pid).st;st.dbl=dbl;delete st.dblR;st.co={};st.avgs=[1,2,3,4,5].map(i=>[i,avg]);Stil.neu();const n=x=>x?x.map(lab):null,o=[];for(let r=2;r<=230;r++){o[r]=[null];for(let k=1;k<4;k++){const f=r<=170?finish(r,k,2):null,s=f?null:stellTipp(r,k);o[r][k]={f:n(f),a:f?n(altRoute(r,k)):null,s:s&&{d:lab(s.d),l:s.l,r:n(s.r.r)}}}}return o},[dbl,avg]);
const T=await hol({}),F={t:[],r:[],w:[],a:[],e:[],s:[]};
for(let r=2;r<=170;r++)for(let k=1;k<4;k++){const{f,a}=T[r][k],s=soll(r,k);
  if(s?!f||!s.split('|').includes(f.join(' ')):f)F.t.push([r,k,f?.join(' '),s]);
  for(const x of[f,a])if(x&&(sum(x)!==r||!dop(x.at(-1))||x.length>k))F.r.push([r,k,x]);
  if(a&&(a[0]===f[0]||a.length!==f.length||a.at(-1)==='Bull'&&f.at(-1)!=='Bull'&&r<130))F.a.push([r,k,a.join(' ')]);
  if(!f)continue;
  // Treffer: der Weg geht unverändert weiter. Nur 121 lebt vom Bull nach einfacher 11 (siehe js/pro.js)
  if(f.length>1){const n=T[r-w(f[0])][k-1].f;if(n?.join()!==f.slice(1).join()&&r!==121)F.w.push([r,k,f.join(' '),n])}
  // nur die einfache Zahl getroffen: danach geht ein Finish oder es wird sinnvoll gestellt
  if(f[0][0]==='T'){const l=r-f[0].slice(1),n=T[l][k-1];if(k>1&&!n.f&&!n.s)F.e.push([r,k,l])}}
ok(!F.t.length,'alle Reste 2 bis 170 mit 1, 2 und 3 Pfeilen: üblicher Weg',F.t);
ok(!F.r.length,'jeder Weg geht genau auf und endet auf Doppel oder Bull',F.r);
ok(!F.w.length,'nach dem Treffer geht derselbe Weg weiter',F.w);
ok(!F.e.length,'auch nach der einfachen Zahl steht ein Vorschlag',F.e);
ok(!F.a.length,'zweite Möglichkeit: anderer erster Pfeil, gleich viele Pfeile, unter 130 kein unnötiges Bull',F.a);
ok(BOGEY.every(r=>[1,2,3].every(k=>!T[r][k].f&&T[r][k].s)),'Reste ohne Finish: kein Weg, aber ein Vorschlag zum Stellen');
for(let r=2;r<=230;r++)for(let k=1;k<4;k++){const{f,s}=T[r][k];if(f)continue;const nurZahl=r<=60;
  if(!s){if(r<219)F.s.push([r,k,'nichts']);continue}
  if(s.l!==r-w(s.d)||BOGEY.includes(s.l)||s.l<2||sum(s.r)!==s.l)F.s.push([r,k,s]);
  if(nurZahl&&!(/^\d+$/.test(s.d)&&s.l<=40&&s.l%2===0))F.s.push([r,k,s]);
  if(k===1&&r>60&&r<=190&&s.d[0]==='T'&&BOGEY.includes(r-s.d.slice(1)))F.s.push([r,k,s,'einfache lässt Rest ohne Finish'])}
ok(!F.s.length,'Stellen 2 bis 230: gutes Doppel oder checkbarer Rest',F.s.slice(0,12));
// Eigener Weg (js/stil.js): starkes oder schwaches Doppel, verschieden gute Spieler
const G1=[],G2=[],wirkt={};for(const n of[20,18,16,12,10,8])for(const q of[.6,.02])for(const avg of[40,60,95]){const db={};for(const d of[20,16,18,8,10,12])db[d]=[80,Math.round(80*(d===n?q:.25))];const L=await hol(db,avg),wo=[n,q,avg];
  for(let r=2;r<=170;r++)for(let k=1;k<4;k++){const{f,a,s}=L[r][k],g=T[r][k].f;
    if(!f!==!g){G1.push([...wo,r,k,f]);continue}
    if(!f){if(s&&(s.l<2||BOGEY.includes(s.l)||s.l!==r-w(s.d)))G1.push([...wo,r,k,s]);continue}
    for(const x of[f,a])if(x&&(sum(x)!==r||!dop(x.at(-1))||x.length>k))G1.push([...wo,r,k,x]);
    if(f.join()!==g.join()&&a?.join()!==g.join())G1.push([...wo,r,k,f,'üblicher Weg fehlt als Oder',a]);
    if(k>1&&r===50&&f.includes('Bull'))G1.push([...wo,r,k,f]);
    if(r<=60&&f.length===2&&!/^\d+$/.test(f[0]))G1.push([...wo,r,k,f]);
    if(f.length>1){const n=L[r-w(f[0])][k-1].f;if(n?.join()!==f.slice(1).join()&&r!==121)G2.push([...wo,r,k,f,n])}
    if(r<=60&&r>40&&k===3){const x=L[r][2].f;if(x.join()!==f.join())G2.push([...wo,r,f,x,'Fehlwurf'])}
    if(q>.5&&f.at(-1)==='D'+n&&g.at(-1)!=='D'+n)wirkt[n]=1}}
ok(!G1.length,'eigener Weg: geht immer auf, nichts Schräges, 50 ohne Bull, der übliche steht als Oder',G1.slice(0,8));
ok(!G2.length,'eigener Weg: nach Treffer oder Fehlwurf springt der Tipp nicht',G2.slice(0,8));
ok(wirkt[20]&&wirkt[16]&&wirkt[18],'ein starkes Doppel wird wirklich öfter empfohlen',Object.keys(wirkt));
const gleichT=L=>{for(let r=2;r<=170;r++)for(let k=1;k<4;k++)if(L[r][k].f?.join()!==T[r][k].f?.join()||L[r][k].s?.d!==T[r][k].s?.d)return false;return true};
const D20={20:[80,48],16:[80,8],8:[40,8]};
ok(gleichT(await hol({20:[12,9],16:[12,0]})),'wenige Würfe: überall der übliche Weg');
ok(!gleichT(await hol(D20)),'viele Würfe: der eigene Weg greift');
const U=await p.evaluate(()=>{const o={},alt=G.ps[0],weg=()=>{Stil.neu();let n=0;for(let r=2;r<=170;r++)for(let k=1;k<4;k++)if(Stil.weg(r,k)||Stil.stell(r,k))n++;return n};o.ich=weg();
  SET.wege=false;o.aus=weg();delete SET.wege;for(const kind of['g','b','net']){G.ps[0]={...alt,kind};o[kind]=weg()}G.ps[0]=alt;G.o.out=3;o.master=weg();G.o.out=2;
  const st=prof(alt.pid).st;weg();const v=finish(48,3,2).map(lab).join();st.dbl={20:[80,1],8:[80,60],16:[80,60]};o.steht=v===finish(48,3,2).map(lab).join();
  st.dbl={20:['x',NaN],16:null,7:[5,9]};st.dblR={16:'?',20:[1,5]};st.co={T20:{pts:null},Bull:{pts:[[1,1]]},'?':{}};try{o.kaputt=weg()}catch(e){o.kaputt=e.message}delete st.dblR;st.co={};
  st.dbl={20:[100,40]};let r=Stil.merke(st,{20:[10,0]});o.merke=r[20][2]===110&&r[20][1]/r[20][0]<40/110+.001;st.dblR=r;st.dbl={20:[300,200]};o.ersetzt=Stil.modell(st).pd[20]>.4;delete st.dblR;return o});
ok(U.ich>0&&!U.aus&&!U.g&&!U.b&&!U.net&&!U.master,'Schalter aus, Gast, Bot, Online-Gegner und Master Out: üblicher Weg',U);
ok(U.steht,'der Plan bleibt im laufenden Spiel stehen');ok(U.kaputt===0,'kaputte Statistik stört nicht',U.kaputt);ok(U.merke&&U.ersetzt,'neuere Würfe zählen mehr, ein ersetzter Stand aus der Cloud gilt',U);
const m=await p.evaluate(()=>[1,2,3].map(k=>finish(50,k,3).map(lab).join(' ')));ok(m.join()==='Bull,10 D20,10 D20','Master Out: 50 nur mit dem letzten Pfeil auf Bull',m);
// so steht es im Spiel
const z=await p.evaluate(()=>{prof(G.ps[0].pid).st.dbl={};Stil.neu();const o=[],g=()=>o.push([...$('hint').querySelectorAll('.wf')].map(x=>x.textContent).join(' ').trim()+' / '+$('hint').querySelector('small').textContent);
  for(const t of[[],[D0()],[D0(),D0()]]){G.ps[0].rem=50;G.cur=0;G.turn=t;updPlay();g()}function D0(){return{n:0,m:0,x:null,y:null,src:'tap'}}return o});
ok(/^10 D20 \/ Oder: 18 · D16/.test(z[0])&&/10 D20/.test(z[1])&&/Bull \/ Bull zum Sieg/.test(z[2]),'Anzeige bei Rest 50: '+z.join(' | '));
await hol(D20);
const y=await p.evaluate(()=>{G.ps[0].rem=48;G.turn=[];G.cur=0;updPlay();const h=$('hint'),t=h.querySelector('small'),o={t:t.textContent};
  closeModal();SET.wege=true;ACT.wegeArt();o.aus=$('modal').querySelector('[data-act=wegeArt]').textContent;o.t2=$('hint').querySelector('small').textContent;ACT.wegeArt();o.an=$('modal').querySelector('[data-act=wegeArt]').textContent;closeModal();o.b=Stil.block(prof(G.ps[0].pid));
  const zeit=()=>{Stil.neu();const a=performance.now();finish(48,3,2);return performance.now()-a};zeit();o.ms=Math.min(zeit(),zeit(),zeit());const a=performance.now();for(let i=0;i<200;i++){finish(20+i%150,3,2);altRoute(20+i%150,3)}o.tipp=(performance.now()-a)/200;return o});
ok(/^Dein Weg: Doppel 20 triffst du öfter\. Oder: 16 · D16$/.test(y.t),'Anzeige Rest 48: '+y.t);
ok(/Wie üblich/.test(y.aus)&&/angepasst/.test(y.an)&&!/Dein Weg/.test(y.t2),'Schalter in den Einstellungen wirkt sofort',y);
ok(y.b.l[0].n===20&&y.b.n>0&&y.b.w.length,'Profil: beste Doppel mit Beispielen',y.b);
ok(y.ms<60&&y.tipp<1,`Rechenzeit: ${y.ms.toFixed(1)} ms einmal je Spiel, ${y.tipp.toFixed(3)} ms je Tipp`);
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,2));await b.close();process.exit(fails?1:0)})();
