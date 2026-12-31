// Fehlerjagd im lokalen Spiel: Anzeige und Regeln müssen zu dem passen, was eingestellt und geworfen wurde. Echte Klicks und Tasten.
// Ausbullen mit Sätzen, Satzmodus ab drei Spielern, Cricket auf dem Tablet, Zahleneingabe (Enter, Rückgängig, Korrigieren, Bot),
// Finishes über 170 ohne Double Out, hängende Vorgabe, dazu ein Zufallsmatch gegen ein eigenes Regelmodell.
// Aufruf: python3 -m http.server 8102 &  dann  node test/jagd.js [http://localhost:8102/] [Startzahl für das Zufallsmatch]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL_=process.argv[2]||'http://localhost:8102/';let seed=+process.argv[3]||77;
let fails=0,passes=0;
const ok=(c,m,x)=>{if(c){passes++;console.log('  ok  ',m)}else{fails++;console.log('  FEHLER',m,x!==undefined?JSON.stringify(x):'')}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m,{ist:a,soll:b});

(async()=>{
const br=await pw.chromium.launch();
async function neu(w=390,h=844,set={}){
  const c=await br.newContext({locale:'de-DE',viewport:{width:w,height:h},serviceWorkers:'block'});
  await c.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());await c.route(/three\.min\.js/,r=>r.abort());
  const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>ok(false,'JS-Fehler',e.message));p.on('dialog',d=>d.accept());
  await p.addInitScript(S=>{if(localStorage.getItem('180.__i'))return;localStorage.setItem('180.__i','1');localStorage.setItem('180.hcTip','1');
    localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
    localStorage.setItem('180.settings',JSON.stringify({feld:'scheibe',voice:false,sfx:false,mini:false,pad:false,cheer:false,intro:false,...S}))},set);
  await p.goto(URL_);await p.fill('#eName','Tom');await p.click('[data-act=esave]');await p.waitForFunction(()=>me()?.name==='Tom');
  p.opt=async(k,v)=>{const w=`#app [data-act=setopt][data-k=${k}][data-v="${v}"]`;await p.evaluate(w=>{const d=document.querySelector(w)?.closest('details');if(d)d.open=true},w);await p.click(w)};
  p.gast=async(...l)=>{await p.click('#nav [data-v=play]');for(const n of l){await p.fill('#guest',n);await p.click('[data-form=guest] button')}};
  // Danach 500 ms Pause: So lange ist die Stelle von Anwerfen gegen Doppeltipps gesperrt, und der Test springt schneller zurück als ein Mensch
  p.los=async()=>{await p.click('[data-act=start]');await p.waitForFunction(()=>view==='game');await p.waitForTimeout(500)};
  p.zu=()=>p.context().close();return p}
// Alles Wichtige im Bild? Liste der Teile, die unten oder rechts herausragen
const raus=(p,l)=>p.evaluate(l=>l.filter(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.bottom>innerHeight+1||r.right>innerWidth+1||r.width<20||r.top<0}),l);

console.log('1) Ausbullen behält Sätze und Best of');
{const p=await neu();await p.gast('Uwe');await p.opt('start',301);await p.opt('lm','bo');await p.opt('ln',5);await p.opt('sets',2);await p.opt('first','bull');await p.click('[data-act=start]');
  await p.waitForSelector('#buB');
  for(const x of[.5,.75]){const r=await p.locator('#buB').boundingBox();await p.mouse.click(r.x+r.width*x,r.y+r.height*.5);await p.click('[data-act=buOk]');await p.waitForTimeout(200)}
  await p.waitForFunction(()=>view==='game');
  eq(await p.evaluate(()=>[G.o.sets,G.o.bo,G.o.legs,'bull'in G.o]),[2,5,3,false],'Einstellungen kommen im Spiel an');
  ok(/Sätze\sbis\s2 · Legs\sBest\sof\s5/.test(await p.textContent('#pInfo')),'Kopfzeile nennt Sätze und Best of 5');await p.zu()}

