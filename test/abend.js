// Generalprobe: ein ganzer Dartabend, so wie er wirklich gespielt wird. iPad (1180x820) als Spielgerät, Kamera-Handy (390x844) gekoppelt.
// Gespielt wird nur über Tippen, gelesen wird vom Bildschirm. Eine eigene Buchführung (Regeln, Statistik, Münzen, Trefferbild) rechnet unabhängig mit.
// Nach jedem Pfeil: Stand auf beiden Geräten richtig, richtiger Spieler, kein Knopf verdeckt, kein Fenster hängt, kein Seitenfehler, keine Computerstimme.
// Aufruf: node test/abend.js http://localhost:8108/ [kamera|stoerung|bot|runde|alle] [Startwert] [Ordner für Bilder]
// Gleicher Startwert = gleiche Würfe und gleiche Zwischenfälle. LAUT=1 schreibt jeden Schritt mit. Verbindung ist nachgebaut, nichts geht ins Internet.
// Zeiten werden mitgemessen (Pfeil im Brett bis Zahl, Ziehen bis zum Nächsten, wie lange Hinweise stehen). Zu langsam oder zu kurz gilt als Abweichung, ZEIT=0 schaltet das auf vollen Rechnern ab.
// FILM=60 nimmt 60 Sekunden ab dem Koppeln in echter Geschwindigkeit auf, beide Geräte und die Scheibe, und nennt die Sekunde jedes Schritts. Daraus wird mit ffmpeg ein GIF.
// Bei einer Abweichung: Bild beider Geräte und schritte.txt mit der genauen Schrittfolge im Ordner.
const fs=require('fs'),path=require('path');let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8108/',WAS=process.argv[3]||'alle',START=+process.argv[4]||1,OUT=process.argv[5]||path.join(require('os').tmpdir(),'abend-'+process.pid);
const lies=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),cg=lies('camgame.js'),au=lies('ausdauer.js'),src=lies('../index.html');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
const {scene,scenes,at,truth,MOCK}=new Function('V','W','H',cg.slice(cg.indexOf('/* --- Szene rendern'),cg.indexOf('let fails=0'))+';return{scene,scenes,at,truth,MOCK}')(V,960,540);
const NETZ=new Function(au.slice(au.indexOf('const NETZ='),au.indexOf('(async()=>{const br'))+';return NETZ')();
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),J=JSON.stringify;
const val=d=>d.n*d.m,lab=d=>!d.m?'0':d.n===25?(d.m===2?'Bull':'25'):['','','D','T'][d.m]+d.n,T=(n,m=1)=>({n,m});
class Stopp extends Error{}
const FILM=+process.env.FILM||0,VOLL=()=>require('os').loadavg()[0]>require('os').cpus().length*1.5,ffmpeg=(...a)=>require('child_process').execFileSync('ffmpeg',['-v','error','-y',...a]);
// Grenzen in ms: [Mittelwert (Median), einzelner Fall]. Die Rechner bei GitHub sind langsamer: Dort darf nur der einzelne Fall ein Viertel länger dauern, der Mittelwert nicht.
const AUSREISSER=process.env.GITHUB_ACTIONS?1.25:1;
const GRENZE={'Pfeil bis Zahl':[2000,4500],'Ziehen bis zum Nächsten':[2500,5000],'100+ und Jubel nach dem Pfeil':[9000,14000],'Leg-Bild':[6000,9000],'Bot je Pfeil':[3500,8000]};

/* ---------- Eigene Buchführung, ohne eine Zeile aus der App ---------- */
const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const feld=(x,y)=>{const r=Math.hypot(x,y);if(r<=6.35)return'Bull';if(r<=15.9)return'25';if(r>170)return'0';const n=ORD[Math.floor(((Math.atan2(x,y)*180/Math.PI+369)%360)/18)];return(r>=99&&r<=107?'T':r>=162?'D':'')+n};
const klon=o=>JSON.parse(J(o));
class X01{
  constructor(start,ft,ps){Object.assign(this,{art:'x01',start,ft,cur:0,leg:0,turn:[],vis:[],legs:[],over:null,ps:ps.map(q=>({...q,rem:start,l:0,ld:0,lv:0}))})}
  run(ds=this.turn){let r=this.ps[this.cur].rem,s=0;for(let i=0;i<ds.length;i++){r-=val(ds[i]);s+=val(ds[i]);if(!r&&ds[i].m===2)return{win:1,done:1,u:i+1,rem:0,sum:s};if(r<2)return{bust:1,done:1,u:i+1,rem:this.ps[this.cur].rem,sum:0}}return{rem:r,sum:s,u:ds.length,done:ds.length>2}}
  weiter(){while(!this.run().done)this.turn.push({n:0,m:0,src:'auto'});const j=this.run(),p=this.ps[this.cur],ds=this.turn.slice(0,j.u);
    let r=p.rem,coA=0;ds.forEach((d,i)=>{if(!this.egal&&(r===50?i===2||d.n===25:r<=40&&r>0&&r%2===0))coA++;r-=val(d)});   // Versuch auf Doppel
    const n=j.win?j.u:3;p.ld+=n;p.lv++;this.vis.push({p:this.cur,leg:this.leg,sum:j.sum,n,ds,f9:p.lv<4,coA,win:!!j.win});this.turn=[];
    if(j.win){p.l++;this.legs.push({p:this.cur,darts:p.ld});if(p.l>=this.ft){this.over=this.cur;p.rem=0;return}this.leg++;for(const q of this.ps)Object.assign(q,{rem:this.start,ld:0,lv:0});this.cur=this.leg%this.ps.length;return}
    p.rem=j.rem;this.cur=(this.cur+1)%this.ps.length}
  soll(){return{rest:this.ps.map((q,i)=>i===this.cur&&this.over===null?this.run().rem:q.rem),legs:this.ft>1?this.ps.map((q,i)=>q.l+(i===this.cur&&this.over===null&&this.run().win?1:0)):null}}}   // Die Tafel zählt das Leg schon mit dem letzten Pfeil, gebucht wird mit „Weiter“
const CRN=[20,19,18,17,16,15,25];
class Cricket{
  constructor(ps,runden){Object.assign(this,{art:'cricket',runden,cur:0,leg:0,turn:[],vis:[],legs:[],over:null,ps:ps.map(q=>({...q,sc:0,r:0,mk:Object.fromEntries(CRN.map(n=>[n,0]))}))})}
  run(ds=this.turn){const p=this.ps[this.cur],mk={...p.mk};let sc=p.sc,z=0;const o=this.ps.filter(q=>q!==p);
    for(let i=0;i<ds.length;i++){const d=ds[i];if(d.n in mk)for(let k=0;k<d.m;k++)if(mk[d.n]<3){mk[d.n]++;z++}else if(o.some(q=>q.mk[d.n]<3)){sc+=d.n;z++}
      if(CRN.every(n=>mk[n]>2)&&o.every(q=>q.sc<=sc))return{mk,sc,z,win:1,done:1,u:i+1}}return{mk,sc,z,u:ds.length,done:ds.length>2}}
  weiter(){while(!this.run().done)this.turn.push({n:0,m:0,src:'auto'});const j=this.run(),p=this.ps[this.cur];Object.assign(p,{mk:j.mk,sc:j.sc});p.r++;this.vis.push({p:this.cur,z:j.z,n:j.win?j.u:3,ds:this.turn.slice(0,j.u)});this.turn=[];if(j.win)this.over=this.cur;else this.cur=(this.cur+1)%this.ps.length}
  soll(){const j=this.over===null&&this.run();return{rest:this.ps.map((q,i)=>j&&i===this.cur?j.sc:q.sc),mk:this.ps.map((q,i)=>CRN.map(n=>j&&i===this.cur?j.mk[n]:q.mk[n]).map(k=>Math.min(3,k)))}}}
