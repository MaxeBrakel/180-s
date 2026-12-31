// Alle Knöpfe in allen Ansichten: Bleibt die Seite stehen, wenn man etwas umschaltet? Führt Zurück dorthin, wo man war? Gibt es überall einen sichtbaren Weg zurück?
// Aufruf: node test/springen.js [url]   Zeigt jeden Verstoß mit Ansicht und Knopf.
const{chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8099/';
const STUB=`(()=>{const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>{},signOut:async()=>{}},rpc:async()=>({data:null,error:null}),from:()=>q(),
 channel:()=>{const c={on(){return c},subscribe(f){setTimeout(()=>f&&f('SUBSCRIBED'),30);return c},unsubscribe(){},send:async()=>'ok',track:async()=>'ok',untrack:async()=>{},presenceState:()=>({})};return c},removeChannel(){}})}})()`;
const TABU=/^(esave|delprof|cOut|cWipe|camPill|tab|navInstall|onShare|voicePick|pcShare|share)$/;
const TEILE=[['home'],['play'],['train'],['shop'],['profile'],['online','raum'],['tour'],['summary']];
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});let fehler=[],zahl=0;
async function lauf(nr){
  const c=await b.newContext({viewport:{width:390,height:560},serviceWorkers:'block',hasTouch:true}),p=await c.newPage();p.on('dialog',d=>d.dismiss().catch(()=>{}));p.on('pageerror',e=>/localStorage/.test(e.message)||fehler.push('Seitenfehler: '+e.message));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(30000);
  await c.route(/supabase[^/]*\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false}))});
  await p.goto(URL);await p.waitForSelector('#eName',{timeout:30000});await p.fill('#eName','Tom');await p.click('[data-act=esave]');await p.waitForFunction(()=>window.me&&me()||typeof me==='function'&&me());
  await c.route(/^(?!http:\/\/localhost)/,r=>/supabase[^/]*\.js/.test(r.request().url())?r.fallback():r.abort());await p.evaluate(()=>{me().coins=0;saveP();window.print=()=>{};window.open=()=>null;window.__stand=JSON.stringify({P,SETUP})});
  for(const[v,raum]of TEILE.filter((_,i)=>i%4===nr)){
    const hin=async()=>{await p.evaluate(async([v,raum])=>{Werkstatt?.offen?.()&&Werkstatt.zu();document.getElementById('pcStage')&&PlayerCard.close?.();if(!document.getElementById('modal').hidden)closeModal();
      if(v==='summary'&&!(G&&G.over!==null)){startGame('x01',{start:101,out:1,legs:1,bo:0},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]);for(const d of[[20,3],[20,1],[20,1]])throwDart({n:d[0],m:d[1]});next();next();for(const d of[[1,1]])throwDart({n:1,m:1});}
      if(v==='tour'&&!T){ACT.tourNew?.({dataset:{}})}
      go('home');if(v==='online')go('play');if(raum&&!/Einladen|Teilen/.test(document.getElementById('app').innerText)){go('online');document.querySelector('[data-act=onCreate]')?.click()}else go(v)},[v,raum]);await p.waitForTimeout(60)};
    await hin();if(v==='tour'&&!await p.evaluate(()=>!!T))continue;if(await p.evaluate(()=>view)!==v){if(v!=='summary'&&v!=='tour')fehler.push(v+': Ansicht öffnet nicht');continue}
    const liste=()=>p.evaluate(()=>[...document.querySelectorAll('#app [data-act]')].filter(e=>!e.disabled&&e.offsetParent).map((e,i)=>({i,act:e.dataset.act,key:[e.dataset.act,e.dataset.k,e.dataset.v,e.dataset.id,e.dataset.i].filter(x=>x!=null).join('/'),t:(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,40)})));
    if(!['home','play','train','shop','profile'].includes(v)&&!await p.evaluate(()=>[...document.querySelectorAll('#app button,#top button,header button')].some(e=>/Zurück|Startseite|Fertig/.test(e.innerText+(e.getAttribute('aria-label')||'')))))fehler.push(`${v}: kein sichtbarer Zurück-Knopf`);
    const L=await liste(),jeArt={};
    for(const k of L){if(TABU.test(k.act))continue;jeArt[k.act]=(jeArt[k.act]||0)+1;if(jeArt[k.act]>3)continue;
      await hin();const vor=await p.evaluate(k=>{const e=[...document.querySelectorAll('#app [data-act]')].find(e=>[e.dataset.act,e.dataset.k,e.dataset.v,e.dataset.id,e.dataset.i].filter(x=>x!=null).join('/')===k);if(!e||e.disabled)return null;
        e.scrollIntoView({block:'center'});const r={y:scrollY,top:e.getBoundingClientRect().top};e.click();return r},k.key);if(!vor)continue;zahl++;await p.waitForTimeout(140);
      const n=await p.evaluate(k=>{const m=document.getElementById('modal'),e=[...document.querySelectorAll('#app [data-act]')].find(e=>[e.dataset.act,e.dataset.k,e.dataset.v,e.dataset.id,e.dataset.i].filter(x=>x!=null).join('/')===k);return{view,modal:!m.hidden,ganz:!!window.Werkstatt?.offen?.()||!!document.querySelector('#pcStage:not(.out)'),y:scrollY,max:document.documentElement.scrollHeight-innerHeight,top:e?.getBoundingClientRect().top}},k.key);
      const wo=`${v} > ${k.t||k.key}`;
      if(n.view===v&&!n.modal&&!n.ganz){if(vor.y>40&&n.y<vor.y-40&&n.y<n.max-5)fehler.push(`${wo}: springt von ${Math.round(vor.y)} auf ${Math.round(n.y)}`)}
      else if(n.modal){ // Fenster: schließbar, und Umschalten darin springt nicht
        const zu=await p.evaluate(()=>[...document.querySelectorAll('#modal button')].some(e=>e.dataset.act==='closeM'||/Schließen|Abbrechen|Fertig|Zurück/.test(e.innerText+(e.getAttribute('aria-label')||''))));if(!zu)fehler.push(`${wo}: Fenster ohne sichtbaren Knopf zum Schließen`);
        const M=await p.evaluate(()=>[...document.querySelectorAll('#modal [data-act]')].map((e,i)=>[i,e.dataset.act,e.innerText.trim().replace(/\s+/g,' ').slice(0,30)]));
        for(const[i,a,t]of M.slice(-6)){if(TABU.test(a)||a==='closeM')continue;const r=await p.evaluate(async i=>{const m=document.getElementById('modal'),e=m.querySelectorAll('[data-act]')[i];if(!e||e.disabled)return null;const sc=[m,m.firstElementChild].find(x=>x&&x.scrollHeight>x.clientHeight+60);if(!sc)return null;const wer=sc===m?0:1,h=m.querySelector('h2')?.textContent;e.scrollIntoView({block:'center'});const y=sc.scrollTop,vw=view;e.click();await new Promise(r=>setTimeout(r,90));if(m.hidden||view!==vw||m.querySelector('h2')?.textContent!==h)return null;const s2=wer?m.firstElementChild:m;return[y,s2.scrollTop,s2.scrollHeight-s2.clientHeight]},i);
          if(r&&r[0]>40&&r[1]<r[0]-40&&r[1]<r[2]-5)fehler.push(`${wo} > Fenster > ${t}: springt von ${r[0]|0} auf ${r[1]|0}`);if(await p.evaluate(()=>document.getElementById('modal').hidden))break}
        if(await p.evaluate(()=>!document.getElementById('modal').hidden)){const w=await p.evaluate(()=>view);await p.evaluate(()=>Nav.back());await p.waitForTimeout(160);const z=await p.evaluate(()=>[view,document.getElementById('modal').hidden]);if(!z[1]||z[0]!==w)fehler.push(`${wo}: Zurück schließt das Fenster nicht sauber (${z})`)}}
      else if(n.ganz){await p.evaluate(()=>Nav.back());await p.waitForTimeout(350);const z=await p.evaluate(()=>[view,!window.Werkstatt?.offen?.()&&!document.getElementById('pcStage')]);if(!z[1]||z[0]!==v)fehler.push(`${wo}: Zurück schließt die Vollansicht nicht (${z})`)}
      else if(!['game','bull','einwerfen'].includes(n.view)&&n.view!==v){await p.evaluate(()=>Nav.back());await p.waitForTimeout(200);const z=await p.evaluate(()=>[view,scrollY]);
        const tab=['home','play','train','shop','profile'],soll=tab.includes(n.view)&&n.view!=='home'?(v==='home'?'home':null):n.view==='home'?null:v;
        if(soll&&z[0]!==soll)fehler.push(`${wo}: Zurück aus „${n.view}“ landet in „${z[0]}“ statt „${soll}“`);else if(soll&&z[0]===v&&vor.y>60&&z[1]<vor.y-60)fehler.push(`${wo}: nach Zurück steht die Seite wieder oben`)}
      if(process.env.LAUT)console.log(wo,JSON.stringify(n));
      if(await p.evaluate(()=>G&&G.over===null))await p.evaluate(()=>{G=null;saveG()});
      if(v!=='online')await p.evaluate(()=>{const s=JSON.parse(__stand);P=s.P.map(x=>fixProfile(cleanProfile(x)));active=P[0].id;SETUP=s.SETUP})}
  }await c.close()}
await Promise.all([0,1,2,3].map(n=>lauf(n).catch(e=>fehler.push('Abbruch Teil '+n+': '+e.message.split('\n')[0]))));
fehler=[...new Set(fehler)];for(const f of fehler)console.log('  FEHLER ',f);console.log(zahl+' Knöpfe geprüft, '+fehler.length+' Verstöße');await b.close();process.exit(fehler.length?1:0)})();
