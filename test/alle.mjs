// Nur Wiederholung: camshake zehnmal, jeder Teil einmal
import{spawnSync}from'node:child_process';const teil=+(process.argv[2]||'1/18').split('/')[0];if(teil>10)process.exit(0);
process.exit(spawnSync(process.execPath,['test/alle-echt.mjs','1/1','camshake'],{stdio:'inherit'}).status);
