// Pfeil korrigieren und nachtragen ohne Scheibe (js/feldwahl.js). Aufruf: node test/feldwahl.js http://localhost:8099/
const{chromium}=require('playwright');let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))},U=process.argv[2]||'http://localhost:8099/';
(async()=>{const b=await chromium.launch(),err=[];
const auf=async(w=390,h=844)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(4000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>err.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,pfeil:1,zahlen:1,pad:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,intro:false,cheer:false}))});
 await p.goto(U,{timeout:30000});await p.waitForSelector('#eName',{timeout:30000});await p.evaluate(()=>{$('eName').value='Lena';ACT.esave();closeModal()});await p.waitForFunction(()=>me()&&window.Fehlt);
 // So liest die Kamera: mit Nummer der Lernaufnahme, damit die Korrektur dort ankommt
 await p.evaluate(()=>{window.__cam=(n,m)=>{const[x,y]=m?aimPoint({n,m}):[0,200],id=uid();REC.push({id,t:Date.now(),x,y,lab:lab({n,m}),read:lab({n,m}),status:'ohne'});throwDart({n,m,x,y,rec:id,conf:.9},'cam')}});return p};
const los=async(p,mode='x01',start=501)=>{await p.evaluate(([mode,start])=>{startGame(mode,{start,out:2,legs:3,rounds:20},[{kind:'p',pid:me().id,name:'Lena'},{kind:'g',name:'Tom'}])},[mode,start]);await p.locator('.pc-skip').click({timeout:1200}).catch(()=>0);await p.waitForTimeout(250)};
const zug=p=>p.evaluate(()=>G.turn.map(lab).join()),tipp=(p,s)=>p.click(s).then(()=>p.waitForTimeout(90)),pf=(p,i)=>tipp(p,`#turn [data-i="${i}"]`),ring=(p,r)=>tipp(p,`#feldwahl [data-fwr="${r}"]`),zahl=(p,n)=>tipp(p,`#feldwahl [data-fw="${n}"]`);
const p=await auf();await los(p);
await p.evaluate(()=>{__cam(20,3);__cam(17,1);__cam(20,1)});await pf(p,0);
ok(await p.locator('#feldwahl').isVisible().catch(()=>false),'Pfeil angetippt: Tasten sind sofort da');if(!await p.locator('#feldwahl').count()){console.log('kein Feld, Rest nicht prüfbar');await b.close();process.exit(1)}
ok(await p.locator('#feldwahl [data-fwr="1"]').getAttribute('aria-pressed')==='true','Einfach ist vorgewählt');
await ring(p,3);await zahl(p,3);ok(await zug(p)==='T3,17,20'&&!await p.locator('#feldwahl').count(),'Triple und 3 trägt T3 ein',await zug(p));
await pf(p,1);ok(await p.locator('#feldwahl [data-fwr="1"]').getAttribute('aria-pressed')==='true','beim nächsten Pfeil wieder Einfach');await zahl(p,19);ok(await zug(p)==='T3,19,20','zweiter Pfeil gleich danach mit einem Tipp',await zug(p));
await pf(p,2);await pf(p,0);await zahl(p,5);ok(await zug(p)==='5,19,20','anderen Pfeil gewählt: der zählt',await zug(p));
ok(await p.evaluate(()=>G.turn.every(d=>{const h=hitAt(d.x,d.y);return h.n===d.n&&h.m===d.m})),'der Ring liegt bei jedem Pfeil im richtigen Feld, auch weit weg',await p.evaluate(()=>G.turn));
ok(await p.evaluate(()=>{const d=G.turn[1],a=aimPoint({n:17,m:1}),e=(x,y)=>Math.hypot(x-a[0],y-a[1]),i=e(d.x,d.y);for(let x=-168;x<169;x+=4)for(let y=-168;y<169;y+=4){const h=hitAt(x,y);if(h.n===19&&h.m===1&&e(x,y)<i-4)return false}return true}),'und zwar an der Stelle, die der Kamera am nächsten liegt');
ok(await p.evaluate(()=>REC.slice(-3).map(r=>r.status+':'+(r.fix||'')).join()==='korrigiert:5,korrigiert:19,ohne:'),'die Lernaufnahmen kennen die richtigen Felder',await p.evaluate(()=>REC.slice(-3)));
// Bull, 25, Daneben
await pf(p,0);await zahl(p,50);await pf(p,1);await zahl(p,25);await pf(p,2);await zahl(p,0);ok(await zug(p)==='Bull,25,Miss'||/^Bull,25,/.test(await zug(p)),'Bull, 25 und Daneben',await zug(p));await pf(p,0);await ring(p,3);ok(await p.locator('#feldwahl [data-fw="25"]').isDisabled()&&await p.locator('#feldwahl [data-fw="50"]').isDisabled(),'Triple Bull gibt es nicht');
await tipp(p,'#fixSheet [data-fx=weg]');ok(await p.evaluate(()=>G.turn.length)===2,'Kein Pfeil nimmt genau diesen heraus');
// Doppeltipp fällt nicht auf die Scheibe durch
await pf(p,0);{const r=await p.locator('#feldwahl [data-fw="9"]').boundingBox();await p.mouse.dblclick(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(150);ok(await p.evaluate(()=>G.turn.length)===2&&/^9,/.test(await zug(p)),'Doppeltipp trägt keinen Pfeil zusätzlich ein',await zug(p))}
// Scheibe und gemerkte Wahl
await pf(p,0);await tipp(p,'[data-act=fwArt]');ok(!await p.locator('#feldwahl').count()&&await p.evaluate(()=>{const r=$('board').getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#board')!=null}),'ein Tipp zur Scheibe');await p.waitForTimeout(500);{const r=await p.locator('#board').boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(120)}ok(/^Bull,/.test(await zug(p)),'Scheibe geht wie bisher',await zug(p));
await p.reload();await p.waitForFunction(()=>window.Fehlt&&G);await p.evaluate(()=>{go('game')});await p.waitForTimeout(300);await pf(p,0);ok(!await p.locator('#feldwahl').count(),'nach dem Neuladen: Scheibe gemerkt');await tipp(p,'[data-act=fwArt]');ok(await p.locator('#feldwahl').count()===1,'und wieder zurück');
await p.evaluate(()=>{sel=null;updPlay()});
// Doppelquote geht mit
await p.evaluate(()=>{window.__cam=(n,m)=>{const[x,y]=m?aimPoint({n,m}):[0,200];throwDart({n,m,x,y},'cam')}});
await los(p,'x01',40);await p.evaluate(()=>__cam(20,1));await pf(p,0);await ring(p,2);await zahl(p,20);ok(await p.evaluate(()=>JSON.stringify(G.dbl?.[0]?.[20]))==='[1,1]'&&await p.evaluate(()=>judge().win),'aus 20 wird D20: Finish und Doppelquote stimmen',await p.evaluate(()=>G.dbl));
// Summe eintippen eingeschaltet
await los(p);await p.evaluate(()=>{SET.pad=true;__cam(20,3);__cam(5,1);__cam(1,1)});await pf(p,1);ok(await p.locator('#feldwahl').isVisible()&&!await p.locator('#pad').count(),'auch bei „Summe eintippen“ geht es über die Tasten');await ring(p,3);await zahl(p,20);ok(await zug(p)==='T20,T20,1','und trägt ein',await zug(p));await p.evaluate(()=>{SET.pad=false;updPlay()});
// Zwei falsche Pfeile in der vorigen Aufnahme
await los(p);await p.evaluate(()=>{__cam(20,1);__cam(20,1);__cam(20,1);next()});await p.waitForTimeout(200);ok(await p.evaluate(()=>G.cur)===1,'Tom ist dran');await tipp(p,'#letzte [data-act=zulPf][data-i="0"]');await ring(p,3);await zahl(p,19);await p.waitForTimeout(900);ok(await p.evaluate(()=>G.cur)===0,'nach dem ersten bleibt Zeit für den zweiten');await pf(p,1);await p.waitForTimeout(2300);await ring(p,3);await zahl(p,18);
await p.waitForFunction(()=>G.cur===1,null,{timeout:4000}).catch(()=>0);ok(await p.evaluate(()=>G.cur===1&&G.ps[0].rem===501-57-54-20),'beide geändert, dann geht es von selbst bei Tom weiter',await p.evaluate(()=>[G.cur,G.ps[0].rem]));
// Fehlender Pfeil mit Kamera
await los(p);await p.evaluate(()=>{Cam.on=true;Cam.st='bereit';if(window.CamLicht)CamLicht.lage=()=>({f:'gruen'});__cam(20,3);SET.feld=undefined;updPlay();Fehlt.knopf()});await tipp(p,'#fehltK');ok(await p.locator('#fehltT').count()===1,'Pfeil fehlt: die Scheibe wie bisher');await tipp(p,'#fehltT [data-act=fehltArt]');ok(await p.locator('#fehltZ').isVisible(),'ein Tipp auf Zahlen');
await tipp(p,'#fehltZ [data-fwr="3"]');await tipp(p,'#fehltZ [data-fw="3"]');ok(await zug(p)==='T20,T3'&&await p.evaluate(()=>$('modal').hidden&&!!G.turn[1].hb),'T3 nachgetragen',await zug(p));
ok(await p.evaluate(()=>{const d=G.turn[1],h=hitAt(d.x,d.y);return h.n===3&&h.m===3&&(G.co?.[0]||[]).length===1}),'mit einer Stelle im Feld, die der Coach nicht als Wurfgenauigkeit zählt',await p.evaluate(()=>[G.turn,G.co]));
ok(await p.evaluate(()=>Cam.dupe({n:3,m:3,x:G.turn[1].x+3,y:G.turn[1].y},{p:0,on:Date.now()-3000,of:[],r:null}))===true,'liest die Kamera ihn doch noch, zählt er nicht doppelt');
await p.waitForTimeout(500);await tipp(p,'#fehltK');ok(await p.locator('#fehltZ').isVisible(),'die Wahl ist gemerkt');await tipp(p,'#fehltF [data-act=fehltArt]');ok(await p.locator('#fehltT').count()===1,'und zurück zur Scheibe');await tipp(p,'[data-act=fehltZu]');
// Nachtragen beim Vorigen
await p.evaluate(()=>{SET.feld='zahl';Nachtrag.weiter()});await p.waitForTimeout(300);await tipp(p,'[data-act=ntRein]');ok(await p.locator('#fehltZ').isVisible(),'Nachtragen beim Vorigen: Tasten');await tipp(p,'#fehltF [data-act=fehltArt]');await tipp(p,'#fehltT [data-act=fehltArt]');await tipp(p,'#fehltZ [data-fw="7"]');ok(await p.evaluate(()=>G.cur===1&&G.ps[0].rem===501-60-9-7),'die 7 steht beim Vorigen, auch nach Hin und Her',await p.evaluate(()=>[G.cur,G.ps[0].rem]));
await p.evaluate(()=>{Cam.on=false});await p.context().close();
// Letzte Aufnahme berichtigt, da wirft schon der Nächste: Sein erster Pfeil zählt für ihn, auch wenn noch eine Auswahl offen ist
{const p=await auf(),vor=async()=>{await los(p);await p.evaluate(()=>{Cam.on=true;Cam.st='bereit';if(window.CamLicht)CamLicht.lage=()=>({f:'gruen'});SET.feld='zahl';__cam(20,3);__cam(17,1);__cam(20,1);next()});await p.waitForTimeout(100)},kam=()=>p.evaluate(()=>{const[x,y]=aimPoint({n:19,m:3});camDart({n:19,m:3,x,y,conf:.9},true,null)}),st=()=>p.evaluate(()=>[G.cur,G.ps[0].rem,G.turn.map(lab).join()]);
 for(const ms of[300,1200,1800]){await vor();await p.evaluate(()=>{ACT.zulPf({dataset:{i:1}});throwDart({n:5,m:1,...(([x,y])=>({x,y}))(aimPoint({n:5,m:1}))},'tap')});await p.waitForTimeout(ms);await kam();const r=await st();ok(r.join()==='1,416,T19',`der Nächste wirft ${ms} ms nach dem Berichtigen: sein Pfeil zählt`,r)}
 await vor();await p.evaluate(()=>{ACT.zulPf({dataset:{i:1}});throwDart({n:5,m:1},'tap');sel=0;updPlay()});await p.waitForTimeout(500);await kam();ok((await st()).join()==='1,416,T19','auch wenn schon der zweite Pfeil gewählt ist',await st());
 // Den ersten Pfeil hat die Kamera übersehen: Der zweite kommt ohne „erster“ und zählt trotzdem für den Nächsten
 await vor();await p.evaluate(()=>{ACT.zulPf({dataset:{i:1}});throwDart({n:5,m:1},'tap')});await p.waitForTimeout(700);await p.evaluate(()=>{const[x,y]=aimPoint({n:19,m:3});camDart({n:19,m:3,x,y,conf:.9},false,null)});ok((await st()).join()==='1,416,T19','erster Pfeil des Nächsten nicht gesehen: der zweite zählt für ihn',await st());
 // Pfeil fehlt: Solange das Fenster offen ist, schaltet nichts weiter. Danach geht es von selbst weiter
 for(const art of['zahl','scheibe']){await vor();await p.evaluate(a=>{SET.feld=a;ACT.zulPf({dataset:{i:2}});sel=null;G.turn.length=2;updPlay();Fehlt.zeig()},art);await p.waitForTimeout(2800);ok((await st())[0]===0,`Pfeil fehlt, ${art}: wartet beim Vorigen, solange offen ist`,await st());
  if(art==='zahl')await tipp(p,'#fehltZ [data-fw="7"]');else await p.evaluate(()=>{const[x,y]=aimPoint({n:7,m:1});throwDart({n:7,m:1,x,y},'tap')});ok(await zug(p)==='T20,17,7',`${art}: die 7 steht beim Vorigen`,[await zug(p),await st()]);
  await p.waitForTimeout(2900);ok((await st()).join()==='1,417,',`${art}: danach geht es von selbst weiter`,await st())}
 await p.context().close()}
// Größen, X01 und Cricket
for(const[w,h]of[[320,568],[375,667],[390,844],[667,375],[844,390],[820,1180],[1180,820]])for(const mode of['x01','cricket']){const q=await auf(w,h);await los(q,mode);await q.evaluate(()=>{__cam(20,3);__cam(17,1);__cam(20,1)});await q.waitForTimeout(150);await pf(q,1);await q.waitForTimeout(350);
 const r=await q.evaluate(()=>{const R=e=>e.getBoundingClientRect(),B=[...document.querySelectorAll('#feldwahl button')],t=R($('turn')),x=R($('feldwahl')),s=R($('fixSheet')),frei=e=>{const r=R(e);return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e};
  return{n:B.length,klein:B.filter(e=>R(e).width<43.5||R(e).height<43.5).length,text:B.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),verdeckt:B.filter(e=>!e.disabled&&!frei(e)).map(e=>e.textContent),turn:[...$('turn').querySelectorAll('button')].filter(e=>!frei(e)).length,drin:x.left>=0&&x.right<=innerWidth&&x.bottom<=innerHeight,breit:document.documentElement.scrollWidth<=innerWidth,weiter:frei($('bNext'))}});
 ok(r.n===26&&!r.klein&&!r.text.length&&!r.verdeckt.length&&!r.turn&&r.drin&&r.breit&&r.weiter,`${w}x${h} ${mode}: alle Tasten groß und frei`,r);await zahl(q,16);ok(await zug(q)==='T20,16,20',`${w}x${h} ${mode}: 16 eingetragen`,await zug(q));await q.context().close()}
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(2)});
