// Rechnet Packs gegen den Verdienst: wie oft jemand ein Pack öffnet, wann der Schrank voll ist, was die tägliche Belohnung ausmacht. Aufruf: node test/packsim.js [Wochen]
// Verdienst und Level je Woche stammen aus test/coinsim.js (26 Wochen, 31.12.2026), danach läuft der Schnitt der letzten acht Wochen weiter.
// Schrank: was es heute wirklich gibt, aus den Listen der App (tools/liste.js), ohne Saisonware. Mit ZIEL=1 stattdessen der Ausbau auf 250 Stücke. Chancen wie supabase/migrations/20270101090000_packs.sql
const L0=require('../tools/liste.js')(),TOPF=[...L0.ALT.filter(i=>i.p>0),...L0.WELLE],JAHR=TOPF.filter(i=>!L0.COLLS[i.c].win);
const je=l=>[0,1,2,3].map(r=>l.filter(i=>i.r===r).length),preis=l=>[0,1,2,3].map(r=>{const x=l.filter(i=>i.r===r&&i.p>0);return x.length?Math.round(x.reduce((a,i)=>a+i.p,0)/x.length):0});
const W=+process.argv[2]||52,L=200;
const PL={
 gelegentlich:{tage:3,v:[1705,1325,1428,1560,781,971,746,1527,708,759,624,479,570,576,622,1194,2540,874,591,637,587,566,484,618,692,2207],lv:[8,11,14,17,20,22,24,26,28,30,31,32,34,35,37,38,39,41,42,43,45,46,47,48,49,50]},
 taeglich:{tage:7,v:[6675,5120,5074,3850,6880,4957,4616,6375,5296,4074,3513,3830,3473,3749,3751,3473,3901,3570,3426,3323,3648,3467,3430,3351,3664,3456],lv:[15,24,30,35,40,44,48,52,55,58,61,65,67,70,73,75,78,80,82,84,87,89,91,93,95,97]},
 'mit Kamera':{tage:7,v:[9502,7231,6632,8039,8211,7811,5645,7316,7317,5234,5519,5199,4504,5323,5321,4400,5195,4548,4418,4274,4668,5642,5753,4309,5025,4482],lv:[15,24,30,35,40,44,48,52,55,58,61,65,67,70,73,75,78,80,82,84,87,89,91,93,95,97]},
 'nur einloggen':{tage:7,v:Array(26).fill(0),lv:Array(26).fill(1),start:300}};
const N=process.env.ZIEL?[75,95,58,22]:je(JAHR),PREIS=preis(TOPF),ALLE=N.reduce((a,b)=>a+b);   // Stücke je Seltenheit, mittlerer Preis im Shop
const PACK={gruss:{p:1e9,n:1,w:[760,200,35,5]},kneipe:{p:1500,n:2,w:[760,200,35,5]},tour:{p:3500,n:3,ab:1,w:[620,280,85,15]},thema:{p:4500,n:3,ab:1,w:[620,280,85,15]},saison:{p:5000,n:3,ab:1,w:[620,280,85,15]},zauber:{p:9000,n:3,ab:1,w:[80,720,200,0]},meister:{p:9000,n:3,ab:2,w:[350,400,210,40]},gold:{p:12000,n:4,ab:2,w:[350,400,210,40]}};
const ZUR=[150,400,1200,4000];
// P: Kneipen-Pack, G: ein einzelnes Stück mit den Chancen des Kneipen-Packs
const TAG={eingebaut:[20,20,30,30,40,60,'G'],'mit Kneipen-Pack':[50,50,75,75,100,150,'P'],'ohne Tag':[0,0,0,0,0,0,0]};
const zieh=(w,ab)=>{let s=0;for(let i=ab;i<4;i++)s+=w[i];let r=Math.random()*s;for(let i=ab;i<4;i++){if((r-=w[i])<0)return i}return 3};
function oeffne(k,h,z){const P=PACK[k];let gut=0,neu=0,hoch=0,leg=false,wert=0;for(let i=0;i<P.n;i++){let ab=P.ab&&!hoch&&i===P.n-1?P.ab:0;if(i===P.n-1&&!leg&&(z[k]||0)+1>=20&&h[3]<N[3])ab=3;
  const r=zieh(P.w,ab);if(P.ab&&r>=P.ab)hoch++;if(r===3)leg=true;if(h[r]<N[r]){h[r]++;neu++;wert+=PREIS[r]}else gut+=ZUR[r]}z[k]=leg?0:(z[k]||0)+1;return{gut,neu,wert}}