console.log('2) Sätze mit drei und vier Spielern: alles im Bild');
for(const[w,h]of[[390,844],[360,640],[844,390],[1194,715]]){const p=await neu(w,h);await p.gast('Anna','Uwe');await p.los();const kam=await p.locator('#camPill').isVisible();   // manche Größen blenden sie immer aus
  await p.evaluate(()=>{G=null;go('play')});await p.opt('sets',2);await p.los();
  eq(await raus(p,['#board','#bNext','#turn','#scores']),[],`${w}x${h} drei Spieler`);
  eq(await p.locator('#camPill').isVisible(),kam,`${w}x${h} Kamera-Anzeige wie ohne Sätze (${kam?'da':'aus'})`);
  await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:2,sets:2},['Tom','Anna','Uwe','Kai'].map(name=>({kind:'g',name}))));
  eq(await raus(p,['#board','#bNext','#scores']),[],`${w}x${h} vier Spieler`);await p.zu()}

console.log('3) Cricket auf dem Tablet quer: Knöpfe immer im Bild');
{const p=await neu(1194,715);for(const n of[2,3,4,6,8]){await p.evaluate(n=>startGame('cricket',{rounds:20},[...Array(n)].map((_,i)=>({kind:'g',name:'Gast '+(i+1)}))),n);
  eq(await raus(p,['#bUndo','#bMiss','#bNext']),[],n+' Spieler');ok(await p.evaluate(()=>$('turn').getBoundingClientRect().bottom<=document.querySelector('.ctl').getBoundingClientRect().top),n+' Spieler, Pfeil-Felder ganz zu sehen');ok(await p.evaluate(()=>[...document.querySelectorAll('#scores .sc,#extra .crk .p')].some(e=>e.offsetWidth)),n+' Spieler, Punkte sichtbar')}await p.zu()}

console.log('4) Zahleneingabe');
{const p=await neu();await p.gast('Uwe');await p.los();await p.click('#padTog');await p.keyboard.type('60');await p.keyboard.press('Enter');await p.waitForTimeout(650);
  eq(await p.evaluate(()=>[SET.pad,G.cur,G.ps[0].rem]),[true,1,441],'Enter bucht die Summe und schaltet nicht auf die Scheibe');
  await p.click('[data-act=padq][data-v="45"]');await p.waitForTimeout(650);await p.click('#bUndo');
  eq(await p.evaluate(()=>[G.cur,G.turn.length,G.ps[1].rem]),[1,0,501],'Rückgängig nimmt die ganze Summe zurück');
  await p.click('[data-act=padq][data-v="100"]');await p.waitForTimeout(650);eq(await p.evaluate(()=>[G.cur,G.ps[1].rem,G.ps[1].darts]),[0,401,3],'Richtige Summe danach zählt einmal');
  await p.click('#bUndo');await p.click('#bUndo');eq(await p.evaluate(()=>[G.cur,G.ps[0].rem,G.ps[0].darts]),[0,501,0],'Zweimal Rückgängig nimmt zwei Summen zurück');
  // Pfeil von der Scheibe, dann Zahlen an, Pfeil antippen: Scheibe muss da sein
  await p.click('#padTog');await p.click('#bMiss');await p.click('#padTog');await p.click('#turn [data-i="0"]');ok(await p.locator('#board').isVisible(),'Korrigieren zeigt die Scheibe');
  const B=await p.locator('#board').boundingBox();await p.mouse.click(B.x+B.width/2,B.y+B.height/2);
  eq(await p.evaluate(()=>[G.turn.length,G.turn[0].n,G.turn[0].m]),[1,25,2],'Korrektur auf Bull');ok(await p.locator('#pad').isVisible(),'Danach wieder Zahlen');
  await p.evaluate(()=>startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:'Tom'},{kind:'bot',bot:3,name:'Bot'}]));await p.evaluate(()=>{G.ps[0].rem=100;updPlay()});
  await p.click('[data-act=padq][data-v="60"]');await p.waitForFunction(()=>cur().kind==='bot');
  eq(await p.evaluate(()=>[/Bot wirft/.test($('pad').textContent),!!document.querySelector('[data-act=padcheck]'),$('pad').querySelectorAll('button:not(:disabled)').length]),[true,false,0],'Beim Bot gesperrt, kein altes „Gecheckt“');await p.zu()}

