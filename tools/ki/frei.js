// Welche Aufnahmen eines Ordners sind fürs Training gesperrt? Bricht ab, wenn die Prüfung (tools/ki/widerspruch.py) fehlt oder nicht zu den Aufnahmen passt:
// Aufnahme neu dazu, Markierung oder Bild seitdem geändert, oder von Hand etwas gesperrt, das die Liste noch nicht kennt
const fs=require('fs'),crypto=require('crypto');
const abdruck=a=>crypto.createHash('sha1').update([a.leer,...a.d.flatMap(q=>[q.k,q.read,q.true,q.art,q.dop,q.b])].map(v=>v==null?'':String(v)).join('|')).digest('hex');
module.exports=function(ordner,aufnahmen){const lies=n=>fs.existsSync(ordner+n)?JSON.parse(fs.readFileSync(ordner+n)):null,halt=t=>{throw new Error(t+' Erst prüfen: python3 -I tools/ki/widerspruch.py '+ordner)};
  const S=lies('sperre.json'),G=lies('geprueft.json');if(!S||!G)halt('Die Aufnahmen sind nicht geprüft.');
  const zu=new Set(S.map(e=>e.id)),alt=aufnahmen.filter(a=>!(G[a.id]||[]).includes(abdruck(a))),hand=(lies('nicht-verwenden.json')||[]).filter(e=>!zu.has(e.id));
  if(alt.length)halt(`Die Prüfung ist älter als die Aufnahmen: ${alt.length} neu oder geändert.`);
  if(hand.length)halt(`Die Prüfung ist älter als die Sperren von Hand: ${hand.length} fehlen.`);
  return zu};
if(require.main===module)try{const D=process.argv[2].replace(/\/*$/,'/'),n=JSON.parse(fs.readFileSync(D+'alle.json')).aufnahmen;console.log(n.length,'Aufnahmen,',module.exports(D,n).size,'gesperrt')}catch(e){console.error(e.message);process.exit(1)}
