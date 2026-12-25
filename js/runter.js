/* 180's Herunterzählen: Nach jedem Pfeil fliegt sein Wert in die Restzahl, die Ziffern rollen herunter und der Balken im Feld verliert ein Stück.
   Nur Darstellung. Bewegt werden fertige Bausteine über den Browser (transform, opacity), nichts wird je Bild gerechnet: die Kamera braucht die Leistung.
   Der echte Text steht immer sofort im Feld, die rollenden Ziffern liegen nur darüber (als ::before, nicht im Text). */
(()=>{
const ruhig=matchMedia('(prefers-reduced-motion:reduce)');let S=null;
const EASE='cubic-bezier(.16,.84,.3,1)';
// Alle Ziffern zwischen alt und neu auf einer Rolle. Hintere Stellen drehen weiter
function rolle(a,b,runter,extra){const l=[];let d=a;l.push(d);const n=runter?(a-b+10)%10:(b-a+10)%10;for(let i=0;i<n+extra*10;i++){d=(d+(runter?9:1))%10;l.push(d)}return l}
function rollen(sc,z,vor){
  const a=String(z.von),b=String(z.zu),n=Math.max(a.length,b.length),A=a.padStart(n,' '),B=b.padStart(n,' '),run=z.zu<z.von;
  sc.innerHTML=`<span class="rz-t">${esc(b)}</span><span class="rz" aria-hidden="true"></span>`;const rz=sc.lastChild;
  for(let i=0;i<n;i++){const l=rolle(A[i]===' '?0:+A[i],B[i]===' '?0:+B[i],run,A[i]!==B[i]&&i===n-1&&z.w>=40?1:0),f=document.createElement('span'),r=document.createElement('i');
    r.dataset.z=l.map((x,k)=>k===0&&A[i]===' '||k===l.length-1&&B[i]===' '?'\u2007':x).join('\n');f.appendChild(r);rz.appendChild(f);
    const o={duration:z.d,delay:z.warte+(n-1-i)*50,easing:EASE,fill:'both'},go=(e,k,p)=>{const m=e.animate(k,p);m.currentTime=vor};
    if(l.length>1)go(r,[{transform:'translateY(0)'},{transform:`translateY(${-(l.length-1)}em)`}],o);
    if(A[i]===' '||B[i]===' ')go(f,[{width:A[i]===' '?'0':'1ch'},{width:B[i]===' '?'0':'1ch'}],{...o,delay:o.delay+z.d*.4,duration:z.d*.5})}
  if(z.w){const m=sc.animate([{transform:'scale(1)'},{transform:`scale(${z.art===3?1.16:z.art===2?1.1:1.04})`,offset:.25},{transform:'scale(1)'}],{duration:420,delay:z.warte,easing:'ease-out'});m.currentTime=vor}
  clearTimeout(z.tm);z.tm=setTimeout(()=>{if(sc.isConnected)sc.textContent=b},Math.max(0,z.warte+z.d+(n-1)*50+40-vor))}
function flug(m,w,sc){if(!sc)return;const b=sc.getBoundingClientRect();if(!b.width)return;
  const e=document.createElement('div');e.className='rz-f m'+m;e.textContent='−'+w;e.setAttribute('aria-hidden','true');document.body.appendChild(e);
  // Startet direkt über der Restzahl, in flachen Zeilen links daneben, und fällt hinein. So bleiben Rest, Finish-Weg und Pfeil-Felder frei
  const k=sc.closest('.ps')?.getBoundingClientRect()||b,H=e.offsetHeight,oben=b.top-k.top>H*.7,x1=b.left+b.width/2,y1=b.top+b.height*.55,W=e.offsetWidth,
    // Füllt die Zahl die ganze Karte, ist links kein Platz: dann kleiner oben rechts in der Karte, neben dem Namen
    eck=!oben&&b.left-W<k.left,g=eck?Math.max(.5,Math.min(1,(b.top-k.top)/H)):1,
    x0=eck?k.right-W*g/2-8:oben?x1:b.left-W/2,y0=eck?k.top+H*g/2+4:oben?b.top-H*.42:y1,t=(x,y,s)=>`translate(${x}px,${y}px) translate(-50%,-50%) scale(${s*g})`;
  e.animate([{transform:t(x0,y0,.5),opacity:0},{transform:t(x0,y0,1.06),opacity:1,offset:.3},{transform:t(x0,y0,1),opacity:1,offset:.55,easing:'cubic-bezier(.6,0,.9,.6)'},{transform:t(x0+(x1-x0)*.9,y0+(y1-y0)*.9,.72),opacity:1,offset:.92},{transform:t(x1,y1,.55),opacity:0}],{duration:FLUG,fill:'both'}).onfinish=()=>e.remove();setTimeout(()=>e.remove(),FLUG+400);return e}
const FLUG=520;
const _upd=updPlay;
updPlay=function(){const r=_upd.apply(this,arguments);if(!G||view!=='game')return r;
  try{const x=G.mode==='x01',k=String(G.online?.gid||G.t0),F=[...document.querySelectorAll('#scores .ps')],now=performance.now();if(S?.k!==k||S.v.length!==F.length)S={k,v:F.map(()=>null),z:[],n:G.turn.length,leg:G.leg};
    const mehr=G.turn.length>S.n&&G.turn.length,d=mehr?G.turn[G.turn.length-1]:null,frisch=S.leg!==G.leg;
    F.forEach((el,i)=>{const sc=el.querySelector('.sc');if(!sc)return;const txt=sc.textContent.trim(),v=/^\d{1,4}$/.test(txt)?+txt:null,alt=S.v[i];S.v[i]=v;
      const voll=x?Math.max(1,(G.o.start||501)-(G.ps[i].hc||0)):0;
      if(v!=null&&alt!=null&&v!==alt&&!ruhig.matches){
        const wurf=x&&d&&i===G.cur&&v<alt&&!frisch,y=S.z[i],zus=wurf&&y?.w&&now-y.t<150&&y.g===G.visits.length,von=zus?y.von:alt,w=wurf?von-v:0;
        // Mehrere Pfeile auf einmal (Zahlenfeld, online, Kamera): eine einzige Summe statt drei Zahlen übereinander
        if(zus)y.e?.remove();
        S.z[i]={g:G.visits.length,von,zu:v,t:now,w,art:wurf?d.m:0,warte:wurf?FLUG-60:0,d:wurf?460+Math.min(300,w*5):380};
        if(wurf)S.z[i].e=flug(zus?1:d.m,w,sc)}
      const z=S.z[i],vor=z?now-z.t:0,lauft=z&&z.zu===v&&vor<z.warte+z.d+140;
      if(lauft)rollen(sc,z,vor);
      if(x&&v!=null){const b=document.createElement('div');b.className='rz-b';b.setAttribute('aria-hidden','true');b.innerHTML='<s></s><i></i>';const[s,c]=b.children,q=Math.min(1,v/voll);c.style.transform=s.style.transform=`scaleX(${q})`;el.appendChild(b);
        if(lauft&&!frisch){const p=Math.min(1,z.von/voll);let m=c.animate([{transform:`scaleX(${p})`},{transform:`scaleX(${q})`}],{duration:120,delay:z.warte,fill:'backwards'});m.currentTime=vor;
          if(vor<z.warte+1100){m=s.animate([{transform:`scaleX(${p})`},{transform:`scaleX(${p})`,offset:.45},{transform:`scaleX(${q})`}],{duration:900,delay:z.warte,easing:'ease-in',fill:'backwards'});m.currentTime=vor}}}
      // Eben in den Finish-Bereich gekommen
      if(lauft&&z.w&&z.von>170&&z.zu<=170&&z.zu>1)el.classList.add('rz-finish')});
    S.n=G.turn.length;S.leg=G.leg}catch(e){console.warn(e)}return r};
})();