// Was ein Spiel dem Spieler in Statistik, XP und Münzen bringen muss (docs/muenzen.md)
function zaehle(g,i){const vs=g.vis.filter(v=>v.p===i),x=g.art==='x01',s={thrown:0,xd:0,pts:0,f9p:0,f9d:0,v100:0,v140:0,v180:0,hiV:0,coA:0,coH:0,hiCo:0,legsW:0,best:0,dbl:0,trip:0,bull:0,t20:0,marks:0,rounds:0,seg:{},vb:[0,0,0,0,0,0,0],xy:0,fin:0};let echt=0,cam=0;const max={};
  for(const v of vs){for(const d of v.ds){const l=lab(d);s.seg[l]=(s.seg[l]||0)+1;if(d.src!=='auto'){echt++;if(d.src==='cam')cam++}if(d.xy)s.xy++;if(d.m===2)s.dbl++;if(d.m===3)s.trip++;if(d.n===25&&d.m)s.bull++;if(l==='T20')s.t20++}
    if(v.ds.some(d=>d.src!=='auto'))s.thrown+=v.ds.length;if(!x){s.marks+=v.z;s.rounds++;continue}
    s.xd+=v.n;s.pts+=v.sum;if(v.f9){s.f9p+=v.sum;s.f9d+=v.n}if(v.sum>99)s.v100++;if(v.sum>139)s.v140++;if(v.sum===180){s.v180++;max[v.leg]=(max[v.leg]||0)+1}s.hiV=Math.max(s.hiV,v.sum);s.vb[[40,60,80,100,140,180].filter(k=>v.sum>=k).length]++;
    s.coA+=v.coA;if(v.win){if(v.coA)s.coH++;s.hiCo=Math.max(s.hiCo,v.sum);s.fin+=v.sum>169?300:v.sum>160?150:v.sum>130?80:v.sum>100?40:v.sum>80?20:v.sum>40?10:5}}
  for(const l of g.legs)if(l.p===i){s.legsW++;if(g.start===501&&(!s.best||l.darts<s.best))s.best=l.darts}
  s.win=g.over===i;s.cam=echt>0&&cam/echt>=.9;const fair=s.win&&g.ps.every((_,k)=>k===i||g.vis.some(v=>v.p===k&&v.ds.some(d=>d.m)));s.fair=fair;s.bot=fair?Math.max(0,...g.ps.map(q=>q.bot||0)):0;
  let c=s.fin+s.v180*50+(s.v140-s.v180)*15+(s.v100-s.v140)*5+Object.values(max).filter(k=>k>2).length*200+s.legsW*10+(fair?25:0);c+=Math.round(c*.1);if(s.cam)c+=Math.round(c*.5);s.coins=c;   // erster Tag: Serie 10 %
  s.neun=s.cam?g.legs.filter(l=>l.p===i&&g.start===501).reduce((a,l)=>a+(l.darts===9?5000:l.darts===10?1000:0),0):0;
  s.xp=s.thrown+s.v100*10+s.v140*15+s.v180*40+Math.round(s.hiCo/2)+s.legsW*15+(fair?60:0)+s.marks+Math.round(s.bot*4.5);return s}

