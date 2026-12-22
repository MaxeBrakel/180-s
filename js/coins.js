/* 180's: Münz-Regeln. Eine Quelle für Abrechnung ohne Konto (recordGame in index.html), Münz-Hilfe (js/pro.js) und Tests.
   Die Beträge sind die des Servers. Beschreibung und Zahlen: docs/muenzen.md */
const COINR={
  fin:[[170,300],[161,150],[131,80],[101,40],[81,20],[41,10],[2,5]],   // Finish ab ... Punkten
  v100:5,v140:15,v180:50,trio:200,                                      // Aufnahmen, drei 180er in einem Leg
  leg:10,win:25,bot:50,                                                 // Leg, Matchsieg, Bot zum ersten Mal geschlagen (mal Stufe)
  prac:40,best:100,minRes:{scoring:10},bestDay:3,                       // Übung beendet, neuer Bestwert, Mindestwert, bezahlte Bestwerte am Tag
  nine:5000,ten:1000,                                                   // nur mit Kamera
  level:50,streak:10,streakMax:50,cam:1.5,camMin:.9,                    // Level, Serie in Prozent, Kamera-Faktor ab 90 % Kamera-Pfeilen
  half:2000,cap:6000};                                                  // Spiel-Münzen am Tag: ab half zählt die Hälfte, bei cap ist Schluss
const coinFin=v=>COINR.fin.find(f=>v>=f[0])?.[1]||0;
/* Training: Ergebnis über dem Mindestwert und eigene Pfeile in mindestens der Hälfte der Aufnahmen */
const ownHalf=s=>s.own>0&&s.own*2>=s.of;
const pracOk=(G,s,res)=>!!res&&res.v>0&&res.v>=(COINR.minRes[G.mode]||0)&&ownHalf(s);
/* Bestwert-Bonus: je Übung einmal am Tag und höchstens bestDay am Tag (sonst ließe sich ein Bestwert in Mini-Schritten hochziehen) */
function bestPays(p,key){const t=dayKey(),r=p.st.recDay?.d===t&&Array.isArray(p.st.recDay.k)?p.st.recDay:p.st.recDay={d:t,k:[]};
  if(r.k.includes(key)||r.k.length>=COINR.bestDay)return false;r.k.push(key);return true}
/* Münzen eines Spiels als Liste [Text, Betrag], vor Serie, Kamera und Tageslimit */
function gameCoins(G,i,s,{fair,fin,best}){
  const l=[],add=(t,v)=>{if(v>0)l.push([t,v])},vs=G.visits.filter(v=>v.p===i),x01=G.mode==='x01';
  if(x01)add('Finish',vs.reduce((a,v)=>a+(v.co?coinFin(v.co):0),0));
  add('Aufnahmen ab 100',s.v180*COINR.v180+(s.v140-s.v180)*COINR.v140+(s.v100-s.v140)*COINR.v100);
  if(x01){const n={};for(const v of vs)if(v.sum===180)n[v.leg]=(n[v.leg]||0)+1;add('Drei 180er in einem Leg',Object.values(n).filter(k=>k>=3).length*COINR.trio)}
  add('Legs',s.legsW*COINR.leg);if(fair)add('Matchsieg',COINR.win);
  if(fin)add('Übung beendet',COINR.prac);if(best)add('Neuer Bestwert',COINR.best);
  return l}
/* Spiel-Münzen nach Tageslimit gutschreiben: amt roh, Rückgabe gezahlter Betrag */
function dayCoins(p,amt){const t=dayKey();if(p.cday?.d!==t)p.cday={d:t,n:0};const had=Math.max(0,+p.cday.n||0);
  const full=Math.min(amt,Math.max(0,COINR.half-had)),pay=Math.min(full+Math.floor((amt-full)/2),Math.max(0,COINR.cap-had));p.cday.n=had+pay;return pay}
