// Prüfstand Treffererkennung: erzeugt realistische Bildfolgen, spielt sie in der echten App (Vision + Watcher) ab
// und wertet jeden Pfeil aus. Siehe test/bench/README.md.
// Aufruf: python3 -m http.server 8146 &  node test/bench/run.js http://localhost:8146/ [--compare alt.json]
//   --only name[:k]   nur ein Szenario (oder ein Fall), mehrfach möglich, Komma-getrennt
//   --jobs n          parallele Browserseiten (Standard 3)
//   --dump dir        für jeden Fehler einen vergrößerten Ausschnitt (grün = Soll, magenta = erkannt), Gesamtbilder der ersten zwei Fälle je Szenario
//   --out datei       JSON-Ergebnis (Standard test/bench/last.json)
//   --quick           nur die ersten 3 Fälle je Szenario
//   --app             ganze App-Seite laden statt nur des Erkennungsblocks (langsam: Animationen laufen mit)
//   --verbose         jeden Pfeil auflisten
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const S=require('./scenarios.js');
const args=process.argv.slice(2);const opt={jobs:3,out:path.join(__dirname,'last.json')};const pos=[];
for(let i=0;i<args.length;i++){const a=args[i];if(a==='--compare')opt.compare=args[++i];else if(a==='--only')opt.only=(opt.only||[]).concat(args[++i].split(','));else if(a==='--jobs')opt.jobs=+args[++i];
  else if(a==='--dump')opt.dump=args[++i];else if(a==='--out')opt.out=args[++i];else if(a==='--quick')opt.quick=1;else if(a==='--app')opt.app=1;else if(a==='--verbose'||a==='-v')opt.verbose=1;else pos.push(a)}
const URL=pos[0]||'http://localhost:8146/';
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];

const sel=s=>!opt.only||opt.only.some(o=>{const[n,k]=o.split(':');return n===s.scen&&(!k||+k===s.k)});
const cases=S.build((s,extra)=>(!extra||opt.only)&&sel(s)&&(!opt.quick||s.k<=3));
const real=loadReal();

function loadReal(){const dir=path.join(__dirname,'real');if(!fs.existsSync(dir))return[];const items=[],files=fs.readdirSync(dir);
  // 1) Beschreibung als JSON
  for(const f of files.filter(f=>f.endsWith('.json'))){try{const j=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));const imgs=[j.leer,...(j.pfeile||[]).map(p=>p.bild)];
    items.push({id:'real/'+f.replace(/\.json$/,''),files:imgs.map(b=>path.join(dir,b)),pts:j.punkte||null,ptsScale:j.punkteSkala||1,truth:(j.pfeile||[]).map(p=>p.feld?String(p.feld).toUpperCase():null)})}catch(e){console.log('  real/'+f+': '+e.message)}}
  // 2) nur Dateinamen: name-0.jpg (leer), name-1-T20.jpg, name-2-D5.jpg, name-3-0.jpg (daneben)
  const groups={};for(const f of files){const m=f.match(/^(.+)-(\d+)(?:-([A-Za-z0-9]+))?\.(jpe?g|png|webp)$/i);if(!m)continue;(groups[m[1]]=groups[m[1]]||[]).push({i:+m[2],lab:m[3],f})}
  for(const[g,list]of Object.entries(groups)){if(items.some(it=>it.files.some(f=>path.basename(f).startsWith(g+'-'))))continue;list.sort((a,b)=>a.i-b.i);if(list[0].i!==0)continue;
    items.push({id:'real/'+g,files:list.map(x=>path.join(dir,x.f)),pts:null,truth:list.slice(1).map(x=>x.lab?x.lab.toUpperCase():null)})}
  return items}

