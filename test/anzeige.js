// Kleine Anzeigefehler: Abendzeile beim Handy quer, Sieger vorn im Ergebnis, fünf und mehr Spieler auf dem kleinsten Handy, Namen am PC,
// gleich beginnende Namen, Vorlesename, Figur nach dem Verlassen des Raums, Teilen ohne Rückmeldung.
// Aufruf: node -r ./test/ohne-internet.js test/anzeige.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0,n=0;const ok=(c,t,x)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)f++},err=[],J=JSON.stringify;
(async()=>{const b=await chromium.launch();
const neu=async(w,h,netz,name='Lena')=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000,serviceWorkers:'block'});if(netz)await netz.anschliessen(c);await c.route(/supabase\.co/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1,zahlen:1,vorgabe:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,intro:false,cheer:false}));
    navigator.canShare=()=>true;window.geteilt=0;navigator.share=()=>{geteilt++;return new Promise(()=>{})}});
  await p.goto(U);await p.fill('#eName',name);await p.click('[data-act=esave]');await p.waitForFunction(()=>window.Abend&&me());
  await p.evaluate(()=>{window.g=n=>({kind:'g',name:n});window.ICH={kind:'p',pid:me().id,name:me().name};window.zug=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};
    // Ein ganzes 101-Spiel, S: wer welches Leg gewinnt
    window.spiel=(ps,S)=>{startGame('x01',{start:101,out:1,legs:Math.max(...S.map(s=>S.filter(x=>x===s).length))},ps);let n=0;while(G.over===null&&n++<99){const s=S[Math.min(G.legLog?.length||0,S.length-1)];zug(G.cur!==s?[[1,1],[1,1],[1,1]]:G.ps[s].rem===101?[[20,3],[1,1],[1,1]]:[[19,2],[1,1]])}}});return p};
const zu=p=>p.context().close(),erg=async p=>{await p.waitForFunction(()=>view==='summary');await p.waitForTimeout(700)},shot=(p,t)=>O&&p.screenshot({path:`${O}/${t}.png`});

console.log('Abendzeile und Endstand');
for(const[w,h]of[[844,390],[740,360],[667,375],[320,568],[393,852],[1440,900]]){const p=await neu(w,h);await p.evaluate(()=>spiel([ICH,g('Tom')],[0]));await erg(p);await p.evaluate(()=>spiel([ICH,g('Tom')],[0,1,1,1]));await erg(p);
  const m=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return{zeile:Math.round(r('.ab-z').bottom),leiste:Math.round(r('.fa-erg .sp-los').top),karte:Math.round(r('.hero').bottom),oben:Math.round(r('.ab-z').top),knopf:Math.round(r('.be-knopf').bottom),stand:document.querySelector('.mscore').textContent}});
  ok(m.zeile<=m.leiste&&m.karte<=m.oben&&m.knopf<=m.karte,`${w}x${h}: Abendzeile steht ganz über der Leiste und unter der Karte`,m);ok(m.stand==='3 : 1',`${w}x${h}: Spieler 2 gewinnt, der Sieger steht vorn`,m.stand);await p.waitForTimeout(2600);await shot(p,`ergebnis-${w}`);
  if(w===393){console.log('Teilen ohne Rückmeldung');await p.waitForSelector('.be-knopf:not([disabled])');await p.click('.be-knopf');await p.click('.be-knopf');ok(await p.evaluate(()=>geteilt)===1,'Doppeltipp teilt nur einmal');await p.waitForTimeout(1100);await p.click('.be-knopf');ok(await p.evaluate(()=>geteilt)===2,'das Gerät hat sich nie gemeldet: ein neuer Tipp teilt wieder',await p.evaluate(()=>geteilt));
    await p.evaluate(()=>{navigator.share=async()=>{throw new DOMException('x','InvalidStateError')}});await p.waitForTimeout(1100);const[d]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),p.click('.be-knopf')]);ok(!!d,'das Gerät hält das alte Teilen noch offen: Bild wird gespeichert');
    await p.evaluate(()=>spiel([ICH,g('Tom')],[1,0,0]));await erg(p);ok(await p.textContent('.mscore')==='2 : 1','Spieler 1 gewinnt: auch vorn');await p.evaluate(()=>spiel([ICH,g('Tom'),g('Mia')],[0,1,1]));await erg(p);ok(await p.textContent('.mscore')==='1 : 2 : 0','zu dritt bleibt die Reihenfolge der Spieler')}
  await zu(p)}

