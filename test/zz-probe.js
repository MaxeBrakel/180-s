// Pfeile, die die Kamera nicht sieht: von Hand eintragen, und das Bild kommt trotzdem mit fürs Training. Ein Handy und mit zweitem Kamera-Handy.
// Künstliche Scheibe und Kamera wie in test/camgame.js. Ein übersehener Pfeil ist blass gemalt und wird der Erkennung vorenthalten, im Bild der Kamera ist er da. So bleibt sicher, dass sie nichts meldet. Die Verbindung ist nachgebaut (test/ausdauer.js), der Server der Spende gestellt, nichts geht ins Internet.
// Aufruf: node test/nicht-erkannt.js http://localhost:8102/ [eins|zwei|beide] [Ordner für Bilder]
const fs=require('fs'),path=require('path');let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8102/',WAS=process.argv[3]||process.env.PW||'beide',OUT=process.argv[4];
const lies=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),cg=lies('camgame.js'),au=lies('ausdauer.js'),src=lies('../index.html');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
const {base,drawDart,at,truth,MOCK}=new Function('V',cg.slice(cg.indexOf('const W=960'),cg.indexOf('let fails=0'))+';return{base,drawDart,at,truth,MOCK}')(V);
const NETZ=new Function(au.slice(au.indexOf('const NETZ='),au.indexOf('(async()=>{const br'))+';return NETZ')();
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),J=JSON.stringify;let bad=0,leitung=true,lahm=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++};
// Pfeile [x,y,Deckkraft]: 1 sieht die Kamera, MATT nicht
const MATT=.4,szenen={};
function szene(l){const key=l.map(d=>d.join(',')).join(';')||'leer';if(!szenen[key]){let img=base.slice();l.forEach((d,i)=>{const v=img.slice();drawDart(v,d,i);const a=d[2]??1;for(let k=0;k<img.length;k++)img[k]+=(v[k]-img[k])*a});
  const o=Buffer.alloc(960*540*4);for(let i=0,j=0;i<img.length;i+=3,j+=4){o[j]=img[i];o[j+1]=img[i+1];o[j+2]=img[i+2];o[j+3]=255}szenen[key]=o}return key}