const normLab=l=>{if(!l)return l;l=String(l).toUpperCase();if(l==='50'||l==='DB'||l==='BULL'||l==='D25')return'Bull';if(l==='S25'||l==='SB'||l==='OB')return'25';if(l==='MISS'||l==='X'||l==='DANEBEN')return'0';return l.replace(/^S(\d)/,'$1')};
const parse=l=>{l=normLab(l);if(l==='Bull')return{n:25,m:2};if(l==='25')return{n:25,m:1};if(l==='0')return{n:0,m:0};const m=l.match(/^([TD]?)(\d+)$/);if(!m)return null;return{n:+m[2],m:m[1]==='T'?3:m[1]==='D'?2:1}};
function classify(t,h){// Soll t, Ist h
  if(t.n===h.n&&t.m===h.m)return'richtig';
  const ia=ORDER.indexOf(t.n),ib=ORDER.indexOf(h.n),adj=ia>=0&&ib>=0&&((ia-ib+20)%20===1||(ib-ia+20)%20===1);
  const ringT=t.n===0?'aus':t.m,ringH=h.n===0?'aus':h.m;
  if(t.n===h.n||(t.n===0||h.n===0)&&(t.m===2||h.m===2)||(t.n===25&&h.m===1)||(h.n===25&&t.m===1))return'falscher Ring';
  if(adj&&ringT===ringH)return'Nachbarsegment';
  if(adj)return'Nachbar + Ring';
  return'weit daneben'}

function evaluate(spec,r){
  const darts=[],phantoms=[];let pullOk=null;
  spec.steps.forEach((s,i)=>{const es=r.ev.filter(e=>e.step===i&&e.k==='dart'),bl=r.ev.some(e=>e.step===i&&e.k==='blind');
    if(s.type==='throw'){const t=s.truth,row={id:spec.id,step:i,seed:spec.seed,soll:t.label,edge:t.edge,note:s.note||''};
      if(!es.length){row.art=bl?'gesehen, nicht verortet':'nicht erkannt';row.ist='-'}
      else{const e=es[0],h=S.hitAt(e.x,e.y);row.ist=S.lab(h);if(e.nach!=null)row.nach=e.nach;row.mm=+Math.hypot(e.x-t.x,e.y-t.y).toFixed(2);row.art=classify(t,h);if(row.art!=='richtig')row.lage=row.mm<=3?'Spitze knapp daneben (bis 3 mm)':row.mm<=15?'Spitze ungenau (3–15 mm)':'falsche Stelle (über 15 mm: Flight-Ende, Schatten oder anderer Pfeil)';row.x=+e.x.toFixed(2);row.y=+e.y.toFixed(2);
        for(const x of es.slice(1))phantoms.push({id:spec.id,step:i,seed:spec.seed,wo:'doppelt beim Wurf',ist:S.lab(S.hitAt(x.x,x.y))})}
      darts.push(row)}
    else{for(const x of es)phantoms.push({id:spec.id,step:i,seed:spec.seed,wo:s.type==='bounce'?'Abpraller':'beim Ziehen',ist:S.lab(S.hitAt(x.x,x.y))});
      if(s.type==='pull')pullOk=r.ev.some(e=>e.step===i&&e.k==='takeout')}});
  return{darts,phantoms,pullOk}}

const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'-';
const q=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*p))]};
const pad=(s,n)=>String(s).padEnd(n),lpad=(s,n)=>String(s).padStart(n);
const ARTEN=['Nachbarsegment','falscher Ring','Nachbar + Ring','weit daneben','nicht erkannt','gesehen, nicht verortet'];

