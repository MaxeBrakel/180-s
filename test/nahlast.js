// Nahaufnahme und Scheibe des Gegners (js/nah.js). Aufruf: node test/nah.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)},U0=process.argv[2],O=0;
const netz=require('./online-nachbildung.js')();
const STAENDE=process.argv.slice(2).map(a=>a.split(/=(.*)/)),R={};console.log=((o)=>(...a)=>{if(/^(NAH|MITTE|  FEHLER)/.test(a[0]))o(...a)})(console.log);
(async()=>{for(let rr=0;rr<(+process.env.N||6);rr++)for(const[nam,url]of STAENDE){const U=url.replace('#ohne','');let b;try{b=await chromium.launch();const errs=[];
const auf=async(name,vp)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'});await netz.anschliessen(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
  await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online&&window.Nah);return p};
// Künstliche Kamera: gemalte Scheibe als Videobild, Eckpunkte wie nach dem Einrichten
const kamera=p=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d'),mal=()=>{x.fillStyle='#777';x.fillRect(0,0,1920,1080);for(const[r,f]of[[226,'#111'],[170,'#d3262f'],[162,'#efe3c2'],[107,'#17885a'],[99,'#efe3c2'],[16,'#17885a'],[6,'#d3262f']]){x.fillStyle=f;x.beginPath();x.arc(960,540,r*2,0,7);x.fill()}
    for(const d of window.__darts||[]){x.fillStyle='#00f';x.beginPath();x.arc(960+d[0]*2,540-d[1]*2,8,0,7);x.fill()}};mal();setInterval(mal,60);
  // Warten, bis der Pfeil wirklich im Kamerabild zu sehen ist. Eine feste Zeit reicht auf einem ausgelasteten Rechner nicht
  window.imBild=async(a,b)=>{const q=document.createElement('canvas');q.width=q.height=1;const g=q.getContext('2d',{willReadFrequently:true});for(const t=Date.now();Date.now()-t<8000;){g.drawImage(video,960+a*2,540-b*2,1,1,0,0,1,1);const d=g.getImageData(0,0,1,1).data;if(d[2]>170&&d[0]<90)return;await new Promise(r=>setTimeout(r,30))}};
  window.__jubel=[];new MutationObserver(()=>{const e=document.getElementById('cheer'),t=e?.textContent;if(t&&__jubel.at(-1)!==t)__jubel.push(t)}).observe(document.body,{childList:true,subtree:true,characterData:true});
  // Zeiten in der Seite nehmen: Der Testrechner sieht den Jubel unter Last erst Sekunden später
  window.__zeit={};{let da=false;new MutationObserver(()=>{const n=!!document.getElementById('nah');if(da&&!n){__zeit.weg=performance.now();__zeit.jubel=0}da=n;if(!__zeit.jubel&&document.getElementById('cheer'))__zeit.jubel=performance.now()}).observe(document.body,{childList:true,subtree:true})}
  video.srcObject=c.captureStream(20);await video.play();work.width=960;work.height=540;Cam.stream=video.srcObject;Cam.pts=Vision.ref.map(([a,b])=>[480+a,270-b])});
// Zwischen zwei Pfeilen liegen mindestens 150 ms, sonst gehört ein Foto zu keinem Pfeil mehr. Echte Pfeile brauchen länger
const wurf=(p,n,m,dx=0)=>p.evaluate(async([n,m,dx])=>{const O=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],a=O.indexOf(n)*Math.PI/10,r=m===3?103:m===2?166:136,x=r*Math.sin(a)+dx,y=r*Math.cos(a);await new Promise(r=>setTimeout(r,150));(window.__darts=window.__darts||[]).push([x,y]);await imBild(x,y);throwDart({n,m,x,y},'cam')},[n,m,dx]);
// Trifft die Fahrt? Mitte aller Ringe muss auf blauen Punkten liegen
const ringe=p=>p.evaluate(async()=>{const im=document.querySelector('#nah img'),nf=document.querySelector('#nah .nf').getBoundingClientRect();document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().endTime!==Infinity)a.finish()});await new Promise(r=>requestAnimationFrame(r));const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const q=im.getBoundingClientRect();
  return[...document.querySelectorAll('#nah i')].map(e=>{const r=e.getBoundingClientRect(),mx=r.x+r.width/2,my=r.y+r.height/2,d=x.getImageData((mx-q.x)/q.width*c.width,(my-q.y)/q.height*c.height,1,1).data;return d[2]>170&&d[0]<90&&mx>nf.x&&mx<nf.right&&my>nf.y&&my<nf.bottom})});
// Antippen in einem Zug: Suchen, prüfen, dass nichts darüber liegt, klicken. Die Wiederholung endet nach 4,8 s von selbst, ein langsamer Rechner käme sonst zu spät
let getippt=0;
const weg=async(q,was,echt)=>{let r=await q.evaluate(echt=>{const e=document.getElementById('nah');if(!e)return'schon vorbei';const o=document.elementFromPoint(innerWidth/2,innerHeight/2);if(!e.contains(o))return'verdeckt von '+(o?.id||o?.className||o?.tagName);if(echt)return'frei';o.click();return document.getElementById('nah')?'noch da':'weg'},!!echt);
  // Einmal mit echtem Tipp: Der geht auch durch die Doppeltipp-Sperre
  if(r==='frei'){const v=q.viewportSize();await q.mouse.click(v.width/2,v.height/2);r=await q.evaluate(()=>document.getElementById('nah')?'noch da':'weg')}
  if(r==='weg')getippt++;ok(r==='weg'||r==='schon vorbei','Antippen beendet die Wiederholung ('+was+'): '+r)};
