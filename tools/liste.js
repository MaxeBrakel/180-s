// Alle Artikel und Kollektionen, wie die App sie kennt, ohne Browser gelesen aus index.html, js/look.js, js/cheer.js, js/stuecke.js und js/welle1.js.
// Weitere Wellen: js/welle2.js mit Stuecke.WELLE2=[…] und so fort, sie kommen von selbst dazu. In der App hängt jede Datei ihre Stücke selbst an ITEMS, wie am Ende der Liste in js/welle1.js.
// Quelle für tools/artikel-sql.js, test/packsim.js und test/preise.js
const fs=require('fs'),path=require('path');
module.exports=(W=path.join(__dirname,'..'))=>{const lies=f=>fs.readFileSync(path.join(W,f),'utf8');
  const nimm=(f,k,a='[',z=']',mit={})=>{const t=lies(f).replace(`Stuecke.${k}=${a}`,`const ${k}=${a}`),i=t.indexOf(`const ${k}=${a}`),e=t.indexOf('\n',t.indexOf(z+';',i));if(i<0||e<0)throw Error(`${k} in ${f} nicht gefunden`);return new Function(...Object.keys(mit),t.slice(i,t.lastIndexOf(z+';',e)+2)+`;return ${k}`)(...Object.values(mit))};
  const PROBEN=nimm('js/stuecke.js','PROBEN'),WELLE=[],Stuecke={PROBEN};
  for(let n=1;fs.existsSync(path.join(W,`js/welle${n}.js`));n++)WELLE.push(...(Stuecke['WELLE'+n]=nimm(`js/welle${n}.js`,'WELLE'+n,'[',']',{Stuecke})));
  const ALT=[...nimm('index.html','ITEMS'),...nimm('js/look.js','NEW'),...nimm('js/cheer.js','CELS').map(i=>({...i,t:'cel'}))];
  return{ALT,WELLE,VERDIENT:nimm('js/stuecke.js','VERDIENT'),COLLS:nimm('index.html','COLLS','{','}')}};
