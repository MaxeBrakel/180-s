/* 180's – Katalog: Shop-Artikel, Kollektionen, Erfolge, Aufgaben.
   Diese Datei ist die einzige Quelle. Die Datenbank wird mit tools/seed.js daraus befüllt. */
const SKIN=['#f6d5bc','#ebb994','#d39a70','#b07a50','#7c5035','#4e3222'];
const HAIRC=['#1d1a17','#4a2f1d','#8a5a2b','#c99a4b','#e8d6a0','#b33a2a','#9aa0a6','#ececec','#3b6cff','#c6ff2e'];
const AVOPT={
  face:[['oval','Oval'],['rund','Rund'],['eckig','Eckig'],['schmal','Schmal']],
  hair:[['kurz','Kurz'],['seite','Scheitel'],['buzz','Buzz'],['locken','Locken'],['iro','Iro'],['lang','Lang'],['dutt','Dutt'],['zopf','Zopf'],['cap','Kappe'],['glatze','Glatze']],
  brows:[['normal','Normal'],['dick','Dick'],['duenn','Dünn'],['boese','Grimmig']],
  eyes:[['normal','Normal'],['gross','Groß'],['schmal','Schmal'],['muede','Müde']],
  nose:[['normal','Normal'],['klein','Klein'],['breit','Breit'],['spitz','Spitz']],
  mouth:[['laecheln','Lächeln'],['grinsen','Grinsen'],['neutral','Neutral'],['cool','Cool'],['offen','Jubel']],
  beard:[['ohne','Ohne'],['stoppel','Stoppeln'],['voll','Vollbart'],['schnauz','Schnauzer'],['kinn','Kinnbart'],['hufeisen','Hufeisen']],
  glasses:[['ohne','Ohne'],['brille','Brille'],['eckig','Eckige Brille'],['sonne','Sonnenbrille']],
  extra:[['ohne','Ohne'],['sommersprossen','Sommersprossen'],['narbe','Narbe'],['ohrring','Ohrring'],['stirnband','Stirnband'],['tattoo','Hals-Tattoo']]};
const AVDEF={face:'oval',skin:SKIN[1],hair:'kurz',hc:HAIRC[0],brows:'normal',eyes:'normal',ec:'#2b1a10',nose:'normal',mouth:'laecheln',beard:'ohne',glasses:'ohne',extra:'ohne',w:1,jaw:1,eye:1};

const COLLS={
  gala:{n:'Winter-Gala',d:'Zur WM-Zeit: festliche Hemden mit Schnee und Lametta. Nur vom 1. Dezember bis 10. Januar.',c1:'#8c0f24',c2:'#0b4a2b',win:['12-01','01-10']},
  // Aschermittwoch wandert (2027 am 10.02.): Ende jedes Jahr hier, in index.html und in supabase/karneval.sql anpassen
  karneval:{n:'Kneipen-Karneval',d:'Konfetti, Kamelle und Kostüme für die fünfte Jahreszeit. Nur vom 11. Januar bis 10. Februar.',c1:'#b3122e',c2:'#1b3f9c',win:['01-11','02-10']},
  zauber:{n:'Zauberschule',d:'Umhänge, Hut, Stab und ein Käuzchen, dazu drei Jubel mit Funken. Das ganze Jahr zu haben.',c1:'#4b2f86',c2:'#c98a3c',immer:1},
  masters:{n:'Masters',d:'Schwarz und Gold für die ganz großen Bühnen.',c1:'#151209',c2:'#6b5212'},
  premier:{n:'Premier-Nacht',d:'Neon und Blitze für die langen Donnerstagabende.',c1:'#2a0f55',c2:'#0b5d73'},
  matchplay:{n:'Sommer-Matchplay',d:'Seeluft, Pier und Sonnenuntergang.',c1:'#c2541a',c2:'#087d79'},
  euro:{n:'Euro-Tour',d:'Sterne und Blau für die Wochenenden auf Tour.',c1:'#122a6b',c2:'#2a4fb8'},
  gp:{n:'Grand Prix',d:'Wer mit dem Double startet, braucht Stil.',c1:'#0b5e30',c2:'#118a47'},
  nordic:{n:'Nordlicht',d:'Polarlichter für kühle Köpfe am Oche.',c1:'#06182e',c2:'#0d6b5a'},
  hafen:{n:'Hafen',d:'Anker, Leuchtturm und Gummistiefel für stürmische Runden.',c1:'#14507a',c2:'#d8392f'},
  werk:{n:'Werkstatt',d:'Holz, Leder und Werkzeug für alle, die selbst Hand anlegen.',c1:'#6b421f',c2:'#d98a1c'},
  sofa:{n:'Sofaabend',d:'Hausschuhe, Kuscheldecke und Tee für den Dartabend daheim.',c1:'#43346b',c2:'#c2604c'},
  musik:{n:'Plattenladen',d:'Vinyl, Rollschuhe und Schlaghosen mit ordentlich Rhythmus.',c1:'#26262c',c2:'#c9481f'},
  // Soll später nur von März bis Mai laufen. Der Zeitraum (win) kommt erst mit mehr Stücken, sonst ist die Kollektion drei Monate lang vorn und fast leer
  frueh:{n:'Frühlingsgarten',d:'Bienen, Blüten und Gießkanne für milde Abende.',c1:'#3f7d3a',c2:'#d9a21c'},
  basis:{n:'Basis',d:'Klassiker für jeden Tag.',c1:'#1b222d',c2:'#2a3342'},
  ach:{n:'Prestige',d:'Nicht kaufbar. Nur durch Leistung.',c1:'#3d2f08',c2:'#6b5212'}};
