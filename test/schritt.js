// Was kommt als Nächstes? (js/schritt.js) Jede Regel einzeln: Wechsel nach zwei gleichen Durchgängen, Doppel mit Punkten, Pause, Tagesplan, alte Stände.
// Aufruf: node test/schritt.js [url]   Alle Würfe sind erfunden.
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8104/';let gut=0,schlecht=0;const ok=(c,t,x)=>{if(c)gut++;else{schlecht++;console.log('  FEHLER:',t,x===undefined?'':JSON.stringify(x))}},eq=(a,b,t)=>ok(JSON.stringify(a)===JSON.stringify(b),t,a);
(async()=>{const b=await pw.chromium.launch(),fehler=[];
const seite=async(w=390,h=844)=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>fehler.push(e.message));p.on('console',m=>/^(Coach|Ergebnis)|TypeError|ReferenceError/.test(m.text())&&fehler.push(m.text()));await p.route(/supabase/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false}));
    let off=0;const N=Date.now.bind(Date),D=Date;window.vor=ms=>{off+=ms};window.Date=class extends D{constructor(...a){a.length?super(...a):super(N()+off)}static now(){return N()+off}}});
  await p.goto(URL);await p.waitForFunction(()=>window.Trainer);await p.fill('#eName','Lena');await p.evaluate(()=>{ACT.esave();closeModal()});await p.waitForFunction(()=>me());
  await p.evaluate(()=>{
    // Ein Durchgang: d Treffer aufs Doppel, e Pfeile ins einfache Feld, Rest daneben
    window.runde=(n,d=0,e=0,v,src='tap')=>{const q=me();startGame('dfocus',v?{n,v}:{n},[{kind:'p',pid:q.id,name:q.name}]);noch(d,e,src)};
    window.noch=(d,e,src='tap')=>{const n=G.o.n;for(let i=0;i<30&&G.over===null;i++){throwDart(i<d?{n,m:2}:i<d+e?{n,m:1}:{n:n===3?17:3,m:1},src);if(i%3===2)next()}};
    window.uebung=(m,o={})=>{const q=me();startGame(m,{...o},[{kind:'p',pid:q.id,name:q.name}]);let k=0;while(G.over===null&&k++<120){for(let i=0;i<3&&G.over===null;i++)throwDart(m==='bobs'?{n:Math.min(20,G.ps[0].r+1),m:2}:{n:G.o.n||20,m:1},'tap');if(G.over===null)next()}};
    window.frisch=()=>{G=null;const c=me().st.coach;if(c){delete c.tag;delete c.plan}coachPlan(me()).items=[['scoring','Scoring 30'],['seg','Segment-Training 20',{n:20}],['quiz','Checkout-Quiz']].map(([mode,name,o])=>({id:mode,mode,o:o||{},name,why:'Grundlagen',done:false}))};
    window.dran=()=>{const s=Schritt.naechster(me());return s&&[s.m,s.o.n||0,s.o.v||'']}});return p};
const p=await seite(),E=(f,a)=>p.evaluate(f,a);
const nach=l=>E(l=>{frisch();for(const r of l)typeof r[0]==='string'?uebung(...r):runde(...r);return dran()},l);

if(!await E(()=>!!window.Schritt)){console.log('  FEHLER: Es gibt keinen nächsten Schritt');await b.close();process.exit(1)}