console.log('4b) Zahlenfeld auf kleinen Handys ohne Scrollen');
for(const[w,h]of[[360,640],[390,844]]){const p=await neu(w,h,{pad:true});for(const n of[2,4,6,8]){const r=await p.evaluate(n=>{startGame('x01',{start:501,out:2,legs:3},[...Array(n)].map((_,i)=>({kind:'g',name:'Gast '+(i+1)})));G.ps[0].rem=170;updPlay();const r=s=>document.querySelector(s).getBoundingClientRect();
  return[document.documentElement.scrollHeight<=innerHeight+1,r('#pad [data-act=padok]').bottom<=r('#pad .bustbtn').top,r('#pad .checkbtn').bottom<=r('#bNext').top]},n);eq(r,[true,true,true],`${w}x${h} ${n} Spieler`)}await p.zu()}

console.log('5) Single und Master Out: höchste Finishes');
{const p=await neu();const f=(out,rem)=>p.evaluate(([out,rem])=>{startGame('x01',{start:501,out,legs:1},[{kind:'g',name:'A'},{kind:'g',name:'B'}]);G.ps[0].rem=rem;updPlay();return([...document.querySelectorAll('#turn [data-ziel]')].map(e=>e.dataset.ziel).join(' ')+' '+$('hint').innerText).replace(/\s+/g,' ').trim()},[out,rem]);   // Die Ziele stehen in den Pfeil-Feldern, die Zeile sagt den Rest
  for(const out of[1,3])for(const rem of[171,180]){const t=await f(out,rem);ok(/^T20 T20 T\d+ FINISH|T20 .*Finish/i.test(t)&&!/Noch/.test(t),`Out ${out}, Rest ${rem}: Finish-Weg`,t)}
  ok(/Dann Rest/i.test(await f(2,180)),'Double Out, Rest 180: kein Finish, sondern Stellen');eq(await f(1,301),'','Single Out, Rest 301: kein Ziel, die Zeile bleibt leer');await p.zu()}

console.log('6) Vorgabe lässt sich auch allein wieder entfernen');
{const p=await neu();await p.gast('Uwe');await p.click('[data-act=hcp][data-i="0"]');await p.click('[data-act=rmpart][data-i="1"]');for(let i=0;i<4;i++)await p.click('[data-act=hcp][data-i="0"]');await p.los();eq(await p.evaluate(()=>G.ps[0].rem),501,'Start bei 501');await p.zu()}

