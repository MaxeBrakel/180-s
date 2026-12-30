// Nur auf diesem Prüfzweig: sechs Teile lassen test/lebt.js laufen, die übrigen nichts
import{spawn}from'node:child_process';const t=+(process.argv[2]||'1/18').split('/')[0];if(t>6)process.exit(0);const s=spawn('python3',['-m','http.server','8104'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
const k=spawn(process.execPath,['-r','./test/ohne-internet.js','test/lebt.js','http://localhost:8104/'],{stdio:'inherit',env:{...process.env,NACHBILDUNG:'1'}});k.on('close',c=>{s.kill();process.exit(c)});