/* ---------- Ein Abend: zwei Geräte, tippen, lesen, prüfen ---------- */
async function abend(br,teil,ablauf){
  let seed=START*7919+teil.length*131+teil.charCodeAt(0),t0=Date.now();const R=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},ri=n=>Math.floor(R()*n),aus=a=>a[ri(a.length)];
  const zeiten={},messe=(n,ms)=>(zeiten[n]=zeiten[n]||[]).push(Math.round(ms)),uhr={},filme=[];let tafel=null;const S=[],F=new Map(),log=t=>{if(FILM&&tafel&&Date.now()-filme.at(-1).t>FILM*1000)throw new Stopp('Film fertig');S.push(((Date.now()-t0)/1000).toFixed(1)+' '+t);if(process.env.LAUT)console.log('   ',S.at(-1))},ctxs=[],kan=new Map(),z={pfeile:0,lese:0,frage:0,wdh:0,pruef:0};let funkaus=false;
  const an=(k,fn,...a)=>k.page.evaluate(fn,...a).catch(()=>{}),liste=name=>{const l={};for(const[i,k]of kan)if(k.name===name&&k.m)l[i]=[k.m];return l},wer=name=>{const l=liste(name);for(const[i,k]of kan)if(k.name===name)an(k,([i,l])=>{const c=window.__kan?.[i];if(c&&!c.zu){c.l=l;c.p?.()}},[i,l])},ab=i=>{const k=kan.get(i);if(k){kan.delete(i);wer(k.name)}};
  // Fund festhalten: einmal je Art, mit Bildern und Schrittfolge. fest: danach ist der Teil nicht mehr sinnvoll weiterzuspielen
  const melde=async(art,t,fest)=>{if(!br.isConnected()){art='Browser beendet';t='Der Browser war weg (Zeitgrenze oder Absturz), das sagt nichts über die App';fest=true}if(!F.has(art)){F.set(art,t);log('ABWEICHUNG '+art+': '+t);console.log(`  FEHLER [${teil}, Startwert ${START}] ${art}: ${t}`);const o=path.join(OUT,teil+'-'+START+'-'+F.size);fs.mkdirSync(o,{recursive:true});fs.writeFileSync(path.join(o,'schritte.txt'),`Teil ${teil}, Startwert ${START}\n${art}: ${t}\n\n${S.join('\n')}\n`);
      await p.screenshot({path:path.join(o,'ipad.png')}).catch(()=>{});if(k)await k.screenshot({path:path.join(o,'kamera.png')}).catch(()=>{});console.log('         Bilder und Schritte: '+o)}
    if(fest)throw new Stopp(art)};
  async function geraet(name,w,h,cam){const c=await br.newContext({locale:'de-DE',timezoneId:'Europe/Berlin',viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block',...(FILM?{recordVideo:{dir:path.join(OUT,'film'),size:{width:w,height:h}}}:{})});ctxs.push(c);
    await c.route(u=>!/^http:\/\/(localhost|127\.0\.0\.1)/.test(u.href),r=>r.abort());await c.route(/three\.min\.js/,r=>r.abort());
    await c.route('**/__f/*',r=>r.fulfill({status:200,body:scenes[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));
    await c.exposeBinding('__netzNeu',({page})=>{for(const[i,k]of[...kan])if(k.page===page)ab(i)});await c.exposeBinding('__netzAuf',({page},i,name)=>{kan.set(i,{page,name})});await c.exposeBinding('__netzAb',(_,i)=>ab(i));await c.exposeBinding('__netzDa',(_,i,m)=>{const k=kan.get(i);if(k){k.m=m;wer(k.name)}});
    await c.exposeBinding('__netzRaus',(_,i,m)=>{const k=kan.get(i);if(!k||funkaus)return;const t=J(m);for(const[j,q]of kan)if(j!==i&&q.name===k.name)an(q,([j,t])=>{const c=window.__kan?.[j];if(c&&!c.zu)c.b?.({payload:JSON.parse(t)})},[j,t])});
    await c.exposeBinding('__fund',(_,art,t)=>melde(art,t));await c.exposeBinding('__uhr',(_,e,t,x)=>uhrwerk(e,t,x));
    await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:NETZ}));if(cam)await c.addInitScript(MOCK);
    if(cam)await c.addInitScript(t=>{if(!localStorage.getItem('180.cal'))localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}))},truth);   // Eckpunkte wie beim letzten Mal, das Antippen der vier Punkte prüft autocal.js
    await c.addInitScript(()=>{ // Computerstimme abhören. Der leise Anstoß mit Leerzeichen ist erlaubt
      try{speechSynthesis.speak=u=>{const t=(u.text||'').trim();if(t)__fund('Computerstimme','spricht „'+t+'“')}}catch{}
      // Läuft dauernd mit: Bot wirft in die Wiederholung, Frage der Kamera, während der Bot dran ist
      let n=0,seit=0;setInterval(()=>{const b=document.querySelector('#scores .ps.now .tag');const t=[...document.querySelectorAll('#turn [data-i]')].filter(e=>/\w/.test(e.textContent)).length;
        if(b&&document.getElementById('nah')&&t>n&&n!==null)__fund('Bot wirft in die Wiederholung','Pfeil '+t+' erscheint hinter der Wiederholung');n=t;
        const f=b&&document.querySelector('#leerFrage,#prallFrage');if(!f)seit=0;else if(!seit)seit=Date.now();else if(seit>0&&Date.now()-seit>700){seit=-1;__fund('Frage beim Bot','„'+f.textContent.slice(0,60)+'“, obwohl der Bot dran ist')}},60);
      // Uhr: was wann auf dem Schirm erscheint und verschwindet
      const da={},TT=new Map();let w=-1,m=0;setInterval(()=>{const t=Date.now(),q=s=>document.querySelector(s);if(q('#play')){const c=[...document.querySelectorAll('#scores .ps')].findIndex(e=>e.classList.contains('now')),k=[...document.querySelectorAll('#turn [data-i]')].filter(e=>/\w/.test(e.textContent)).length;
          if(c!==w){w=c;m=0;__uhr('dran',t,{c,bot:!!q('#scores .ps.now .tag')})}if(k!==m){if(k>m)__uhr('pfeil',t,{k,bot:!!q('#scores .ps.now .tag')});m=k}}
        for(const i of['nah','cheer','legBild'])if(!!q('#'+i)!==!!da[i]){__uhr(da[i]?'weg':'da',t,{i,ms:da[i]?t-da[i]:0});da[i]=da[i]?0:t}
        // Hinweise unten: wie lange stehen sie, und liegen sie über einem Knopf, den man gerade braucht?
        for(const d of q('#toast')?.children||[])if(!TT.has(d)&&!d.querySelector('button')&&d.textContent.trim())TT.set(d,{t,x:d.textContent.trim(),v:0});
        for(const[d,o]of TT){if(!d.isConnected){TT.delete(d);__uhr('hinweis',t,{x:o.x,ms:t-o.t,ueber:o.v,b:o.b});continue}const r=d.getBoundingClientRect();for(const b of document.querySelectorAll('#play .ctl button,#play #turn button')){if(b.disabled)continue;const c=b.getBoundingClientRect(),f=Math.max(0,Math.min(r.right,c.right)-Math.max(r.x,c.x))*Math.max(0,Math.min(r.bottom,c.bottom)-Math.max(r.y,c.y));if(f>c.width*c.height*.3){o.v+=30;o.b=b.id||'Pfeil '+(+b.dataset.i+1);break}}}},30)});
    if(FILM)await c.addInitScript(()=>{delete Element.prototype.requestFullscreen;addEventListener('pointerdown',e=>{const d=document.createElement('div');d.style.cssText=`position:fixed;left:${e.clientX-22}px;top:${e.clientY-22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #fff;pointer-events:none;z-index:99999`;document.body.append(d);setTimeout(()=>d.remove(),350)},true)});
    const q=await c.newPage();filme.push({name,t:Date.now(),q});q.setDefaultTimeout(30000);q.on('pageerror',e=>melde('Seitenfehler '+name,e.message+' '+((e.stack||'').split('\n')[1]||'').trim()));q.on('dialog',d=>{log('Rückfrage: '+d.message());d.accept()});return q}
  let k=null,g=null,brett=[];
  function uhrwerk(e,t,x){if(e==='pfeil'){if(x.bot){if(uhr.bot)messe('Bot je Pfeil',t-uhr.bot);uhr.bot=t}else if(uhr.wurf){messe('Pfeil bis Zahl',t-uhr.wurf);uhr.wurf=0}if(x.k===3||1)uhr.letzter=t}
    if(e==='dran'){uhr.bot=x.bot?t:0;if(uhr.zug){messe('Ziehen bis zum Nächsten',t-uhr.zug);uhr.zug=0}}
    if(e==='da'&&x.i==='nah'){uhr.nah=uhr.letzter;uhr.wdh=Date.now()}if(e==='weg'){if(x.i==='legBild')messe('Leg-Bild',x.ms);else if(uhr.nah){clearTimeout(uhr.nt);const ms=t-uhr.nah;uhr.nt=setTimeout(()=>{messe('100+ und Jubel nach dem Pfeil',ms);uhr.nah=0},x.i==='nah'?900:0)}if(x.i==='cheer'&&!uhr.nah);}
    if(e==='da'&&x.i==='cheer')clearTimeout(uhr.nt);
    if(e==='hinweis'){(zeiten.hinweise=zeiten.hinweise||[]).push([x.ms,x.x]);if(x.ueber>1500)melde('Hinweis verdeckt Knopf',`„${x.x}“ liegt ${(x.ueber/1000).toFixed(1)} s über ${x.b}`);const soll=600+x.x.length*30;if(process.env.ZEIT!=='0'&&x.ms<soll&&!VOLL())melde('Hinweis zu kurz',`„${x.x}“ stand nur ${(x.ms/1000).toFixed(1)} s, zum Lesen braucht man etwa ${(soll/1000).toFixed(1)} s`)}}const alleSpiele=[],p=await geraet('iPad',1180,820);
  const bis=async(q,f,a,ms=15000)=>{const t=Date.now();do{if(await q.evaluate(f,a).catch(()=>false))return true;await sleep(80)}while(Date.now()-t<ms);return false};
  const tippe=async(sel,was,q=p)=>{log((q===k?'Kamera-Handy: ':'')+'tippt '+(was||sel));try{await q.locator(sel).first().tap({timeout:6000})}catch(e){const w=await q.evaluate(s=>{const e=document.querySelector(s);if(!e)return'nicht da';const r=e.getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.disabled?'gesperrt':'verdeckt von '+(o?o.tagName+'#'+o.id+'.'+o.className:'nichts, liegt außerhalb')},sel).catch(()=>'?');await melde('Knopf geht nicht',(was||sel)+': '+w,true)}};
  const tipps=async()=>{for(let i=0;i<4&&await p.locator('#coach [data-act=tipok]').count();i++){await p.locator('#coach [data-act=tipok]').first().tap({timeout:3000}).catch(()=>{});await sleep(150)}};
  /* Anzeige ablesen */
  const lage=()=>p.evaluate(()=>{const q=s=>[...document.querySelectorAll(s)],da=s=>!!document.querySelector(s),t=e=>e.textContent.trim();
    return{spiel:da('#play'),rest:q('#scores .ps').map(e=>+t(e.querySelector('.sc'))),namen:q('#scores .ps .who b').map(t),legs:q('#scores .ps .lg b').map(e=>+t(e)),cur:q('#scores .ps').findIndex(e=>e.classList.contains('now')),turn:q('#turn [data-i]').map(t).filter(x=>/\w/.test(x)),
      mk:q('.crk .c').map(e=>/zu/.test(e.getAttribute('aria-label'))?3:+e.getAttribute('aria-label').match(/(\d) von/)[1]),fenster:!document.getElementById('modal').hidden&&t(document.getElementById('modal')).slice(0,80),ueber:['nah','cheer','legBild','pcStage'].filter(i=>da('#'+i)).concat(document.body.classList.contains('intro')?['Einlauf']:[]),
      frage:t(document.querySelector('#leerFrage,#prallFrage')||{textContent:''}),alarm:t(document.getElementById('camAlarm')||{textContent:''}),pille:t(document.getElementById('camPill')||{textContent:''}),hinweis:t(document.getElementById('hint')||{textContent:''}),toast:t(document.getElementById('toast')||{textContent:''}).slice(0,160),titel:t(document.querySelector('h1')||{textContent:''})}});
  const klar=async(was='nach der Einblendung')=>{if(!await bis(p,()=>!document.querySelector('#nah,#cheer,#pcStage')&&!document.body.classList.contains('intro')&&document.getElementById('modal').hidden,0,15000)){const l=await lage();await melde('Fenster hängt',`${was}: ${l.ueber.join()||l.fenster} nach 15 Sekunden noch da`,true)}};
  const verdeckt=()=>p.evaluate(()=>[...document.querySelectorAll('#play button,#nav button,#camAlarm button,#toast button,#fixSheet button')].filter(b=>!b.disabled&&b.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,n=(b.id||b.dataset.act||b.textContent.trim()).slice(0,30);if(r.width<4)return'';if(x<0||y<0||x>innerWidth||y>innerHeight)return b.closest('.ctl')?n+' außerhalb des Bildschirms':'';const o=document.elementFromPoint(x,y);return!o||o===b||b.contains(o)?'':n+' unter '+(o.id||o.closest('[id]')?.id||o.className||o.tagName)}).filter(Boolean));
  // Hauptprüfung nach jedem Pfeil
  async function pruef(wann,opt={}){z.pruef++;const s=g.soll(),soll={rest:s.rest,cur:g.cur,turn:g.turn.map(lab),namen:g.ps.map(q=>q.name),...(s.legs?{legs:s.legs}:{}),...(s.mk?{mk:s.mk.flat()}:{})};let l,ist;const t=Date.now();
    for(;;){l=await lage();ist={rest:l.rest,cur:l.cur,turn:l.turn.map(x=>x.replace('?','')),namen:l.namen,...(s.legs?{legs:l.legs}:{}),...(s.mk?{mk:l.mk}:{})};if(J(ist)===J(soll))break;if(Date.now()-t>3500)await melde('Spielstand falsch',`${wann}: iPad zeigt ${J(ist)}, richtig ist ${J(soll)}`,true);await sleep(100)}
    if(k&&!g.ps[g.cur].bot&&!opt.ohneKamera){const t=Date.now();let d;for(;;){d=await k.evaluate(()=>[...document.querySelectorAll('#clDDarts span.has')].map(e=>e.textContent));if(J(d)===J(soll.turn))break;if(Date.now()-t>4000){await melde('Kamera-Handy zeigt anderes',`${wann}: Kamera-Handy ${J(d)}, richtig ist ${J(soll.turn)}`);break}await sleep(120)}}
    if(opt.schnell)return l;await klar(wann);
    let v;for(let i=0;i<12&&(v=await verdeckt()).length;i++)await sleep(250);if(v.length)await melde('Knopf verdeckt',`${wann}: ${v.join(', ')}`);return l}
  /* Kamera und Brett */
  const zeig=async d=>{brett=d;const s=scene(d);await k.evaluate(s=>__cam.show(s),s);if(tafel)tafel.evaluate(s=>zeige(s),s).catch(()=>{});return Date.now()};
  const stelle=d=>{if(!d.m)return[(R()<.5?-1:1)*(182+ri(20)),60+ri(80)];const w=d.n===25?(d.m===2?[[0,0],[3,-3],[-3,3]]:[[0,11],[10,-3],[-10,-3]]):[0,-6,6,-3,3].map(a=>at(d.n,d.m,a+(R()-.5)));return w.find(q=>brett.every(b=>Math.hypot(b[0]-q[0],b[1]-q[1])>11))||w[0]};
  const kbereit=(ms=20000)=>bis(k,()=>CamLink.devState.gate==='play'&&CamLink.devState.wst==='ready'&&!!CamLink.devState.w?.empty,0,ms);
  async function einrichten(steckt){await tippe('[data-act=clDStart]','Kamera starten',k);if(!await bis(k,()=>!!document.querySelector('[data-act=camOk]')&&!!Cam.stream&&!!Cam.pts))await melde('Kamera startet nicht','Einrichtung erscheint nicht',true);await sleep(1200);if(await k.evaluate(()=>!Cam.on))await tippe('[data-act=camOk]','Leere Scheibe übernehmen',k);
    if(steckt){if(!await bis(k,()=>/stecken noch Pfeile/.test(document.getElementById('app').innerText),0,6000))await melde('Steckende Pfeile übersehen','Das Kamera-Handy hält die Scheibe mit Pfeilen für leer');await pruef('Kamera-Handy neu, Pfeile stecken noch',{ohneKamera:1});log('zieht die alten Pfeile');await zeig([])}
    if(!await bis(k,()=>Cam.on&&!!document.getElementById('clDDarts')))await melde('Kamera startet nicht','nach dem Übernehmen der leeren Scheibe zählt sie nicht',true)}
  // Nur für den Film: die Scheibe, wie sie das Kamera-Handy sieht
  async function scheibe(){const c=await br.newContext({viewport:{width:430,height:430},recordVideo:{dir:path.join(OUT,'film'),size:{width:430,height:430}}});ctxs.push(c);await c.route('**/__f/*',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:scenes[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));
    const q=await c.newPage();filme.push({name:'Scheibe',t:Date.now(),q});await q.setContent('<body style="margin:0;background:#111"><canvas width=960 height=540 style="position:absolute;left:-240px;top:-75px;height:580px"></canvas>');await q.evaluate(u=>{window.zeige=async k=>{const b=await(await fetch(u+'__f/'+encodeURIComponent(k))).arrayBuffer();document.querySelector('canvas').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b),960,540),0,0)}},URL);tafel=q}
  // Alle Aufnahmen auf denselben Anfang schneiden: links iPad, rechts Kamera-Handy und darunter die Scheibe
  function filmen(){try{const d=path.join(OUT,'film'),f=n=>filme.find(x=>x.name===n),t=f('Scheibe')?.t||t0,aus=x=>['-ss',Math.max(0,(t-x.t)/1000).toFixed(2),'-i',x.pfad],V=['-c:v','libx264','-preset','ultrafast','-crf','18','-pix_fmt','yuv420p','-r','25'];ffmpeg(...aus(f('iPad')),...V,path.join(d,'ipad.mp4'));
      if(k)ffmpeg(...aus(f('Kamera-Handy')),...aus(f('Scheibe')),'-filter_complex','[0:v]fps=25,scale=390:844[a];[1:v]fps=25,scale=390:390[b];[a][b]vstack=shortest=1',...V,path.join(d,'rechts.mp4'));
      fs.writeFileSync(path.join(d,'schritte.txt'),S.map(z=>{const[a,...b]=z.split(' ');return(+a-(t-t0)/1000).toFixed(1)+' '+b.join(' ')}).join('\n'));console.log('  Film: '+d+' (ipad.mp4, rechts.mp4, Sekunden in schritte.txt)')}catch(e){console.log('  Film nicht fertig: '+String(e.message).slice(0,300))}}
  async function koppeln(){await tippe('.hub-row[data-act=camera]','Kamera');await p.waitForSelector('[data-act=clPair]');await tipps();await tippe('[data-act=clPair]','Koppeln');const code=await p.locator('.cl-code').getAttribute('aria-label');k=await geraet('Kamera-Handy',390,844,true);await k.goto(URL+'?cam='+code.replace(/\D/g,''));log('Kamera-Handy scannt den Code');await k.waitForSelector('[data-act=clDStart]');if(FILM)await scheibe();await zeig([]);await einrichten();
    if(!await bis(p,()=>/Los geht/.test(document.getElementById('clGo')?.textContent||'')))await melde('Kopplung','iPad meldet nicht, dass die Kamera steht',true);await tippe('#clGo','Los geht es')}
  async function anmelden(){await p.goto(URL);await p.waitForSelector('#eName');await p.locator('#eName').fill('Maxi');log('trägt Maxi ein');await tippe('[data-act=esave]','Spieler erstellen');await p.waitForSelector('.hub');await tipps()}
  /* Pfeile */
  const brettPunkt=async(x,y)=>{const B=await p.locator('#board').boundingBox();if(!B||B.width<50)await melde('Scheibe fehlt','zum Antippen ist keine Scheibe da',true);await p.touchscreen.tap(B.x+B.width*(x+226)/452,B.y+B.height*(226-y)/452)};
  const setz=d=>{g.turn.push(d);z.pfeile++};
  // von Hand auf der Scheibe eintragen
  async function hand(d,opt={}){await klar();const v=g.turn.length;d={...d,bild:!!k&&await p.evaluate(()=>!!window.Fehlt?.darf())&&await k.evaluate(()=>!!CamLink.devState.w?.empty).catch(()=>false)};   // bild: Die Kamera läuft und kennt die leere Scheibe, also muss es ein Bild dazu geben
    if(!d.m){await tippe('#bMiss','Daneben');setz({...d,src:'tap'})}else{const q=opt.q||at(d.n,d.m,(R()-.5)*8);log('tippt '+lab(d)+' auf der Scheibe');await brettPunkt(...q);setz({...d,src:'tap',xy:1})}await pruef(`Pfeil ${v+1} von Hand (${lab(d)})`,opt)}
  // Pfeil i auf d ändern, wie ein Mensch: Pfeil antippen, Scheibe wählen, Feld antippen
  async function aendern(i,d,warum='Korrektur'){await klar();clearTimeout(uhr.nt);uhr.nah=0;log(`${warum}: Pfeil ${i+1} ist ${lab(d)}`);const alt=g.turn[i];await tippe(`#turn [data-i="${i}"]`,'Pfeil '+(i+1));await sleep(250);if(await p.locator('#fixSheet [data-fx=board]').count())await tippe('#fixSheet [data-fx=board]','Auf der Scheibe');
    if(d.m){await bis(p,()=>document.getElementById('board')?.getBoundingClientRect().width>50,0,3000);await sleep(150);uhr.letzter=Date.now();/* der zweite Jubel zählt ab der Korrektur, nicht ab dem Wurf davor */await brettPunkt(...at(d.n,d.m))}else{uhr.letzter=Date.now();await tippe('#bMiss','Daneben')}g.turn[i]={...d,src:'fix',xy:d.m?1:0,gelesen:alt.gelesen,bild:alt.bild,war:1};g.turn.length=g.run().u;await pruef('nach '+warum)}
  // Pfeil fliegt, die Kamera liest ihn. Liest sie falsch, bessert der Spieler nach
  async function wurf(d,opt={}){if(!opt.ohneBereit&&!await bis(k,()=>CamLink.devState.gate==='play'&&!!CamLink.devState.w?.empty&&/ready|dart|darts/.test(CamLink.devState.wst),0,20000))await melde('Kamera zählt nicht',`vor dem Wurf ${lab(d)}: Zustand ${await k.evaluate(()=>CamLink.devState.gate+' '+CamLink.devState.wst)}`,true);
    const v=g.turn.length,q=opt.q||stelle(d),anfang=Date.now();log(`wirft ${lab(d)}`);uhr.wurf=await zeig([...brett,q]);if(opt.ohneBereit)uhr.wurf=0;if(!await bis(p,v=>[...document.querySelectorAll('#turn [data-i]')].filter(e=>/\w/.test(e.textContent)).length>v,v,opt.ms||14000))await melde('Pfeil fehlt',`${lab(d)} steckt seit ${(opt.ms||14000)/1000} Sekunden, das iPad zeigt ihn nicht`,true);
    const l=(await lage()).turn[v]||'',les=l.replace('?','');const roh=await p.evaluate(v=>({n:G.turn[v].n,m:G.turn[v].m}),v);setz({...roh,src:'cam',xy:1,gelesen:les});
    if(l.includes('?')){z.frage++;await pruef('unsicherer Pfeil',{schnell:1});if(les===lab(d)){{const j=g.run();if(j.done&&(j.win||j.sum>99)&&!(uhr.wdh>anfang))await bis(p,()=>!!document.getElementById('nah'),0,3500)}/* erst die Wiederholung abwarten, sonst geht sie genau beim Tippen auf */await klar();log('Kamera ist unsicher, der Pfeil stimmt');await tippe(`#turn [data-i="${v}"]`,'Pfeil '+(v+1));await tippe('#play [data-act=okDart]',les+' stimmt');g.turn[v].ja=1}}
    if(les!==lab(d)){z.lese++;await aendern(v,d,`Kamera las ${les}`)}
    const j=g.run();if(j.done&&(j.win||j.sum>99)){if(uhr.wdh>anfang)z.wdh++;   // lief schon, während nachgefragt oder berichtigt wurde
      else if(!await bis(p,()=>!!document.getElementById('nah'),0,3500))await melde('Wiederholung fehlt',`${j.sum} Punkte, aber keine Wiederholung`);else{z.wdh++;if(opt.gleich)return log('wartet die Wiederholung nicht ab')}}
    await pruef(`Pfeil ${v+1} (${lab(d)})`,opt)}
  let vorher=[];const buche=()=>{vorher.push(klon({...g,ps:g.ps}));g.weiter()},zurueck=()=>Object.assign(g,vorher.pop());
  const wechsel=async(wie,o)=>{const w=g.over!==null?null:g.cur;if(g.over!==null)return;const l=g.vis.at(-1)?.win&&g.art==='x01';if(l)await bis(p,()=>!!document.getElementById('legBild'),0,1500);if(l&&!await bis(p,()=>!document.getElementById('legBild'),0,12000))await melde('Fenster hängt','Leg-Balken geht nicht weg');if(!g.ps[w].bot)await pruef(wie,o)};
  async function ziehen(){log('zieht die Pfeile');uhr.zug=await zeig([]);const n=g.turn.length;buche();if(!await bis(p,()=>!document.getElementById('play')||!document.querySelector('#scores .ps.now')||[...document.querySelectorAll('#turn [data-i]')].every(e=>!/\w/.test(e.textContent)),0,15000))await melde('Ziehen schaltet nicht weiter',`nach ${n} Pfeilen`,true);await wechsel('nach dem Ziehen')}
  async function weiter(o={}){await klar();await sleep(850);await tippe('#bNext','Weiter');buche();if(o.doppelt){log('tippt doppelt');await p.locator('#bNext').tap({timeout:3000}).catch(()=>{})}await wechsel('nach Weiter',o)}
  /* Was ein guter Spieler anpeilt, manchmal trifft er daneben */
  function ziel(gut=.6){const r=g.run().rem,m=(d,s)=>R()<gut?d:s;if(r===50)return m(T(25,2),T(25));if(r<=40&&r%2===0)return m(T(r/2,2),r/2>1?T(r/2):T(0,0));if(r<=40)return T([32,16,8,4,2].map(x=>r-x).find(x=>x>0&&x<21)||1);if(r<=60)return T(r-40);if(r<=100)for(const n of[20,19,18,17,16,15,14,13,12,11,10])if(r-3*n>1&&r-3*n<=40&&(r-3*n)%2===0)return m(T(n,3),T(n));return m(T(aus([20,20,19]),3),aus([T(20),T(20),T(5),T(1),T(18)]))}
  async function aufnahme(gut,opt={}){while(!g.run().done)await(opt.hand?hand:wurf)(ziel(gut),opt)}
  /* Ergebnis und Abrechnung gegen die Buchführung */
  const profil=()=>p.evaluate(()=>{const q=me();return{st:q.st,coins:q.coins,xp:q.xp,lv:lvl(q.xp).l,ach:Object.keys(q.ach).length,hist:q.hist.map(h=>[h.res,h.vs,h.avg]),q:q.q.l,botMax:q.botMax||0,letzt:(lastRes||[]).filter(r=>r.p).map(r=>({xp:r.xp,coins:r.coins,ach:r.newA.map(a=>[a.id,a.paid]),q:r.qDone.map(x=>x.c),lv0:r.lv0,lv1:r.lv1}))[0]}});
  let konto=null;const ich=()=>g.ps.findIndex(q=>q.ich);
  async function siegerseite(){if(!await bis(p,()=>!!document.querySelector('[data-act=again],[data-act=tour]')&&!document.getElementById('play'),0,15000))await melde('Siegerseite fehlt','nach dem letzten Pfeil kommt kein Ergebnis',true);
    const t=await p.evaluate(()=>document.getElementById('app').innerText);if(!t.includes(g.ps[g.over].name))await melde('Siegerseite falsch',`Sieger ${g.ps[g.over].name} steht nicht da`);
    if(g.art==='x01')for(let i=0;i<g.ps.length;i++){const s=zaehle(g,i),a=(s.pts/s.xd*3).toFixed(1).replace('.',',');if(!t.includes(a))await melde('Siegerseite falsch',`Schnitt ${a} von ${g.ps[i].name} steht nicht da`)}
    await rechne()}
  async function rechne(){const i=ich();alleSpiele.push(g);const s=zaehle(g,i),a=await profil(),v=konto,st=a.st,L=a.letzt,fehlt=[],eq=(n,ist,soll)=>{if(J(ist)!==J(soll))fehlt.push(`${n} ${J(ist)} statt ${J(soll)}`)};
    const o=v?.st,plus=(n,x)=>eq(n,st[n]-(o?.[n]||0),x),x=g.art==='x01';plus('darts',s.thrown);
    if(x){for(const n of['pts','f9p','f9d','v100','v140','v180','coA','coH','legsW','xd'])eq(n,(st[n]||0)-(o?.[n]||0),s[n]);eq('hiV',st.hiV,Math.max(o?.hiV||0,s.hiV));eq('hiCo',st.hiCo,Math.max(o?.hiCo||0,s.hiCo));eq('legs',st.legs-(o?.legs||0),g.legs.length);eq('bestes Leg',st.best||0,Math.min(...[o?.best,s.best].filter(Boolean),1e9)%1e9);eq('Aufnahmen',st.vb.map((q,k)=>q-(o?.vb[k]||0)),s.vb)}
    else{eq('Treffer',st.cr.marks-(o?.cr.marks||0),s.marks);eq('Runden',st.cr.rounds-(o?.cr.rounds||0),s.rounds)}
    eq('Spiele',st.m-(o?.m||0),1);eq('Siege',st.w-(o?.w||0),s.win?1:0);
    const seg={};for(const n in st.seg){const q=st.seg[n]-(o?.seg[n]||0);if(q)seg[n]=q}const ord=q=>Object.entries(q).sort();eq('Felder',ord(seg),ord(s.seg));
    // Trefferbild: jeder Punkt liegt in dem Feld, das eingetragen ist
    const neu=st.heat.slice(o?.heat.length||0);eq('Trefferbild Anzahl',neu.length,s.xy);const hs=g.vis.filter(v=>v.p===i).flatMap(v=>v.ds).filter(d=>d.xy);if(neu.length===hs.length)neu.forEach(([x,y],k)=>{const l=lab(hs[k]);if(![[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>feld(x+a,y+b)===l))fehlt.push(`Trefferbild Punkt ${k+1} liegt auf ${feld(x,y)} statt ${l}`)});
    eq('Verlauf',a.hist[0],[s.win?'Sieg':'Niederlage',g.ps.filter((_,k)=>k!==i).map(q=>q.name).join(', '),x?+(s.pts/s.xd*3).toFixed(1):null]);
    eq('XP',a.xp-(v?.xp||0),s.xp);const vt=v?.tag||0,voll=Math.min(s.coins,Math.max(0,2000-vt)),zahl=Math.min(voll+Math.floor((s.coins-voll)/2),Math.max(0,6000-vt)),bot=Math.max(0,s.bot>(v?.botMax||0)?s.bot*50:0);
    const soll=zahl+s.neun+bot+(a.lv-(v?.lv||1))*50+L.ach.reduce((q,b)=>q+b[1],0)+L.q.reduce((q,b)=>q+b,0);eq('Münzen des Spiels',L.coins,soll);eq('Münzen im Beutel',a.coins-(v?.coins??a.coins-L.coins),L.coins);eq('Erfolge',a.ach-(v?.ach||0),L.ach.length);
    // Tagesaufgaben zählen nur, was wirklich geworfen wurde
    const w={v100:s.v100,v140:s.v140,co:s.legsW,co60:s.hiCo>60?1:0,dbl:s.dbl,trip:s.trip,darts:s.thrown,win:s.fair?1:0,bull:s.bull,t20:s.t20};const art=await p.evaluate(()=>quests(me()).map(q=>[q.k,q.g]));a.q.forEach((q,n)=>{const[kk,ziel]=art[n],al=v?.q?.[n]?.v||0;if(kk in w)eq('Aufgabe '+q.id,q.v,Math.min(ziel,al+w[kk]))});
    konto={...a,tag:vt+zahl};log(`Abrechnung: ${L.coins} Münzen, ${L.xp} XP`);if(fehlt.length)await melde('Abrechnung falsch',fehlt.join('; '))}
  async function lerndaten(){ // Was die KI lernt: genau das, was der Spieler gesagt hat, nichts dazu
    if(!k)return;await sleep(3500);const alle=await k.evaluate(()=>new Promise(r=>{const o=indexedDB.open('180kamera',1);o.onerror=()=>r([]);o.onsuccess=()=>{const s=o.result;if(!s.objectStoreNames.contains('v'))return r([]);const a=s.transaction('v').objectStore('v').getAll();a.onsuccess=()=>r(a.result.sort((x,y)=>x.t-y.t).flatMap(v=>v.d.filter(q=>q.true!=null||q.k==='pfeil').map(q=>[q.read,q.true??null,q.k])))}}));
    const wuerfe=alleSpiele.concat(g&&!alleSpiele.includes(g)?[g]:[]).flatMap(g=>g.vis.flatMap(v=>v.ds).concat(g.turn));
    const soll=alleSpiele.concat(g&&!alleSpiele.includes(g)?[g]:[]).flatMap(g=>g.vis.flatMap(v=>v.ds)).filter(d=>d.war&&d.gelesen!=null&&d.gelesen!==lab(d)).map(d=>[d.gelesen,lab(d)]);
    // Von Hand eingetragen (js/fehlt.js): Jedes gespeicherte Feld wurde wirklich getippt, und zu jedem Pfeil bei laufender Kamera gibt es ein Bild.
    // Las die Kamera denselben Pfeil später doch, trägt ihr Bild das getippte Feld, auch wenn sie ein anderes gelesen hat
    const tipp=wuerfe.filter(d=>d.src==='tap'||d.src==='fix'&&d.gelesen==null).map(d=>({l:lab(d),bild:d.bild})),nimm=l=>{let i=tipp.findIndex(t=>t.l===l&&!t.da&&t.bild);if(i<0)i=tipp.findIndex(t=>t.l===l&&!t.da);if(i>=0)tipp[i].da=1;return i>=0};
    for(const q of alle.filter(q=>q[2]==='hand'&&q[1]!=null))if(!nimm(q[1]))await melde('Lerndaten falsch',`von Hand ${q[1]} gespeichert, aber nie getippt`);
    const offen=soll.map(x=>x.join('>')),ist=[];for(const q of alle.filter(q=>q[2]!=='hand'&&q[1]!=null)){const x=q[0]+'>'+q[1],i=offen.indexOf(x);if(i>=0){offen.splice(i,1);ist.push(q.slice(0,2))}else if(!nimm(q[1])&&!tipp.some(t=>t.l===q[1]))ist.push(q.slice(0,2))}
    for(const q of alle.filter(q=>q[2]==='pfeil'&&q[1]==null))if(tipp.some(t=>t.bild&&!t.da&&t.l===q[0])&&alle.filter(z=>z[2]==='pfeil'&&z[1]==null&&z[0]===q[0]).length>wuerfe.filter(d=>d.src==='cam'&&lab(d)===q[0]).length)nimm(q[0]);
    if(process.env.LAUT)console.log('   Lerndaten',J(alle),J(tipp));const ohne=tipp.filter(t=>t.bild&&!t.da).map(t=>t.l);if(ohne.length)await melde('Bild fehlt',`von Hand eingetragen, aber kein Bild gespeichert: ${ohne.join(', ')}`);
    const ord=l=>l.map(x=>x.join('>')).sort();if(J(ord(ist))!==J(ord(soll)))await melde('Lerndaten falsch',`gespeichert ${J(ord(ist))}, gesagt wurde ${J(ord(soll))}`)}
  async function statistikseite(){await tippe('[data-act=tab][data-v=profile]','Statistik');await tipps();const t=(await p.evaluate(()=>document.getElementById('app').innerText)).replace(/\s+/g,' '),st=konto.st,a=(st.pts/st.xd*3).toFixed(1).replace('.',',');if(st.xd&&!t.includes(a))await melde('Statistikseite falsch',`Schnitt ${a} steht nicht da`);
    const n=await p.locator('.card:has(h3:text-is("Trefferbild")) g circle').count();if(n<2*Math.min(800,st.heat.length))await melde('Trefferbild falsch',`${n/2} Punkte gezeichnet, ${st.heat.length} Treffer`)}
  /* Spiel über die Seite Spielen einstellen */
  async function einstellen({modus='x01',start=501,ft=1,gaeste=[],runden}){await tippe('#nav [data-v=play]','Spielen');await p.waitForSelector('#guest');await tipps();await tippe(`#app [data-k=mode][data-v=${modus}]`,modus);if(modus==='x01'){await tippe(`#app [data-k=start][data-v="${start}"]`,start);await tippe('.klapp[data-k=laenge] summary','Länge');await tippe('#app [data-k=lm][data-v=ft]','First to');await tippe(`#app [data-k=ln][data-v="${ft}"]`,ft+' Legs')}else if(runden)await tippe(`#app [data-k=rounds][data-v="${runden}"]`,runden+' Runden');
    for(const n of gaeste){await p.locator('#guest').fill(n);await tippe('[data-form=guest] button','Gast '+n+' hinzufügen');await sleep(120)}await tipps();await tippe('[data-act=start]','Anwerfen');await losgehts();const ps=[{name:'Maxi',ich:1},...gaeste.map(name=>({name}))];g=modus==='x01'?new X01(start,ft,ps):new Cricket(ps,runden||20);vorher=[];await tipps();await pruef('Spielbeginn')}
  const losgehts=async()=>{if(await bis(p,()=>!!document.querySelector('#play,[data-act=ewSkip],.ew'),0,8000)&&!await p.locator('#play').count())await tippe(`.ew [data-act=ewSkip]`,'Einwerfen überspringen');if(!await bis(p,()=>!!document.getElementById('play'),0,8000))await melde('Spiel startet nicht','kein Spielbild',true);await sleep(300);await klar('Einlauf');await tipps()};
  const X={p,get k(){return k},get g(){return g},set g(v){g=v;vorher=[]},get brett(){return brett},z,R,ri,aus,log,bis,tippe,tipps,lage,klar,pruef,zeig,einrichten,koppeln,anmelden,hand,aendern,wurf,ziehen,weiter,ziel,aufnahme,siegerseite,statistikseite,lerndaten,einstellen,losgehts,melde,zurueck,kbereit,stelle,setz,buche,wechsel,funk:v=>{funkaus=v},get konto(){return konto}};
  try{await ablauf(X)}catch(e){if(!(e instanceof Stopp))await melde('Ablauf bricht ab',String(e.message||e).split('\n')[0]+' '+(String(e.stack).match(/abend\.js:\d+/g)||[]).slice(0,3).join(' ')).catch(()=>{})}
  if(process.env.ZEIT!=='0'&&!VOLL())for(const[n,[m,e]]of Object.entries(GRENZE)){const l=(zeiten[n]||[]).slice().sort((a,b)=>a-b),me=l[l.length>>1];if(l.length&&(l.length>2&&me>m||l.at(-1)>e*AUSREISSER))await melde('Zu langsam: '+n,`meist ${(me/1000).toFixed(1)} s, längstens ${(l.at(-1)/1000).toFixed(1)} s`)}
  for(const x of filme)if(FILM)x.pfad=await x.q.video().path().catch(()=>'');for(const c of ctxs)await c.close().catch(()=>{});if(FILM)filmen();
  if(VOLL())console.log('   Rechner ist ausgelastet, Zeiten sind nur zur Ansicht');
  for(const n in GRENZE){const l=(zeiten[n]||[]).slice().sort((a,b)=>a-b);if(l.length)console.log(`   Zeit  ${n}: meist ${(l[l.length>>1]/1000).toFixed(1)} s, ${(l[0]/1000).toFixed(1)} bis ${(l.at(-1)/1000).toFixed(1)} s (${l.length} mal)`)}
  for(const[ms,x]of new Map((zeiten.hinweise||[]).map(h=>[h[1],h])).values())console.log(`   Zeit  Hinweis ${(ms/1000).toFixed(1)} s: ${x.slice(0,90)}`);
  console.log(`${F.size?'FEHLER':'ok    '} ${teil}: ${z.pfeile} Pfeile, ${z.pruef} Prüfungen, ${z.wdh} Wiederholungen, ${z.frage} unsicher, ${z.lese} von der Kamera falsch gelesen und berichtigt, ${F.size} Abweichungen, ${Math.round((Date.now()-t0)/1000)} s`);return F.size}