console.log('7) Zufallsmatch gegen eigenes Modell (Startzahl '+seed+')');
{const R=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},ri=n=>Math.floor(R()*n),val=d=>d.n*d.m,name=['Tom','Anna','Uwe'];
  const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],xy=d=>{if(!d.m)return[0,195];if(d.n===25)return d.m===2?[0,0]:[0,11];const a=ORD.indexOf(d.n)*Math.PI/10,r=[0,136,166,103][d.m];return[r*Math.sin(a),r*Math.cos(a)]};
  const run=(rem,ds)=>{let r=rem,s=0;for(let i=0;i<ds.length;i++){r-=val(ds[i]);s+=val(ds[i]);if(!r&&ds[i].m===2)return{win:1,u:i+1,sum:s,rem:0,done:1};if(r<2)return{u:i+1,sum:0,rem,done:1}}return{rem:r,sum:s,u:ds.length,done:ds.length>2}};
  const p=await neu();await p.gast('Anna','Uwe');await p.opt('start',301);await p.opt('ln',2);await p.opt('sets',2);await p.click('[data-act=hcp][data-i="1"]');await p.click('[data-act=hcp][data-i="1"]');await p.los();
  let m={cur:0,turn:[],over:null,set:0,ls:0,ps:[301,201,301].map(st=>({st,rem:st,legs:0,sets:0,d:0,p:0,ld:0,lv:0,fp:0,fd:0,a:0,h:0,hi:0,best:999}))},H=[],n=0,schlecht='',gez=false;   // gez: gerade zurückgenommen, dann kommt der Balken nicht ein zweites Mal
  const A=[],snap=()=>H.push(JSON.stringify(m));
  const klick=async d=>{const B=await p.locator('#board').boundingBox(),[x,y]=xy(d);await p.mouse.click(B.x+B.width*(x+226)/452,B.y+B.height*(226-y)/452)};
  while(m.over==null&&!schlecht&&n++<900){const P=m.ps[m.cur],j=run(P.rem,m.turn),r=R();let leg=null,un=false;const still=gez&&j.win;gez=false;
    if(r<.05&&H.length){m=JSON.parse(H.pop());un=gez=true;A.push('zurück');await p.click('#bUndo')}
    else if(r<.09&&m.turn.length){const i=ri(m.turn.length),d={n:1+ri(20),m:1+ri(3)};snap();m.turn[i]=d;m.turn.length=Math.min(m.turn.length,run(P.rem,m.turn).u);A.push(`fix${i} ${d.m}x${d.n}`);await p.click(`#turn [data-i="${i}"]`);await klick(d)}
    else if(r<.1){A.push('neu laden');await p.reload();await p.waitForSelector('[data-act=resume],#bNext');if(await p.locator('[data-act=resume]').count())await p.click('[data-act=resume]');H=H.slice(-24)}
    else if(j.done||r<.12){snap();A.push('weiter');while(!run(P.rem,m.turn).done)m.turn.push({n:0,m:0});const q=run(P.rem,m.turn),w=m.cur;let s=P.rem,a=0;m.turn.slice(0,q.u).forEach((d,i)=>{if(s===50&&(i===2||d.n===25)||s>0&&s<=40&&s%2===0)a++;s-=val(d)});
      const c=q.win?q.u:3;P.d+=c;P.ld+=c;P.p+=q.sum;P.a+=a;if(++P.lv<=3){P.fp+=q.sum;P.fd+=c}m.turn=[];
      if(q.win){P.h++;P.hi=Math.max(P.hi,q.sum);P.best=Math.min(P.best,P.ld);leg={n:name[w],p:`mit ${P.ld} Pfeilen`,c:q.sum,satz:false};m.ls++;if(++P.legs===2){leg.satz=true;if(++P.sets===2)m.over=w;m.ps.forEach(q=>q.legs=0);m.set++;m.ls=0}
        if(m.over==null){m.ps.forEach(q=>{q.rem=q.st;q.ld=q.lv=0});m.cur=(m.set+m.ls)%3;leg.stand=m.ps.map(q=>leg.satz?q.sets:q.legs);leg.a=name[m.cur]+' wirft an'}}
      else{P.rem=q.rem;m.cur=(m.cur+1)%3}if(!A.at(-2)?.includes('x'))await p.waitForTimeout(850);await p.click('#bNext')}
    else{const f=j.rem,d=R()<.8?f<=40&&f%2===0?{n:f/2,m:2}:f===50?{n:25,m:2}:f<41?{n:1,m:1}:f<=60?{n:f-40,m:1}:{n:20,m:3}:{n:1+ri(20),m:1+ri(3)};snap();m.turn.push(d);A.push(d.m+'x'+d.n);await klick(d)}
    if(H.length>80)H.shift();if(m.over!=null)break;if(still)leg=null;
    if(leg)await p.waitForSelector('#legBild:not(.zu)',{timeout:A.at(-2)==='zurück'?1500:9000}).catch(()=>{});   // der Balken wartet Nahaufnahme, Jubel und eine halbe Sekunde Ruhe ab
    // Der Balken nennt den Stand in Wurfreihenfolge des Legs, jede Zahl steht beim Namen. Darum wird sie hier über den Namen gesucht, nicht über den Platz
    const s=await p.evaluate(()=>{const B=$('legBild'),b=B&&!B.classList.contains('zu')?B:null;return{l:[G.cur,G.turn.map(d=>[d.n,d.m]),G.ps.map(q=>[q.rem,q.legs,q.sets||0,q.darts,q.pts])],t:[...document.querySelectorAll('#scores .ps')].map(e=>[+(e.querySelector('.rz-t')||e.querySelector('.sc')).textContent,[...e.querySelectorAll('.lg')].map(x=>x.textContent).join(' '),e.classList.contains('now')]),
      b:b&&{n:b.querySelector('strong').textContent,p:b.querySelector('.lb-i').textContent,c:+b.querySelector('.lb-c b').textContent,satz:/Satz/.test(b.querySelector('.lb-w').textContent),stand:G.ps.map(q=>{const e=[...b.querySelectorAll('.lb-p')].filter(e=>e.querySelector('.lb-n').textContent===q.name);return e.length===1?+e[0].querySelector('.lb-z b').textContent:null}),a:b.querySelector('.lb-a').textContent}}});
    const q=run(m.ps[m.cur].rem,m.turn),pr=(a,b,t)=>{if(JSON.stringify(a)!==JSON.stringify(b)&&!schlecht)schlecht=`${t}: ist ${JSON.stringify(a)}, soll ${JSON.stringify(b)}`};
    // Der Legstand auf der Tafel springt schon mit dem letzten Pfeil um, gebucht wird erst mit „Weiter“
    pr(s.l,[m.cur,m.turn.map(d=>[d.n,d.m]),m.ps.map(q=>[q.rem,q.legs,q.sets,q.d,q.p])],'Stand');pr(s.t,m.ps.map((x,i)=>[i===m.cur?q.rem:x.rem,`${x.sets}Sätze ${x.legs+(i===m.cur&&q.win?1:0)}Legs`,i===m.cur]),'Tafel');
    if(leg&&A.at(-2)==='zurück'){if(s.b)pr(s.b,leg,'Leg-Balken')}   // Weiter zurückgenommen und wieder gedrückt: der Balken lief schon einmal
    else if(leg)pr(s.b,leg,'Leg-Balken');else if(un||m.turn.length&&!q.win)pr(s.b,null,'Balken weg')}
  ok(!schlecht&&m.over!=null,`${n} Schritte ohne Abweichung`,[schlecht,A.slice(-10)]);
  if(!schlecht&&m.over!=null){await p.waitForFunction(()=>view==='summary');const f1=x=>x.toFixed(1).replace('.',',');
    const t=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.ms tr')].slice(1).map(r=>[r.children[0].textContent,[...r.querySelectorAll('td')].map(x=>x.textContent)])));
    eq(t['Schnitt'],m.ps.map(q=>f1(q.p/q.d*3)),'Auswertung: Schnitt');eq(t['Erste 9 Pfeile'],m.ps.map(q=>f1(q.fp/q.fd*3)),'Auswertung: First 9');
    eq(t.Checkout,m.ps.map(q=>q.a?`${Math.round(q.h/q.a*100)}% ${q.h}/${q.a}`:'–'),'Auswertung: Checkout-Quote');eq(t['Höchstes Finish'],m.ps.map(q=>String(q.hi||'–')),'Auswertung: höchstes Finish');
    eq(t['Bestes Leg'],m.ps.map(q=>q.best<999?q.best+' Pfeile':'–'),'Auswertung: bestes Leg');eq(await p.textContent('.mscore'),m.ps.map(q=>q.sets).join(' : '),'Endstand in Sätzen');
    await p.click('[data-act=again]');eq(await p.evaluate(()=>[G.o.start,G.o.out,G.o.legs,G.o.sets,G.ps.map(q=>q.name+q.rem).sort().join()]),[301,2,2,2,'Anna201,Tom301,Uwe301'],'Revanche behält alles')}
  await p.zu()}
