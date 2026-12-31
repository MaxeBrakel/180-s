// Wurf und Bewegung treffen zusammen: Das Handy schwingt nach dem Wurf langsam aus, sackt beim Wurf ab oder verrutscht beim Ziehen und der Nächste wirft sofort. Karls Prüfstand.
// Kein Wurf darf still verschwinden, und es dürfen nicht weniger richtig sein als vor dem Schutz gegen verschobene Handys (Stand 4a0bce3). Gezeichnete Pfeile durch die echte Erkennung samt KI, ohne Browser.
// Aufruf: node test/schwingen.js. Einzeln, mit anderem Ordner und mehr Spielen: GRUPPE=nachlang ORDNER=… N=16 node test/schwingen.js
const fs=require('fs'),path=require('path'),R0=process.env.ORDNER||path.join(__dirname,'..'),L=f=>fs.readFileSync(path.join(R0,f),'utf8'),h=L('index.html'),cs=L('test/camshake.js');
const Q=new Function('window','var KI;'+h.slice(h.indexOf('/* ---------- Scheibe'),h.indexOf('/* ---------- ENDE ERKENNUNG'))+'\n'+L('js/ki-netz.js')+'\n'+L('js/ki.js')+'\nKI=window.KI;return{ORDER,R,hitAt,lab,Vision,Watcher,KI}')({});
{const a=h.indexOf('Watcher.relocate=(d,cal,r)=>');new Function('Watcher','Vision',h.slice(a,h.indexOf('// Arbeitsbild: volle',a)))(Q.Watcher,Q.Vision)}
const W=960,H=540,teil0=cs.slice(cs.indexOf('/* --- Szene rendern'),cs.indexOf('/* --- künstliche Kamera')),welten={};
const DS="3.4,[60,60,66]";if(!teil0.includes(DS))console.log('Pfeilfarbe nicht gefunden');
const welt=(s,duenn)=>welten[s+'|'+duenn]||(()=>{let b=teil0.replace('camera(35,10,1000)',`camera(${s})`);if(duenn)b=b.replace(DS,'2.2,[26,26,29]').replace(/9,\[\[40,180,230\][^\]]*\](,\[[^\]]*\])*\]\[k%4\]/,'4,[24,24,27]');return welten[s+'|'+duenn]=new Function('V','W','H',b+';return{scene,scenes,truth,at}')(Q,W,H)})();
let sd=1;const rn=()=>(sd=(sd*48271)%2147483647)/2147483647,un=(a,b)=>a+(b-a)*rn();
const NN=Int8Array.from({length:1<<16},()=>Math.round((rn()+rn()+rn()+rn()-2)*3));
const BG=[90,85,78];
function schieb(s,dx,dy,o){dx=Math.round(dx);dy=Math.round(dy);const a=new Uint32Array(s.buffer,s.byteOffset,W*H),b=new Uint32Array(o.buffer);const bg=(255<<24|BG[2]<<16|BG[1]<<8|BG[0])>>>0;
  for(let y=0;y<H;y++){const Y=y-dy;if(Y<0||Y>=H){b.fill(bg,y*W,(y+1)*W);continue}const x0=Math.max(0,dx),x1=Math.min(W,W+dx);if(x0)b.fill(bg,y*W,y*W+x0);if(x1<W)b.fill(bg,y*W+x1,(y+1)*W);b.set(a.subarray(Y*W+x0-dx,Y*W+x1-dx),y*W+x0)}}
const SEG=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function spiel(c){const V=c.V||[20,8,1100],Z=welt(V,!!c.duenn),E=[],o={t:1e6,ms:0,n:0,max:0,um:[],swA:0,swT:0,off:[c.dx||0,c.dy||0],licht:1,verd:null,lit:[]};
  let tr=Z.truth.map(p=>[p[0]+o.off[0]+(c.netz?un(-c.netz,c.netz):0),p[1]+o.off[1]+(c.netz?un(-c.netz,c.netz):0)]);
  const zu=t=>Q.lab(Q.hitAt(t.x,t.y));
  o.w=new Q.Watcher(Q.Vision.calibrate(tr,W,H),{state:s=>o.st=s,dart:t=>E.push(zu(t)),takeout(){E.push('G')},blind(){E.push('?')},prall(){E.push('p')},hand(){E.push('H')}});
  o.w.note=(k,x)=>{if(k==='umgestellt'||x&&x.umz)o.um.push(k+(x.zu??''))};
  o.zeig=(l,ms)=>{const e=o.t+ms,src=Z.scenes[Z.scene(l,{})];while(o.t<e){o.t+=90;const s=(o.t-o.swT)/1000,A=o.swA*Math.exp(-s/(c.tau||1.5)),x=o.off[0]+A*Math.sin(s*2*Math.PI*(c.hz||1.8)),y=o.off[1]+A*.45*Math.sin(s*2*Math.PI*(c.hz||1.8)*1.3+.4),d=new Uint8ClampedArray(W*H*4);schieb(src,x,y,d);
     if(o.verd){const[a,b,q,r]=o.verd,j=Math.sin(o.t/300)*(c.vwack??6)|0;for(let yy=Math.max(0,b);yy<Math.min(H,b+r);yy++)for(let xx=Math.max(0,a+j);xx<Math.min(W,a+q+j);xx++){const i=(yy*W+xx)*4;d[i]=150-(yy&15);d[i+1]=108-(xx&15);d[i+2]=85}}
     const g=o.licht;let j=rn()*65536|0;for(let i=0;i<d.length;i+=4){const v=NN[j=(j+1)&65535];d[i]=d[i]*g+v;d[i+1]=d[i+1]*g+v;d[i+2]=d[i+2]*g+v}
     const q=performance.now();o.w.feed(d,null,o.t);const z=performance.now()-q;o.ms+=z;o.n++;if(z>o.max)o.max=z}return E.splice(0)};
  return o}
