// PC-Ansicht ab 1200 px (css/pc.css): Menü links, Spielen mehrspaltig, Startknopf immer sichtbar. Handy und iPad bleiben, wie sie sind.
// Aufruf: python3 -m http.server 8107 &  dann  node -r ./test/ohne-internet.js test/pc.js http://localhost:8107/   (BILD=Ordner legt Bilder ab)
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8107/',B=process.env.BILD;let f=0,n=0;const ok=(c,t)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
const err=[],SEITEN=['home','play','train','shop','profile','online','turniere'];
(async()=>{const b=await chromium.launch();
const neu=async(w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},...o});await c.addInitScript(()=>{localStorage.setItem('180.tips','{"home":1,"game":1,"play":1,"shop":1,"train":1,"pad":1}');localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());await p.goto(U);await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForFunction(()=>!!me()&&!!window.OnBild);
  await p.evaluate(()=>{for(let i=0;i<4;i++)me().hist.push({label:'501',t:Date.now()-i*9e7,vs:'Tom',avg:50,res:'Sieg'});SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:'Lena'},...['Tom','Maximilian Oberhuber','Annegret-Luise M.','Jo','Kim'].map(x=>({kind:'g',name:x}))]};store.set('setup',SETUP);saveP()});return p};
const geh=(p,s)=>p.evaluate(s=>{go(s);scrollTo(0,0)},s);
const frei=(p,q)=>p.evaluate(q=>{const e=document.querySelector(q);if(!e)return false;const r=e.getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&(o===e||e.contains(o))},q);

for(const[w,h]of[[1200,640],[1200,800],[1366,680],[1399,860],[1600,900],[1440,900],[1920,1080]]){console.log(`${w}x${h}`);const p=await neu(w,h);
  for(const s of SEITEN){await geh(p,s);await p.waitForTimeout(150);const r=await p.evaluate(()=>{const n=$('nav').getBoundingClientRect(),k=[...document.querySelectorAll('.wrap>*')].filter(e=>e.offsetHeight),q=k.map(e=>e.getBoundingClientRect());let d='';
      for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const x=Math.min(q[i].right,q[j].right)-Math.max(q[i].left,q[j].left),y=Math.min(q[i].bottom,q[j].bottom)-Math.max(q[i].top,q[j].top);if(x>2&&y>2)d=k[i].className+' auf '+k[j].className}
      return{links:n.left===0&&n.width<260&&n.height>innerHeight*.8,quer:document.documentElement.scrollWidth-innerWidth,neben:Math.min(...q.map(x=>x.left))>=n.right,d}});
    ok(r.links&&r.quer<=0&&r.neben&&!r.d,`${s}: Menü links, nichts darunter, nichts übereinander ${r.d}`);if(B)await p.screenshot({path:`${B}/pc-${s}-${w}x${h}.png`})}
  await geh(p,'play');const eng=await p.evaluate(()=>[...document.querySelectorAll('.sp-seite .wer .list>.li')].filter(z=>{const b=z.querySelector('.grow b'),g=document.createRange();g.selectNodeContents(b);const t=g.getBoundingClientRect();return[...z.querySelectorAll('button')].some(k=>{const r=k.getBoundingClientRect();return r.width&&r.left<t.right-1&&r.top<t.bottom&&r.bottom>t.top})}).map(z=>z.querySelector('.grow b').textContent));ok(!eng.length,'Namen laufen nicht unter die Knöpfe '+eng);
  await geh(p,'play');await p.evaluate(()=>{AUF.add('laenge');AUF.add('regeln');go('play')});ok(await frei(p,'[data-act=start]'),'Anwerfen gleich zu sehen');await p.evaluate(()=>scrollTo(0,99999));await p.waitForTimeout(200);ok(await frei(p,'[data-act=start]'),'Anwerfen auch ganz unten zu sehen');
  await p.evaluate(()=>scrollTo(0,0));await p.click('[data-act=start]');await p.waitForFunction(()=>view==='game');const aus=await p.evaluate(()=>{const f=q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent||e.getClientRects().length),k=f('#app button,#turn,#board');return[f('#board').length?'':'keine Scheibe',...k.filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.top<-1||r.left<-1||r.bottom>innerHeight+1||r.right>innerWidth+1)}).map(e=>e.id||e.className||e.textContent)].filter(Boolean)});ok(!aus.length,'im Spiel Scheibe, Pfeilfelder und Knöpfe ganz im Bild '+aus.slice(0,3));if(B)await p.screenshot({path:`${B}/pc-spiel-${w}x${h}.png`});
  ok(await p.evaluate(()=>getComputedStyle($('nav')).display==='none'&&getComputedStyle(document.body).paddingLeft==='0px'),'im Spiel kein Menü und kein Rand links');
  await geh(p,'home');const l=await p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),a=q('.hub-lead'),z=q('.hub-lead~.hub-row'),k=q('.hub-rows');return z.top>=a.bottom&&k.top>=z.bottom});ok(l,'laufendes Spiel auf der Startseite: Weiterspielen, Neues Spiel, Kacheln untereinander');if(B)await p.screenshot({path:`${B}/pc-lauf-${w}x${h}.png`});
  await p.context().close()}

console.log('Maus und Tastatur');
{const p=await neu(1440,900);await geh(p,'home');const farbe=()=>p.evaluate(()=>getComputedStyle(document.querySelector('#nav [data-v=shop]')).backgroundColor);const a=await farbe();await p.hover('#nav [data-v=shop]');await p.waitForTimeout(300);ok(a!==await farbe(),'Menüpunkt reagiert auf die Maus');ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#nav button')).cursor)==='pointer','Zeiger wird zur Hand');
await p.click('#nav [data-v=shop]');ok(await p.evaluate(()=>view)==='shop','Klick im Menü');await p.keyboard.press('Tab');ok(await p.evaluate(()=>{const e=document.activeElement;return e!==document.body&&parseFloat(getComputedStyle(e).outlineWidth)>=2}),'Tabulator: Rahmen sichtbar');await p.context().close()}

console.log('Handy und iPad unverändert');
for(const[w,h]of[[390,844],[844,390],[768,1024],[1180,820]]){const p=await neu(w,h,{hasTouch:true});let anders=[];
  for(const s of SEITEN){await geh(p,s);await p.waitForTimeout(150);const m=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('#top,#nav,#nav button,.wrap,.wrap *')].map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height].map(Math.round)})));
    const x=await m();await p.evaluate(()=>{document.querySelector('link[href*="css/pc.css"]').disabled=true});const y=await m();await p.evaluate(()=>{document.querySelector('link[href*="css/pc.css"]').disabled=false});if(x!==y)anders.push(s)}
  ok(!anders.length&&await p.evaluate(()=>$('nav').getBoundingClientRect().bottom===innerHeight),`${w}x${h}: Menü unten, alles an derselben Stelle ${anders}`);await p.context().close()}
ok(!err.length,'keine Fehler auf der Seite '+err.slice(0,2).join(' | '));
await b.close();console.log(f?`${f} von ${n} FEHLER`:`alles ok (${n})`);process.exit(f?1:0)})().catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