console.log('8) Doppeltipp auf „Weiter“ und OK, Rückgängig nach dem Neuladen');
{const p=await neu();await p.gast('Uwe');await p.los();const st=()=>p.evaluate(()=>[G.cur,G.visits.length,G.turn.length,HIST.length>0&&!$('bUndo').disabled]);
  for(let i=0;i<3;i++)await p.click('#bMiss');await p.dblclick('#bNext');eq(await st(),[1,1,0,true],'Doppeltipp: Uwe ist dran und hat noch alle Pfeile');
  await p.waitForTimeout(900);await p.click('#bNext');eq(await st(),[0,2,0,true],'kurz danach zählt „Weiter“ ohne Pfeile wieder');
  await p.click('#bMiss');await p.click('#bNext');eq(await st(),[1,3,0,true],'schnelles Spielen: ein Pfeil, sofort „Weiter“');
  await p.click('#bMiss');const vor=await p.evaluate(()=>JSON.stringify([HIST.slice(-24),G]));
  const wieder=async()=>{await p.reload();await p.waitForSelector('[data-act=resume],#bNext');if(await p.locator('[data-act=resume]').count())await p.click('[data-act=resume]')};await wieder();
  ok(vor===await p.evaluate(()=>JSON.stringify([HIST,G])),'Neuladen: Spielstand und letzte Schritte sind genau gleich');
  await p.click('#bUndo');await p.click('#bUndo');eq(await st(),[0,2,1,true],'Rückgängig geht nach dem Neuladen bis in die Aufnahme davor');
  // Speicher randvoll: Der Spielstand hat Vorrang
  await p.evaluate(()=>{let t='x'.repeat(1e6);while(t.length)try{localStorage.setItem('voll'+Math.random(),t)}catch{t=t.slice(0,t.length>>1)}});
  for(let i=0;i<9;i++){await p.click('#bMiss');await p.click('#bNext')}
  const v=await p.evaluate(()=>[JSON.parse(localStorage.getItem('180.game')).visits.length===G.visits.length,!!store.full]);ok(v[0]||v[1],'voller Speicher: Stand gesichert oder gemeldet',v);
  await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('voll'))localStorage.removeItem(k)});await p.click('#bMiss');const g=await p.evaluate(()=>JSON.stringify(G));await wieder();ok(g===await p.evaluate(()=>JSON.stringify(G)),'danach wird wieder alles gesichert');
  await p.evaluate(()=>{SET.pad=true;updPlay()});if(await p.evaluate(()=>G.turn.length>0))await p.click('#bNext');const c=await p.evaluate(()=>[G.cur,G.visits.length]);
  await p.click('[data-act=padk][data-v="6"]');await p.click('[data-act=padk][data-v="0"]');await p.click('[data-act=padok]');await p.waitForFunction(v=>G.visits.length>v,c[1]);await p.click('[data-act=padok]');await p.waitForTimeout(700);
  eq(await p.evaluate(()=>[G.visits.length,G.turn.length]),[c[1]+1,0],'Zahlen: ein zweites OK gibt dem Nächsten keine 0');
  // Auch die Schnelltaste: Der zweite Tipp trifft sie, sobald der Nächste dran ist
  for(const v of[0,26]){await p.waitForTimeout(900);const c=await p.evaluate(()=>G.visits.length);await p.click(`[data-act=padq][data-v="${v}"]`);await p.waitForFunction(c=>G.visits.length>c,c);await p.click(`[data-act=padq][data-v="${v}"]`);await p.waitForTimeout(700);
    eq(await p.evaluate(()=>[G.visits.length,G.turn.length]),[c+1,0],'Schnelltaste '+v+' doppelt getippt zählt einmal')}await p.zu()}