/* Regel 1: Nach einem Durchgang dasselbe noch einmal, ohne Urteil */
eq(await nach([[20,1,15]]),['dfocus',20,''],'Nach einem Durchgang noch einmal');
ok(await E(()=>/Ein Durchgang sagt noch wenig/.test(Schritt.naechster(me()).grund)),'Grund nach einem Durchgang');
/* Regel 2: Nach zwei gleichen immer wechseln, die Treffer sagen nur wohin */
eq(await nach([[20,1,15],[20,1,16]]),['dfocus',20,'p'],'2 Treffer: mit Punkten');
eq(await E(()=>Schritt.naechster(me()).grund),'2 Treffer bei 60 Pfeilen, aber 33 in der 20. Darum zählt jetzt auch die einfache 20.','Grund mit den eigenen Zahlen');
eq(await nach([[20,3],[20,3]]),['dfocus',20,'p'],'6 Treffer: mit Punkten');ok(await E(()=>!/aber/.test(Schritt.naechster(me()).grund)),'Keine einfache 20: kein „aber“');
eq(await nach([[20,4],[20,3]]),['dfocus',10,''],'7 Treffer: Doppel 10');eq(await nach([[20,7],[20,7]]),['dfocus',10,''],'14 Treffer: Doppel 10');
eq(await nach([[20,8],[20,7]]),['bobs',0,''],'15 Treffer: Bob’s 27');
eq(await nach([[20,0],[20,0]]),['dfocus',20,'p'],'Kein Treffer: mit Punkten');ok(await E(()=>/^Kein Treffer bei 60 Pfeilen\. /.test(Schritt.naechster(me()).grund)),'Kein Treffer in Worten');
eq(await nach([[16,4],[16,4]]),['dfocus',8,''],'Doppel 16: danach 8');eq(await nach([[7,4],[7,4]]),['dfocus',16,''],'Anderes Doppel: danach 16');eq(await nach([[25,1,3],[25,1,3]]),['dfocus',25,'p'],'Bull geht auch');
ok(await E(()=>/Darum zählt jetzt auch die 25\./.test(Schritt.naechster(me()).grund)),'Bull: Satz zur 25');
eq(await nach([[20,6],[20,1],[20,1]]),['dfocus',20,'p'],'Es zählen die letzten 60 Pfeile');
eq(await E(()=>{const f=(...l)=>{frisch();for(const x of l)runde(...x);const s=Schritt.naechster(me());return[s.t,s.von]};return[f([20,4],[20,4]),f([20,1]),f([20,1],[20,1],[20,1,2,'p'])]}),[[8,60],[null,null],[null,null]],'Zahlen zum Wechsel liegen fertig bereit');
/* Regel 3: nach den Punkten das halbe Doppel, nach dem zweiten Doppel Bob’s 27, dann Finish */
eq(await nach([[20,1],[20,1],[20,1,9,'p']]),['dfocus',10,''],'Nach „mit Punkten“: Doppel 10');
eq(await E(()=>Schritt.naechster(me()).grund),'Triffst du bei 40 Rest die einfache 20, bleibt Doppel 10.','Grund für Doppel 10');
eq(await nach([[20,4],[20,4],[10,1]]),['dfocus',10,''],'Zweites Doppel: auch zweimal');eq(await nach([[20,4],[20,4],[10,1],[10,0]]),['bobs',0,''],'Nach dem zweiten Doppel Bob’s 27');
eq(await nach([[20,8],[20,8],['bobs']]),['cotrain',0,''],'Nach Bob’s 27 das Finish');
eq(await nach([[20,8],[20,8],['bobs'],['cotrain']]),await E(()=>{const i=coachPlan(me()).items.find(i=>!i.done);return i?[i.mode,i.o.n||0,i.o.v||'']:dran()}),'Danach weiter im Plan');
/* Regel 4: Andere Übungen gehen zum nächsten offenen Punkt, nie dreimal dasselbe */
eq(await nach([['scoring']]),['seg',20,''],'Nach Scoring der nächste Punkt');
eq(await nach([['seg',{n:19}]]),['scoring',0,''],'Selbst gewählt: weiter mit dem Plan');
{const r=await E(()=>{const o=[];for(let a=0;a<12;a++){frisch();const l=[];for(let i=0;i<14;i++){const e=l.at(-1);const s=l.length?Schritt.naechster(me(),l):{m:['dfocus','scoring','seg','bobs'][a%4],o:a%4===0?{n:[20,16,7][a%3]}:a%4===2?{n:20}:{}};if(!s){o.push('leer');break}l.push({m:s.m,...(s.o.n?{n:s.o.n}:{}),...(s.o.v?{v:s.o.v}:{}),h:a%9,f:12})}
  const k=l.map(Schritt.key);if(k.some((x,i)=>i>1&&x===k[i-1]&&x===k[i-2]))o.push(k)}return o});eq(r,[],'14 Schritte am Stück: nie dreimal dasselbe, nie ohne Vorschlag')}
