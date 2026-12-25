// Finish-Weg (js/weg.js): Aufruf node test/weg.js http://localhost:8099/
// Rechnet jeden Rest durch: Der angezeigte Weg muss genau aufgehen, mit einem Doppel enden und nach jedem Pfeil neu stehen.
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)};
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:1180,height:820},serviceWorkers:'block'})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,pad:false,cheer:false}));localStorage.setItem('180.tips',JSON.stringify({home:1,game:1}))});
await p.goto(process.argv[2]);await p.waitForSelector('#eName');await p.evaluate(()=>{$('eName').value='Test';ACT.esave();closeModal();startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Test'},{kind:'g',name:'Gast'}])});
const r=await p.evaluate(()=>{const F=[],Z={fin:0,stell:0,fern:0};const wert=t=>t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t;
  const lies=()=>({k:$('hint').className,z:[...$('hint').querySelectorAll('.ziel b')].map(x=>x.textContent),g:$('hint').querySelectorAll('.ja,.weg').length});
  const D=(n,m)=>({n,m,x:null,y:null,src:'tap'}),T=[[],[D(20,1)],[D(1,1),D(5,1)]];
  for(let rem=2;rem<=501;rem++)for(const t of T){const s=t.reduce((a,d)=>a+d.n*d.m,0);G.ps[0].rem=rem+s;G.cur=0;G.turn=t.map(d=>({...d}));updPlay();const w=lies(),f=finish(rem,3-t.length,2);
    if(rem<=170&&f){Z.fin++;const l=w.z.at(-1);if(!w.k.includes('fin')||w.z.reduce((a,x)=>a+wert(x),0)!==rem||!(l==='Bull'||l[0]==='D')||w.z.length>3-t.length||w.g!==t.length)F.push([rem,t.length,w])}
    else if(w.k.includes('fin'))F.push(['kein Finish möglich',rem,t.length,w]);
    else if(w.k.includes('stell')){Z.stell++;if(+$('hint').querySelector('.wk b').textContent!==rem-wert(w.z[0]))F.push([rem,t.length,w])}
    else if(w.k.includes('fern')){Z.fern++;const v=parseFloat($('hint').querySelector('.bahn i').style.width);if(Math.abs(v-(501-rem)/331*100)>.1)F.push([rem,t.length,w,v])}
    else F.push(['ohne Anzeige',rem,t.length,$('hint').textContent])}
  return{F:F.length,erste:F.slice(0,6),Z}});
ok(!r.F,'alle Reste 2 bis 501 mit 0, 1 und 2 geworfenen Pfeilen: '+JSON.stringify(r));
const f=await p.evaluate(()=>{const o=[],g=()=>o.push([...$('hint').querySelectorAll('.wf')].map(x=>x.textContent+(x.classList.contains('ja')?'+':'')).join(' '));G.ps[0].rem=121;G.cur=0;G.turn=[];updPlay();g();throwDart({n:20,m:3},'tap');g();undo();throwDart({n:20,m:1},'tap');g();undo();g();return o});
ok(f[0]==='T20 T11 D14'&&f[1].startsWith('T20+ ')&&f[2]==='20 T17 Bull'&&f[3]===f[0],'stellt sich nach jedem Pfeil und nach Rückgängig um: '+JSON.stringify(f));
const s=await p.evaluate(()=>{G.ps[0].rem=40;G.turn=[];updPlay();const a=$('hint').className;throwDart({n:20,m:3},'tap');return[a,$('hint').className,$('hint').textContent]});ok(/wm fin/.test(s[0])&&!/wm/.test(s[1]),'Überworfen behält die eigene Meldung: '+JSON.stringify(s));
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,2));await b.close();process.exit(fails?1:0)})();
