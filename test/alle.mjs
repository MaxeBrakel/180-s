// Nur auf diesem Messzweig: statt der Tests misst jeder Teil den Coach neben der künstlichen Kamera. Ungerade Teile normal, gerade viermal gebremst
import{spawn}from'node:child_process';const t=+(process.argv[2]||'1/18').split('/')[0],s=spawn('python3',['-m','http.server','8104'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
const k=spawn(process.execPath,['tools/coach/takt.js','http://localhost:8104/','4',t%2?'1':'4'],{stdio:'inherit'});k.on('close',c=>{s.kill();process.exit(c)});