const wurf=()=>{const n=SEG[rn()*20|0],m=rn()<.25?3:rn()<.25?2:1;return[n,m,un(-5,5)]};
const S={gut:0,falsch:0,erf:0,still:0,frag:0,zug:0,zugSoll:0,um:0,soll:0};let bsp=[];
function runde(o,c,Z,k){const D=[],log=[],soll=[];const wart=c.pause||[2200,3500];
  const sto=()=>{if(c.stoss&&rn()<(c.pS??1)){o.swA=un(...c.stoss);o.swT=o.t;if(c.rest){o.off=[o.off[0]+un(-c.rest,c.rest),o.off[1]+un(-c.rest,c.rest)*.5]}}};
  let ev=[];for(let i=0;i<3;i++){const w=wurf(),p=Z.at(...w);D.push(p);soll.push(Q.lab(Q.hitAt(...p)));sto();const r=o.zeig(D.slice(),un(...wart));ev.push(...r);log.push(r.join('+'));if(c.zwischen)ev.push(...c.zwischen(o,D.slice(),i)||[])}
  // Rest abwarten, dann ziehen mit Arm
  if(!c.eilig)ev.push(...o.zeig(D,1500));
  o.verd=c.keinArm?null:[480-un(0,80)|0,120,170,420];if(c.ziehStoss){o.off=[o.off[0]+un(-c.ziehStoss,c.ziehStoss),o.off[1]+un(-c.ziehStoss,c.ziehStoss)*.5];o.swA=15;o.swT=o.t}
  if(rn()<.5)ev.push(...o.zeig(D.slice(1),700));ev.push(...o.zeig([],1000));o.verd=null;ev.push(...o.zeig([],c.eilig?1800:4000));if(c.danach)ev.push(...c.danach(o)||[]);
  const da=ev.filter(x=>!['G','?','p','H'].includes(x)),rest=soll.slice();let g=0;for(const x of da){const i=rest.indexOf(x);if(i>=0){rest.splice(i,1);g++}}
  const fr=ev.filter(x=>x==='?'||x==='p'||x==='H').length,z=ev.filter(x=>x==='G').length;S.soll+=3;S.gut+=g;S.falsch+=Math.min(3-g,da.length-g);S.erf+=Math.max(0,da.length-3);S.still+=Math.max(0,3-da.length-ev.filter(x=>x==='?').length);S.frag+=fr;S.zugSoll++;S.zug+=z===1?1:0;
  if((g<3||da.length!==3||z!==1)&&bsp.length<(+process.env.B||4))bsp.push(`#${k} ${soll} -> ${ev}`)}
const hell=[20,8,1100];
const G={
 nachlang:{stoss:[20,60],tau:3,hz:1.2},nachlangsam:{stoss:[20,45],tau:3,hz:.55},sacktviel:{stoss:[10,30],tau:1.2,rest:26,pS:.4},ziehschiebeilig:{ziehStoss:45,eilig:1},
};
const SOLL={nachlangsam:[30,12],nachlang:[30,12],sacktviel:[32,12],ziehschiebeilig:[33,7]};   // vorher richtig von 36 und gezogen von 12 (bei 4 Spielen)
const N=+process.env.N||4;let rot=0;for(const g of process.env.GRUPPE?.split(',')||Object.keys(SOLL)){for(const k in S)S[k]=0;bsp=[];const c=G[g];
  for(let k=0;k<N;k++){sd=1000+k*7919;const o=spiel(c),Z=welt(c.V||hell,!!c.duenn);o.zeig([],3500);for(let r=0;r<3;r++)runde(o,c,Z,k+'.'+r);S.um+=o.um.length}
  const gut=!S.still&&(N!==4||S.gut>=SOLL[g][0]&&S.zug>=SOLL[g][1]);if(!gut)rot++;
  console.log(`${gut?'ok     ':'FEHLER '}${g}: ${S.gut} von ${S.soll} richtig${N===4?` (mindestens ${SOLL[g][0]})`:''}, ${S.falsch} falsch gelesen, ${S.erf} zu viel, ${S.still} still verschwunden, ${S.frag} Fragen, gezogen ${S.zug}/${S.zugSoll}`);if(!gut)for(const b of bsp)console.log('    '+b)}
console.log(rot?rot+' Fehler':'alles ok');process.exit(rot?1:0);
