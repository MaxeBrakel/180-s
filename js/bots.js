/* 180's – 20 Bot-Stufen mit eigener Figur und Persönlichkeit.
   s  = Streuung in mm (aus echten Messungen der alten 6 Stufen auf Ø kalibriert)
   nv = Nerven aufs Doppel (>1 = zittert), hs = heiße/kalte Phasen, sl = Ausrutscher-Quote */
(()=>{
// Gemessen: 60 Spiele 501 DO je Streuung -> echter 3-Dart-Average (inkl. Checkout). [Average, Streuung]
const CAL=[[7,90],[12.3,60],[18,45],[24.1,35],[31.6,28],[34.5,23],[42.1,19],[51,16],[58.5,13.5],[66.4,11.5],[76.6,10],[85.1,8.8],[90.3,7.8],[95.1,6.9],[102.6,6.1],[109.1,5.4]];
const sFor=a=>{let i=0;while(i<CAL.length-2&&a>CAL[i+1][0])i++;const[a0,s0]=CAL[i],[a1,s1]=CAL[i+1],t=(a-a0)/(a1-a0);return+Math.exp(Math.log(s0)+t*(Math.log(s1)-Math.log(s0))).toFixed(1)};
// Name, Geschlecht, Haut, Frisur, Haarfarbe, Bart, Brille, Trikot, Eigenart, Persönlichkeits-Anpassung
const L=[
 ['Kneipen-Kalle','m','#efc19e','glatze','#4a2f1d','voll','ohne','sh_check','Wirft nach dem dritten Bier am besten.',{hs:.1}],
 ['Tresen-Trude','f','#e2a97f','bob','#8a5a2b','ohne','ohne','sh_red','Plaudert gern – und trifft dabei zufällig.',{}],
 ['Stammtisch-Sepp','m','#d39a70','kurz','#9aa0a6','schnauz','ohne','sh_dots','Seit 30 Jahren dabei, nie trainiert.',{sl:.02}],
 ['Dosen-Doris','f','#fbe3d0','zopf','#c99a4b','ohne','brille','sh_white','Zielt ewig. Am Doppel wird sie nervös.',{nv:.25}],
 ['Vereins-Vera','f','#f6d5bc','dutt','#b33a2a','ohne','brille','sh_blue','Solide, aber ohne Risiko.',{hs:-.04}],
 ['Hobby-Holger','m','#c08356','seite','#1d1a17','stoppel','ohne','sh_pier','Hat sich gerade neue Pfeile gekauft.',{}],
 ['Kreisliga-Kurt','m','#a86b43','buzz','#1d1a17','kinn','ohne','sh_lime','Laut, schnell und manchmal genial.',{hs:.06}],
 ['Bezirks-Berta','f','#8d5634','lang','#1d1a17','ohne','ohne','sh_euro','Doppel-Spezialistin.',{nv:-.15}],
 ['Liga-Lutz','m','#efc19e','seite','#1d1a17','schnauz','ohne','sh_red','Der Fels der Mannschaft.',{}],
 ['Landes-Lena','f','#e2a97f','zopf','#4a2f1d','ohne','ohne','sh_gp','Konstant auf hohem Niveau.',{hs:-.05}],
 ['Aufsteiger-Ali','m','#744328','spikes','#1d1a17','stoppel','ohne','sh_arena','Hungrig. Spielt auf Sieg statt auf Sicherheit.',{hs:.05}],
 ['Profi-Paula','f','#d39a70','bob','#1d1a17','ohne','ohne','sh_beach','Spielt eiskalt ihre Wege.',{nv:-.1}],
 ['Tour-Toni','m','#efc19e','kurz','#8a5a2b','stoppel','ohne','sh_premier','Hat schon auf großen Bühnen gestanden.',{}],
 ['Oche-Olli','m','#5c341f','afro','#1d1a17','kinn','ohne','sh_champ','Scoring-Maschine, wackelt beim Checkout.',{nv:.12}],
 ['Bühnen-Bea','f','#fbe3d0','lang','#e8d6a0','ohne','ohne','sh_aurora','Je lauter das Publikum, desto besser.',{hs:.04}],
 ['Major-Mia','f','#744328','lang','#1d1a17','ohne','ohne','sh_masters','Gewinnt die engen Spiele.',{nv:-.08}],
 ['Finale-Finn','m','#e2a97f','locken','#4a2f1d','ohne','ohne','sh_gala_green','Kommt langsam rein, dann ist er nicht zu stoppen.',{hs:.05}],
 ['Weltklasse-Wanda','f','#c08356','dutt','#1d1a17','ohne','ohne','sh_gala_red','Fehlerlos. Fast.',{sl:-.005}],
 ['Maestro-Mats','m','#f6d5bc','maehne','#c99a4b','voll','ohne','sh_gala_gold','Spielt Darts wie Schach.',{nv:-.1}],
 ['Die Legende','m','#efc19e','spikes','#2fe08b','kinn','sonne','sh_flame','Niemand weiß, wie alt sie ist. Niemand hat sie oft geschlagen.',{}]];
const N=L.length;
// Grund-Persönlichkeit wandert mit der Stufe: Anfänger nervöser und wechselhafter
const base=t=>({nv:1.2-.32*t,hs:.22-.1*t,sl:.06-.05*t});
const list=L.map(([n,g,skin,hair,hc,beard,glasses,sh,d,adj],i)=>{const l=i+1,t=i/(N-1),avg=Math.round(25+t*80),b=base(t);
  const pr={nv:Math.max(.75,b.nv+(adj.nv||0)),hs:Math.max(.06,b.hs+(adj.hs||0)),sl:Math.max(.004,b.sl+(adj.sl||0))};
  return{n,l,s:sFor(avg),a:'~'+avg,d,pr,sh,av:{g,skin,hair,hc,beard,glasses,ec:'#3a2a1e',w:.5,h:.5,eye:.5,jaw:.5}}});
BOTS.length=1;BOTS.push(...list);
window.botPers=lv=>BOTS[lv]?.pr;
// Alte Bestwerte (Stufe 1–6) auf die neue Skala umrechnen
const MAP=[0,1,5,9,13,16,20];
try{let ch=false;for(const p of P){if(!p.bm20){p.botMax=MAP[Math.min(6,p.botMax||0)];p.bm20=1;ch=true}}if(ch)saveP()}catch(e){}
// Gegner-Auswahl: alle 20 mit Eigenart, Stufen gruppiert
const GR=[[1,4,'Kneipe'],[5,8,'Verein'],[9,12,'Liga'],[13,16,'Tour'],[17,20,'Weltklasse']];
botModal=function(){const bm=me()?.botMax||0;openModal(`<h2>Gegner wählen</h2><p class="soft" style="margin:6px 0 14px">20 Stufen mit echter Streuung und eigenem Charakter. Wer einen schlägt, bekommt Extra-Münzen.</p>${GR.map(([a,b,t])=>`<h3 style="margin:16px 0 8px">${t}</h3><div class="list">${BOTS.slice(a,b+1).map(B=>`<button class="li" data-act="pickbot" data-l="${B.l}"><span style="width:48px;height:48px;flex:none">${avatarSvg(B.av,{shirt:B.sh})}</span><div class="grow"><b>${B.n}${bm>=B.l?' <span style="color:var(--acc)">'+ICON('check',20)+'</span>':''}</b><small>Stufe ${B.l} · Ø ${B.a} · ${B.d}</small></div></button>`).join('')}</div>`).join('')}`)};
})();
