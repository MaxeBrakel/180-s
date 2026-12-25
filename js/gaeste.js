/* 180's Gäste: Jeder Gast bekommt seine eigene Figur, abgeleitet aus dem Namen. Dieselbe Person sieht damit immer gleich aus,
   auch nach dem Neuladen, auf einem anderen Gerät und in anderer Reihenfolge. Nichts wird aus dem Namen über die Person vermutet:
   Er liefert nur eine Zahl, Körper und Gesicht sind bei allen gleich, keiner bekommt einen Bart.
   In einem Spiel hat niemand dieselbe Frisur wie ein anderer, auch nicht wie ein Profil oder Bot, und möglichst auch nicht dasselbe Hemd.
   Treffen sich zwei, weicht der im Alphabet spätere aus, und nur mit dem Teil, der doppelt wäre. */
(function(){
const HAAR=['locken','bob','spikes','dutt','cap','zopf','lang','kurz','afro','seite','maehne','buzz'],FARBE=['#1d1a17','#4a2f1d','#8a5a2b','#c99a4b','#e8d6a0','#b33a2a','#9aa0a6'],
  HEMD=['sh_red','sh_blue','sh_white','sh_dots','sh_black','sh_lime'];   // nur einfache Hemden, nichts Teures aus dem Shop
const key=n=>String(n||'').trim().toLowerCase();
const zahl=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0};
const gast=q=>q&&q.kind!=='bot'&&!(q.kind==='p'&&prof(q.pid))&&!window.OnBild?.look(q);
const fest=q=>q.kind==='bot'?{av:BOTS[q.bot]?.av,eq:{shirt:BOTS[q.bot]?.sh}}:q.kind==='p'&&prof(q.pid)?prof(q.pid):window.OnBild?.look(q);
function runde(pt){const da=L=>Array.isArray(L)&&L.some(q=>q===pt||q&&q.name===pt.name),t=()=>T.players.map(n=>T.pp?.[n]||{kind:'g',name:n});
  const spiel=['game','summary','einwerfen','bull'].includes(view)&&G&&da(G.ps);
  if(T?.players?.includes(pt.name)&&(view==='tour'||spiel&&G.tag))return t();
  if(spiel)return G.ps;if(da(SETUP?.parts))return SETUP.parts;if(G&&da(G.ps))return G.ps;return[pt]}
let alt='',plan=new Map();
function verteile(L){const F=L.filter(q=>q&&!gast(q)).map(fest).filter(Boolean),sig=JSON.stringify([L.filter(gast).map(q=>key(q.name)),F.map(f=>[f.av?.hair,f.eq?.shirt])]);if(sig===alt)return plan;
  const H=new Set(F.map(f=>f.av?.hair)),S=new Set(F.map(f=>f.eq?.shirt)),frei=(A,B,i)=>{for(let k=0;k<A.length;k++){const x=A[(i+k)%A.length];if(!B.has(x))return B.add(x),x}return A[i%A.length]};
  const m=new Map();for(const n of[...new Set(L.filter(gast).map(q=>key(q.name)))].sort((a,b)=>a<b?-1:1)){const z=zahl(n);
    m.set(n,{av:{skin:(z>>>4)%6,hair:frei(HAAR,H,z%HAAR.length),hc:FARBE[(z>>>12)%FARBE.length],beard:'ohne',eyes:'ohne'},eq:{shirt:frei(HEMD,S,(z>>>20)%HEMD.length)}})}
  alt=sig;return plan=m}
window.Gaeste={figur:pt=>{pt=pt||{kind:'g',name:''};return verteile(runde(pt)).get(key(pt.name))||verteile([pt]).get(key(pt.name))||{av:{skin:1,hair:'cap',hc:0,beard:'ohne',eyes:'ohne'},eq:{shirt:'sh_white'}}}};
})();
