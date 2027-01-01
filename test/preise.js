// Artikel und Preise: App, Server und Katalogdatei sagen dasselbe, Preisordnung, Pack-Stücke im Shop und im Schrank.
// Aufruf: python3 -m http.server 8135 &  dann  node -r ./test/ohne-internet.js test/preise.js [url]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const fs=require('fs'),path=require('path'),W=path.join(__dirname,'..'),{execFileSync}=require('child_process'),L=require('../tools/liste.js')(),URL=process.argv[2]||'http://localhost:8135/';
const lies=n=>fs.readFileSync(path.join(W,'supabase/migrations',fs.readdirSync(path.join(W,'supabase/migrations')).filter(x=>x.endsWith('_'+n+'.sql')).sort().pop()),'utf8');let f=0,n=0;const ok=(c,m,x)=>{n++;if(!c)f++;console.log((c?'  ok   ':'  FEHLER ')+m+(c||x===undefined?'':' '+JSON.stringify(x)))};
(async()=>{
  let r='';try{r=execFileSync('node',[path.join(W,'tools/artikel-sql.js'),'--pruefen'],{encoding:'utf8',stdio:'pipe'}).trim()}catch(e){r=e.stderr.trim()}ok(r.startsWith('ok'),'Einspielung passt zur App: '+r);
  const C=new Function(fs.readFileSync(path.join(W,'js/catalog.js'),'utf8')+';return{ITEMS,COLLS,FEATURED}')(),A=new Map([...L.ALT,...L.WELLE].map(i=>[i.id,i]));
  ok(C.ITEMS.every(i=>A.has(i.id)?A.get(i.id).p===i.p:!i.p),'js/catalog.js: gleiche Preise, Unbekanntes unverkäuflich',C.ITEMS.filter(i=>A.has(i.id)?A.get(i.id).p!==i.p:i.p).map(i=>i.id));
  ok(C.COLLS.frueh?.d===L.COLLS.frueh?.d&&['hafen','werk','sofa','musik'].every(c=>C.COLLS[c]?.n===L.COLLS[c]?.n&&C.COLLS[c].d===L.COLLS[c].d&&C.FEATURED.includes(c)),'neue Kollektionen in beiden Dateien, vier davon einmal im Jahr vorn');
  // Kollektionen: jede eines Artikels steht in App und Katalogdatei, jede eines Packs gibt es in der App mit demselben Zeitraum und mit Artikeln
  const alle=[...A.values(),...L.VERDIENT],mt=w=>w&&w.map(n=>String(n).padStart(2,'0')).join('-');let x=alle.filter(i=>!L.COLLS[i.c]||!C.COLLS[i.c]).map(i=>i.id+': '+i.c);ok(!x.length,'jede Kollektion eines Artikels ist bekannt',x);
  const PK=[...lies('packs').matchAll(/^\('(\w+)','[^']*','[^']*',\d+,\d+,\d+,\d+,(?:null|'\{[\w,]*\}'),'\{([\w,]+)\}',\d+,'\w+',\d+,(null|'[\d-]+'),(null|'[\d-]+')\)/gm)].flatMap(m=>m[2].split(',').map(c=>({p:m[1],c,von:m[3].replace(/'|null/g,''),bis:m[4].replace(/'|null/g,'')})));
  x=PK.filter(k=>{const w=L.COLLS[k.c]?.win;return!L.COLLS[k.c]||!alle.some(i=>i.c===k.c)||(mt(w?.[0])||'')!==k.von||(mt(w?.[1])||'')!==k.bis});ok(PK.length>=5&&!x.length,'jede Kollektion in der Pack-Tabelle ist bekannt, hat Artikel und denselben Zeitraum',PK.length?x:'keine gefunden');
  x=Object.keys(L.COLLS).filter(c=>L.COLLS[c].win&&!PK.some(k=>k.c===c));ok(!x.length,'jede Kollektion mit Zeitraum hat ihr Pack',x);
  const P=[0,1,2,3].map(r=>[...A.values()].filter(i=>i.r===r&&i.p>0).map(i=>i.p));ok([1,2,3].every(r=>Math.min(...P[r])>Math.max(...P[r-1])),'jede Seltenheit kostet mehr als die darunter',P.map(l=>[Math.min(...l),Math.max(...l)]));
  const b=await pw.chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),F=[];await p.route(/supabase\.co/,r=>r.abort());p.on('pageerror',e=>F.push(e.message));
  await p.addInitScript(()=>{localStorage.setItem('180.settings','{"voice":false,"sfx":false,"intro":false}');localStorage.setItem('180.tips','{"home":1,"game":1,"play":1,"shop":1,"prof":1}')});
  await p.goto(URL);await p.waitForSelector('#eName');await p.fill('#eName','Alex');await p.click('[data-act=esave]');await p.waitForFunction(()=>typeof me==='function'&&me()&&window.CL);
  ok(await p.evaluate(l=>l.every(([id,q])=>item(id)&&(item(id).p??null)===q),[...A.values()].map(i=>[i.id,i.p??null])),'App kennt alle Artikel zu den Listenpreisen');
  const s=await p.evaluate(async ids=>{const o={},m=me();m.coins=1e6;m.xp=1e6;const im=()=>{const l=[];for(const c of new Set(ITEMS.map(i=>i.t))){shopCat=c;go('shop');l.push(...[...document.querySelectorAll('.shopv .item')].map(e=>e.dataset.id))}return l};
    let l=im();o.shop=ids.s.every(i=>l.includes(i));o.zu=!ids.p.some(i=>l.includes(i));o.text=(itemModal(ids.p[0]),document.getElementById('modal').textContent.includes('Gibt es nur in Packs.'));closeModal();
    await ACT.buy({dataset:{id:ids.p[0]}});o.kauf=!m.own.includes(ids.p[0]);await ACT.buy({dataset:{id:'bd_kompass'}});o.neu=m.own.includes('bd_kompass')&&m.coins===1e6-item('bd_kompass').p;
    m.own.push(ids.p[0]);const t=item(ids.p[0]).t;shopCat=t;go('shop');const e=document.querySelector(`.shopv .item[data-id=${ids.p[0]}]`);o.eigen=!!e&&/Im Besitz/.test(e.textContent);ACT.equip({dataset:{id:ids.p[0]}});o.an=m.eq[t]===ids.p[0];return o},{s:L.WELLE.filter(i=>i.wo==='S').map(i=>i.id),p:L.WELLE.filter(i=>i.wo==='P').map(i=>i.id)});
  ok(s.shop&&s.zu,L.WELLE.filter(i=>i.wo==='S').length+' im Shop, Pack-Stücke dort nicht zu sehen',s);ok(s.text&&s.kauf,'Pack-Stück nennt seinen Weg und ist nicht zu kaufen',s);ok(s.neu,'neues Stück zum Listenpreis gekauft',s);ok(s.eigen&&s.an,'gezogenes Pack-Stück liegt im Schrank und lässt sich anlegen',s);
  ok(!F.length,'keine Fehler auf der Seite',F);await b.close();console.log(f?`${f} von ${n} FEHLER`:`ALLES OK (${n})`);process.exit(f?1:0)})();
