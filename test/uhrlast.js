// Wie viel vom ersten und zweiten Jubel ist wirklich zu sehen? Bilder der Seite zwischen Aufbau und Ende
const{chromium}=require('playwright');const ST=process.argv.slice(2).map(a=>a.split(/=(.*)/)),R={};(async()=>{const b=await chromium.launch();for(let rr=0;rr<6;rr++)for(const pause of[400,3000,8000])for(const[nam,U]of ST){
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await c.newPage();await p.route(/supabase\.co/,r=>r.abort());
 await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:true,nah:false}))});
 await p.goto(U);await p.waitForSelector('#eName');await p.waitForTimeout(+process.env.FORM||0);await p.evaluate(()=>{$('eName').value='Max';ACT.esave();closeModal()});await p.waitForFunction(()=>me());
 for(const nr of[1,2]){const r=await p.evaluate(pause=>new Promise(r=>{let an=0,weg=0,bild=[],wurf=0;const t=()=>performance.now();
  new MutationObserver((l,o)=>{const d=$('cheer');if(d&&!an)an=t();if(!d&&an&&!weg){weg=t();o.disconnect();fertig()}}).observe(document.body,{childList:true});
  (function f(){if(an&&!weg)bild.push(t());if(!weg)requestAnimationFrame(f)})();
  const aus=setTimeout(()=>r('kein Ende nach 40 s, da: '+!!$('cheer')),40000);
  function fertig(){clearTimeout(aus);const l=[an,...bild,weg];r({'Wurf bis Aufbau':Math.round(an-wurf),'offen':Math.round(weg-an),'erstes Bild nach':Math.round((bild[0]||weg)-an),'längster Stillstand':Math.round(Math.max(...l.slice(1).map((x,i)=>x-l[i]))),bilder:bild.length})}
  startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Max'},{kind:'g',name:'Tom'}]);G.ps[0].rem=120;updPlay();window.PlayerCard?.close?.();
  setTimeout(()=>{wurf=t();for(const[n,m]of[[20,3],[20,1],[20,2]]){const[x,y]=aimPoint({n,m});throwDart({n,m,x,y,conf:.95},'cam')}},pause)}),pause);
  (R[`${pause} ms, Jubel ${nr}, ${nam}`]??=[]).push(r);console.log(`NAH ${nam} Wurf ${pause} ms nach Spielbeginn, Jubel ${nr}:`,JSON.stringify(r));await p.waitForTimeout(1500)}
 await c.close()}await b.close();const m=l=>l.sort((a,b)=>a-b).join(' ');for(const k of Object.keys(R).sort())console.log('MITTE',k,'Stillstand',m(R[k].map(r=>r['längster Stillstand']??-1)),'| offen',m(R[k].map(r=>r.offen??-1)));process.exit(0)})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