/* ---------- Die vier Teile des Abends ---------- */
const TEILE={
  // 501 gegen einen Menschen über mehrere Legs, alles über die Kamera
  async kamera(X){await X.anmelden();await X.koppeln();await X.einstellen({start:501,ft:2,gaeste:['Tom']});
    // Aufnahme 1: 140 mit Wiederholung. Tom: ein Pfeil wird berichtigt
    for(const d of[T(20,3),T(20,3),T(20)])await X.wurf(d);await X.ziehen();
    await X.wurf(T(19));await X.wurf(T(7));await X.aendern(1,T(19,3));await X.wurf(T(3));await X.ziehen();
    // Abpraller: zählt 0, eingetragen wird er von Hand oder über die Frage der Kamera
    await X.wurf(T(20));X.log('Pfeil prallt ab');await X.k.evaluate(()=>__cam.wink(350));
    if(await X.bis(X.p,()=>!!document.querySelector('[data-act=prallJa]'),0,3500)){await X.pruef('Frage nach dem Abpraller',{schnell:1});await X.p.waitForTimeout(450);await X.tippe('[data-act=prallJa]','Abgeprallt, ja');X.setz({n:0,m:0,src:'tap'});await X.pruef('nach dem Abpraller')}else await X.hand(T(0,0));await X.wurf(T(5));await X.ziehen();
    // knapp am Draht
    const a=(X.R()<.5?1:-1)*8.4;await X.wurf(T(18),{q:at(18,1,a)});await X.wurf(T(20));await X.wurf(T(1));await X.ziehen();
    // Rückgängig in die Aufnahme davor und dort berichtigen
    X.log('Rückgängig: zurück zu Tom');await X.tippe('#bUndo','Rückgängig');X.zurueck();await X.pruef('nach Rückgängig');await X.aendern(2,T(5));await X.weiter();
    // Nachfrage: Hand an der Scheibe, aber kein Pfeil
    await sleep(4300);X.log('Hand an der Scheibe, kein Pfeil');await X.k.evaluate(()=>__cam.wink(1600));if(await X.bis(X.p,()=>!!document.querySelector('[data-act=leerNein]'),0,7000)){X.z.frage++;await X.pruef('Nachfrage steht',{schnell:1});await X.tippe('[data-act=leerNein]','Ich werfe noch');await X.pruef('nach der Nachfrage')}else X.log('keine Nachfrage gekommen');
    let n=0;while(X.g.over===null){const j=X.g;const ich=j.cur===0;await X.aufnahme(ich?.78:.45,{gleich:n%3===1});if(X.g.run().win&&n%2)await sleep(600);await X.ziehen();if(++n>60)break}
    await X.siegerseite();await X.lerndaten();await X.statistikseite()},
  // Alles, was an einem Abend dazwischenkommt
  async stoerung(X){await X.anmelden();await X.koppeln();await X.einstellen({start:301,ft:1,gaeste:['Tom']});
    const neu=async()=>{X.log('lädt das iPad neu');await X.p.reload();await X.p.waitForSelector('[data-act=resume],#play');if(await X.p.locator('[data-act=resume]').count())await X.tippe('[data-act=resume]','Weiterspielen');await X.losgehts();await X.pruef('nach dem Neuladen')};
    await X.wurf(T(20));await neu();await X.wurf(T(20,3));await X.wurf(T(5));await X.ziehen();
    // Rückgängig geht auch nach dem Neuladen
    await neu();await X.tippe('#bUndo','Rückgängig');X.zurueck();await X.pruef('Rückgängig nach dem Neuladen');await X.weiter({doppelt:true});
    // Kamera-Handy startet neu, während Pfeile stecken
    await X.wurf(T(19));await X.wurf(T(20));X.log('Kamera-Handy startet neu, Pfeile stecken');const b=X.brett;await X.k.reload();await X.k.waitForSelector('[data-act=clDStart]');await X.zeig(b);await X.einrichten(true);await sleep(3000);await X.pruef('alte Pfeile gezogen');await X.hand(T(1));await X.weiter();
    // Netz kurz weg, der Pfeil kommt danach an
    await X.wurf(T(18));X.log('Netz ist weg');X.funk(true);const ms=2500+X.ri(3500);setTimeout(()=>{X.funk(false);X.log('Netz ist wieder da')},ms);await X.wurf(T(20,3),{ohneBereit:1,ms:ms+12000});await X.wurf(T(2));await X.ziehen();
    // Kamera fällt aus, Neustart vom iPad, der Rest geht weiter
    await X.wurf(T(20));X.log('Kamera fällt aus');await X.k.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));if(!await X.bis(X.p,()=>!!document.querySelector('#camAlarm button[data-act]:not(.x)'),0,9000))await X.melde('Ausfall wird nicht gemeldet','9 Sekunden nach dem Ausfall kein Hinweis',true);await X.pruef('Kamera ausgefallen',{ohneKamera:1});await X.tippe('#camAlarm button[data-act]:not(.x)','Kamera neu starten');if(!await X.bis(X.k,()=>Cam.on,0,15000))await X.melde('Kamera startet nicht','nach dem Ausfall',true);await sleep(1500);await X.pruef('Kamera wieder da');await X.wurf(T(20));await X.wurf(T(19));await X.ziehen();
    // Kamera fällt länger aus: Der Rest wird getippt, der Nächste ist schon dran, die alten Pfeile stecken noch. Sie dürfen ihm nicht zugezählt werden
    await X.wurf(T(20));X.log('Kamera fällt länger aus');await X.k.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));await X.bis(X.p,()=>!!document.querySelector('#camAlarm button[data-act]:not(.x)'),0,9000);
    for(const d of[T(5),T(1)]){await X.hand(d,{ohneKamera:1});await X.zeig([...X.brett,X.stelle(d)])}await X.weiter({ohneKamera:1});await X.tippe('#camAlarm button[data-act]:not(.x)','Kamera neu starten');if(!await X.bis(X.k,()=>Cam.on,0,15000))await X.melde('Kamera startet nicht','nach langem Ausfall',true);
    await sleep(4500);await X.pruef('Kamera wieder da, alte Pfeile stecken',{ohneKamera:1});X.log('zieht die alten Pfeile');await X.zeig([]);await sleep(3500);await X.pruef('alte Pfeile gezogen, der Nächste ist dran',{ohneKamera:1});
    let n=0;while(X.g.over===null&&n++<50){const i=X.g.cur;await X.aufnahme(i?.4:.8);if(n===1)await neu();await X.ziehen()}await X.siegerseite();
    // Neuladen auf der Siegerseite darf nichts doppelt gutschreiben, dann Nochmal
    X.log('lädt auf der Siegerseite neu');const v=await X.p.evaluate(()=>[me().coins,me().xp,me().hist.length]);await X.p.reload();await X.p.waitForSelector('#nav button');await sleep(800);const w=await X.p.evaluate(()=>[me().coins,me().xp,me().hist.length]);if(J(v)!==J(w))await X.melde('Doppelt abgerechnet',`vorher ${v}, nach dem Neuladen ${w}`);
    if(!await X.p.locator('[data-act=again]').count()){X.log('Siegerseite ist nach dem Neuladen weg, startet über die Startseite');await X.p.locator('#nav [data-v=home]').tap().catch(()=>{});await X.tipps();await X.tippe('.hub-lead','Nochmal');await X.losgehts();X.g=new X01(301,1,[{name:'Maxi',ich:1},{name:'Tom'}])}
    else{await X.tippe('[data-act=again]','Revanche');await X.losgehts();X.g=new X01(301,1,[{name:'Tom'},{name:'Maxi',ich:1}])}
    await X.pruef('Nochmal');n=0;const plan=[[T(20,3),T(20,3),T(19,3)],[T(20),T(14,3),T(12)],[T(10),T(20,2)]];   // Rest 50 am Anfang der Aufnahme: Ein Wurf auf die 10 ist kein Versuch aufs Doppel
    while(X.g.over===null&&n++<40){const i=X.g.ps[X.g.cur].ich,l=i&&X.g.leg===0&&plan.shift();if(l)for(const d of l)await X.hand(d,{ohneKamera:1});else await X.aufnahme(i?.9:.3,{hand:n>2,ohneKamera:n>2});n>2||l?await X.weiter({ohneKamera:1}):await X.ziehen()}
    await X.siegerseite();await X.lerndaten();await X.statistikseite()},
  // Gegen einen Bot, Kamera läuft mit
  async bot(X){await X.anmelden();await X.koppeln();if(await X.p.locator('#nav [data-v=home]').count())await X.tippe('#nav [data-v=home]','Start');await X.tippe('.hub-row[data-act=botmatch]','Gegen Bot');const l=1+X.ri(4),name=await X.p.locator(`#modal [data-act=pickbot][data-l="${l}"] b`).first().textContent();await X.tippe(`#modal [data-act=pickbot][data-l="${l}"]`,'Bot Stufe '+l);
    await X.losgehts();const ft=(await X.p.locator('#pInfo').textContent()).match(/First\s+to\s+(\d)/)?.[1]||1,start=+(await X.p.locator('#pInfo').textContent()).match(/^\d+/)[0];X.g=new X01(start,+ft,[{name:'Maxi',ich:1},{name:name.trim(),bot:l}]);await X.pruef('Spielbeginn');
    // Der Bot wirft selbst. Seine Pfeile werden abgelesen und selbst nachgerechnet
    const bot=async()=>{const g=X.g;let ds=[];const t=Date.now();while(Date.now()-t<60000){const l=await X.lage();if(!l.spiel||l.cur!==1&&l.cur>=0)break;if(l.turn.length>ds.length)ds=l.turn;if(l.cur<0)break;await sleep(120)}
      if(Date.now()-t>59000)await X.melde('Bot hängt','seit 60 Sekunden kein Wechsel',true);X.log('Bot wirft '+ds.join(' '));g.turn=ds.map(s=>s==='0'?T(0,0):s==='Bull'?T(25,2):s==='25'?T(25):{T:3,D:2}[s[0]]?T(+s.slice(1),{T:3,D:2}[s[0]]):T(+s)).map(d=>({...d,src:'bot'}));if(!g.run().done)await X.melde('Bot-Aufnahme unvollständig',ds.join(' ')||'kein Pfeil zu sehen',true);X.buche();if(g.over===null){await X.wechsel('nach dem Bot');if(g.cur===1)await bot()}};
    for(const d of[T(20,3),T(20,3),T(20)])await X.wurf(d,{gleich:1});await X.ziehen();
    // Hand an der Scheibe und ein Abpraller, während der Bot dran ist: Die Kamera darf nichts fragen und nichts zählen
    await sleep(700);X.log('Hand an der Scheibe, der Bot ist dran');await X.k.evaluate(()=>__cam.wink(900));await bot();
    await X.wurf(T(20));await X.wurf(T(20));await X.wurf(T(7));await X.ziehen();await sleep(1500);
    // Rückgängig, während der Bot wirft
    X.log('Rückgängig, während der Bot wirft');await X.tippe('#bUndo','Rückgängig');X.zurueck();await X.pruef('Rückgängig beim Bot');await X.aendern(2,T(19,3));await X.weiter();await bot();
    let n=0;while(X.g.over===null&&n++<40){await X.aufnahme(.85,{gleich:n%2});await X.ziehen();if(X.g.over===null&&X.g.cur===1)await bot()}
    await X.siegerseite();await X.lerndaten();await X.tippe('[data-act=again]','Revanche');await X.losgehts();const l2=await X.lage();if(l2.cur!==1&&l2.namen[l2.cur]!==name.trim())await X.melde('Revanche','der andere fängt nicht an: '+J(l2.namen)+' '+l2.cur);await X.statistikZurueck?.()},
  // Cricket zu dritt und ein kleines Turnier, eingetippt
  async runde(X){await X.anmelden();await X.einstellen({modus:'cricket',gaeste:['Tom','Kim'],runden:15});
    let n=0;while(X.g.over===null&&n++<60){const g=X.g,i=g.cur;while(!g.run().done){const mk=g.run().mk,offen=CRN.find(c=>mk[c]<3)??CRN.find(c=>g.ps.some((q,k)=>k!==i&&q.mk[c]<3))??20,r=X.R(),gut=i?.35:.7;await X.hand(r<gut?T(offen,offen===25?2:3):r<gut+.25?T(offen):r<.95?T(1+X.ri(20)):T(0,0))}
      if(n===4){await X.aendern(1,T(20,3));while(!X.g.run().done)await X.hand(T(20))}if(n===5){X.log('lädt neu');await X.p.reload();await X.p.waitForSelector('[data-act=resume],#play');if(await X.p.locator('[data-act=resume]').count())await X.tippe('[data-act=resume]','Weiterspielen');await X.losgehts();await X.pruef('Cricket nach dem Neuladen')}await X.weiter()}
    await X.siegerseite();
    await X.tippe('#nav [data-v=home]','Start');await X.tipps();await X.tippe('.hub-row[data-act=turniere]','Turnier');await X.p.waitForSelector('#tuGast');
    const leute=await X.p.evaluate(()=>[...document.querySelectorAll('[data-act=tuRaus]')].map(e=>e.textContent.trim()));for(const q of['Tom','Kim','Uli'])if(!leute.includes(q)){await X.p.locator('#tuGast').fill(q);await X.tippe('[data-form=tugast] button','Name '+q);await sleep(150)}
    await X.tippe('[data-act=tuStart][data-v=schnell]','Schneller Abend');await X.p.waitForSelector('.tu-next [data-act=tplay]');const sieger=[];
    for(let s=0;s<3;s++){await X.p.waitForSelector('.tu-next [data-act=tplay]');await X.tippe('.tu-next [data-act=tplay]','Spielen');await X.losgehts();const l=await X.lage(),ft=+((await X.p.locator('#pInfo').textContent()).match(/First\s+to\s+(\d)/)?.[1]||1);X.g=new Single(301,ft,l.namen.map(name=>({name,ich:name==='Maxi'?1:0})));
      if(s===2&&J([...l.namen].sort())!==J([...sieger].sort()))await X.melde('Turnier: falsches Finale',`${l.namen.join(' gegen ')}, gewonnen haben ${sieger.join(' und ')}`);if(s===2&&ft!==2)await X.melde('Turnier: falsche Länge','Finale First to '+ft);
      await X.pruef('Turnierspiel '+(s+1));const st=X.ri(2);let m=0;while(X.g.over===null&&m++<60){const r=()=>X.g.run().rem;while(!X.g.run().done)await X.hand(X.g.cur===st&&r()<=20?T(r()):r()<=20?T(0,0):r()<=60&&r()%3===0&&X.g.cur===st?T(r()/3,3):T(r()>62?20:Math.min(20,r()-1),r()>62&&X.R()<(X.g.cur===st?.8:.3)?3:1));await X.weiter()}
      sieger.push(X.g.ps[X.g.over].name);if(X.g.ps.some(q=>q.ich))await X.siegerseite();else await X.p.waitForSelector('#app [data-act=tour]');await X.tippe('#app [data-act=tour]','Zum Turnier')}
    await X.p.waitForSelector('.tu-sieg h2');const h=(await X.p.locator('.tu-sieg h2').textContent()).trim();if(h!==sieger[2])await X.melde('Turniersieger falsch',`${h} statt ${sieger[2]}`);
    await X.tippe('#nav [data-v=home]','Start');await X.statistikseite()}};
// Single Out für das Turnier: jeder Pfeil auf 0 beendet das Leg, 1 Rest ist erlaubt
class Single extends X01{get egal(){return true}   // ohne Doppel gibt es keine Checkout-Quote
  run(ds=this.turn){const r0=this.ps[this.cur].rem;let r=r0,s=0;for(let i=0;i<ds.length;i++){r-=val(ds[i]);s+=val(ds[i]);if(!r)return{win:1,done:1,u:i+1,rem:0,sum:s};if(r<0)return{bust:1,done:1,u:i+1,rem:r0,sum:0}}return{rem:r,sum:s,u:ds.length,done:ds.length>2}}}

(async()=>{const l=WAS==='alle'?Object.keys(TEILE):WAS.split(',');if(l.some(t=>!TEILE[t])){console.log('Teile: '+Object.keys(TEILE).join(', '));process.exit(2)}
  const br=await pw.chromium.launch();let f=0;for(const t of l){console.log(`${t} (Startwert ${START})`);f+=await abend(br,t,TEILE[t])}await br.close();console.log(f?`${f} Abweichungen, Bilder in ${OUT}`:FILM?'Film fertig, der Abend ist damit nicht ganz geprüft':'Der Abend läuft durch');process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(2)});
