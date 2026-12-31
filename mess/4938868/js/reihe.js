/* 180's Wurfreihenfolge: Wer das Leg beginnt, steht in der Übersicht oben oder links und hat einen kleinen Pfeil am Namen, die anderen folgen reihum.
   Nur Anzeige: G.ps und die Reihenfolge der Kacheln im Dokument bleiben, gedreht wird allein über „order“. Wer Kacheln über ihre Nummer sucht, findet sie also wie bisher.
   Die Reihe gilt für das ganze Leg. Beim Wechsel zum nächsten gleiten die Kacheln einmal an ihren neuen Platz (js/spiel-fein.js). */
window.Reihe={
  // Dieselbe Regel wie in js/match.js und im X01-Spiel. Mit Sätzen sind am Spielende die Legs schon gelöscht, dann zählt die erste Aufnahme des letzten Legs
  start(g=G){const n=g.ps.length,o=g.o||{};if(g.mode!=='x01'||n<2)return 0;if(!o.sets)return(g.leg||0)%n;
    if(g.over!==null){const l=g.visits.at(-1)?.leg,v=g.visits.find(v=>v.leg===l);return v?v.p:0}
    return((g.set||0)+g.ps.reduce((s,p)=>s+(p.legs||0),0))%n},
  platz(i,g=G){const n=g.ps.length;return(i-Reihe.start(g)+n)%n},
  // Die Nummern der Spieler in der Reihenfolge der Anzeige
  liste(g=G){const n=g.ps.length,s=Reihe.start(g);return g.ps.map((_,k)=>(s+k)%n)}};
