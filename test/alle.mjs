// Messung: auf jedem Rechner derselbe Teil nacheinander mit beiden Ständen, Reihenfolge wechselt
import fs from'node:fs';import{spawnSync}from'node:child_process';
const platz=+(process.argv[2]||'1/1').split('/')[0];if(platz>12){console.log('Platz frei');process.exit(0)}
const st=['17ca494','efc4e30'];if(platz%2===0)st.reverse();
for(const s of st){fs.cpSync('mess/'+s,'.',{recursive:true});console.log(`STAND ${s} Rechner ${platz}`);const r=spawnSync(process.execPath,['test/alle-echt.mjs','11/18'],{stdio:'inherit'});console.log(`ENDE ${s} Code ${r.status}`)}