// Gilt nur, wenn gerade keine Kollektion mit festem Zeitraum läuft
const FEATURED=['masters','werk','premier','musik','premier','euro','matchplay','hafen','nordic','gp','sofa','gala'];
const RAR=['Standard','Selten','Episch','Legendär'];
const ITEMS=[
  // Outfits
  {id:'sh_black',t:'shirt',n:'Schwarz Classic',c:'basis',p:0,r:0,c1:'#15181e',c2:'#2a2f38',c3:'#c6ff2e',pat:'side'},
  {id:'sh_white',t:'shirt',n:'Weiß Classic',c:'basis',p:0,r:0,c1:'#eef1f4',c2:'#cfd5dc',c3:'#22262d',pat:'side'},
  {id:'sh_red',t:'shirt',n:'Rot Classic',c:'basis',p:0,r:0,c1:'#c8202f',c2:'#8f1520',c3:'#ffffff',pat:'side'},
  {id:'sh_blue',t:'shirt',n:'Royal',c:'basis',p:350,r:0,c1:'#1f4fd1',c2:'#14338a',c3:'#ffd23c',pat:'side'},
  {id:'sh_lime',t:'shirt',n:'Neon-Limette',c:'basis',p:500,r:0,c1:'#1a1f12',c2:'#c6ff2e',c3:'#c6ff2e',pat:'stripes'},
  {id:'sh_dots',t:'shirt',n:'Tupfen-Retro',c:'basis',p:650,r:0,c1:'#ffd23c',c2:'#1d1d1d',c3:'#1d1d1d',pat:'dots'},
  {id:'sh_check',t:'shirt',n:'Karo-Kneipe',c:'basis',p:1600,r:1,c1:'#2b2f36',c2:'#4a515c',c3:'#ff3d5e',pat:'check'},
  {id:'sh_camo',t:'shirt',n:'Tarnfleck',c:'basis',p:null,r:1,c1:'#3c4a2e',c2:'#59673f',c3:'#1f2716',pat:'camo'},
  {id:'sh_flame',t:'shirt',n:'Inferno',c:'basis',p:7500,r:2,lv:10,c1:'#121212',c2:'#ff5a1f',c3:'#ffd23c',pat:'flames'},
  {id:'sh_gala_red',t:'shirt',n:'Gala-Weihnachtshemd',c:'gala',p:1800,r:1,c1:'#b3122e',c2:'#ffffff',c3:'#0f6b3a',pat:'snow'},
  {id:'sh_gala_green',t:'shirt',n:'Tannengrün',c:'gala',p:1500,r:1,c1:'#0f5132',c2:'#ffd56b',c3:'#b3122e',pat:'stars'},
  {id:'sh_gala_gold',t:'shirt',n:'Lametta-Gold',c:'gala',p:17000,r:3,lv:8,c1:'#141414',c2:'#e7b83c',c3:'#fff3c4',pat:'sash'},
  {id:'sh_ringel',t:'shirt',n:'Ringelhemd',c:'karneval',p:700,r:0,c1:'#f7f3ea',c2:'#d3262f',c3:'#d3262f',pat:'ringel'},
  {id:'sh_clown',t:'shirt',n:'Clownspunkte',c:'karneval',p:1000,r:0,c1:'#ffd23c',c2:'#d3262f',c3:'#1f7fe0',pat:'punkte'},
  {id:'sh_konfetti',t:'shirt',n:'Konfetti-Hemd',c:'karneval',p:1700,r:1,c1:'#fbf7ee',c2:'#d3262f',c3:'#1f7fe0',pat:'konfetti'},
  {id:'sh_garde',t:'shirt',n:'Gardejacke',c:'karneval',p:8000,r:2,c1:'#c41a2e',c2:'#a01225',c3:'#f2b632',pat:'garde'},
  {id:'sh_u_fuchs',t:'shirt',n:'Umhang Haus Fuchs',c:'zauber',p:4000,r:1,c1:'#17223f',c2:'#1d2a52',c3:'#d9813f',c4:'#c96a2c',pat:'umhang',w:'fuchs'},
  {id:'sh_u_eule',t:'shirt',n:'Umhang Haus Eule',c:'zauber',p:4000,r:1,c1:'#efe4cc',c2:'#5b3a94',c3:'#f1e3c2',c4:'#e9dab4',c5:'#dba545',pat:'umhang',w:'eule'},
  {id:'sh_u_hirsch',t:'shirt',n:'Umhang Haus Hirsch',c:'zauber',p:4000,r:1,c1:'#3b2c20',c2:'#17503a',c3:'#c08a45',c4:'#9a6a32',pat:'umhang',w:'hirsch'},
  {id:'sh_u_baer',t:'shirt',n:'Umhang Haus Bär',c:'zauber',p:4000,r:1,c1:'#1fa39c',c2:'#343a42',c3:'#35c4bb',c4:'#1f8f89',pat:'umhang',w:'baer'},
  {id:'sh_masters',t:'shirt',n:'Schwarzgold',c:'masters',p:6500,r:2,c1:'#0d0d0f',c2:'#d4a72c',c3:'#f7e2a0',pat:'side'},
  {id:'sh_champ',t:'shirt',n:'Champions-Weiß',c:'masters',p:5500,r:2,c1:'#f4f1ea',c2:'#d4a72c',c3:'#111111',pat:'sash'},
  {id:'sh_premier',t:'shirt',n:'Donnerstag-Neon',c:'premier',p:6000,r:2,c1:'#1a0f2e',c2:'#a970ff',c3:'#22d8ff',pat:'bolt'},
  {id:'sh_arena',t:'shirt',n:'Arena-Lila',c:'premier',p:1700,r:1,c1:'#5d34a8',c2:'#24104d',c3:'#ffffff',pat:'grad'},
  {id:'sh_beach',t:'shirt',n:'Strandpromenade',c:'matchplay',p:2400,r:1,c1:'#ff8a2a',c2:'#0fb5b0',c3:'#ffffff',pat:'waves'},
  {id:'sh_pier',t:'shirt',n:'Pier-Streifen',c:'matchplay',p:700,r:0,c1:'#f5f1e6',c2:'#e8452c',c3:'#173a6b',pat:'stripes'},
  {id:'sh_euro',t:'shirt',n:'Europa-Sterne',c:'euro',p:2000,r:1,c1:'#14307a',c2:'#ffd23c',c3:'#ffffff',pat:'stars'},
  {id:'sh_gp',t:'shirt',n:'Doppel-Start',c:'gp',p:2600,r:1,c1:'#0e7a3e',c2:'#ffffff',c3:'#0b3d22',pat:'check'},
  {id:'sh_aurora',t:'shirt',n:'Polarlicht',c:'nordic',p:15000,r:3,lv:12,c1:'#071428',c2:'#2cffb0',c3:'#7a5cff',pat:'aurora'},
  {id:'sh_carbon',t:'shirt',n:'Carbon',c:'nordic',p:null,r:2,c1:'#1a1d22',c2:'#2b3038',c3:'#22d8ff',pat:'carbon'},
  {id:'sh_prestige',t:'shirt',n:'Weltmeister-Gold',c:'ach',p:null,r:3,c1:'#1a1405',c2:'#f2c94c',c3:'#fff6cf',pat:'sash'},
  // Flights
  {id:'fl_basic',t:'flight',n:'Standard',c:'basis',p:0,r:0,c1:'#c6ff2e',c2:'#0a0d04'},
  {id:'fl_red',t:'flight',n:'Feuerrot',c:'basis',p:300,r:0,c1:'#ff3d5e',c2:'#ffffff'},
  {id:'fl_snow',t:'flight',n:'Schneeflocke',c:'gala',p:800,r:0,c1:'#ffffff',c2:'#b3122e'},
  {id:'fl_konfetti',t:'flight',n:'Konfettiflug',c:'karneval',p:700,r:0,c1:'#ff3b4a',c2:'#ffd23c'},
  {id:'fl_zauber',t:'flight',n:'Sternenstaub',c:'zauber',p:900,r:0,c1:'#4b2f86',c2:'#ffc65a'},
  {id:'fl_gold',t:'flight',n:'Goldrand',c:'masters',p:2200,r:1,c1:'#111111',c2:'#e7b83c'},
  {id:'fl_neon',t:'flight',n:'Neonblitz',c:'premier',p:1800,r:1,c1:'#a970ff',c2:'#22d8ff'},
  {id:'fl_sun',t:'flight',n:'Sonnenuntergang',c:'matchplay',p:600,r:0,c1:'#ff8a2a',c2:'#ffd23c'},
  {id:'fl_euro',t:'flight',n:'Sternenkranz',c:'euro',p:550,r:0,c1:'#14307a',c2:'#ffd23c'},
  {id:'fl_aurora',t:'flight',n:'Nordschein',c:'nordic',p:2400,r:1,c1:'#2cffb0',c2:'#7a5cff'},
  // Boards
  {id:'bd_classic',t:'board',n:'Klassisch',c:'basis',p:0,r:0,th:null},
  {id:'bd_xmas',t:'board',n:'Gala-Board',c:'gala',p:6000,r:2,th:{dark:'#0f3d26',light:'#f4ecd8',red:'#c41a32',green:'#e7b83c',wire:'#e7b83c',rim:'#2a0a10',num:'#f4ecd8'}},
  {id:'bd_karneval',t:'board',n:'Bunte Kneipe',c:'karneval',p:6000,r:2,th:{dark:'#1b3f9c',light:'#ffd64a',red:'#d3262f',green:'#17914c',wire:'#fff3c4',rim:'#101c4f',num:'#ffffff'}},
  {id:'bd_zauber',t:'board',n:'Mitternachtsturm',c:'zauber',p:6000,r:2,th:{dark:'#1c1740',light:'#e6d9b8',red:'#7a3fb0',green:'#1d8a86',wire:'#c99a55',rim:'#0f0c26',num:'#ffd98a'}},
  {id:'bd_gold',t:'board',n:'Goldene Bühne',c:'masters',p:15000,r:3,th:{dark:'#141210',light:'#d9c08a',red:'#9c1c1c',green:'#1c5e3a',wire:'#e7c35a',rim:'#0a0908',num:'#e7c35a'}},
  {id:'bd_neon',t:'board',n:'Neon-Arena',c:'premier',p:7000,r:2,th:{dark:'#0c0c12',light:'#1d1f2a',red:'#ff2e88',green:'#22d8ff',wire:'#3a3f55',rim:'#05050a',num:'#c6ff2e'}},
  {id:'bd_ice',t:'board',n:'Eis-Board',c:'nordic',p:6000,r:2,th:{dark:'#0e1b2c',light:'#dfeaf5',red:'#2b78e4',green:'#7fd3ff',wire:'#9fb3c8',rim:'#08111c',num:'#dfeaf5'}},
  {id:'bd_mono',t:'board',n:'Monochrom',c:'basis',p:null,r:1,th:{dark:'#151515',light:'#e8e8e8',red:'#5a5a5a',green:'#9a9a9a',wire:'#bdbdbd',rim:'#0b0b0b',num:'#e8e8e8'}},
  // Rahmen um den Avatar
  {id:'fr_none',t:'frame',n:'Ohne Rahmen',c:'basis',p:0,r:0,col:null},
  {id:'fr_steel',t:'frame',n:'Stahl',c:'basis',p:null,r:0,col:['#8d98ab','#3a4558']},
  {id:'fr_lime',t:'frame',n:'Neon',c:'basis',p:null,r:1,col:['#c6ff2e','#4a6b00']},
  {id:'fr_gala',t:'frame',n:'Lametta',c:'gala',p:null,r:1,col:['#e7b83c','#b3122e']},
  {id:'fr_premier',t:'frame',n:'Blitz',c:'premier',p:null,r:2,col:['#a970ff','#22d8ff']},
  {id:'fr_gold',t:'frame',n:'Gold',c:'masters',p:null,r:3,col:['#ffd56b','#a8781c']},
  {id:'fr_v100',t:'frame',n:'Verifiziert 100',c:'ach',p:null,r:2,col:['#22d8ff','#0b5d73']},
  // Titel
  {id:'ti_pub',t:'title',n:'Kneipenkönig',c:'basis',p:500,r:0},
  {id:'ti_hammer',t:'title',n:'Der Hammer',c:'basis',p:1500,r:1},
  {id:'ti_coach',t:'title',n:'Checkout-Chef',c:'basis',p:5000,r:2},
  {id:'ti_gala',t:'title',n:'Gala-Held',c:'gala',p:2000,r:1},
  {id:'ti_jeck',t:'title',n:'Oberjeck',c:'karneval',p:2000,r:1},
  {id:'ti_dd',t:'title',n:'Doppel-Doktor',c:'gp',p:4500,r:2},
  {id:'ti_max',t:'title',n:'Maximum',c:'ach',p:null,r:2},
  {id:'ti_ton',t:'title',n:'Ton-Maschine',c:'ach',p:null,r:2},
  {id:'ti_fish',t:'title',n:'Big Fish',c:'ach',p:null,r:3},
  {id:'ti_nine',t:'title',n:'Perfekt',c:'ach',p:null,r:3},
  {id:'ti_legend',t:'title',n:'Legendenbezwinger',c:'ach',p:null,r:3},
  {id:'ti_cam',t:'title',n:'Kamera-Profi',c:'ach',p:null,r:2},
  {id:'ti_streak',t:'title',n:'Dauerbrenner',c:'ach',p:null,r:2},
  {id:'ti_vet',t:'title',n:'Veteran',c:'ach',p:null,r:3},
  {id:'cel_fist',t:'cel',n:'Siegerfaust',c:'basis',p:0,r:0},{id:'cel_nod',t:'cel',n:'Cooler Nicker',c:'basis',p:0,r:0},
  {id:'cel_jump',t:'cel',n:'Luftsprung',c:'basis',p:600,r:0},{id:'cel_spin',t:'cel',n:'Pirouette',c:'basis',p:1500,r:1},
  {id:'cel_flex',t:'cel',n:'Muskelprotz',c:'basis',p:2000,r:1},{id:'cel_crowd',t:'cel',n:'Publikum anheizen',c:'premier',p:2500,r:1},
  {id:'cel_slide',t:'cel',n:'Kniefall',c:'matchplay',p:5000,r:2},{id:'cel_fire',t:'cel',n:'Feuerwerk',c:'masters',p:7000,r:2},
  {id:'cel_ice',t:'cel',n:'Eiskalt',c:'nordic',p:5500,r:2},{id:'cel_snow',t:'cel',n:'Schneegestöber',c:'gala',p:1800,r:1},
  {id:'cel_crown',t:'cel',n:'Krönung',c:'masters',p:15000,r:3,lv:10},
  {id:'cel_tanz',t:'cel',n:'Siegertanz',c:'basis',p:0,r:0},{id:'cel_prost',t:'cel',n:'Prost',c:'basis',p:0,r:0},{id:'cel_trikot',t:'cel',n:'Rückennummer',c:'basis',p:0,r:1},
  {id:'cel_mikro',t:'cel',n:'Letzter Ton',c:'premier',p:0,r:1},{id:'cel_ritt',t:'cel',n:'Pfeilritt',c:'basis',p:0,r:2},{id:'cel_pokal',t:'cel',n:'Pokalkuss',c:'masters',p:0,r:2},
  {id:'cel_konfetti',t:'cel',n:'Konfettikanone',c:'karneval',p:4200,r:2},
  {id:'cel_funken',t:'cel',n:'Funkenwirbel',c:'zauber',p:3800,r:1},{id:'cel_besen',t:'cel',n:'Besenflug',c:'zauber',p:8000,r:2},{id:'cel_puff',t:'cel',n:'Verschwunden',c:'zauber',p:10000,r:2}];
