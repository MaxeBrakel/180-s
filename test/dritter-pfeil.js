// Berichtigen und dabei ziehen: Die Aufnahme ist voll, ein Pfeil ist zum Ändern angetippt, und die Kamera sieht schon das Ziehen.
// Die Korrektur gehört zu dem, der geworfen hat, und die Aufnahme zählt genau einmal. Ein Gerät und online hier, ein und zwei Geräte mit gerenderter Scheibe über den Aufbau von test/nicht-erkannt.js
// Aufruf: node test/dritter-pfeil.js http://localhost:8099/ [spiel|kamera]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),netz=require('./online-nachbildung.js')();const U=process.argv[2]||'http://localhost:8099/',WAS=process.argv[3]||'beide';
let f=0,n=0;const eq=(a,b,t)=>{const g=JSON.stringify(a)===JSON.stringify(b);g?n++:f++;console.log((g?'  ok   ':'  FEHLER ')+t+(g?'':`: ist ${JSON.stringify(a)}, soll ${JSON.stringify(b)}`))};
async function spiel(){const b=await chromium.launch(),errs=[];
  const seite=async(name,w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',reducedMotion:'reduce'});await netz.anschliessen(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());
    await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,nah:false}))});
    await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online);return p};
  const warte=(p,ms)=>p.waitForTimeout(ms),cam=(p,n,m,erst)=>p.evaluate(([n,m,erst])=>{const[x,y]=aimPoint({n,m});camDart({n,m,x,y,conf:.95},!!erst,{})},[n,m,erst]);
  const tipp=(p,n,m)=>p.evaluate(([n,m])=>throwDart({n,m},'tap'),[n,m]),waehl=(p,i)=>p.evaluate(i=>ACT.sel({dataset:{i}}),i),zieh=(p,i={n:3,hand:500,rest:false})=>p.evaluate(i=>Cam.gezogen(i),i);
  const lage=p=>p.evaluate(()=>({dran:cur().name,rest:G.ps.map(q=>q.rem),jetzt:G.turn.map(lab).join(' '),log:G.log.map(lab).join(' '),sel}));
  const p=await seite('Maxi',390,844);
  const los=async(rem=501)=>{await p.evaluate(rem=>{closeModal();startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]);G.ps[0].rem=rem;saveG();updPlay()},rem);await warte(p,200)};
  const drei=async(q,l=[[20,3],[20,3],[5,1]])=>{for(const[n,m]of l){await cam(q,n,m);await warte(q,60)}};
  console.log('Ein Gerät');
  for(const[t,i]of[['Hand gesehen',{n:3,hand:500,rest:false}],['ohne Angabe',undefined]]){await los();await drei(p);await waehl(p,2);await p.evaluate(i=>i?Cam.gezogen(i):Cam.gezogen(),i);await warte(p,900);
    eq(await lage(p),{dran:'Maxi',rest:[501,501],jetzt:'T20 T20 5',log:'',sel:2},t+': Auswahl offen, die Aufnahme wartet');await tipp(p,20,1);await warte(p,900);
    eq(await lage(p),{dran:'Tom',rest:[361,501],jetzt:'',log:'T20 T20 20',sel:null},t+': Die 20 zählt für Maxi, dann ist Tom dran')}
  await los();await drei(p);await waehl(p,0);for(let i=0;i<3;i++)await zieh(p);await tipp(p,1,3);await warte(p,1200);eq(await lage(p),{dran:'Tom',rest:[433,501],jetzt:'',log:'T1 T20 5',sel:null},'erster Pfeil berichtigt, dreimal gezogen gemeldet: genau einmal gebucht');
  await los();await drei(p);await waehl(p,2);await zieh(p);await warte(p,500);await waehl(p,2);await warte(p,900);eq(await lage(p),{dran:'Tom',rest:[376,501],jetzt:'',log:'T20 T20 5',sel:null},'Auswahl ohne Änderung geschlossen: gebucht wie erkannt');
  await los();await drei(p);await waehl(p,2);await zieh(p);await p.click('#bNext');await warte(p,900);eq(await lage(p),{dran:'Tom',rest:[376,501],jetzt:'',log:'T20 T20 5',sel:null},'„Weiter“ von Hand bucht genau einmal');
  await los();await drei(p);await waehl(p,2);await zieh(p);await warte(p,2700);await cam(p,19,1,true);await warte(p,900);eq(await lage(p),{dran:'Tom',rest:[376,501],jetzt:'19',log:'T20 T20 5',sel:null},'Auswahl liegen geblieben, Tom wirft: Sein Pfeil geht nicht verloren');
  await los(50);await drei(p,[[20,1],[20,3]]);await waehl(p,1);await zieh(p,{n:2,hand:500,rest:false});await tipp(p,20,1);await warte(p,1200);eq(await lage(p),{dran:'Maxi',rest:[50,501],jetzt:'20 20',log:'',sel:null},'doch nicht überworfen: Maxi hat noch einen Pfeil');await cam(p,5,2);await warte(p,100);eq((await lage(p)).jetzt,'20 20 D5','und darf ihn werfen');
  await los();await drei(p);await zieh(p);await warte(p,300);eq(await lage(p),{dran:'Tom',rest:[376,501],jetzt:'',log:'T20 T20 5',sel:null},'ohne Berichtigen geht es sofort weiter');await p.close();
  console.log('Online');
  const a=await seite('Lena',390,844),c=await seite('Ben',1180,820);await a.evaluate(()=>go('online'));await a.click('[data-act=onCreate]');await a.waitForFunction(()=>Online.state().conn==='on');const code=await a.evaluate(()=>Online.state().code);
  await c.goto(U+'?join='+code);await a.waitForFunction(()=>Online.state().room.order.length===2,null,{timeout:15000});for(const[k,v]of[['start','501'],['first','list'],['clock','0']])await a.click(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`);await a.click('[data-act=onStart]');for(const q of[a,c])await q.waitForFunction(()=>view==='game'&&G?.online);
  let rest=[501,501];for(const[wer,w,g,i]of[['Lena, sie leitet',a,c,0],['Ben, der Gast',c,a,1]]){await w.waitForFunction(()=>Online.state().mine);await warte(w,500);await drei(w);await waehl(w,2);await zieh(w);await warte(w,1200);eq([(await lage(w)).rest,(await lage(g)).rest,(await lage(w)).sel],[rest,rest,2],wer+': nichts abgeschickt, solange die Auswahl offen ist');
    await tipp(w,20,1);await g.waitForFunction(()=>Online.state().mine,null,{timeout:8000}).catch(()=>{});await warte(w,700);rest=rest.map((r,k)=>k===i?361:r);const[x,y]=[await lage(w),await lage(g)];eq([x.rest,y.rest,x.jetzt,y.jetzt],[rest,rest,'',''],wer+': Die 20 zählt auf beiden Geräten für den Werfer, genau einmal')}
  eq(errs,[],'keine Seitenfehler');await b.close()}
// Ein und zwei Geräte mit gerenderter Scheibe: Aufbau aus test/nicht-erkannt.js, nur der Ablauf ist ein anderer
function kamera(){const q=fs.readFileSync(path.join(__dirname,'nicht-erkannt.js'),'utf8'),von=q.indexOf("    console.log(' Nichts gesehen, mit dem Knopf eingetragen');"),bis=q.lastIndexOf('}',q.indexOf("if(WAS!=='zwei')await lauf"));if(von<0||bis<0)throw Error('Aufbau in nicht-erkannt.js hat sich geändert');
  const ablauf=`    const a=P(20,3),b=P(5,3),c=P(1,1);await zeig([a]);await ist(['T20'],'erster Pfeil');await ruhe();await zeig([a,b]);await ist(['T20','T5'],'zweiter Pfeil');await ruhe();await zeig([a,b,c]);await ist(['T20','T5','1'],'dritter Pfeil');await ruhe();
    const st=()=>p.evaluate(()=>[cur().name,G.ps[0].rem,G.turn.map(lab).join(' ')]);await p.evaluate(()=>ACT.sel({dataset:{i:2}}));await zeig([]);await sleep(4500);ok(J(await st())===J(['Maxi',501,'T20 T5 1']),'Auswahl offen und gezogen: wartet '+J(await st()));
    await p.evaluate(()=>throwDart({n:18,m:1},'tap'));await sleep(1200);ok(J(await st())===J(['Tom',408,'']),'die 18 zählt für Maxi, genau einmal '+J(await st()));
    await bereit();await sleep(800);await zeig([P(20,3)]);await ist(['T20'],'danach zählt Toms erster Pfeil');await p.context().close();if(ZWEI)await k.context().close();`;
  const m=new module.constructor(path.join(__dirname,'nicht-erkannt.js'),module);m.filename=m.id;m.paths=module.paths;process.argv=[process.argv[0],m.id,U,'beide'];m._compile(q.slice(0,von)+ablauf+q.slice(bis),m.id)}
(async()=>{if(WAS!=='kamera')await spiel();console.log(`${n} ok, ${f} Fehler`);if(WAS==='spiel')process.exit(f?1:0);
  const raus=process.exit;process.exit=c=>raus(c||f?1:0);kamera()})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,400));process.exit(1)});