console.log('Kleinstes Handy, drei bis acht Spieler');
{const p=await neu(320,568);for(const k of[3,4,5,6,7,8])for(const[t,start]of[['Start',501],['mit Finish',101]]){
  await p.evaluate(([k,s])=>{startGame('x01',{start:s,out:2,legs:3},['Lena','Tom','Mia','Jonas','Kim','Ben','Sina','Paul'].slice(0,k).map(g));zug([[1,1],[1,1],[1,1]])},[k,start]);await p.waitForTimeout(500);
  const m=await p.evaluate(()=>{const b=$('board'),r=b.getBoundingClientRect(),F=[[.5,.02],[.5,.98],[.02,.5],[.98,.5]].map(([x,y])=>{const e=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);return e===b||b.contains(e)});return{breit:Math.round(r.width),unten:Math.round(r.bottom),frei:F,werfer:document.querySelector('#scores .now .who b').textContent,zeilen:[...document.querySelectorAll('#scores .ps')].filter(e=>e.offsetHeight<20).length}});
  ok(m.frei.every(Boolean)&&m.breit>=168&&!m.zeilen&&m.werfer==='Tom',`${k} Spieler, ${t}: Scheibe ganz zu sehen und zu treffen`,m);if(k===5||k===8)await shot(p,`klein-${k}-${start}`)}await zu(p)}

console.log('Namen am PC und auf dem Tablet quer');
for(const[w,h]of[[1440,900],[1280,720],[1920,1080],[1180,820]]){const p=await neu(w,h);for(const ps of[['Kim','Maximilian Lautenschläger'],['Maximilian Lautenschläger','Kim'],['Kim','Alexandra Berg']])for(const cur of[0,1]){
  await p.evaluate(([ps,cur])=>{startGame('x01',{start:501,out:2,legs:3},ps.map(g));if(cur)zug([[20,1],[20,1],[20,1]])},[ps,cur]);await p.waitForTimeout(700);
  const m=await p.evaluate(()=>[...document.querySelectorAll('#scores .ps')].map(e=>{const q=s=>e.querySelector(s).getBoundingClientRect(),R=document.createRange();R.selectNodeContents(e.querySelector('.who b'));const t=R.getBoundingClientRect(),l=q('.lg');return{mitte:Math.round((t.top+t.bottom)/2),px:parseFloat(getComputedStyle(e.querySelector('.who b')).fontSize),luft:Math.round(l.left-t.right),name:e.querySelector('.who b').textContent}}));
  ok(Math.abs(m[0].mitte-m[1].mitte)<=3&&Math.min(m[0].px,m[1].px)>=.6*Math.max(m[0].px,m[1].px)&&m.every(x=>x.luft>=4),`${w}x${h} ${ps.join(' gegen ')}, Spieler ${cur+1} wirft: gleiche Höhe, ähnlich groß, frei von „Legs“`,m);if(ps[1][0]==='M')await shot(p,`namen-${w}-${cur}`)}await zu(p)}

console.log('Gleich beginnende Namen mit Zusatz, Vorlesename');
{const p=await neu(320,568);
  const mit=async(N,Z)=>{await p.evaluate(([N,Z])=>{startGame('x01',{start:501,out:2,legs:3},N.map(g));document.querySelectorAll('#scores .who>b').forEach((b,i)=>{b.style.maxWidth=b.style.width='74px';if(Z[i])b.insertAdjacentHTML('beforeend',` <span class="on-tag" style="display:inline-block">${Z[i]}</span>`)})},[N,Z]);await p.waitForTimeout(300);
    return p.evaluate(()=>[...document.querySelectorAll('#scores .who>b')].map(b=>[b.firstChild.textContent.trim(),b.getAttribute('aria-label')]))};
  for(const[N,Z]of[[['Maximilian Ludwi','Maximilian Loren','Maximilian Lange'],['Du','Raus','Getrennt']],[['Maximilian Ludwi','Maximilian Loren','Kim'],['Getrennt','Getrennt','Du']],[['Maximilianus','Maximiliane','Kim'],['Getrennt','Raus','Du']]]){const m=await mit(N,Z),K=m.map(x=>x[0]);
    ok(new Set(K).size===3&&m.every((x,i)=>x[0]===N[i]||(x[1]||'').startsWith(N[i])),`${N.join(', ')}: jede Kürzung nur einmal, der Vorlesename ist der volle`,m)}
  const v=await p.evaluate(async()=>{startGame('x01',{start:501,out:2,legs:3},['Maximilian Lautenschläger','Kim','Jo'].map(g));const w=()=>new Promise(r=>setTimeout(r,200)),b=document.querySelector('#scores .who>b');await w();const a=[b.textContent,b.getAttribute('aria-label')];b.textContent='Ute';await w();return[a,[b.textContent,b.getAttribute('aria-label')]]});
  ok(v[0][0]!==v[0][1]&&v[0][1]==='Maximilian Lautenschläger','gekürzter Name: vorgelesen wird der volle',v);ok(v[1][0]==='Ute'&&v[1][1]===null,'anderer Name im selben Feld: der alte wird nicht mehr vorgelesen',v);await zu(p)}

