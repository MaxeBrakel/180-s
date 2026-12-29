// Nur Messlauf: Erkennung mit und ohne Livebild auf einem ruhigen Rechner
import{spawn}from'node:child_process';import os from'node:os';
const teil=+(process.argv[2]||'1/18').split('/')[0];if(teil>8)process.exit(0);
const s=spawn('python3',['-m','http.server','8099'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
let o='';const k=spawn(process.execPath,['-r','./test/ohne-internet.js','test/mess.js','http://localhost:8099/'],{env:{...process.env,MESSEN:'1'}});k.stdout.on('data',d=>o+=d);k.stderr.on('data',d=>o+=d);
k.on('close',c=>{console.log(o);console.log(`::notice title=Messung ${teil} Code ${c} Last ${os.loadavg()[0].toFixed(1)} Kerne ${os.cpus().length}::${o.split('\n').filter(z=>/MESSUNG (live|Rechner)|Abbruch/.test(z)).map(z=>z.trim()).join(' | ')}`);s.kill();process.exit(0)});