/* Regel 5: „Weiter“ gedrückt: keine Zahl über nicht geworfene Pfeile. Fast leere Durchgänge zählen gar nicht */
{const r=await E(()=>{const q=me(),halb=n=>{startGame('dfocus',{n:20},[{kind:'p',pid:q.id,name:q.name}]);for(let i=0;i<10;i++){if(i<n)throwDart({n:20,m:1},'tap');next()}};frisch();halb(7);halb(7);const g=Schritt.naechster(q).grund,w=Schritt.amStueck(q);frisch();halb(3);return[g,w,Schritt.tag(q).l.length,Schritt.leiste(G)]});
 ok(/^Kein Treffer in zwei Durchgängen, aber 14 in der 20/.test(r[0])&&!/60/.test(r[0]),'Aufgefüllt: keine 60 Pfeile behauptet',r[0]);ok(r[1]<=42,'Leere Aufnahmen sind keine Pfeile am Stück',r[1]);eq(r.slice(2),[0,null],'Drei von zehn Aufnahmen: zählt nicht, Leiste wie bisher')}

/* Doppel mit Punkten: Zählweise, eigener Bestwert, Nochmal, Rückgängig */
{const r=await E(()=>{frisch();const q=me();q.st.prac={};runde(20,3,5,'p');const o={s:G.score,p:{...q.st.prac},h:q.hist[0].label,r:q.hist[0].res,co:!!window.CL};again();o.v=[G.mode,G.o.n,G.o.v];throwDart({n:20,m:3},'tap');throwDart({n:20,m:2},'tap');throwDart({n:20,m:1},'tap');o.j=judge().sum;o.sum=$('sumL').textContent;o.t=document.querySelector('#pInfo').textContent.replace(/\u00a0/g,' ');G=null;runde(20,3,5);o.d={...q.st.prac};go('profile');o.pr=document.getElementById('app').textContent.includes('Doppel mit Punkten · D20');return o});
 ok(r.pr,'Bestwert steht im Profil');eq(r.s,11,'3 Doppel und 5 einfache sind 11 Punkte');eq(r.p,{dp20:11},'Eigener Bestwert');eq(r.d,{dp20:11,df20:3},'Der Bestwert vom Doppel-Fokus bleibt getrennt');eq(r.v,['dfocus',20,'p'],'Nochmal behält die Punkte');eq([r.j,r.sum],[3,'Punkte'],'Die Dreifache zählt nicht');ok(/3 Punkte$/.test(r.t),'Kopfzeile zählt Punkte',r.t);ok(/mit Punkten/.test(r.h)&&r.r==='11 von 60 Punkten','Verlauf',[r.h,r.r]);
 const u=await E(()=>{frisch();const q=me();delete q.st.prac.dp20;runde(20,1);runde(20,1);const vor=JSON.stringify(q.st.coach.tag);unpay(G);const l=q.st.coach.tag.l.length;recordGame(G);return[l,q.st.coach.tag.l.length,JSON.parse(vor).l.length]});eq(u,[1,2,2],'Zurückgenommen ist der Eintrag weg, danach zählt er einmal')}
/* Was an den Server geht, passt zu seinen Regeln: Übung und Schlüssel nur Buchstaben, Ziffern und _, Wert eine Zahl */
{const r=await E(()=>{frisch();runde(20,2,2,'p');return[G.mode,MODES.dfocus.res(G)]});ok(/^[a-z0-9_]{1,24}$/.test(r[0])&&/^\w{1,24}$/.test(r[1].key)&&r[1].v===6&&r[1].txt.length<=80,'Server kennt die Form',r)}

