// Pfeile, die die Kamera nicht sieht: von Hand eintragen, und das Bild kommt trotzdem mit fürs Training. Ein Handy und mit zweitem Kamera-Handy.
// Künstliche Scheibe und Kamera wie in test/camgame.js. Ein übersehener Pfeil ist blass gemalt und wird der Erkennung vorenthalten, im Bild der Kamera ist er da. So bleibt sicher, dass sie nichts meldet. Die Verbindung ist nachgebaut (test/ausdauer.js), der Server der Spende gestellt, nichts geht ins Internet.
// Aufruf: node test/nicht-erkannt.js http://localhost:8102/ [eins|zwei|beide] [Ordner für Bilder]
const fs=require('fs'),path=require('path');let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8102/',WAS=process.argv[3]||'beide',OUT=process.argv[4];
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
    const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>{err.push(e.message);console.log('  SEITENFEHLER',e.message,(e.stack||'').split('\n')[1]||'')});p.on('dialog',d=>d.accept());return p}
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
    if(ZWEI){const code=await p.evaluate(()=>{return CamLink.link().split('?cam=')[1]});await k.goto(URL+'?cam='+code)}
    await zeig([]);if(ZWEI){await k.waitForSelector('[data-act=clDStart],[data-act=clDSetup]',{state:'attached'});if(await k.locator('[data-act=clDStart]').count())await k.click('[data-act=clDStart]');else await k.evaluate(()=>ACT.clDSetup())}
    else{await p.evaluate(()=>{camFrom='home';go('camera')});if(await p.locator('#cOn').isVisible())await p.click('#cOn')}
    await until(k,()=>view==='camera'&&!!Cam.stream&&!!Cam.pts);await sleep(1500);if(await k.evaluate(()=>!Cam.on))await k.click('[data-act=camOk]');await until(k,()=>Cam.on);
    for(const q of new Set([p,k]))await q.evaluate(()=>{window.__up=[];const o=__sb.rpc?.bind(__sb);__sb.rpc=(f,a)=>{if(!String(f).startsWith('sammel_'))return o(f,a);__up.push([f,a]);return Promise.resolve({data:f==='sammel_an'?'11111111-2222-3333-4444-555555555555':f==='sammel_ein'?'ok':0})}});
    await spiel();

    console.log(' Nichts gesehen, mit dem Knopf eingetragen');
    let h0=(await hand()).length;const u5=P(5,3,MATT);await zeig([u5]);await ruhe(2500);ok(J(await turn())==='[]','die Kamera hat nichts gemeldet '+J(await turn()));
    const B=await p.locator('#fehltK').boundingBox();ok(B&&B.width>=44&&B.height>=44,'Knopf ist da und groß genug: '+J(B&&[B.width,B.height].map(Math.round)));
    ok(await until(p,()=>$('fehltK')?.classList.contains('ruf'),4000),'Knopf macht auf sich aufmerksam');await bild('knopf');
    await p.click('#fehltK');ok(await p.evaluate(()=>$('modal').hidden&&!!$('fehltT')&&!!$('fehltR')),'Scheibe im Spiel wird hervorgehoben, kein Fenster');await bild('wahl');
    ok(await p.evaluate(()=>{const t=$('fehltT').getBoundingClientRect(),b=$('board').getBoundingClientRect();return t.left>=0&&t.right<=innerWidth&&t.top>=0&&(t.bottom<=b.top+1||t.right<=b.left)}),'Frage verdeckt die Scheibe nicht');
    await tippe(5,3);await ist(['T5'],'zählt nach zwei Tipps');ok(/T5 zählt/.test(await p.textContent('#toast'))&&!/Training/.test(await p.textContent('#toast')),'Rückmeldung ohne Spende: '+await p.textContent('#toast'));await bild('danach');
    ok(await until(k,n=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').length>n,5000,h0),'Bild ist in der Aufnahme');let h=(await hand()).pop();ok(h?.true==='T5'&&h.b&&/gut|schwach/.test(h.sicht),'mit Feld und Pfeil im Bild '+J(h));
    ok(!await p.evaluate(()=>$('fehltT')),'Hervorhebung ist wieder weg');
    console.log(' Danach normal weiter');
    await sleep(1500);const t20=P(20,3);await zeig([u5,t20]);await ist(['T5','T20'],'nächster Pfeil wird normal erkannt');
    await ruhe(1200);const l=await alleBilder();ok(l.at(-1)?.k==='pfeil'&&l.at(-1).read==='T20'&&l.at(-1).true==null,'sein Bild bleibt richtig '+J(l.at(-1)));
    await zeig([u5,t20,P(20,3,1,5)]);await ist(['T5','T20','T20'],'gleiches Feld noch einmal zählt auch');await ruhe();ok(await zieh(),'Ziehen wird erkannt, nächster Spieler');

    console.log(' Reihenfolge: der übersehene Pfeil kam vor dem erkannten');
    h0=(await hand()).length;const u16=P(16,3,MATT);await zeig([u16]);await ruhe(1500);await zeig([u16,t20]);await ist(['T20'],'zweiter Pfeil erkannt');await ruhe(1500);
    await tippe(16,3);await ist(['T20','T16'],'ohne Knopf direkt auf die Scheibe getippt');ok(await until(k,n=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').length>n,5000,h0),'auch dazu gibt es ein Bild');
    h=(await hand()).pop();const mitte=async l=>k.evaluate(([l])=>{const v=CamLog.V.find(v=>v.d.some(q=>q.k==='hand'&&q.true===l&&!q.zurueck)),q=v.d.find(q=>q.k==='hand'&&q.true===l);const w=CamLink?.dev?CamLink.devState.w:Cam.w,n=+l.slice(1),a=ORDER.indexOf(n)*Math.PI/10,P=Vision.map(w.cal.H,103*Math.sin(a),103*Math.cos(a));return{v:v.d.length,b:q.b,leer:v.leer,x:P[0]-v.box[0],y:P[1]-v.box[1]}},[l]).catch(e=>null);
    ok(h?.true==='T16'&&/gut|schwach/.test(h.sicht),'Pfeil ist auf seinem Bild '+J(h));
    // Unterschied zwischen dem Bild davor und dem Bild: nur an der Stelle des eingetragenen Felds
    const wo=await k.evaluate(async()=>{const la=async b=>{const i=await createImageBitmap(await b),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return[x.getImageData(0,0,c.width,c.height).data,c.width]};
      const v=CamLog.V.find(v=>v.d.some(q=>q.true==='T16')),i=v.d.findIndex(q=>q.true==='T16'),[a,w]=await la(v.d[i].b),[b]=await la(i?v.d[i-1].b:v.leer),W=window.CamLink?.dev?CamLink.devState.w:Cam.w;
      const nah=n=>{const g=ORDER.indexOf(n)*Math.PI/10,P=Vision.map(W.cal.H,103*Math.sin(g),103*Math.cos(g)),X=P[0]-v.box[0]|0,Y=P[1]-v.box[1]|0;let s=0;for(let y=Y-25;y<Y+25;y++)for(let x=X-25;x<X+25;x++){const j=(y*w+x)*4;if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>40)s++}return s};return[nah(16),nah(20)]}).catch(e=>e.message);
    ok(wo[0]>25&&wo[1]<12,'neu auf dem Bild ist nur der übersehene Pfeil, nicht der erkannte '+J(wo));
    if(OUT){const l=await k.evaluate(async()=>{const r=[];for(const v of CamLog.V.slice(-3))for(const b of[v.leer,...v.d.map(q=>q.b)]){const x=await b;r.push(await new Promise(y=>{const f=new FileReader;f.onload=()=>y(f.result);f.readAsDataURL(x)}))}return r});l.forEach((u,i)=>fs.writeFileSync(path.join(OUT,(ZWEI?'z':'e')+'-v'+i+'.jpg'),Buffer.from(u.split(',')[1],'base64')))}
    console.log(' Korrigieren und Rückgängig');
    await p.click('#turn [data-i="1"]');if(await p.locator('#fixSheet [data-fx=board]').count())await p.locator('#fixSheet [data-fx=board]').click();await until(p,()=>$('board')?.getBoundingClientRect().width>50);await tippe(8,3);await ist(['T20','T8'],'Pfeil korrigiert');ok(await until(k,()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').pop()?.true==='T8',5000),'Beschriftung am Bild folgt');
    await p.click('[data-act=undo]');await ist(['T20','T16'],'Korrektur zurückgenommen');ok(await until(k,()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').pop()?.true==='T16',5000),'Beschriftung wieder wie vorher');
    await p.click('[data-act=undo]');await ist(['T20'],'Pfeil zurückgenommen');ok(await until(k,()=>{const q=CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').pop();return q.true==null&&q.zurueck},5000),'Beschriftung ist auch weg');
    await tippe(16,3);await ist(['T20','T16'],'neu eingetragen');await sleep(600);await p.click('#fehltK');await p.click('#fehltT [data-act=fehltDaneben]');await ist(['T20','T16','0'],'Daneben mit dem Knopf');await sleep(600);
    ok((await hand()).pop()?.true==='0','auch dazu gibt es ein Bild '+J((await hand()).pop()));ok(!await p.evaluate(()=>$('fehltK')),'Aufnahme voll: kein Knopf');ok(await zieh(),'Ziehen schaltet weiter');

    console.log(' Die Kamera liest ihn doch noch');
    h0=(await hand()).length;const u19=P(19,3,MATT);await zeig([u19]);await ruhe(1200);await tippe(19,3);await ist(['T19'],'eingetragen');await sleep(1200);await zeig([P(19,3)],true);await sleep(3500);await ist(['T19','19'],'viel später doch gelesen: im Zweifel gezählt',10);ok(/zu viel\? Dann Rückgängig|zweimal/i.test(await p.textContent('#toast')),'und gemeldet: '+await p.textContent('#toast'));await p.click('[data-act=undo]');await ist(['T19'],'einmal Rückgängig genügt');
    const sp=(await alleBilder()).filter(q=>q.k==='pfeil').pop();console.log('       Kamera danach: '+J(sp));
    await zeig([P(19,3),t20]);await ist(['T19','T20'],'nächster Pfeil zählt');await ruhe();
    // Sofort getippt, noch bevor die Kamera hingesehen hat, und die Kamera liest daneben
    await zeig([P(19,3),t20,P(3,3)]);await sleep(150);await tippe(17,3,8);await sleep(3500);await ist(['T19','T20','T17'],'sofort getippt, Kamera liest dicht daneben: ein Wurf, ein Pfeil',10);
    const letzt=(await alleBilder()).filter(q=>q.k==='pfeil').pop();ok(letzt?.true==='T17','und ihr Bild trägt das eingetragene Feld '+J(letzt));await p.click('[data-act=undo]');await ist(['T19','T20'],'zurückgenommen');ok(await until(k,()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='pfeil').pop().true==null,5000),'auch ihr Bild verliert die Beschriftung');await tippe(3,3);await ist(['T19','T20','T3'],'richtig eingetragen');await sleep(800);ok(await zieh(),'Ziehen wird erkannt');

    console.log(' Karls Abläufe: nie einen echten Pfeil schlucken');
    const x20=P(20,3,MATT),z20=P(20,3,1,6),leeren=async()=>{await p.evaluate(()=>{while(G.turn.length)undo();closeModal()});await zeig([]);await sleep(2200);await p.evaluate(()=>{while(G.turn.length)undo();next()});await bereit();await sleep(700)};
    const toast=()=>p.textContent('#toast');
    for(const vor of[true,false]){await leeren();await zeig([x20]);await ruhe(700);if(vor){await tippe(20,3);await zeig([x20,P(5,3)])}else{await zeig([x20,P(5,3)]);await sleep(120);await tippe(20,3)}await sleep(3000);ok(J((await turn()).sort())===J(['T20','T5']),`T20 übersehen, T5 schlägt ${vor?'gleich nach':'kurz vor'} dem Tippen ein: beide zählen `+J(await turn()))}
    await leeren();await zeig([P(18,1,MATT)]);await ruhe(700);await p.click('#bMiss');await zeig([P(18,1,MATT),P(19,1)]);await ist(['0','19'],'Daneben getippt, 19 schlägt ein: 19 zählt');
    for(const ms of[0,300,1000,2500]){await leeren();await zeig([x20]);await ruhe(700);await tippe(20,3);await sleep(ms);await zeig([x20,z20]);await sleep(3000);await ist(['T20','T20'],`T20 übersehen und getippt, ${ms/1000} s später echte zweite T20`,10)}
    await leeren();await zeig([x20]);await ruhe(700);await zeig([x20,z20]);await sleep(120);await tippe(20,3);await until(p,()=>/zweimal gezählt/.test($('toast').textContent),5000);await ist(['T20','T20'],'zweite T20 fliegt genau beim Tippen: gezählt',3000);ok(/T20 zweimal gezählt\? Dann Rückgängig/.test(await toast()),'und gemeldet: '+await toast());
    {const l=await alleBilder(),c=l.filter(q=>q.k==='pfeil').pop();ok(c.read==='T20'&&c.true==null,'das Bild der Kamera behält ihre eigene Lesung '+J(c))}
    await leeren();await zeig([z20]);await sleep(120);await tippe(20,3);await sleep(3000);await ist(['T20'],'ein Wurf, sofort getippt: zählt nur einmal',10);
    // Die Kamera hat schon gezählt, und der Finger kommt noch hinterher: beide zählen, aber nie still. Ein anderes Feld oder viel später ist ein eigener Pfeil
    for(const[ms,n,was,soll]of[[300,20,'gleich danach dasselbe Feld',true],[1500,20,'etwas später dasselbe Feld',true],[300,19,'gleich danach ein anderes Feld',false],[5000,20,'viel später dasselbe Feld',false]]){await leeren();await zeig([z20]);
      ok(await until(p,()=>G.turn.length===1,6000),'die Kamera zählt zuerst');await sleep(ms);await p.evaluate(()=>{$('toast').textContent=''});await tippe(n,3);await sleep(600);await ist(['T20','T'+n],'Kamera zählt, '+was+' getippt: beide zählen',2000);const t=await toast();ok(/T20 zweimal gezählt\? Dann Rückgängig/.test(t)===soll,(soll?'mit':'ohne')+' Hinweis: '+t)}
    {await leeren();await zeig([z20]);await sleep(350);await p.evaluate(()=>$('fehltK').click());await sleep(3000);await ist(['T20'],'Kamera zählt ihn, während die Frage offen ist',10);ok(await p.evaluate(()=>!$('fehltT'))&&/selbst gezählt/.test(await toast()),'die Frage geht von allein zu: '+await toast())}
    if(ZWEI){const amHandy=async(n,m)=>{await k.waitForSelector('#fehltK');await k.click('#fehltK');await k.waitForSelector('#fehltF');await sleep(500);const b=await k.locator('#fehltB').boundingBox(),[x,y]=at(n,m);return()=>k.mouse.click(b.x+b.width*(x+226)/452,b.y+b.height*(226-y)/452)};
      for(const ms of[0,1000]){await leeren();await zeig([x20]);await ruhe(700);await(await amHandy(20,3))();await sleep(ms);await zeig([x20,z20]);await sleep(3000);await ist(['T20','T20'],`am Kamera-Handy getippt, ${ms/1000} s später echte zweite T20`,10)}
      await leeren();await zeig([x20]);await ruhe(700);let los=await amHandy(20,3);await los();ok(await until(k,()=>/T20 zählt/.test($('toast').textContent),4000),'Kamera-Handy meldet „zählt“ nach der Antwort');
      await leeren();await zeig([x20]);await ruhe(700);await k.evaluate(()=>{$('toast').innerHTML=''});los=await amHandy(20,3);await k.evaluate(()=>{CamLink.devState.auf='1|0|0'});await los();ok(await until(k,()=>/Nicht gezählt, die Aufnahme ist schon vorbei/.test($('toast').textContent)&&!/T20 zählt/.test($('toast').textContent),4000),'Aufnahme vorbei: sagt es '+await k.textContent('#toast'));await ist([],'und zählt nicht',10);
      await leeren();await zeig([x20]);await ruhe(700);h0=(await hand()).length;leitung=false;await tippe(20,3);await ist(['T20'],'Verbindung kurz weg: zählt am Spielhandy');await sleep(4000);leitung=true;ok(await until(k,n=>{const l=CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand');return l.at(-1)?.true==='T20'&&l.at(-1).sicht!=='nichts'},8000),'Bild kommt nach, sobald sie wieder da ist '+J((await hand()).pop()));
      await leeren();await zeig([x20]);await ruhe(700);los=await amHandy(20,3);leitung=false;await los();ok(await until(k,()=>/antwortet gerade nicht/.test($('toast').textContent),6000),'Kamera-Handy sagt, dass die Antwort fehlt');leitung=true;await ist(['T20'],'und der Pfeil kommt nach')}
    console.log(' Später doch gelesen, ohne neuen Einschlag');
    // Der Pfeil ist im Bild von Anfang an klar da, nur der Erkennung vorenthalten. Dann wird er für sie langsam sichtbar, ohne Bewegung wie bei einem Wurf
    const v20=P(20,3,.99),sichtbar=()=>k.evaluate(async()=>{const w=()=>(window.CamLink?.dev?CamLink.devState.w:Cam.w).quiet;for(let i=0;i<300&&!(w()>4&&w()<9);i++)await new Promise(r=>setTimeout(r,20));   // gleich nach einem Blick der Kamera anfangen
      const l=__tarn.l,d=work.getContext('2d'),t=l.map(q=>q.slice());__tarn.l=[];const a=d.getImageData(0,0,960,540).data;for(let i=1;i<=20;i++){__tarn.l=t.map(([j,r,g,b])=>[j,r+(a[j]-r)*i/20,g+(a[j+1]-g)*i/20,b+(a[j+2]-b)*i/20]);await new Promise(r=>setTimeout(r,60))}__tarn.l=[]}),
      kam=()=>k.evaluate(()=>Math.max(0,...CamLog.V.flatMap(v=>v.d.filter(q=>q.k==='pfeil').map(q=>v.t+q.t)))),gelesen=async n=>until(k,n=>Math.max(0,...CamLog.V.flatMap(v=>v.d.filter(q=>q.k==='pfeil').map(q=>v.t+q.t)))>n,14000,n),weg=()=>p.evaluate(()=>{$('toast').innerHTML=''});
    for(const l of ZWEI?[0,900]:[0]){lahm=l;const mit=l?', Leitung 0,9 s langsam':'';
      for(const ms of[2000,5000]){await leeren();await zeig([v20]);await ruhe(700);await tippe(20,3);await sleep(ms);let n=await kam();await sichtbar();ok(await gelesen(n),'Kamera liest die T20 nach '+ms/1000+' s doch noch'+mit);await sleep(1500+l);await ist(['T20'],'derselbe Pfeil, zählt einmal',10);
        const c=(await alleBilder()).filter(q=>q.k==='pfeil').pop();ok(c.read==='T20'&&c.true==null,'und das Bild bleibt richtig '+J(c));await zeig([P(20,3),P(5,3)]);await ist(['T20','T5'],'der nächste zählt normal')}
      // Nach dem Tippen hat sich etwas bewegt: könnte ein neuer Pfeil sein, also zählen und melden
      await leeren();await zeig([v20]);await ruhe(700);await tippe(20,3);await sleep(1500);await k.evaluate(()=>__cam.wink(300));await ruhe(700);await weg();let n=await kam();await sichtbar();await gelesen(n);await ist(['T20','T20'],'dazwischen Bewegung: gezählt'+mit);ok(await until(p,()=>/T20 zweimal gezählt\? Dann Rückgängig/.test($('toast').textContent),3000),'und gemeldet');
      await leeren();await zeig([x20]);await ruhe(700);await tippe(20,3);await sleep(2000);await weg();await zeig([x20,z20]);await ist(['T20','T20'],'echte zweite T20: gezählt'+mit);ok(await until(p,()=>/T20 zweimal gezählt\? Dann Rückgängig/.test($('toast').textContent),3000),'und gemeldet');
      await leeren();await zeig([v20]);await ruhe(700);await tippe(20,3);await sleep(1500);await zeig([v20,P(20,3,.99,6)]);await sleep(600);await weg();n=await kam();await sichtbar();await gelesen(n);await until(p,()=>G.turn.length>1,3000+l);ok((await turn()).length>1,'zweite T20 landet unbemerkt daneben und wird später gelesen: nicht geschluckt '+J(await turn())+mit);ok(await until(p,()=>/zweimal gezählt|kam von der Kamera dazu/.test($('toast').textContent),3000),'und gemeldet');
      await leeren();await p.click('#bMiss');await sleep(600);await zeig([x20]);await ruhe(700);await weg();await zeig([x20,z20]);await sleep(120);await tippe(20,3);await until(p,()=>G.turn.length>2,5000+l);await ist(['0','T20','T20'],'Daneben ohne Bewegung, T20 übersehen, zweite T20 fliegt beim Tippen: alle drei zählen'+mit);ok(await until(p,()=>/T20 zweimal gezählt\? Dann Rückgängig/.test($('toast').textContent),3000),'und gemeldet')}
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