console.log('Online: Figur des Gegners nach dem Verlassen des Raums');
for(const wer of['ich','Gegner']){const netz=require('./online-nachbildung.js')(),A=await neu(393,852,netz,'Lena'),B=await neu(393,852,netz,'Ben');
  await A.evaluate(()=>go('online'));await A.click('[data-act=onCreate]');await A.waitForFunction(()=>Online.state().conn==='on');const code=await A.evaluate(()=>Online.state().code);
  await B.evaluate(()=>{me().av={...me().av,hair:'afro',hc:'#b33a2a'};me().eq={...me().eq,shirt:'sh_lime'};go('online')});await B.fill('#onCode',code);await B.click('.on-join button');await A.waitForFunction(()=>Online.state().room.order.length===2);
  for(const[k,v]of[['start','301'],['out','1'],['first','list']])await A.evaluate(([k,v])=>document.querySelector(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`)?.click(),[k,v]);await A.waitForTimeout(400);await A.click('[data-act=onStart]');for(const p of[A,B])await p.waitForFunction(()=>G?.online&&view==='game');
  for(let i=0;i<60&&await A.evaluate(()=>G.over===null);i++)for(const p of[A,B])if(await p.evaluate(()=>G?.over===null&&Online.state().mine)){await p.evaluate(ich=>{for(let k=0;k<3;k++){const q=G.ps[G.cur].rem-G.turn.reduce((a,d)=>a+d.n*d.m,0);if(q<=0)break;throwDart(!ich?{n:1,m:1}:q>=62?{n:20,m:3}:q>40?{n:1,m:1}:q%2?{n:1,m:1}:{n:q/2,m:2},'tap')}next()},p===B);await p.waitForTimeout(300)}
  await erg(A);const fig=()=>A.evaluate(()=>{const q=G.ps.find(p=>p.kind==='net'),l=window.OnBild.look(q)||Gaeste.figur(q);return[l.av.hair,l.eq.shirt].join()});ok(await fig()==='afro,sh_lime','im Raum: eigene Figur',await fig());
  if(wer==='ich'){await A.evaluate(()=>Online.leave?Online.leave(true):ACT.onLeave());await A.evaluate(()=>go('summary'));ok(!await A.evaluate(()=>!!G.online),'Raum ist verlassen')}else{await B.evaluate(()=>ACT.onLeave());await A.waitForTimeout(800);await A.evaluate(()=>go('summary'))}
  ok(await fig()==='afro,sh_lime',`${wer} geht: gleiche Figur im Ergebnis`,await fig());
  await A.reload();await A.waitForFunction(()=>window.Bericht&&typeof G!=='undefined'&&!!G);await A.evaluate(()=>go('summary'));ok(await fig()==='afro,sh_lime','und nach dem Neuladen',await fig());await A.waitForSelector('.be-knopf:not([disabled])',{timeout:60000});
  if(O)require('fs').writeFileSync(`${O}/geteilt-${wer}.png`,Buffer.from(await A.evaluate(()=>new Promise(r=>{const l=new FileReader();l.onload=()=>r(l.result.split(',')[1]);l.readAsDataURL(Bericht.datei())})),'base64'));for(const p of[A,B])await zu(p)}
ok(!err.length,'keine Fehler auf der Seite',err);console.log(f?`${f} von ${n} FEHLER`:`Alles in Ordnung (${n} Prüfungen)`);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
