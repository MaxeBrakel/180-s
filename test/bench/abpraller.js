// Abpraller messen: Flugbahnen mit Schwerkraft und Drehung, abgetastet im Takt der App (gemessen auf dem iPhone: etwa alle 100 ms ein Bild).
// Dazu normale Würfe und Störungen (Hand, Schatten, Wackeln, Licht). Schreibt je Ereignis auf, was der Wächter sieht.
// Aufruf: node test/bench/abpraller.js http://localhost:8102/ [Anzahl je Art] [Takt ms] [Datei] (START=1000: andere Zufallszahlen)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),S=require('./scenarios.js');
const URL_=process.argv[2]||'http://localhost:8102/',N=+process.argv[3]||20,TAKT=+process.argv[4]||100,OUT=process.argv[5];
const ARTEN=(process.env.ART||'abpraller,steckt kurz,vorbei,treffer,hand,arm dunkel,finger,schatten,wackeln,licht').split(',');
(async()=>{
  const html=await(await fetch(URL_)).text(),a=html.indexOf('/* ---------- Scheibe'),e=html.indexOf('/* ---------- ENDE ERKENNUNG');
  const b=await chromium.launch({args:['--disable-gpu']}),c=await b.newContext();await c.route('**/__leer.html',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'}));
  const p=await c.newPage();p.on('pageerror',e=>console.log('Seitenfehler',e.message));await p.goto(new URL('__leer.html',URL_).href);
  await p.addScriptTag({content:html.slice(a,e)+'\n;window.Vision=Vision;window.Watcher=Watcher;window.hitAt=hitAt;'});
  await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'scene.js'),'utf8')});
  await p.evaluate(()=>{window.ereignis=async(spec,art,seed,TAKT)=>{const BS=BenchScene,R=BS.rng(seed),u=(a,b)=>a+(b-a)*R(),gs=()=>Math.sqrt(-2*Math.log(R()||1e-9))*Math.cos(2*Math.PI*R()),W=spec.W,H=spec.H;
    const sc=new BS.Scene(spec),cal=Vision.calibrate(Vision.ref.map(([x,y])=>sc.proj([x,y,0]).slice(0,2)),W,H),ev=[],log=[];let t=1e6+u(0,99),off=[0,0];
    const w=new Watcher(cal,{state:s=>{log.st=s},dart:h=>ev.push(['pfeil',t,h.x,h.y]),takeout:()=>ev.push(['ziehen',t]),blind:()=>ev.push(['blind',t]),hand:()=>ev.push(['hand',t]),note:i=>ev.push(['n:'+i.k,t])});if(w.cb.prall===undefined)w.cb.prall=()=>ev.push(['prall',t]);
    const pr0=w.prall;w.prall=function(a){const j=pr0.call(this,a);if(a)ev.push(['episode',t,{ja:!!j,r:+a.r.toFixed(2),mx:+a.mx.toFixed(1),d:a.e-a.t,vor:Math.min(99999,a.vor),ok:a.ok,pull:this.pull,darts:this.darts,disp:+Math.abs(this.stab.disp-a.d).toFixed(1),f:this.flecken(a).map(q=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,+v.toFixed(2)])))}]);return j};
    const steck=[],pose=spec.steps.filter(s=>s.type==='throw').map(s=>s.dart);const vor=Math.floor(R()*3);for(let i=0;i<vor;i++)steck.push(pose[i]);
    // T: Zustand der Welt zur Zeit x (ms seit Einschlag)
    const d=pose[vor]||pose[0],lum=spec.light.level||1,v=[gs()*.5,gs()*.35-.1,u(.3,2)],om=(R()<.5?-1:1)*u(150,800)/1000,ax=[1,gs()*.4,0],halt=art==='steckt kurz'?u(60,450):0;
    if(art==='vorbei'){const r=u(235,330),g=u(-Math.PI*.9,Math.PI*.9);d.tip=[r*Math.sin(g),r*Math.cos(g)]}
    const dreh=(dir,k,deg)=>{const a=deg*Math.PI/180,l=Math.hypot(...k),n=k.map(q=>q/l),m=Math.hypot(...dir),q=dir.map(x=>x/m),c=Math.cos(a),s=Math.sin(a),kd=n[0]*q[0]+n[1]*q[1]+n[2]*q[2],cr=[n[1]*q[2]-n[2]*q[1],n[2]*q[0]-n[0]*q[2],n[0]*q[1]-n[1]*q[0]];return[0,1,2].map(i=>q[i]*c+cr[i]*s+n[i]*kd*(1-c))};
    const flug=x=>{if(x<0){const z=-x*17;return z>1500?null:{...d,tip:[d.tip[0],d.tip[1]+z*.05],depth:-z}}
      if(art==='treffer')return d;x-=halt;if(x<0)return d;const tip=[d.tip[0]+v[0]*x,d.tip[1]+v[1]*x-.0049*x*x],z=1+v[2]*x;if(tip[1]<-1500||z>500)return null;return{...d,tip,depth:-z,dir:dreh(d.dir,ax,om*x)}};
    const bel=u(8,22),dau=u(150,480),h0=[u(.1,.9)*W,u(.3,.8)*H],hv=[gs()*.3,gs()*.2],hf=R()<.5?[-150,H*.9]:[W+150,H*.9],amp=u(1.5,7),ph=u(0,6),sk=u(.65,.88),sx=u(-.2,.6)*W,sw=u(.2,.6)*W,sv=(R()<.5?-1:1)*W*u(.8,2)/1000,lk=(R()<.5?-1:1)*u(.05,.2);
    // Schwerer für die Regel: Ärmel so dunkel wie der Rand der Scheibe (die Hand wirkt dann lose), und nur kurz und klein vom Rand herein
    const gr=u(.35,.7),hs=[[205,150,120],[120,80,60],[225,180,150]][Math.floor(u(0,3))],ae2=[[20,20,22],[34,32,30],[60,58,55]][Math.floor(u(0,3))];if(art==='finger'){const sw=Math.floor(u(0,4));hf.splice(0,2,...[[-60,u(.2,.8)*H],[W+60,u(.2,.8)*H],[u(.2,.8)*W,-60],[u(.2,.8)*W,H+60]][sw]);h0[0]=hf[0]+(h0[0]-hf[0])*.7;h0[1]=hf[1]+(h0[1]-hf[1])*.7}
    const bild=async x=>{const st={darts:steck.map(q=>({d:q})),offset:[0,0]};
      if(/abprall|steckt|vorbei|treffer/.test(art)){const po=[0,1,2,3].map(k=>flug(x-bel*k/4)).filter(Boolean);if(po.length)st.darts.push(po.length>1&&!(art==='treffer'&&x>bel)?{blur:po}:{d:po[0]});if(x>0&&x<220){const q=u(0,.8)*Math.exp(-x/90);st.offset=[gs()*q,gs()*q]}}
      if(/hand|arm|finger/.test(art)&&x>=0&&x<dau){const g=Math.sin(Math.PI*x/dau);st.hand={from:hf,pos:[hf[0]+(h0[0]+hv[0]*x-hf[0])*g,hf[1]+(h0[1]+hv[1]*x-hf[1])*g],vel:[30,10],blur:1,skin:art==='arm dunkel'?hs:[200,150,120],sleeve:art==='arm dunkel'?ae2:[40,50,80],scale:art==='finger'?gr:1}}
      if(art==='wackeln'&&x>=0&&x<700){const g=amp*Math.exp(-x/140);st.offset=[g*Math.sin(x/17+ph),g*Math.cos(x/23+ph)]}
      if(art==='licht'&&x>=0&&x<dau)st.aeKick=lk;
      const o=await sc.render(st);if(art==='schatten'&&x>=0&&x<dau*1.5){const a=sx+sv*x;for(let y=0;y<H;y++)for(let X=Math.max(0,a|0);X<Math.min(W,a+sw);X++){const k=1-(1-sk)*Math.min(1,(X-a)/50,(a+sw-X)/50),i=(y*W+X)*4;o[i]*=k;o[i+1]*=k;o[i+2]*=k}}return o};
    // Leere Scheibe, dann stecken schon 0 bis 2 Pfeile
    const st0=steck.splice(0);const fd=async x=>{const im=await bild(x);w.feed(im,null,t);const l=w.last;log.push([Math.round(x),l?.mv,l?.n,w.stab.ok?1:0,+w.stab.disp.toFixed(2),log.st]);t+=TAKT+u(-15,15)};
    for(let i=0;i<8;i++)await fd(-1e5);for(const q of st0){steck.push(q);for(let i=0;i<6;i++)await fd(-1e5)}for(let i=0;i<4;i++)await fd(-1e5);
    log.length=0;const vorher=ev.splice(0).filter(e=>e[0]==='pfeil').length;const t0=t+u(0,TAKT);for(let i=0;i<22;i++)await fd(t-t0);
    return{art,seed,vor,vorher,log:[...log],ev:ev.map(e=>[e[0],Math.round(e[1]-t0),...e.slice(2)])}}});
  const cs=S.build(s=>/alltag|licht|steil/.test(s.scen)),res=[];const T=Date.now();
  for(let i=0;i<N;i++)for(const art of ARTEN){const sp=JSON.parse(JSON.stringify(cs[(i*7+3)%cs.length])),sd=(+process.env.START||1000)+i*31+art.length;try{const r=await p.evaluate(a=>ereignis(...a),[sp,art,sd,TAKT]);r.fall=sp.id;res.push(r)}catch(e){console.log(art,i,e.message.slice(0,200))}if(OUT)fs.writeFileSync(OUT,JSON.stringify(res))}
  await b.close();const Z={};
  for(const r of res){const z=Z[r.art]=Z[r.art]||{n:0,bilder:[],max:[],pfeil:0,frage:0,anders:{}};z.n++;const m=r.log.filter(l=>l[1]>Math.max(4,l[2]*.003));z.bilder.push(m.length);z.max.push(+Math.max(0,...r.log.map(l=>l[1]/Math.max(4,l[2]*.003))).toFixed(1));if(r.ev.some(e=>e[0]==='pfeil'))z.pfeil++;if(r.ev.some(e=>e[0]==='prall'))z.frage++;for(const e of r.ev)if(/^n:/.test(e[0]))z.anders[e[0]]=(z.anders[e[0]]||0)+1}
  const q=a=>{a.sort((x,y)=>x-y);return[.1,.25,.5,.75,.9].map(k=>a[Math.floor(a.length*k)]).join('/')};
  for(const[k,z]of Object.entries(Z))console.log(k.padEnd(12),'n',z.n,'| Bilder mit Bewegung',q(z.bilder),'| größte Bewegung (Schwelle=1)',q(z.max),'| als Pfeil gezählt',z.pfeil,'| Frage',z.frage,JSON.stringify(z.anders));
  console.log(Math.round((Date.now()-T)/1000)+' s')})().catch(e=>{console.error(e);process.exit(1)});