/* Pause */
{const r=await E(()=>{frisch();const q=me(),o={};runde(20,1);runde(20,1);o.a=Schritt.leiste(G);runde(20,1,2,'p');o.b=Schritt.leiste(G);runde(10,1);o.b2=Schritt.amStueck(q);runde(10,1);o.c=Schritt.leiste(G);o.n=Schritt.amStueck(q);vor(11*6e4);o.d=Schritt.amStueck(q);runde(10,1);o.e=Schritt.amStueck(q);return o});
 ok(!/am Stück/.test(r.a),'60 Pfeile: kein Hinweis');ok(/Schon 90 Pfeile am Stück/.test(r.b)&&!/cspause/.test(r.b),'90 Pfeile: nur ein Hinweis',r.b);eq([r.b2,r.n],[120,150],'Pfeile gezählt');
 ok(/150 Pfeile am Stück/.test(r.c)&&/Mach kurz Pause/.test(r.c)&&/Danach: Bob(&#39;|'|’)s 27, alle Doppel der Reihe nach\./.test(r.c)&&/btn-acc" data-act="cspause"/.test(r.c),'150 Pfeile: Pause zuerst',r.c);eq([r.d,r.e],[0,30],'Zehn Minuten Ruhe fangen neu an');
 const w=await E(()=>{frisch();for(let i=0;i<5;i++)runde(20,1);go('summary');const o=[];document.querySelector('.cs-bar [data-act=csgo]').click();o.push(G.over===null,Schritt.amStueck(me()));noch(1,1);o.push(/cspause/.test(Schritt.leiste(G)));return o});eq(w,[true,0,false],'„Weiter“ fragt nicht gleich wieder')}

/* Leiste unter der Auswertung */
{await E(()=>{frisch();runde(20,1,15);go('summary')});let t=await p.innerText('.cs-bar');ok(/Als Nächstes\s+Noch mal Doppel 20\s+Ein Durchgang/.test(t)&&/Etwas anderes/.test(t),'Leiste nach einem Durchgang',t);
 await p.click('.cs-bar .btn-acc');eq(await E(()=>[G.over,G.o.n,G.o.v||'',view]),[null,20,'','game'],'Los: dasselbe noch einmal');
 await E(()=>{noch(1,16);go('summary')});t=await p.innerText('.cs-bar');ok(/Doppel 20 mit Punkten/.test(t)&&/Noch mal/.test(t),'Leiste nach zwei',t);
 ok(await E(()=>{const r=[...document.querySelectorAll('.cs-kn button')].map(e=>e.getBoundingClientRect());return r.length===2&&r.every(q=>q.height>=44&&q.right<=innerWidth)&&document.documentElement.scrollWidth<=innerWidth}),'Zwei Knöpfe passen aufs iPhone');
 await p.click('.cs-bar .btn-acc');eq(await E(()=>[G.o.n,G.o.v]),[20,'p'],'Los startet „mit Punkten“');ok(await E(()=>!!document.querySelector('.tr-wurf')),'Auch hier steht der Coach');
 await E(()=>{noch(2,9);go('summary')});t=await p.innerText('.tr-ek');ok(/13 Punkte/i.test(t),'Auswertung in Punkten',t);await p.click('.cs-bar [data-act=again]');eq(await E(()=>[G.over,G.o.v]),[null,'p'],'Noch mal geht immer');
 await E(()=>{noch(2,9);SET.coach='leise';go('summary')});ok(await E(()=>!document.querySelector('.cs-bar small')&&!!document.querySelector('.cs-bar .btn-acc')),'Leise: Schritt ohne Begründung');
 await E(()=>{SET.coach='aus';go('summary')});ok(await E(()=>!document.querySelector('.cs-bar')&&!!document.querySelector('.sp-los [data-act=again]')),'Aus: Leiste wie bisher');await E(()=>{SET.coach='an'});
 ok(await E(()=>{const q=me();startGame('x01',{start:101,out:1,legs:1},[{kind:'p',pid:q.id,name:q.name}]);const g=G;G.over=0;const r=Schritt.leiste(g);G=null;return r===null}),'Im Spiel ändert sich nichts')}

/* Tagesplan läuft mit */
{const r=await E(()=>{frisch();const q=me(),c=q.coins,o={};runde(20,1,3);o.a=Schritt.liste(q).map(i=>[!!i.ok,i.name,i.klein]);o.n=coachPlan(q).items.filter(i=>i.done).length;runde(20,1,3);o.n2=coachPlan(q).items.filter(i=>i.done).length;o.b=Schritt.liste(q).map(i=>[!!i.ok,i.name,i.klein]);
   runde(20,1,3,'p');o.n3=coachPlan(q).items.filter(i=>i.done).length;o.t0=q.st.coach.days||0;runde(10,1,3);o.t1=q.st.coach.days;runde(10,1,3);runde(8,1,3);o.t2=q.st.coach.days;o.p=coachPlan(q).paid;o.f=Schritt.liste(q).map(i=>i.name);return o});
 eq(r.f,['Doppel-Fokus D20','Doppel 20 mit Punkten','Doppel-Fokus D10'],'Geübtes in der richtigen Reihenfolge');
 eq([r.n,r.n2,r.n3],[1,1,2],'Selbst gewählt zählt, Wiederholen nicht doppelt');eq(r.a[0],[true,'Doppel-Fokus D20','1 Durchgang, 1 Treffer. Noch einer'],'Erste Zeile nach einem Durchgang');
 eq(r.b,[[true,'Doppel-Fokus D20','2 Durchgänge, 2 Treffer'],[false,'Doppel 20 mit Punkten','Als Nächstes'],[false,'Doppel-Fokus D10','Danach. Triffst du bei 40 Rest die einfache 20, bleibt Doppel 10.']],'Liste wie im Entwurf');
 eq([r.t0+1,r.t1,r.p],[r.t1,r.t2,true],'Plan geschafft zählt genau einmal am Tag');
 const v=await E(()=>{frisch();const q=me();runde(3,0,0,'','tap');return[coachPlan(q).items.map(i=>i.mode),Schritt.tag(q).l.length]});ok(v[1]===1,'Auch ein Durchgang ohne Treffer steht im Tagebuch',v)}

/* Trainingsseite kennt den Tag */
{await E(()=>{frisch();runde(20,1,15);runde(20,1,16);go('train')});ok(/Doppel 20,\s+jetzt mit Punkten\./.test(await p.innerText('.tr-blase'))&&/Heute 2 Treffer bei 60 Pfeilen, 33 in der 20\. Doppel zählt 2, die einfache 20 zählt 1\./.test(await p.innerText('.tr-neben')),'Er schlägt das Nächste vor',await p.innerText('.tr-start'));
 ok(/Dein Tag/i.test(await E(()=>document.querySelector('.coachplan').textContent)),'Die Karte heißt „Dein Tag“');await p.click('.tr-los');eq(await E(()=>[G.mode,G.o.n,G.o.v]),['dfocus',20,'p'],'Los startet genau das');
 await E(()=>{G=null;runde(20,8);runde(20,8);go('train')});await E(()=>{frisch();runde(20,8);runde(20,8);go('train')});ok(/Als Nächstes\s+Bob.s 27/.test(await p.innerText('.tr-blase')),'Bob’s 27 auf der Trainingsseite')}

/* Nächster Tag: ein Durchgang, dann der Plan */
{const r=await E(()=>{frisch();const q=me();runde(20,1);runde(20,1);vor(864e5);G=null;const o={leer:Schritt.naechster(q),n:Schritt.heute(q).n,s:Schritt.heute(q).seite};vor(864e5);o.spaeter=Schritt.heute(q).n;coachPlan(q).items=[{id:'scoring',mode:'scoring',o:{},name:'Scoring 30',why:'x',done:false},{id:'b',mode:'bull',o:{},name:'Bull',why:'x',done:false},{id:'c',mode:'halve',o:{},name:'H',why:'x',done:false}];runde(20,1);o.d=dran();vor(864e5);o.vorbei=Schritt.tag(q).erst;return o});
 eq([r.leer,r.n,r.spaeter],[null,20,20],'Am nächsten Tag zuerst das gleiche Doppel');eq(r.s,'Zuletzt 60 Pfeile auf Doppel 20. Heute reicht ein Durchgang.','Und er sagt es');eq(r.d,['scoring',0,''],'Danach der Plan statt noch einmal');eq(r.vorbei,0,'Am Tag darauf ist es vorbei')}

/* Übersprungene Pfeile waren nie geworfen, auch nicht am nächsten Tag und nicht in halb gefüllten Aufnahmen */
{const n=await seite(),r=await n.evaluate(()=>{const q=me(),teil=(auf,je)=>{startGame('dfocus',{n:20},[{kind:'p',pid:q.id,name:q.name}]);for(let i=0;i<10;i++){if(i<auf)for(let k=0;k<je;k++)throwDart({n:3,m:1},'tap');next()}},o=[];
  frisch();teil(5,3);teil(5,3);o.push(Schritt.amStueck(q));vor(864e5);G=null;o.push(Schritt.heute(q).seite);frisch();teil(10,1);o.push(Schritt.amStueck(q));return o});
 eq(r,[30,'Zuletzt 30 Pfeile auf Doppel 20. Heute reicht ein Durchgang.',10],'Nur geworfene Pfeile werden genannt');await n.context().close()}

/* Alte und kaputte Stände */
{const r=await E(()=>{const q=me(),o=[];G=null;q.st.coach={base:{},fixed:{},days:3,plan:{d:dayKey(),paid:false,items:[{id:'dfocus',mode:'dfocus',o:{n:12},name:'Doppel-Fokus D12',why:'Doppel üben lohnt sich',done:true},{id:'scoring',mode:'scoring',o:{},name:'Scoring 30',why:'Grundlagen',done:false},{id:'quiz',mode:'quiz',o:{},name:'Checkout-Quiz',why:'Grundlagen',done:false}]}};
   go('train');o.push(document.querySelector('.tr-blase').textContent,Schritt.liste(q),coachPlan(q).items.map(i=>!!i.done).join());
   q.st.coach.plan.items[0].done=false;runde(12,2);o.push(coachPlan(q).items.map(i=>!!i.done).join(),q.st.coach.days);
   for(const t of['x',5,[],{d:dayKey()},{d:dayKey(),l:'x'},{d:'2020-01-01',l:[null,7,{}]},{erst:'q'}]){q.st.coach.tag=t;q.st=cleanStats(q.st);go('train');go('home');o.push(Schritt.heute(q).n>0)}return o});
 ok(/Als Nächstes.*Scoring 30/.test(r[0]),'Doppel schon abgehakt: nicht noch einmal vorschlagen',r[0]);eq(r.slice(1,5),[null,'true,false,false','true,false,false',3],'Alter Plan bleibt stehen und zählt weiter');ok(r.slice(5).every(Boolean),'Kaputtes Tagebuch stört nicht',r.slice(5));
}
{const n=await seite();await n.evaluate(()=>{frisch();runde(20,1);runde(20,1);saveP()});await n.waitForTimeout(1500);await n.reload();await n.waitForFunction(()=>window.Schritt&&me());eq(await n.evaluate(()=>{const s=Schritt.naechster(me());return[s.o.n,s.o.v]}),[20,'p'],'Nach dem Neuladen derselbe Schritt');await n.context().close()}

{const n=await seite(),r=await n.evaluate(()=>{frisch();const q=me(),B='<img src=x class=boese>',g={m:'dfocus',n:20,t0:1,t:2,w:30,h:1,f:5,x:'1 von 30 Treffern',a:0},o=[];
  for(const e of[{n:B},{n:21},{n:'20'},{m:B},{m:'toString'},{v:B},{h:B},{w:null},{x:5},{n:undefined}]){q.st.coach.tag={d:dayKey(),l:[{...g},{...g,...e}],erst:B,erstW:B};q.st=cleanStats(q.st);go('train');const t=Schritt.tag(q);o.push(t.l.length,t.erst,document.querySelectorAll('.boese').length)}
  q.st.coach.tag={d:dayKey(),l:[],erst:20,erstW:B};go('train');o.push(document.querySelectorAll('.boese').length);
  q.st.coach.tag={d:dayKey(),l:[{...g,x:B}],erst:0};q.st.coach.plan.items[0]={id:'a',mode:'dfocus',o:{n:20},name:B,why:B,done:true};q.st.coach.plan.items[1]={id:'b',mode:'scoring',o:{n:'"><img class=boese>',v:'"><img class=boese>'},name:B,why:B,done:false};go('train');o.push(document.querySelectorAll('.boese').length);return o});
 eq(r,[...Array(10).fill([1,0,0]).flat(),0,0],'Fremde Einträge fliegen raus, saubere bleiben, Text wird nie zu Bauteilen');await n.context().close()}

/* Ansehen verändert den Spieler nicht: Nur eine beendete Übung und die Antwort auf „Pause“ schreiben */
{const n=await seite(),r=await n.evaluate(()=>{const q=me(),o=[],gleich=()=>{coachPlan(q);quests(q);const v=JSON.parse(JSON.stringify(q));for(const s of['train','home','train'])go(s);Schritt.heute(q);Schritt.liste(q);Schritt.amStueck(q);return Object.keys({...v,...q}).filter(k=>JSON.stringify(v[k])!==JSON.stringify(q[k])).join()};
  frisch();delete q.st.coach.tag;o.push(gleich());runde(20,1);runde(20,1);G=null;o.push(gleich());vor(864e5);o.push(gleich(),Schritt.heute(q).n,q.st.coach.tag.l.length);return o});eq(r,['','','',20,2],'Nur ansehen schreibt nichts');await n.context().close()}

/* Ohne Richtung im Wurfbild: kein Lob, kein Tadel. Keine Gedankenstriche, keine Behauptung über Fortschritt */
{const t=await E(()=>['H','J'].map(w=>{const s=Wurf.satz({reif:true,n:60,muster:[]},w);return[s.kopf,s.klein]}));eq(t,[['Keine klare Richtung.','Die Pfeile streuen ums Feld.'],['Keine klare Richtung.','Die Pfeile streuen ums Feld.']],'Neuer Satz bei beiden');
 const s=await (await fetch(URL+'js/schritt.js')).text(),w=[...s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'').matchAll(/'([^']*)'|`([^`]*)`/g)].map(m=>m[1]||m[2]||'').join(' ');ok(!/[–—]|besser geworden|verbessert|Ellbogen|Kraft|weil du/i.test(w),'Texte ehrlich und ohne Gedankenstriche')}
{const q=await seite(1180,820);await q.evaluate(()=>{frisch();runde(20,1,15);runde(20,1,16);go('summary')});ok(await q.evaluate(()=>{const t=document.querySelector('.cs-bar .sp-was').getBoundingClientRect(),k=document.querySelector('.cs-kn').getBoundingClientRect();return k.left>=t.right-1&&document.documentElement.scrollWidth<=innerWidth}),'iPad: Knöpfe rechts neben dem Text');await q.context().close()}
eq(fehler,[],'Keine Fehler in der Konsole');await b.close();console.log(`${gut} gut, ${schlecht} schlecht`);process.exit(schlecht?1:0)})();