(async()=>{
  const T0=Date.now();
  const browsers=[];
  // Erkennung wie test/sim.js aus der ausgelieferten index.html schneiden (zwischen "Scheibe" und "ENDE ERKENNUNG")
  let ext=null;if(!opt.app){try{const html=await (await fetch(URL)).text(),a=html.indexOf('/* ---------- Scheibe'),e=html.indexOf('/* ---------- ENDE ERKENNUNG');
    if(a>0&&e>a)ext=html.slice(a,e);else console.log('  Hinweis: Erkennungsblock nicht gefunden, lade die ganze App (langsamer)')}catch(e){console.log('  Hinweis: '+e.message)}}
  const sceneSrc=fs.readFileSync(path.join(__dirname,'scene.js'),'utf8'),runSrc=fs.readFileSync(path.join(__dirname,'runner.js'),'utf8');
  const mkPage=async()=>{const b=await chromium.launch({args:['--disable-gpu','--disable-accelerated-2d-canvas']});browsers.push(b);const ctx=await b.newContext({viewport:{width:600,height:800}});
    await ctx.route('**/__bench/*',r=>{const f=decodeURIComponent(r.request().url().split('/__bench/')[1]);r.fulfill({status:200,body:fs.readFileSync(f),contentType:'application/octet-stream'})});
    const p=await ctx.newPage();p.on('pageerror',e=>console.log('  Seitenfehler:',e.message));
    if(ext){// Erkennungsteil der ausgelieferten index.html in einer leeren Seite derselben Herkunft (ohne Animationen der App)
      await ctx.route('**/__bench_leer.html',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset=utf-8><title>bench</title>'}));
      await p.goto(new globalThis.URL('__bench_leer.html',URL).href);await p.addScriptTag({content:ext+'\n;window.Vision=Vision;window.Watcher=Watcher;window.hitAt=hitAt;window.edgeDist=edgeDist;window.lab=window.lab||(h=>h.n===0?"0":h.n===25?(h.m===2?"Bull":"25"):(h.m===3?"T":h.m===2?"D":"")+h.n);'});
      // Pfeil-KI mitprüfen, abschaltbar mit KI=0
      if(process.env.KI!=='0')for(const f of['ki-netz.js','ki.js'])await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'../../js',f),'utf8')})}
    else await p.goto(URL);
    await p.waitForFunction(()=>typeof Vision!=='undefined'&&typeof Watcher!=='undefined',null,{timeout:60000});
    // LERN=datei: statt zu lesen die Ausschnitte für tools/ki sammeln (nur mit SAAT, sonst lernt die KI den Prüfstand auswendig)
    if(process.env.LERN)await p.evaluate(()=>{window.__aus=[];KI.pruef=function(t,cal,IA,IB){const PX=160,MM=.5,c=document.createElement('canvas');c.width=PX*2;c.height=PX;const y=c.getContext('2d');
      [IA,IB].forEach((F,h)=>{const o=new ImageData(PX,PX);for(let v=0;v<PX;v++)for(let u=0;u<PX;u++){const p=Vision.map(cal.H,t.x+(u-PX/2+.5)*MM,t.y-(v-PX/2+.5)*MM),X=Math.floor(p[0]),Y=Math.floor(p[1]),fx=p[0]-X,fy=p[1]-Y,j=(v*PX+u)*4;o.data[j+3]=255;if(X<0||Y<0||X>=cal.w-1||Y>=cal.h-1)continue;const g=(Y*cal.w+X)*4;for(let k=0;k<3;k++)o.data[j+k]=F[g+k]*(1-fx)*(1-fy)+F[g+4+k]*fx*(1-fy)+F[g+cal.w*4+k]*(1-fx)*fy+F[g+cal.w*4+4+k]*fx*fy}y.putImageData(o,h*PX,0)});
      __aus.push({x:t.x,y:t.y,c:t.conf,png:c.toDataURL('image/png')});return t}});
    await p.addScriptTag({content:sceneSrc});await p.addScriptTag({content:runSrc});return p};
  const pages=[];for(let i=0;i<Math.max(1,Math.min(opt.jobs,cases.length||1));i++)pages.push(await mkPage());
  const results=new Array(cases.length);let next=0,done=0;
  await Promise.all(pages.map(async p=>{while(next<cases.length){const i=next++;const spec=cases[i];
    try{results[i]=await p.evaluate(([s,o])=>BenchRun.runCase(s,o),[spec,{dump:!!opt.dump}]);if(process.env.LERN){const A=await p.evaluate(()=>__aus.splice(0));spec.steps.forEach((s,k)=>{const e=s.type==='throw'&&results[i].ev?.find(e=>e.step===k&&e.k==='dart'),a=e&&A.find(a=>Math.hypot(a.x-e.x,a.y-e.y)<.2);if(a)(globalThis.__L=globalThis.__L||[]).push({...a,id:spec.id+'/'+spec.seed,k,so:s.truth.label,tx:s.truth.x,ty:s.truth.y,g:a.x})})}}catch(e){results[i]={id:spec.id,err:String(e.message).slice(0,300),ev:[],times:[]}}
    done++;if(process.stdout.isTTY)process.stdout.write(`\r  ${done}/${cases.length} Fälle`)}}));
  if(process.stdout.isTTY)process.stdout.write('\r');
  // eigene Fotos
  const realRes=[];for(const it of real){try{const r=await pages[0].evaluate(o=>BenchRun.runReal(o),{id:it.id,urls:it.files.map(f=>'/__bench/'+encodeURIComponent(f)),pts:it.pts,ptsScale:it.ptsScale});realRes.push({it,r})}catch(e){realRes.push({it,r:{err:e.message}})}}
  for(const b of browsers)await b.close();if(process.env.LERN){fs.writeFileSync(process.env.LERN,JSON.stringify(globalThis.__L||[]));console.log('Lernbeispiele',(globalThis.__L||[]).length);return}

  // Auswertung
  const per={},all={darts:[],phantoms:[],pulls:[0,0],times:[],calErr:[]};
  cases.forEach((spec,i)=>{const r=results[i];if(r.err){console.log('  Fehler in',spec.id+':',r.err);return}
    const e=evaluate(spec,r),P=per[spec.scen]=per[spec.scen]||{darts:[],phantoms:[],pulls:[0,0],times:[],calErr:[]};
    for(const X of[P,all]){X.darts.push(...e.darts);X.phantoms.push(...e.phantoms);if(e.pullOk!==null){X.pulls[1]++;if(e.pullOk)X.pulls[0]++}X.times.push(...r.times);X.calErr.push(r.calErr)}
    if(opt.dump&&r.png){fs.mkdirSync(opt.dump,{recursive:true});const base=path.join(opt.dump,spec.id.replace('#','-'));
      if(spec.k<=2||opt.only){if(r.png.full)fs.writeFileSync(base+'.png',Buffer.from(r.png.full,'base64'));if(r.png.fullRaw)fs.writeFileSync(base+'-roh.png',Buffer.from(r.png.fullRaw,'base64'));for(const k of['hand','motion','empty'])if(r.png[k])fs.writeFileSync(base+'-'+{hand:'hand',motion:'bewegung',empty:'leer'}[k]+'.png',Buffer.from(r.png[k],'base64'))}
      for(const d of e.darts)if(d.art!=='richtig'&&r.png['crop'+d.step])fs.writeFileSync(`${base}-wurf${d.step+1}-${d.soll}-als-${d.ist}.png`,Buffer.from(r.png['crop'+d.step],'base64'))}});
  // Real
  const realRows=[];for(const{it,r}of realRes){if(r.err){console.log(`  ${it.id}: ${r.err}`);continue}
    it.truth.forEach((l,i)=>{const es=r.ev.filter(e=>e.step===i&&e.k==='dart');const t=parse(l);const row={id:it.id,step:i,soll:normLab(l)||'?'};
      if(!t){row.art='ohne Sollwert';row.ist=es[0]?S.lab(S.hitAt(es[0].x,es[0].y)):'-'}else if(!es.length)row.art=r.ev.some(e=>e.step===i&&e.k==='blind')?'gesehen, nicht verortet':'nicht erkannt';
      else{const h=S.hitAt(es[0].x,es[0].y);row.ist=S.lab(h);row.art=classify(t,h)}realRows.push(row)})}

  const line=(name,X)=>{const n=X.darts.length,c=k=>X.darts.filter(d=>d.art===k).length,mm=X.darts.filter(d=>d.mm!=null).map(d=>d.mm),ok=c('richtig');
    const t=X.times,tm=t.length?t.reduce((a,b)=>a+b,0)/t.length:0;
    return pad(name,15)+lpad(`${ok}/${n}`,8)+lpad(pct(ok,n),7)+lpad(c('Nachbarsegment'),6)+lpad(c('falscher Ring'),6)+lpad(c('Nachbar + Ring')+c('weit daneben'),6)+lpad(c('nicht erkannt'),6)+lpad(c('gesehen, nicht verortet'),6)+lpad(X.phantoms.length,6)+lpad(`${X.pulls[0]}/${X.pulls[1]}`,7)+lpad(q(mm,.5)?.toFixed(1)??'-',7)+lpad(q(mm,.9)?.toFixed(1)??'-',7)+lpad(tm.toFixed(1),7)+lpad((q(t,1)||0).toFixed(0),6)};
  console.log('\nPrüfstand Treffererkennung – '+URL);
  console.log(pad('Szenario',15)+lpad('richtig',8)+lpad('',7)+lpad('Nachb',6)+lpad('Ring',6)+lpad('sonst',6)+lpad('fehlt',6)+lpad('blind',6)+lpad('Phant',6)+lpad('Ziehen',7)+lpad('mm50',7)+lpad('mm90',7)+lpad('ms/B',7)+lpad('max',6));
  for(const[k,X]of Object.entries(per))console.log(line(k,X));
  console.log('-'.repeat(117));console.log(line('GESAMT',all));
  const okAll=all.darts.filter(d=>d.art==='richtig').length;
  console.log(`\n${okAll} von ${all.darts.length} Pfeilen richtig (${pct(okAll,all.darts.length)}), ${all.phantoms.length} Phantom-Pfeile, Ziehen erkannt ${all.pulls[0]}/${all.pulls[1]}, Kalibrierfehler Median ${q(all.calErr,.5)?.toFixed(2)} px`);
  console.log('Spalten: Nachb = Nachbarsegment, Ring = falscher Ring (gleiche Zahl), sonst = Nachbar+Ring oder weit daneben, fehlt = nicht erkannt, blind = Wurf gesehen aber nicht verortet, Phant = Meldung ohne Pfeil, mm50/mm90 = Spitzenabstand Median/90 %, ms/B = Watcher.feed je Bild (Mittel/Max)');
  // häufigste Fehler
  const groups={};for(const d of all.darts)if(d.art!=='richtig'){const k=d.lage?(d.lage.startsWith('falsche')?d.lage:d.art+', '+d.lage):d.art+(d.note?` (${d.note.replace(/[-+]?[\d.]+ ?(mm|px)/,'').trim()||d.note})`:'');(groups[k]=groups[k]||[]).push(d)}
  for(const p of all.phantoms){const k='Phantom '+p.wo;(groups[k]=groups[k]||[]).push(p)}
  const top=Object.entries(groups).sort((a,b)=>b[1].length-a[1].length);
  console.log('\nHäufigste Fehler:');for(const[k,l]of top.slice(0,8)){const e=l[0];console.log(`  ${lpad(l.length,3)}× ${k}  z. B. ${e.id} Wurf ${e.step+1} (Seed ${e.seed}): ${e.soll?e.soll+' als '+e.ist:e.ist}${e.mm!=null?', '+e.mm+' mm':''}`)}
  if(opt.verbose){console.log('\nAlle Pfeile:');for(const d of all.darts)console.log(`  ${pad(d.id,16)} W${d.step+1} ${pad(d.soll,5)} -> ${pad(d.ist,5)} ${pad(d.art,24)} ${d.mm!=null?d.mm.toFixed(1)+'mm':''} Kante ${d.edge}mm ${d.note}`);for(const p of all.phantoms)console.log(`  ${pad(p.id,16)} S${p.step+1} Phantom ${p.wo}: ${p.ist}`)}
  if(realRows.length){const ok=realRows.filter(r=>r.art==='richtig').length,n=realRows.filter(r=>r.art!=='ohne Sollwert').length;console.log(`\nEigene Fotos (test/bench/real): ${ok} von ${n} richtig`);for(const r of realRows)console.log(`  ${pad(r.id,20)} Pfeil ${r.step+1}: ${pad(r.soll,5)} -> ${pad(r.ist||'-',5)} ${r.art}`)}
  const json={url:URL,when:new Date().toISOString(),sec:Math.round((Date.now()-T0)/1000),total:{ok:okAll,n:all.darts.length,phantoms:all.phantoms.length,pulls:all.pulls},
    scen:Object.fromEntries(Object.entries(per).map(([k,X])=>[k,{ok:X.darts.filter(d=>d.art==='richtig').length,n:X.darts.length,phantoms:X.phantoms.length,msMean:+(X.times.reduce((a,b)=>a+b,0)/(X.times.length||1)).toFixed(2),msMax:+(q(X.times,1)||0).toFixed(1)}])),
    darts:all.darts,phantoms:all.phantoms,real:realRows,top:top.slice(0,8).map(([k,l])=>({art:k,n:l.length,beispiel:l[0]}))};
  fs.writeFileSync(opt.out,JSON.stringify(json,null,1));
  console.log(`\nErgebnis: ${opt.out} (${json.sec} s)`);
  if(opt.compare){const old=JSON.parse(fs.readFileSync(opt.compare,'utf8'));console.log(`\nVergleich mit ${opt.compare} (${old.when}):`);
    // nur dieselben Fälle vergleichen (wichtig bei --only/--quick)
    const ids=new Set(cases.map(c=>c.id)),od=old.darts.filter(d=>ids.has(d.id)),op=(old.phantoms||[]).filter(p=>ids.has(p.id)),ook=od.filter(d=>d.art==='richtig').length;
    console.log(`  GESAMT  ${ook}/${od.length} -> ${okAll}/${all.darts.length}  (${okAll-ook>=0?'+':''}${okAll-ook}), Phantome ${op.length} -> ${all.phantoms.length}`);
    for(const[k,X]of Object.entries(json.scen)){const sd=od.filter(d=>d.id.split('#')[0]===k);const o=old.scen[k]&&{ok:sd.filter(d=>d.art==='richtig').length,n:sd.length,phantoms:op.filter(p=>p.id.split('#')[0]===k).length,msMean:old.scen[k].msMean};if(o)console.log(`  ${pad(k,15)} ${lpad(o.ok+'/'+o.n,7)} -> ${lpad(X.ok+'/'+X.n,7)}  ${X.ok-o.ok>=0?'+':''}${X.ok-o.ok}   Phantome ${o.phantoms} -> ${X.phantoms}   ms ${o.msMean} -> ${X.msMean}`)}
    const key=d=>d.id+'/'+d.step,om=Object.fromEntries(old.darts.map(d=>[key(d),d]));const better=[],worse=[];
    for(const d of all.darts){const o=om[key(d)];if(!o)continue;if(o.art!=='richtig'&&d.art==='richtig')better.push(d);if(o.art==='richtig'&&d.art!=='richtig')worse.push(d)}
    console.log(`  neu richtig: ${better.length}${better.length?' ('+better.slice(0,12).map(d=>d.id+'/W'+(d.step+1)).join(', ')+')':''}`);
    console.log(`  neu falsch:  ${worse.length}${worse.length?' ('+worse.slice(0,12).map(d=>`${d.id}/W${d.step+1} ${d.soll}->${d.ist}`).join(', ')+')':''}`)}
})().catch(e=>{console.error(e);process.exit(2)});