const p=await auf('Maxi',{width:1180,height:820});await kamera(p);
await p.waitForTimeout(+process.env.WARTE||0);await p.evaluate(ohne=>{const Z=window.__m={start:performance.now(),lag:[]};if(ohne)A3D.vorwaermen=()=>Promise.resolve();
 new MutationObserver(()=>{const e=document.getElementById('nah');if(e&&!Z.da)Z.da=performance.now();if(!e&&Z.da&&!Z.weg)Z.weg=performance.now();if(document.getElementById('cheer')&&!Z.jubel)Z.jubel=performance.now()}).observe(document.body,{childList:true,subtree:true});
 let v=performance.now();const c=new MessageChannel();setInterval(()=>{const j=performance.now();if(j-v>120)Z.lag.push([v,j-v]);v=j},20);
 const T0=WebGL2RenderingContext.prototype,G=Z.gl={};for(const k of['getProgramParameter','getShaderParameter','getError','readPixels','finish','clientWaitSync','getSyncParameter','linkProgram','compileShader','texImage2D','texSubImage2D','drawElements','drawArrays','getActiveUniform','getUniformLocation','getAttribLocation','getExtension','getParameter','renderbufferStorage','renderbufferStorageMultisample','checkFramebufferStatus','bufferData']){const f=T0[k];if(f)T0[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(d>60)(G[k]??=[]).push([Math.round(t),Math.round(d)]);return r}}
 const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const t=performance.now(),r=gc.apply(this,a),d=performance.now()-t;if(d>60)(G['ctx '+a[0]]??=[]).push([Math.round(t),Math.round(d)]);return r};
 for(const k of['drawImage','getImageData']){const f=CanvasRenderingContext2D.prototype[k];CanvasRenderingContext2D.prototype[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(d>60)(G[k]??=[]).push([Math.round(t),Math.round(d)]);return r}}
},url.includes('#ohne'));
await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]));
await wurf(p,20,3);await wurf(p,20,3,8);ok(!await p.$('#nah'),'nach zwei Pfeilen noch keine Nahaufnahme');await wurf(p,20,3,-8);
await p.waitForSelector('#nah');ok(!await p.$('#cheer'),'Jubel wartet auf die Nahaufnahme');let r=await ringe(p);ok(r.length===3&&r.every(Boolean),'180: alle drei Ringe sitzen auf den Pfeilen '+JSON.stringify(r));
// Wiederholung: zu jedem Pfeil das Foto, auf dem erst so viele stecken. Oben liegt das früheste
const blau=await p.evaluate(()=>[...document.querySelectorAll('#nah img')].map(im=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+2]>170&&d[i]<90&&d[i+1]<90)n++;return n}));
ok(blau.length===3&&blau[2]>0&&blau[1]>blau[2]*1.3&&blau[0]>blau[1]*1.15,'Fotos zeigen drei, zwei und einen Pfeil '+JSON.stringify(blau));
await p.waitForFunction(()=>{const e=document.querySelector('#nah.fertig .ns strong span:last-child');return e?.textContent==='180'&&+getComputedStyle(e).opacity>.9},null,{timeout:5000}).then(()=>ok(true,'Summe zählt bis 180')).catch(()=>ok(false,'Summe zählt bis 180'));
const h0=Date.now(),zu=await p.waitForSelector('#nah',{state:'detached',timeout:30000}).then(()=>Date.now()-h0,()=>-1);await p.waitForTimeout(1500);
const z=await p.evaluate(()=>{const Z=__m,r=t=>Math.round(t-Z.da),g={};for(const k in Z.gl)g[k]=Z.gl[k].map(([t,d])=>[r(t),d]);return{start:r(Z.start),dauer:r(Z.weg),jubel:Math.round((Z.jubel||0)-Z.weg),lag:Z.lag.map(([t,d])=>[r(t),Math.round(d)]),gl:g}});
(R[nam]??=[]).push({zu,...z});console.log('NAH',nam.padEnd(5),'zu',zu,JSON.stringify(z))}catch(e){console.log('NAH Abbruch',nam,e.message.slice(0,200))}await b?.close()}
const m=l=>[...l].sort((a,b)=>a-b);for(const k in R)console.log('MITTE',k,'zu',m(R[k].map(r=>r.zu)).join(' '),'| dauer',m(R[k].map(r=>r.dauer)).join(' '),'| Lücke in der Wiederholung',m(R[k].map(r=>Math.max(0,...r.lag.filter(l=>l[0]+l[1]>0&&l[0]<r.dauer-20).map(l=>l[1])))).join(' '));process.exit(0)})();