function lauf(pl,kauf,tag){const s={m:pl.start||0,h:[0,0,0,0],z:{},gekauft:0,frei:0,erst:0,abstand:[],letzt:0,voll:0,tg:0,h26:0,hW:0,muenzTag:0,zuletzt:0},ges=N.reduce((a,b)=>a+b);let lv=1;
  for(let w=1;w<=W;w++){const i=w-1,v=i<26?pl.v[i]:pl.v.slice(18).reduce((a,b)=>a+b)/8,l=i<26?pl.lv[i]:pl.lv[25]+Math.floor((w-26)*(pl.lv[25]-pl.lv[17])/8);
    s.m+=v;let frei=Math.floor(l/5)-Math.floor(lv/5);lv=l;
    for(let d=0;d<pl.tage;d++){const x=TAG[tag][s.tg++%7];if(x==='P')frei++;else if(x==='G')s.m+=oeffne('gruss',s.h,s.z).gut;else{s.m+=x;s.muenzTag+=x}}
    while(frei-->0){s.frei++;s.m+=oeffne('kneipe',s.h,s.z).gut}
    const summe=()=>s.h.reduce((a,b)=>a+b);
    while(s.m>=PACK[kauf].p&&summe()<ges){s.m-=PACK[kauf].p;s.gekauft++;s.m+=oeffne(kauf,s.h,s.z).gut;if(!s.erst)s.erst=w;else if(w>s.letzt)s.abstand.push(w-s.letzt);s.letzt=w}
    if(!s.voll&&summe()>=ges)s.voll=w;if(w===26)s.h26=summe()}
  s.hW=s.h.reduce((a,b)=>a+b);return s}
const mit=(l,f)=>l.reduce((a,x)=>a+f(x),0)/l.length;
console.log(`Im Schrank Platz für ${ALLE} Stücke (${N.join(', ')}), Preis im Mittel ${PREIS.join(', ')}`);
console.log(`Wert der Stücke zu Shop-Preisen, leerer Schrank: ${Object.keys(PACK).slice(1).map(k=>{let w=0;for(let i=0;i<20000;i++)w+=oeffne(k,[0,0,0,0],{}).wert;return`${k} ${Math.round(w/20000)} (${(w/20000/PACK[k].p).toFixed(1)}x)`}).join(', ')}`);
console.log(`Münzen zurück bei vollem Schrank: ${Object.keys(PACK).slice(1).map(k=>{let w=0;for(let i=0;i<20000;i++)w+=oeffne(k,[...N],{}).gut;return`${k} ${Math.round(w/200/PACK[k].p)} %`}).join(', ')}`);
// Themen-Packs: Wie viele Packs lohnen sich, bis der kleine Topf leer ist? Topf ohne ein Teil einer Seltenheit gibt den Anteil an die nächste darunter, sonst darüber
{const ART={kopf:['head','acc'],kleidung:['shirt','pants','shoes'],board:['board','flight'],jubel:['cel'],zauber:null},CH={jubel:[100,550,300,50],zauber:[80,720,200,0]};
 for(const k in ART){const l=TOPF.filter(i=>k==='zauber'?i.c==='zauber':!L0.COLLS[i.c].win&&ART[k].includes(i.t)),n=je(l),pr=preis(l),kost={zauber:PACK.zauber.p,jubel:7000}[k]||PACK.thema.p,w=[...(CH[k]||PACK.thema.w)];
  for(let r=3;r>=0;r--)if(!n[r]){let z=r-1;while(z>=0&&!n[z])z--;if(z<0){z=r+1;while(z<4&&!n[z])z++}w[z]+=w[r];w[r]=0}
  const M=12,wert=Array(M).fill(0),neu=Array(M).fill(0);for(let j=0;j<4000;j++){const h=[0,0,0,0];let hoch;for(let p=0;p<M;p++){hoch=0;for(let i=0;i<3;i++){const r=zieh(w,!hoch&&i===2?1:0);if(r)hoch++;if(h[r]<n[r]){h[r]++;neu[p]++;wert[p]+=pr[r]}else wert[p]+=ZUR[r]}}}
  let bis=0;while(bis<M&&wert[bis]/4000>=kost)bis++;console.log(`Themen-Pack ${k.padEnd(9)}${kost}  Topf ${l.length} (${n.join(', ')}), Shoppreise ${l.reduce((a,i)=>a+(i.p||pr[i.r]),0)}  Wert je Pack ${[0,3,5,7,9,11].map(i=>`${i+1}.: ${(wert[i]/4000/kost).toFixed(1)}x`).join(' ')}  lohnt bis Pack ${bis}  neue Stücke in 5 Packs ${(neu.slice(0,5).reduce((a,b)=>a+b)/4000).toFixed(1)} von 15`)}}
if(process.argv[3]!=='kurz')for(const tag in TAG)for(const n in PL)for(const k of['kneipe','tour','thema','meister']){const r=Array.from({length:L},()=>lauf(PL[n],k,tag)),v=r.filter(x=>x.voll);
  console.log(`${tag.padEnd(18)}${n.padEnd(14)}${k.padEnd(8)} gekauft/Woche ${(mit(r,x=>x.gekauft)/W).toFixed(2)}  ein gekauftes alle ${(W/Math.max(.01,mit(r,x=>x.gekauft))).toFixed(1)} W  geschenkt/Woche ${(mit(r,x=>x.frei)/W).toFixed(2)}  nach 26 W ${Math.round(mit(r,x=>x.h26)*100/ALLE)} %  nach ${W} W ${Math.round(mit(r,x=>x.hW)*100/ALLE)} %  voll ${v.length>L/2?'W '+Math.round(mit(v,x=>x.voll)):'nein'}`)}