const item=id=>ITEMS.find(i=>i.id===id);

/* Erfolge (metric = Feld aus player_stats, op = ge/le) */
const ACH=[
  ['m1','Erstes Match','Spiele dein erstes Match.','m',1,50],['m50','Stammgast','Spiele 50 Matches.','m',50,400],['m250','Inventar','Spiele 250 Matches.','m',250,1500],
  ['w1','Erster Sieg','Gewinne ein Match.','w',1,80],['w25','Siegertyp','Gewinne 25 Matches.','w',25,500],['w100','Seriensieger','Gewinne 100 Matches.','w',100,2000],
  ['t100','Ton!','Wirf 100 oder mehr.','v100',1,40],['t100b','Ton-Sammler','Wirf 100-mal 100+.','v100',100,600],['t100c','Ton-Maschine','Wirf 500-mal 100+.','v100',500,2500,'ti_ton'],
  ['t140','Ton-Forty','Wirf 140 oder mehr.','v140',1,80],['t140b','Schwere Hand','Wirf 50-mal 140+.','v140',50,1000],
  ['m180','Maximum','Wirf eine 180.','v180',1,250,'ti_max'],['m180b','Maximum-Sammler','Wirf zehn 180er.','v180',10,1000],['m180c','Hundertachtziger','Wirf 100 180er.','v180',100,5000],
  ['co100','Ton-Finish','Checke 100 oder mehr.','hiCo',100,200],['co121','Hoch hinaus','Checke 121 oder mehr.','hiCo',121,400],['co150','Monster-Finish','Checke 150 oder mehr.','hiCo',150,1000],
  ['co170','Big Fish','Checke die 170.','hiCo',170,2000,'ti_fish'],
  ['leg18','Sauberes Leg','501 in 18 Pfeilen oder weniger.','best',18,150,null,'le'],['leg15','Schnelles Leg','501 in 15 Pfeilen oder weniger.','best',15,400,null,'le'],
  ['leg12','Profi-Leg','501 in 12 Pfeilen oder weniger.','best',12,1500,null,'le'],['nine','Neun-Darter','501 in neun Pfeilen, per Kamera bestätigt.','bestV',9,10000,'ti_nine','le'],
  ['avg50','Auf Kurs','X01-Match mit Schnitt 50+.','match_avg',50,100],['avg60','Solide 60','X01-Match mit Schnitt 60+.','match_avg',60,200],
  ['avg80','Tour-Niveau','X01-Match mit Schnitt 80+.','match_avg',80,600],['avg100','Schnitt 100','X01-Match mit Schnitt 100+, per Kamera bestätigt.','match_verified_avg',100,3000],
  ['d1k','Tausend Pfeile','Wirf 1.000 Pfeile.','darts',1000,150],['d10k','Dauerwerfer','Wirf 10.000 Pfeile.','darts',10000,800],['d50k','Arm aus Stahl','Wirf 50.000 Pfeile.','darts',50000,3000],
  ['bot5','Kneipenschreck','Schlage einen Bot der Stufe 5.','botMax',5,200],['bot10','Ligaschreck','Schlage einen Bot der Stufe 10.','botMax',10,600],
  ['bot15','Tourschreck','Schlage einen Bot der Stufe 15.','botMax',15,1500],['bot20','Legendenbezwinger','Schlage die Stufe 20.','botMax',20,5000,'ti_legend'],
  ['st3','Drei am Stück','Drei Tage in Folge gespielt.','streak',3,100],['st7','Eine Woche dran','Sieben Tage in Folge gespielt.','streak',7,400],['st30','Dauerbrenner','30 Tage in Folge gespielt.','streak',30,3000,'ti_streak'],
  ['lv10','Aufsteiger','Erreiche Level 10.','level',10,300],['lv25','Etabliert','Erreiche Level 25.','level',25,1000],['lv50','Veteran','Erreiche Level 50.','level',50,3000,'ti_vet'],
  ['cam1','Kamera läuft','Spiele ein Match, das die Kamera zählt.','verifiedM',1,150],['cam25','Kamera-Profi','25 Spiele per Kamera.','verifiedM',25,800,'ti_cam'],['cam100','Verifiziert','100 Spiele per Kamera.','verifiedM',100,2500,'fr_v100'],
  ['pr10','Fleißig','Spiele 10 Trainings.','prN',10,150],['pr100','Trainingsweltmeister','Spiele 100 Trainings.','prN',100,1500],
  ['atc','Uhrwerk','Rund um die Uhr in 40 Pfeilen.','prac.atc_any',40,300,null,'le'],['bobs','Doppel-Doktor',"Bob's 27 mit 300 Punkten.",'prac.bobs',300,600],
  ['c121','Checkout-Leiter','121 Checkout bis 140.','prac.co121',140,600],['cot','Finish-Kanone','Finish-Training mit 7 von 10.','prac.cotrain',7,600],
  ['wm','Weltmeister','Gewinne die Karriere-Weltmeisterschaft.','career_wm',1,10000,'sh_prestige']
].map(([id,n,d,metric,th,c,ti,op],i)=>({id,n,d,metric,th,c,ti:ti||null,op:op||'ge',sort:i}));

