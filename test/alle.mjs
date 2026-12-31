// Lässt alle Tests laufen, die ohne echte Fotos und ohne den echten Server auskommen, oder nur einen Teil davon.
// Aufruf: node test/alle.mjs [Teil/Teile] [Name,Name]   z. B. node test/alle.mjs 1/18   oder   node test/alle.mjs 1/1 netz,sieg
// Dauer je Test in Sekunden steht in test/dauer.json, damit die Teile ungefähr gleich lange brauchen.
import{spawn}from'node:child_process';import fs from'node:fs';import http from'node:http';import path from'node:path';import os from'node:os';
const[teil,teile]=(process.argv[2]||'1/1').split('/').map(Number),nur=process.argv[3]?.split(',');
// Hilfsdateien, reine Rechnungen für die Doku und Tests, die echte Fotos brauchen (die liegen nur lokal)
const NICHT=new Set(['ohne-internet','kanal-nachbildung','online-nachbildung','coinsim','finishsim','achpay','gruppen','protokoll','folge','fotoabend','rand','pruefen','zweithandy','korrektur','versatz']);
const DATEI=new Set(['autocal','leer','netz','sim','soak','watcher','zudunkel','licht','kikern']);   // bekommen die Seite als Datei, keine Adresse
const ALLEIN=new Set(['abend','ausdauer','springen','tempo','camtakt','schnell','nah-summe','level-warten','gegner','gegner-abend','gegner-ohne','livebild-schild']);        // messen Zeit: nichts anderes nebenher
const EIGEN=new Set(['neuling']);   // bringt seinen eigenen Server-Nachbau mit, ohne-internet.js käme ihm in die Quere
const dauer=fs.existsSync('test/dauer.json')?JSON.parse(fs.readFileSync('test/dauer.json')):{};
const alle=[];for(const f of fs.readdirSync('test').filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort())if(!NICHT.has(f)){if(f==='tafel'||f==='ton-zurueck')alle.push([f,'0'],[f,'1']);else alle.push([f])}
const nm=t=>t.join(' '),s=t=>dauer[nm(t)]??60;
const last=Array(teile).fill(0),korb=last.map(()=>[]);for(const t of alle.sort((a,b)=>s(b)-s(a))){const i=last.indexOf(Math.min(...last));last[i]+=s(t);korb[i].push(t)}
const plan=nur?alle.filter(t=>nur.includes(t[0])):korb[teil-1];
const ART={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const wurzel=process.cwd(),srv=http.createServer((q,r)=>{let p=path.normalize(decodeURIComponent(new URL(q.url,'http://x').pathname));if(p.endsWith('/'))p+='index.html';const f=path.join(wurzel,p);
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}const art=ART[path.extname(f)]||'application/octet-stream',g=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');
    if(g){const a=+g[1],z=g[2]?Math.min(+g[2],b.length-1):b.length-1;r.writeHead(206,{'content-type':art,'accept-ranges':'bytes','content-range':`bytes ${a}-${z}/${b.length}`,'content-length':z-a+1});return r.end(b.subarray(a,z+1))}
    r.writeHead(200,{'content-type':art,'accept-ranges':'bytes','content-length':b.length});r.end(b)})});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U=`http://localhost:${srv.address().port}/`;
const erg=[],bilder=fs.mkdtempSync(path.join(os.tmpdir(),'bilder-'));
const lauf=t=>new Promise(fertig=>{const[n,x]=t,a=[...(EIGEN.has(n)?[]:['-r','./test/ohne-internet.js']),`test/${n}.js`];
  if(n==='tafel')a.push(bilder,x);else if(!DATEI.has(n)&&n!=='stats'){a.push(U);if(x)a.push(x)}
  const t0=Date.now(),k=spawn(process.execPath,a,{env:{...process.env,U,NACHBILDUNG:'1'}});let o='';const mehr=d=>o+=d;k.stdout.on('data',mehr);k.stderr.on('data',mehr);
  const uhr=setTimeout(()=>{o+='\nABBRUCH nach 15 Minuten';k.kill('SIGKILL')},9e5);
  k.on('close',c=>{clearTimeout(uhr);const sek=Math.round((Date.now()-t0)/1e3),gut=c===0||c===77;erg.push({t:nm(t),c,sek,gut});
    console.log(`::group::${gut?c===77?'ausgelassen':'grün':'ROT'}  ${nm(t)}  ${sek} s  (Code ${c})`);console.log(o.slice(-15000));console.log('::endgroup::');if(!gut)console.log(`::error title=${nm(t)}::${o.trim().split('\n').filter(z=>/^\s*(-- )?(FAIL|FEHL)|error|✗/i.test(z)).slice(0,6).join(' | ').slice(0,900)||o.trim().slice(-400).replace(/\n/g,' | ')}`);fertig()})});
const neben=plan.filter(t=>!ALLEIN.has(t[0])),allein=plan.filter(t=>ALLEIN.has(t[0]));
await Promise.all([0,1].map(async()=>{while(neben.length)await lauf(neben.shift())}));for(const t of allein)await lauf(t);
srv.close();const rot=erg.filter(e=>!e.gut);
console.log(`\nZEITEN ${JSON.stringify(Object.fromEntries(erg.map(e=>[e.t,e.sek])))}`);console.log(`::notice title=Teil ${teil}::${erg.map(e=>`${e.t} ${e.gut?e.c===77?'ausgelassen':'ok':'ROT'} ${e.sek}s`).join(', ')}`);
console.log(`${erg.length-rot.length} von ${erg.length} Tests in Ordnung`);process.exit(rot.length?1:0);
