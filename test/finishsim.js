// Nutzen der eigenen Finish-Wege (js/stil.js) an erfundenen Spielern: Aufruf node test/finishsim.js http://localhost:8099/ [Durchläufe je Zeile]
// Jeder Spieler wirft eine Datenbasis nach dem üblichen Weg. Daraus rechnet die App ihren Plan, ohne die Wahrheit zu kennen.
// Danach wird mit der Wahrheit exakt ausgerechnet, wie viele Aufnahmen ab Rest 170 bis zum Checkout nötig sind, mit üblichem und eigenem Weg.
const{chromium}=require('playwright');let fails=0;
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({serviceWorkers:'block'})).newPage();p.on('pageerror',e=>{console.log(e.message);fails++});
await p.goto(process.argv[2]||'http://localhost:8099/');await p.waitForSelector('#eName');
const L=+(process.argv[3]||24),set=process.argv[4]?JSON.parse(process.argv[4]):{};
await p.evaluate(set=>{Object.assign(Stil.C,set);
  let S=1;const rnd=()=>{S=(S*1664525+1013904223)>>>0;return S/4294967296},gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd());
  const id=d=>d.n*4+d.m,w=i=>(i>>2)*(i&3),F=i=>({n:i>>2,m:i&3});
  // Wahrheit: Streuung sx/sy, Versatz bx/by in mm, f: Faktor auf einzelne Doppel
  const wahr=o=>{const H={};return t=>H[t]=H[t]||(()=>{let l=Stil.streu(t,{bx:o.bx||0,by:o.by||0,xx:o.sx**2,xy:0,yy:(o.sy||o.sx)**2});const f=(t&3)===2&&o.f?.[t>>2];if(f){const a=l.find(e=>e[0]===t)?.[1]||0,q=Math.min(.95,a*f);l=l.map(([g,p])=>[g,g===t?q:p*(1-q)/(1-a)])}return l})()};
  const ziel=(Pl,r,k)=>{if(r>170)return 83;const z=Pl?.Z[k][r];if(z)return z.t;const f=Ueblich.weg(r,k);if(f)return id(f[0]);const s=Ueblich.stell(r,k);return s?id(s.d):83};
  const zieh=l=>{let u=rnd();for(const[f,p]of l)if((u-=p)<0)return f;return l[0][0]};
  // Datenbasis: Legs 501 nach dem üblichen Weg bis N Pfeile, gespeichert wie im Spiel
  window.WAHR=wahr;
  window.daten=(o,N,seed)=>{S=seed*7919+13;const H=wahr(o),st={avgs:[],xd:0,pts:0,co:{},dbl:{}},arr=[];let n=0;while(n<N){let r=501,d0=n;for(;n<N&&r>0;){const r0=r;for(let k=3;k>0&&n<N;k--){const t=ziel(null,r,k),d=F(t);n++;const g=zieh(H(t)),l=r-w(g);
          const[tx,ty]=aimPoint(d),x=(o.bx||0)+gauss()*o.sx,y=(o.by||0)+gauss()*(o.sy||o.sx);let dt,dr;if(d.n===25){dt=x;dr=y}else{const q=Math.hypot(tx,ty),ux=tx/q,uy=ty/q;dr=x*ux+y*uy;dt=x*uy-y*ux}
          const e=st.co[lab(d)]=st.co[lab(d)]||{n:0,ex:0,sg:0,st:0,sr:0,st2:0,sr2:0,nb:{},pts:[]};e.n++;if(g===t)e.ex++;e.pts.push([Math.round(dt),Math.round(dr)]);if(e.pts.length>80)e.pts.shift();
          const tg=r===50?(k===1||d.n===25?25:0):r<=40&&r%2===0?r/2:0;if(tg){const q=st.dbl[tg]=st.dbl[tg]||[0,0];q[0]++;if(g===tg*4+2)q[1]++}
          st.xd++;if(l===0&&(g&3)===2){st.pts+=w(g);r=0;break}if(l<2){st.pts-=r0-r;r=r0;break}st.pts+=w(g);r=l}if(r>0&&r<=170&&!arr.ok){arr.push(r);arr.ok=1}}
        if(r===0)st.avgs.push([0,501/(n-d0)*3]);arr.ok=0}return{st,arr}};
  // genaue Bewertung eines Plans: erwartete Aufnahmen bis zum Checkout, gewichtet mit den Resten, die wirklich vorkommen
  window.werte=(o,Pl,arr)=>{const H=wahr(o),E=[0,99];for(let r=2;r<=170;r++){let z={[r]:1},selbst=0,s=1;for(let k=3;k>0;k--){const y={};for(const[q,p]of Object.entries(z)){for(const[f,a]of H(ziel(Pl,+q,k))){const l=q-w(f);if(l===0&&(f&3)===2)continue;if(l<2)selbst+=p*a;else y[l]=(y[l]||0)+p*a}}z=y}
      for(const[q,p]of Object.entries(z))if(+q===r)selbst+=p;else s+=p*E[q];E[r]=s/(1-selbst)}
    return arr.reduce((a,r)=>a+E[r],0)/arr.length};
},set);
const PR=[['Normaler Vereinsspieler',{sx:16}],['Starke 16er Seite',{sx:14,f:{16:1.4,8:1.35,20:.75}}],['Wirft nach links',{sx:12,bx:-8}],['Anfänger',{sx:30}],['Anfänger, zieht nach links',{sx:26,bx:-14}],['Profi',{sx:6.5}],['Profi, schwache D20',{sx:7,f:{20:.65}}],['Streut hoch und tief',{sx:9,sy:19}],['Sauber, aber D16 hakt',{sx:11,f:{16:.6}}]];
console.log('Aufnahmen ab Rest 170 bis zum Checkout (Checkout-Quote je Aufnahme)');
const T0=Date.now(),Z=[];for(const[n,o]of PR){const r=await p.evaluate(([o,L])=>{const arr=daten(o,40000,99).arr,u=werte(o,null,arr),out={u,n:{}};
    {const M={hits:WAHR(o),D:{25:[99,0]}},P=Stil.plan(M);out.best=werte(o,P,arr)}for(const N of[30,100,300,1000,3000,10000]){const l=[],m=N>3000?Math.min(L,8):L;let an=0,z=0,ms=0;for(let i=0;i<m;i++){const{st}=daten(o,N,i+1),t=performance.now(),M=Stil.modell(st),P=M.genug?Stil.plan(M):null;ms+=performance.now()-t;if(P&&[1,2,3].some(k=>Object.keys(P.Z[k]).length)){an++;z+=[1,2,3].reduce((a,k)=>a+Object.keys(P.Z[k]).length,0)}l.push(P?werte(o,P,arr):u)}
      out.n[N]={e:l.reduce((a,b)=>a+b)/m,max:Math.max(...l),an:an/m,z:an?z/an:0,ms:ms/m}}return out},[o,L]);
  console.log(`${n.padEnd(27)} üblich ${r.u.toFixed(2)} (${(100/r.u).toFixed(1)} %), höchstens möglich ${(100/r.best).toFixed(1)} %`);for(const[N,q]of Object.entries(r.n)){const d=100/q.e-100/r.u,s=100/q.max-100/r.u;Z.push([n,N,d,s]);console.log(`   ${N.padStart(5)} Pfeile: ${(100/q.e).toFixed(2)} %  ${d>=0?'+':''}${d.toFixed(2)} Punkte, schlechtester Lauf ${s>=0?'+':''}${s.toFixed(2)}, eigene Wege in ${Math.round(q.an*100)} % der Läufe, im Schnitt ${q.z.toFixed(0)} Stellen, ${q.ms.toFixed(1)} ms`)}}
const schlecht=Z.filter(z=>z[2]<-.05||z[3]<-.5);console.log(schlecht.length?'SCHADET: '+JSON.stringify(schlecht):'Nirgends ein Schaden (Schnitt höchstens 0,05, einzelner Lauf höchstens 0,5 Punkte schlechter)');console.log(((Date.now()-T0)/1000).toFixed(0)+' s');
await b.close();process.exit(fails||schlecht.length?1:0)})();