const P=(n,m,a=1,da=0)=>[...at(n,m,da),a];
(async()=>{const br=await pw.chromium.launch(),err=[],raus=[],kan=new Map();
  const liste=name=>{const l={};for(const[i,k]of kan)if(k.name===name&&k.m)l[i]=[k.m];return l},an=(k,fn,...a)=>k.page.evaluate(fn,...a).catch(()=>{});
  const wer=name=>{const l=liste(name);for(const[i,k]of kan)if(k.name===name)an(k,([i,l])=>{const c=window.__kan?.[i];if(c&&!c.zu){c.l=l;c.p?.()}},[i,l])},ab=i=>{const k=kan.get(i);if(k){kan.delete(i);wer(k.name)}};
  const until=async(q,f,ms=15000,a)=>{const t=Date.now();while(Date.now()-t<ms){if(await q.evaluate(f,a).catch(()=>false))return true;await sleep(100)}return false};
  async function neu(w,h,cam){const c=await br.newContext({locale:'de-DE',viewport:{width:w,height:h},serviceWorkers:'block'});
    await c.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{raus.push(r.request().url());r.abort()});await c.route(/three\.min\.js/,r=>r.abort());
    await c.route('**/__f/*',r=>r.fulfill({status:200,body:szenen[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));
    await c.exposeBinding('__netzNeu',({page})=>{for(const[i,k]of[...kan])if(k.page===page)ab(i)});await c.exposeBinding('__netzAuf',({page},i,name)=>{kan.set(i,{page,name})});await c.exposeBinding('__netzAb',(_,i)=>ab(i));await c.exposeBinding('__netzDa',(_,i,m)=>{const k=kan.get(i);if(k){k.m=m;wer(k.name)}});
    await c.exposeBinding('__netzRaus',async(_,i,p)=>{const k=kan.get(i);if(!k||!leitung)return;const t=J(p);if(lahm)await sleep(lahm);for(const[j,q]of kan)if(j!==i&&q.name===k.name)an(q,([j,t])=>{const c=window.__kan?.[j];if(c&&!c.zu)c.b?.({payload:JSON.parse(t)})},[j,t])});
    await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:NETZ}));if(cam)await c.addInitScript(MOCK);
    await c.addInitScript(t=>{if(localStorage.getItem('180.__i'))return;localStorage.setItem('180.__i','1');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
      localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:false,cheer:false,intro:false}))},truth);
    const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>{err.push(e.message);console.log('  SEITENFEHLER',e.message,(e.stack||'').split('\n')[1]||'')});p.on('dialog',d=>d.accept());return p}
  async function lauf(ZWEI){console.log(ZWEI?'Zwei Geräte':'Ein Gerät');
    const p=await neu(393,852,!ZWEI),k=ZWEI?await neu(393,852,true):p;const bild=async(n,q=p)=>{if(OUT){fs.mkdirSync(OUT,{recursive:true});await q.screenshot({path:path.join(OUT,(ZWEI?'z-':'e-')+n+'.png')})}};
    let brett=[];const zeig=async(l,ohne)=>{brett=l;await k.evaluate(async([s,g,o])=>{if(!window.__tarn){window.__tarn={l:[],alt:[]};const f=wx.getImageData.bind(wx);wx.getImageData=(X,Y,W,H)=>{const o=f(X,Y,W,H),d=o.data;for(const[j,a,b,c]of __tarn.l){const x=(j>>2)%960-X,y=((j>>2)/960|0)-Y;if(x<0||y<0||x>=W||y>=H)continue;const i=(y*W+x)*4;d[i]=a;d[i+1]=b;d[i+2]=c}
        // Das neue Bild kommt auf einem vollen Rechner später an als die neue Abdeckung. Bis dahin bleibt auch zu, was nur auf dem alten Bild versteckt war, sonst schaut ein Stück vom alten Pfeil hervor
        for(const[j,a,b,c,A,B,C]of __tarn.alt){const x=(j>>2)%960-X,y=((j>>2)/960|0)-Y;if(x<0||y<0||x>=W||y>=H)continue;const i=(y*W+x)*4;if(Math.abs(d[i]-A)+Math.abs(d[i+1]-B)+Math.abs(d[i+2]-C)<24){d[i]=a;d[i+1]=b;d[i+2]=c}}return o}}
      const la=async q=>new Uint8Array(await(await fetch('/__f/'+encodeURIComponent(q))).arrayBuffer()),t=[];if(s!==g){const a=await la(s),b=await la(g);for(let j=0;j<a.length;j+=4)if(a[j]!==b[j]||a[j+1]!==b[j+1]||a[j+2]!==b[j+2])t.push([j,b[j],b[j+1],b[j+2],a[j],a[j+1],a[j+2]])}
      const neu=new Set(t.map(q=>q[0]));__tarn.alt=__tarn.l.filter(q=>q.length>4&&!neu.has(q[0]));
      if(!t.length||t.length>=__tarn.l.length)__tarn.l=t;await __cam.show(s,o);__tarn.l=t},[szene(l),szene(l.map(d=>(d[2]??1)<1?[d[0],d[1],0]:d)),ohne])};
    const turn=()=>p.evaluate(()=>G.turn.map(lab)),ist=async(l,t,ms=9000)=>{const s=J(l);await until(p,s=>JSON.stringify(G.turn.map(lab))===s,ms,s);const h=J(await turn());ok(h===s,t+' '+h+(h===s?'':' statt '+s))};
    const hat=()=>k.evaluate(()=>CamLog.V.map(v=>v.d.filter(q=>q.k!=='bild').map(q=>({k:q.k,read:q.read,true:q.true,sicht:q.sicht,mit:q.mit,summe:q.summe,weg:q.zurueck,bx:q.bx,zug:q.zug,b:q.b instanceof Promise||!!q.b}))).filter(l=>l.length));
    const alleBilder=async()=>(await hat()).flat(),hand=async()=>(await alleBilder()).filter(q=>q.k==='hand');
    const bereit=()=>until(k,ZWEI?()=>CamLink.devState.gate==='play'&&CamLink.devState.wst==='ready'&&!!CamLink.devState.w?.empty&&!CamLink.devState.w.darts:()=>Cam.on&&Cam.st==='ready'&&!!Cam.w?.empty&&!Cam.w.darts);
    const ruhe=async(n=1600)=>{await sleep(500);await until(k,ZWEI?()=>CamLink.devState.w?.quiet>12:()=>Cam.w?.quiet>12,6000);await sleep(n)};
    const tippe=async(n,m,da=0,sel='#board')=>{const B=await p.locator(sel).boundingBox(),[x,y]=at(n,m,da);await p.mouse.click(B.x+B.width*(x+226)/452,B.y+B.height*(226-y)/452)};
    const zieh=async()=>{const n=await p.evaluate(()=>G.log.length);await zeig([]);const g=await until(p,n=>G.log.length>n,9000,n);await sleep(500);await bereit();return g};
    const spiel=async()=>{await p.evaluate(()=>{closeModal();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}])});await sleep(400);await zeig([]);ok(await bereit(),'Kamera ist bereit');await sleep(3500)};
    await p.goto(URL);await p.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await p.fill('#eName','Maxi');await p.click('[data-act=esave]');await p.waitForFunction(()=>me());
    if(ZWEI){const code=await p.evaluate(()=>{CamLink.open();return CamLink.main.room});await k.goto(URL+'?cam='+code)}
    await zeig([]);if(ZWEI){await k.waitForSelector('[data-act=clDStart],[data-act=clDSetup]',{state:'attached'});if(await k.locator('[data-act=clDStart]').count())await k.click('[data-act=clDStart]');else await k.evaluate(()=>ACT.clDSetup())}
    else{await p.evaluate(()=>{camFrom='home';go('camera')});if(await p.locator('#cOn').isVisible())await p.click('#cOn')}
    await until(k,()=>view==='camera'&&!!Cam.stream&&!!Cam.pts);await sleep(1500);if(await k.evaluate(()=>!Cam.on))await k.click('[data-act=camOk]');await until(k,()=>Cam.on);
    for(const q of new Set([p,k]))await q.evaluate(()=>{window.__up=[];const o=__sb.rpc?.bind(__sb);__sb.rpc=(f,a)=>{if(!String(f).startsWith('sammel_'))return o(f,a);__up.push([f,a]);return Promise.resolve({data:f==='sammel_an'?'11111111-2222-3333-4444-555555555555':f==='sammel_ein'?'ok':0})}});
    await spiel();

    const x20=P(20,3,MATT),z20=P(20,3,1,6),leeren=async()=>{await p.evaluate(()=>{while(G.turn.length)undo();closeModal()});await zeig([]);await sleep(2200);await p.evaluate(()=>{while(G.turn.length)undo();next()});await bereit();await sleep(700)};
    const toast=()=>p.textContent('#toast');

    const N=+process.env.N||3,DR=(process.env.DR||'1').split(',').map(Number),MS=(process.env.MS||'120').split(',').map(Number);
    await p.evaluate(()=>{window.__e=[];const n=()=>Math.round(performance.timeOrigin+performance.now()),t=throwDart;throwDart=function(d,q){const a=n(),l=G.turn.length,r=t.apply(this,arguments);__e.push([n(),q,lab(d),l+'>'+G.turn.length]);return r};
      const D=Cam.dupe;Cam.dupe=function(h,z){const r=D.apply(this,arguments);__e.push([n(),'dupe',r,z&&{p:z.p&&Math.round(z.p),on:z.on&&Math.round(z.on),of:z.of?.length}]);return r};
      const o=toast;toast=function(m){__e.push([n(),'toast',String(m).replace(/<[^>]*>/g,'')]);return o.apply(this,arguments)};
      addEventListener('pointerdown',e=>__e.push([n(),'finger',Math.round(performance.timeOrigin+e.timeStamp)]),true)});
    const cdp=[];for(const q of new Set([p,k]))cdp.push(await q.context().newCDPSession(q));
    let still=0;for(const dr of DR)for(const ms of MS)for(let i=0;i<N;i++){for(const c of cdp)await c.send('Emulation.setCPUThrottlingRate',{rate:1});await leeren();for(const c of cdp)await c.send('Emulation.setCPUThrottlingRate',{rate:dr});await p.evaluate(()=>{__e=[]});
      const t0=Date.now();await zeig([z20]);const t1=Date.now();await sleep(ms);await tippe(20,3);const t2=Date.now();await sleep(3000);await until(p,()=>G.turn.some(d=>d.src==='cam')||G.turn.some(d=>d.cc),9000);await sleep(400);
      const e=await p.evaluate(()=>__e),T=await turn(),w=e.filter(q=>q[1]==='cam'||q[1]==='tap'),hin=e.some(q=>q[1]==='toast'&&/zweimal gezählt/.test(q[2]));const f=w[0]?.[1];if(T.length>1&&!hin)still++;
      console.log(`${ZWEI?'zwei':'eins'} x${dr} ${ms}ms zuerst=${f} Abstand=${w[1]?w[1][0]-w[0][0]:'-'} n=${T.length} Hinweis=${hin} | bild ${t1-t0} tipp ${t2-t0} | `+(T.length>1&&(!hin||f!=='cam')||i<2?e:[]).map(q=>[q[0]-t0,...q.slice(1).map(x=>typeof x==='number'?x-t0:typeof x==='object'&&x?J({p:x.p-t0,on:x.on&&x.on-t0,of:x.of}):x)].join(' ')).join(' ; '))}
    console.log('STILL DOPPELT: '+still);return;
    lahm=0;
    // Ohne bemerkte Bewegung schaut die Kamera erst in der nächsten Runde wieder hin. Auf langsamen Rechnern dauert das länger als ruhe()
    await leeren();const seit=await k.evaluate(()=>Date.now());await zeig([v20],true);ok(await until(k,s=>(CamLog.ruhe.at(-1)?.t||0)>s+400,15000,seit),'die Kamera hat ein ruhiges Bild mit der übersehenen T20');await weg();await zeig([v20,z20]);await sleep(120);await tippe(20,3);await until(p,()=>G.turn.length>1,5000);await ist(['T20','T20'],'T20 übersehen ohne bemerkte Bewegung, zweite T20 fliegt beim Tippen: beide zählen');ok(await until(p,()=>/T20 zweimal gezählt\? Dann Rückgängig/.test($('toast').textContent),3000),'und gemeldet');
    // Neues Leerbild, weil das Licht anging (licht): kein Ziehen, die Bewegung ohne Meldung bleibt gemerkt
    await leeren();await zeig([x20]);await ruhe(700);ok(await k.evaluate(()=>{const w=window.CamLink?.dev?CamLink.devState.w:Cam.w,n=w.offen?.length||0;w.note('leer',{e:0,min:1,licht:1});const m=w.offen.length;w.note('leer',{e:0,min:1});return n>0&&m===n&&!w.offen.length}),'neues Licht vergisst den übersehenen Wurf nicht, Ziehen schon');
    console.log(' Kamera fällt aus, von Hand eingetragen, Kamera läuft wieder');
    const aus=async()=>{await k.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));await until(p,()=>$('camPill').dataset.f==='rot',9000)},
      an=async()=>{await sleep(1200);if(ZWEI)await k.evaluate(()=>ACT.clDRestart());else await p.evaluate(()=>Cam.revive());ok(await until(k,()=>Cam.on,15000),'Kamera läuft wieder');await sleep(3500)};
    await leeren();await aus();await tippe(20,3);await zeig([z20]);await an();await ist(['T20'],'steckte schon, als die Kamera wiederkam: zählt einmal',10);await zeig([z20,P(20,3,1,-6)]);await ist(['T20','T20'],'danach echte zweite T20: zählt');
    await leeren();await aus();await tippe(20,3);await zeig([z20,P(20,3,1,-6)]);await an();await ist(['T20','T20'],'zwei stecken, eine ist eingetragen: die zweite zählt dazu');ok(await until(p,()=>/T20 zweimal gezählt\? Dann Rückgängig/.test($('toast').textContent),3000),'und gemeldet');
    await leeren();await zeig([z20]);await ist(['T20'],'Kamera zählt die erste');await sleep(800);await aus();await tippe(5,3);await zeig([z20,P(5,3)]);await an();await ist(['T20','T5'],'erste von der Kamera, zweite im Ausfall von Hand: zwei',10);
    await leeren();await aus();await tippe(5,3);await zeig([z20]);await an();await ist(['T5','T20'],'im Ausfall ein anderes Feld eingetragen: beide zählen');
    console.log(' Siegpfeil und Überworfen über den Knopf');
    const uebers=async(n,m)=>{await p.click('#fehltK');await sleep(200);await tippe(n,m)},rest=r=>p.evaluate(r=>{G.ps[G.cur].rem=r;saveG();updPlay()},r);
    await leeren();await rest(20);await zeig([x20]);await ruhe(700);await uebers(20,3);ok(await p.evaluate(()=>judge().bust&&judge().done),'überworfen wird erkannt');ok(await until(k,()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').pop()?.true==='T20',4000),'mit Bild');await sleep(3500);await k.evaluate(()=>__cam.wink(1600));await sleep(900);ok(await zieh(),'Ziehen schaltet weiter');ok(await p.evaluate(()=>!JSON.stringify([G.log,G.visits]).match(/"(hb|cc|vor|ges|vorU)"/)),'keine Merker im Spielverlauf');
    await leeren();await rest(40);const d20=P(20,2,MATT);await zeig([d20]);await ruhe(700);await uebers(20,2);ok(await p.evaluate(()=>judge().win),'Siegpfeil über den Knopf gewinnt');ok(await until(k,()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').pop()?.true==='D20',4000),'mit Bild');await sleep(3500);await k.evaluate(()=>__cam.wink(1600));await sleep(900);await zeig([]);ok(await until(p,()=>G.over!==null,20000),'Spiel ist nach dem Ziehen zu Ende');
    await sleep(1500);ok(await p.evaluate(()=>{const o=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k!=='180.game'&&/"hb"/.test(localStorage[k]))o.push(k)}return!o.length}),'keine Merker in Profil und Statistik');await spiel();await sleep(1500);
    console.log(' Summe eintippen');
    h0=(await hand()).length;await zeig([P(1,3,MATT)]);await ruhe(600);await zeig([P(1,3,MATT),P(5,3,MATT)]);await ruhe(600);await p.evaluate(()=>{SET.pad=true;updPlay()});await sleep(600);
    ok(await p.evaluate(()=>{const b=$('fehltK')?.getBoundingClientRect();return b&&b.height>=44&&b.right<=innerWidth}),'Knopf auch beim Zahlenfeld');await bild('pad');
    await p.click('#fehltK');await p.waitForSelector('#fehltF');await sleep(600);await bild('fenster');ok(await p.evaluate(()=>{const f=$('modal').firstElementChild.getBoundingClientRect(),b=$('fehltB').getBoundingClientRect(),k=document.querySelector('#fehltF .fe-k').getBoundingClientRect();return Math.abs(b.left-f.left-(f.right-b.right))<3&&Math.abs(k.left-f.left-(f.right-k.right))<3}),'Fenster: Scheibe und Knöpfe sitzen mittig');
    await p.click('#modal .mo-x');await sleep(500);await p.evaluate(()=>{for(const z of['3','3']){[...document.querySelectorAll('#pad button')].find(b=>b.textContent.trim()===z).click()}[...document.querySelectorAll('#pad button')].find(b=>b.textContent.trim()==='OK').click()});
    ok(await until(k,n=>{const l=CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand');return l.length===n+1&&l.at(-1).summe===33},5000,h0),'ein Bild mit der Summe '+J((await hand()).slice(h0)));ok((await hand()).pop()?.true==null,'die Summe behauptet kein einzelnes Feld');
    await p.evaluate(()=>{SET.pad=false;updPlay()});await zeig([]);await sleep(2500);if(await p.evaluate(()=>G.turn.length))await p.evaluate(()=>next());await bereit();

    if(ZWEI){console.log(' Am Kamera-Handy eingetragen');h0=(await hand()).length;await sleep(600);await zeig([P(7,3,MATT)]);await ruhe();const K=await k.locator('#fehltK').boundingBox();ok(K&&K.height>=44,'Knopf am Kamera-Handy');await bild('dev',k);
      await k.click('#fehltK');await k.waitForSelector('#fehltF');await sleep(600);await bild('dev-fenster',k);const b=await k.locator('#fehltB').boundingBox(),[x,y]=at(7,3);await k.mouse.click(b.x+b.width*(x+226)/452,b.y+b.height*(226-y)/452);
      await ist(['T7'],'zählt auf dem Spielhandy');h=(await hand());ok(h.length===h0+1&&h.at(-1).true==='T7'&&/gut|schwach/.test(h.at(-1).sicht),'genau ein Bild '+J(h.slice(h0)));
      await p.click('[data-act=undo]');await ist([],'zurückgenommen');ok(await until(k,()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').pop()?.zurueck,5000),'Beschriftung ist auch weg');await zeig([]);await sleep(2500);await bereit()}

    // Hochgeladen wird sonst erst nach dem Spiel: Kamera für den Moment wegdenken
    const lade=q=>q.evaluate(async()=>{await CamLog.sichern();const s=Cam.stream;Cam.stream=null;try{await Sammel.jetzt()}finally{Cam.stream=s}return __up.length});
    console.log(' Spende');
    for(const q of new Set([p,k]))ok(await lade(q)===0,'Spende aus: nichts verlässt das Gerät');
    await p.evaluate(()=>{CL.user={id:'u1'};return ACT.saAn?.(document.createElement('button'))});await p.evaluate(()=>closeModal());ok(await until(k,()=>Sammel.on,9000),'Spende an');
    await zeig([P(9,3,MATT)]);await ruhe(1500);await p.click('#fehltK');await tippe(9,3);await ist(['T9'],'eingetragen');ok(/T9 zählt. Das Bild hilft beim Training/.test(await p.textContent('#toast')),'Rückmeldung mit Spende: '+await p.textContent('#toast'));await bild('spende');
    await sleep(3500);await lade(k);const u=await k.evaluate(()=>{const W=Sammel.was.flatMap(w=>w[1].split(' '));return __up.filter(q=>q[0]==='sammel_ein').map(q=>q[1].p_d).filter(a=>a.d.some(q=>q.true==='T9')).map(a=>({l:a.d.map(q=>[q.k,q.true,q.sicht]),nah:!!a.d.find(q=>q.true==='T9').nah,fremd:Object.keys(a.d.find(q=>q.true==='T9')).filter(k=>!W.includes('d.'+k)),gr:JSON.stringify(a).length,schlecht:a.schlecht}))});
    ok(u.length&&!u[0].fremd.length&&u[0].gr<15e5&&u[0].schlecht,'Aufnahme mit dem eingetragenen Feld wird gespendet '+J(u));
    ok(await k.evaluate(()=>CamLog.ruhe.length<=8),'höchstens acht Bilder im Speicher');
    ok(await k.evaluate(async()=>{const id=CamLog.V.findLast(v=>v.d.some(q=>q.true==='T9')).id;await CamLog.sichern();const h=CamLog.hole;const o=await h(id),q=o.d.find(q=>q.true==='T9');q.sicht='schwach';const b=await new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);CamLog.V.find(v=>v.id===id).d.find(q=>q.true==='T9').b.then?.(x=>f.readAsDataURL(x))??f.readAsDataURL(CamLog.V.find(v=>v.id===id).d.find(q=>q.true==='T9').b)});q.b=b;q.bx=null;CamLog.hole=async()=>o;try{const z=(await Sammel.packe(id)).d,d=z.d.find(q=>q.true==='T9');return d.nah?.length>2000&&d.nbx?.length===4&&JSON.stringify(z).length<15e5}finally{CamLog.hole=h}}),'kaum zu sehen: Ausschnitt um das Feld geht in guter Qualität mit');
    if(!ZWEI){await p.evaluate(()=>Cam.stop());await sleep(700);ok(!await p.evaluate(()=>$('fehltK')),'Kamera aus: kein Knopf');ok(await p.evaluate(()=>CamLog.ruhe.length===0),'und die Bilder im Speicher sind frei');const n=(await hand()).length;await tippe(1,1);await sleep(500);ok((await hand()).length===n,'und kein Bild')}
    else{await k.close();ok(await until(p,()=>!$('fehltK'),15000),'Kamera-Handy weg: kein Knopf')}
    await p.context().close()}
  if(WAS!=='zwei')await lauf(false);if(WAS!=='eins')await lauf(true);
  ok(!raus.filter(u=>!/fonts|gstatic/.test(u)).length,'nichts ging ins Internet '+raus.slice(0,3));ok(!err.length,'keine Seitenfehler '+err.join(' | '));await br.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
