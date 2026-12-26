// Kleine Funde aus Nutzersicht: Schnitt und Doppel-Zähler überall gleich, Einzahl richtig gebeugt.
// Aufruf: node test/frieda-klein.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)bad++};
(async()=>{const b=await chromium.launch(),err=[];
const auf=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000,deviceScaleFactor:O?2:1,serviceWorkers:'block'});await c.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1})));
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(U);await p.waitForFunction(()=>window.Stil&&window.coachAnalyse);
  await p.evaluate(()=>{$('eName').value='Maxtest';ACT.esave();closeModal();const p=me(),st=p.st;st.xd=300;st.pts=4110;st.m=2;st.darts=300;st.avgs=[[1,32],[2,50.4]];st.coA=17;st.coH=4;
    st.dbl={16:[3,0],20:[29,6],25:[2,1]};st.dblR={16:[2.97,0,3],20:[25.7,5.2,29],25:[1.99,1,2]};p.hist.unshift({t:Date.now(),mode:'x01',label:'501',avg:50.4,win:true});p.streak={d:dayKey(),n:1};saveP();go('home')});return p};
const foto=(p,n)=>O&&p.screenshot({path:`${O}/${n}.png`});
for(const[w,h]of[[393,852],[320,568],[1280,800]]){const p=await auf(w,h);console.log(w+' x '+h);
  // Schnitt
  const s=await p.evaluate(()=>{const e=[...document.querySelectorAll('.hub-stats div')],g=n=>e.find(x=>new RegExp(n).test(x.textContent));g('Schnitt').scrollIntoView({block:'center'});return{schnitt:g('Schnitt').querySelector('b').textContent,serie:g('Serie').innerText.replace(/\s+/g,' '),
    passt:e.every(x=>[...x.children].every(k=>k.scrollWidth<=k.clientWidth+1))}});await p.waitForTimeout(300);await foto(p,w+'-start');
  ok(s.passt,'Zahlen auf Start passen');ok(s.serie==='1 Tag Serie','Serie: '+s.serie);
  await p.evaluate(()=>go('profile'));const pr=await p.evaluate(()=>[...document.querySelectorAll('.pro-z div')].find(x=>/Schnitt/.test(x.textContent)).querySelector('b').textContent);
  ok(s.schnitt===pr&&pr==='41,1',`Schnitt auf Start ${s.schnitt}, im Profil ${pr}`);
  // Doppel: 3 + 29 + 2 auf Bull = 34, noch 6
  const t=await p.evaluate(()=>{const e=[...document.querySelectorAll('#app p,#app div')].filter(x=>/Bis jetzt sind es/.test(x.textContent)).pop();e?.scrollIntoView({block:'center'});return e?.textContent||''}),ist=+/Bis jetzt sind es (\d+)/.exec(t)?.[1];await p.waitForTimeout(200);await foto(p,w+'-profil');
  await p.evaluate(()=>go('train'));const c=await p.evaluate(()=>document.querySelector('#app').textContent),fehlt=+/Noch (\d+) Pfeile? auf Doppel/.exec(c)?.[1];await foto(p,w+'-training');
  ok(ist===34&&fehlt===6&&ist+fehlt===40,`Doppel: Profil ${ist}, Coach noch ${fehlt}`);
  if(w===393){const g=await p.evaluate(()=>{const st=JSON.parse(JSON.stringify(me().st)),um=n=>{const q={st:JSON.parse(JSON.stringify(st))};q.st.dbl[20]=[n,6];q.st.dblR[20]=[n*.88,5.2,n];const m=coachAnalyse(q).m;return[m.dbA,!!Stil.fuer(q).P]};return[um(34),um(35)]});
    ok(g[0][0]===39&&!g[0][1]&&g[1][0]===40&&g[1][1],'Eigene Finish-Wege genau ab 40: '+JSON.stringify(g));
    const k=await p.evaluate(()=>{const st={dbl:{20:['x',NaN],16:null,7:[5,2]},co:{},avgs:[]};try{const M=Stil.modell(st);return[M.V??M.A,M.genug]}catch(e){return e.message}});ok(!/rror|undefined/.test(k),'Kaputte Einträge stören nicht: '+JSON.stringify(k))}
  await p.context().close()}
// Einzahl
const p=await auf(393,852);const e=await p.evaluate(()=>{const o={},P=me(),i=ITEMS.find(i=>i.p>50&&!i.lv&&!i.coll&&!P.own.includes(i.id)),T=()=>$('modal').textContent.replace(/\s+/g,' ');P.coins=i.p-1;itemModal(i.id);o.fehlt=T();closeModal();
  P.coins=1;saveP();go('shop');o.shop=document.querySelector('.purse')?.getAttribute('aria-label');ACT.switch?.();o.wechsel=T();closeModal();o.zwei=typeof mz==='function'?mz(2,'Münze','Münzen')+mz(0,'Münze','Münzen'):'';return o});
ok(/fehlt 1 Münze\./.test(e.fehlt)||/fehlt dir 1 Münze|Dir fehlt 1 Münze/.test(e.fehlt),'Shop: '+(/Dir fehl[^.]*\./.exec(e.fehlt)||[''])[0]);ok(e.shop==='1 Münze','Geldbeutel: '+e.shop);ok(/1 Münze(?!n)/.test(e.wechsel),'Spieler wechseln: '+(/\d+ Münzen?/.exec(e.wechsel)||[''])[0]);ok(e.zwei==='2 Münzen0 Münzen','Mehrzahl bleibt');
if(err.length){bad++;console.log('  FEHLER Seite: '+err.join(' | '))}await b.close();console.log(bad?bad+' Fehler':'alles gut');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