const QUESTS=[
  ['ton','Wirf 3× 100 oder mehr','v100',3,60],['t140','Wirf eine 140+','v140',1,70],['co','Checke 2 Legs','co',2,60],['co60','Checke ein Finish über 60','co60',1,80],
  ['dbl','Triff 15 Doppel','dbl',15,60],['trip','Triff 20 Triples','trip',20,70],['darts','Wirf 150 Pfeile','darts',150,50],['prac','Spiele 2 Trainings','prac',2,60],
  ['win','Gewinne ein Match','win',1,70],['bull','Triff 5× das Bull','bull',5,60],['bot3','Schlage einen Bot ab Stufe 3','bot3',1,100],['t20','Triff 10× Triple 20','t20',10,80],
  ['cam','Spiele ein Match per Kamera','cam',1,80],['cricket','Spiele eine Runde Cricket','cricket',1,60]
].map(([id,t,k,g,c])=>({id,t,k,g,c,kind:'day'})).concat([
  ['w_darts','Wirf 1.000 Pfeile','darts',1000,250],['w_ton','Wirf 20× 100+','v100',20,250],['w_win','Gewinne 5 Matches','win',5,250],['w_co100','Checke ein Finish ab 100','co100',1,300],
  ['w_prac','Spiele 8 Trainings','prac',8,200],['w_180','Wirf eine 180','v180',1,300],['w_cam','Spiele 5 Matches per Kamera','cam',5,300],['w_match','Spiele 10 Matches','match',10,200]
].map(([id,t,k,g,c])=>({id,t,k,g,c,kind:'week'})));