console.log('9) Siegpfeil der Kamera berichtigen: Der Leg-Balken verdeckt die Auswahl nicht');
{const p=await neu();await p.gast('Uwe');await p.opt('ln',2);await p.los();const wurf=()=>p.evaluate(()=>{G.ps[0].rem=40;throwDart({n:20,m:2,x:0,y:166,conf:1},'cam')}),da=()=>p.locator('#legBild:not(.zu)').count();
  await wurf();await p.click('#turn [data-i="0"]');await p.waitForTimeout(1500);eq([await p.locator('#fixSheet').count(),await da()],[1,0],'sofort angetippt: Auswahl frei, kein Balken');
  await p.click('#fixSheet .fx-ok');await p.waitForSelector('#legBild:not(.zu)',{timeout:5000}).catch(()=>{});eq(await da(),1,'bestätigt: Balken kommt');
  await p.click('#turn [data-i="0"]');await p.waitForTimeout(200);eq(await da(),0,'Balken zu sehen, dann angetippt: Balken geht weg');await p.zu()}
console.log('10) Abgeprallt: fragen, nie von selbst eintragen');
{const p=await neu();await p.gast('Uwe');await p.opt('ln',2);await p.los();const zeig=()=>p.evaluate(()=>{Leer.t=0;wurfT=0;Prall.zeig()}),st=()=>p.evaluate(()=>[G.cur,G.turn.map(lab).join()]),da=()=>p.locator('#prallFrage').count(),ja=async()=>{await p.waitForTimeout(450);await p.click('[data-act=prallJa]')};
  await zeig();eq([await da(),...await st()],[1,0,''],'Frage steht da, nichts eingetragen');
  await p.waitForTimeout(600);eq(await p.evaluate(()=>{const r=document.querySelector('[data-act=prallJa]').getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return!!o?.closest('[data-act=prallJa]')&&r.height>=44}),true,'Knopf ist frei und groß genug');
  await p.evaluate(()=>throwDart({n:20,m:1,x:0,y:130,conf:1},'cam'));eq([await da(),...await st()],[0,0,'20'],'weitergeworfen: Frage weg, Pfeil zählt');
  await zeig();await p.click('[data-act=prallJa]');eq(await st(),[0,'20'],'Tipp im ersten Augenblick zählt nicht');await p.waitForTimeout(450);await p.click('[data-act=prallNein]');eq([await da(),...await st()],[0,0,'20'],'Nein: nichts eingetragen');
  await zeig();await ja();eq([await da(),...await st()],[0,0,'20,0'],'Ja: ein Pfeil zählt 0');
  await zeig();await ja();eq(await st(),[0,'20,0,0'],'es steckt noch ein Pfeil: weiter geht es erst beim Ziehen');
  await p.evaluate(()=>next());await zeig();await zeig();eq(/^2 abgeprallt/i.test(await p.innerText('#prallFrage')),true,'zwei Abpraller hintereinander: eine Frage für beide');await ja();eq(await st(),[1,'0,0'],'beide zählen 0');
  await zeig();await ja();eq((await st())[0],0,'alle drei daneben: der Nächste ist dran');
  await zeig();await p.evaluate(()=>next());eq(await da(),0,'Spieler gewechselt: Frage weg');
  await p.evaluate(()=>{Leer.t=0;Leer.zeig();Prall.zeig()});eq(await da(),0,'nie zwei Fragen auf einmal');await p.zu()}
console.log(`\n${passes} ok, ${fails} Fehler`);await br.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
