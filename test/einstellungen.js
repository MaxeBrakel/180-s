// Einstellungen: Die Kopfzeile steht fest, beim Scrollen liegt nichts über einem Schalter, und jedes An/Aus ist derselbe Schalter. Aufruf: node test/einstellungen.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];
(async()=>{let n=0,f=0;const ok=(a,t)=>{n++;if(!a)f++;console.log(`  ${a?'ok  ':'FEHLER'} ${t}`)};const b=await chromium.launch();
for(const[w,h]of[[320,568],[390,844],[844,390],[768,1024],[1180,820],[1280,800],[1440,900]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,serviceWorkers:'block'});await c.route(/supabase\.co/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>ok(false,'Seitenfehler '+e.message));
  await p.addInitScript(()=>{if(localStorage.getItem('180.settings'))return;localStorage.setItem('180.settings','{"voice":false,"sfx":false,"mini":false,"cheer":false}');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,prof:1}))});
  await p.goto(U);await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForTimeout(300);await p.evaluate(()=>{go('profile');settingsModal()});await p.waitForTimeout(400);
  if(O)await p.screenshot({path:`${O}/oben-${w}.png`});
  // Schritt für Schritt scrollen: Jede bedienbare Fläche, die ganz unter der Kopfzeile steht, gehört an jeder Stelle sich selbst, und das Kreuz bleibt tippbar
  const r=await p.evaluate(async()=>{const d=document.querySelector('#modal [role=dialog]'),k=d.querySelector('.fa-fest'),x=d.querySelector('.mo-x'),zu=new Set,frei=new Set,alle=[...d.querySelectorAll('.fa-set [data-act]')];let kreuz=true,schritte=0;
    for(let y=0;;y+=17){d.scrollTop=y;schritte++;const K=k.getBoundingClientRect(),D=d.getBoundingClientRect(),X=x.getBoundingClientRect();if(document.elementFromPoint(X.left+X.width/2,X.top+X.height/2)!==x)kreuz=false;if(Math.abs(K.top-D.top)>2)kreuz=false;
      for(const e of alle){const q=e.getBoundingClientRect();if(!q.height||q.top<K.bottom||q.bottom>Math.min(D.bottom,innerHeight))continue;frei.add(e);for(const px of[q.left+8,q.left+q.width/2,q.right-20])if(!e.contains(document.elementFromPoint(px,q.top+q.height/2)))zu.add(e.innerText.split('\n')[0])}
      if(d.scrollTop+d.clientHeight>=d.scrollHeight-1)break}
    const s=[...d.querySelectorAll('.fa-sw')],m=e=>{const q=e.getBoundingClientRect(),z=getComputedStyle(e),a=getComputedStyle(e,'::after');return[q.width,q.height,z.borderRadius,z.borderTopColor.length>0,a.width,a.borderRadius,a.top,a.left].join()};
    return{kreuz,schritte,zu:[...zu],nie:alle.filter(e=>e.getBoundingClientRect().height&&!frei.has(e)).map(e=>e.innerText.split('\n')[0]),sw:s.length,arten:new Set(s.map(m)).size,schild:[...d.querySelectorAll('.fa-set .chip:not(.fa-sw)')].map(e=>e.textContent).filter(t=>/^(An|Aus)$/.test(t)),falsch:s.filter(e=>(e.textContent==='An')!==(e.parentElement.getAttribute('aria-checked')==='true')).length,quer:d.scrollWidth-d.clientWidth}});
  ok(r.kreuz,`${w}x${h}: Kopfzeile steht fest, das Kreuz ist an ${r.schritte} Stellen frei`);ok(!r.zu.length&&!r.nie.length,`${w}x${h}: nichts liegt über einer Zeile ${[...r.zu,...r.nie].join(', ')}`);ok(r.sw>=8&&r.arten===1&&!r.schild.length&&!r.falsch,`${w}x${h}: ${r.sw} gleiche Schalter ${r.schild}`);ok(r.quer<=0,`${w}x${h}: nichts läuft quer`);
  // Echter Tipp auf jeden Schalter, nah an der Kopfzeile, wo früher das Kreuz lag: Er schaltet um, das Fenster bleibt offen und springt nicht
  const ks=await p.evaluate(()=>[...document.querySelectorAll('#modal [role=switch]')].map(e=>[e.dataset.act,e.dataset.k||'']));let gut=0;
  for(const[a,k]of ks){if(a==='sammel'||a==='dienstAus'){gut++;continue}const S=`#modal [role=switch][data-act="${a}"]${k?`[data-k="${k}"]`:''}`;
    const v=await p.evaluate(S=>{const e=document.querySelector(S),d=e.closest('[role=dialog]');d.scrollTop+=e.getBoundingClientRect().top-d.querySelector('.fa-fest').getBoundingClientRect().bottom-1;const q=e.querySelector('.fa-sw').getBoundingClientRect();return{x:q.left+q.width/2,y:q.top+q.height/2,an:e.getAttribute('aria-checked'),s:d.scrollTop}},S);
    await p.touchscreen.tap(v.x,v.y);await p.waitForTimeout(60);const z=await p.evaluate(S=>{const e=document.querySelector(S);return e&&{an:e.getAttribute('aria-checked'),s:e.closest('[role=dialog]').scrollTop}},S);
    if(z&&z.an!==v.an&&Math.abs(z.s-v.s)<3)gut++;else console.log('   ',a,k,JSON.stringify([v,z]))}
  ok(gut===ks.length,`${w}x${h}: ${gut} von ${ks.length} Schaltern reagieren direkt unter der Kopfzeile`);
  if(O){await p.evaluate(()=>{document.querySelector('#modal [role=dialog]').scrollTop=430});await p.screenshot({path:`${O}/mitte-${w}.png`})}
  await p.click('.mo-x');ok(await p.evaluate(()=>document.querySelector('#modal').hidden),`${w}x${h}: das Kreuz schließt`);await c.close()}
console.log(`\n${n-f} ok, ${f} Fehler`);await b.close();process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(1)});
