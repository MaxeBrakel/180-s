-- Kollektion Kneipen-Karneval: 11. Januar bis Aschermittwoch (2027: 10. Februar). Mehrfaches Ausführen schadet nicht.
-- Aschermittwoch wandert: win_to jedes Jahr hier, in js/catalog.js und in index.html anpassen.
insert into public.items(id,type,name,coll,price,rarity,min_level,data,win_from,win_to) values
('sh_ringel','shirt','Ringelhemd','karneval',700,0,0,'{"c1":"#f7f3ea","c2":"#d3262f","c3":"#d3262f","pat":"ringel"}'::jsonb,'01-11','02-10'),
('sh_clown','shirt','Clownspunkte','karneval',1000,0,0,'{"c1":"#ffd23c","c2":"#d3262f","c3":"#1f7fe0","pat":"punkte"}'::jsonb,'01-11','02-10'),
('sh_konfetti','shirt','Konfetti-Hemd','karneval',1700,1,0,'{"c1":"#fbf7ee","c2":"#d3262f","c3":"#1f7fe0","pat":"konfetti"}'::jsonb,'01-11','02-10'),
('sh_garde','shirt','Gardejacke','karneval',9000,2,0,'{"c1":"#c41a2e","c2":"#a01225","c3":"#f2b632","pat":"garde"}'::jsonb,'01-11','02-10'),
('fl_konfetti','flight','Konfettiflug','karneval',700,0,0,'{"c1":"#ff3b4a","c2":"#ffd23c"}'::jsonb,'01-11','02-10'),
('bd_karneval','board','Bunte Kneipe','karneval',5500,2,0,'{"th":{"dark":"#1b3f9c","light":"#ffd64a","red":"#d3262f","green":"#17914c","wire":"#fff3c4","rim":"#101c4f","num":"#ffffff"}}'::jsonb,'01-11','02-10'),
('ti_jeck','title','Oberjeck','karneval',2500,1,0,'{}'::jsonb,'01-11','02-10'),
('sx_garde','shoes','Gardestiefel','karneval',1600,1,0,'{"c1":"#1b1b22","c2":"#f2b632"}'::jsonb,'01-11','02-10'),
('hd_narr','head','Narrenkappe','karneval',3500,1,0,'{"k":"narr","c1":"#d3262f","c2":"#6b35b8"}'::jsonb,'01-11','02-10'),
('hd_wig','head','Bunte Perücke','karneval',1800,1,0,'{"k":"wig","c1":"#ff4fa0"}'::jsonb,'01-11','02-10'),
('ac_nase','acc','Rote Nase','karneval',400,0,0,'{"k":"nase","c1":"#e01b2b"}'::jsonb,'01-11','02-10'),
('ac_slang','acc','Luftschlangen','karneval',1200,1,0,'{"k":"slang","c1":"#ffd23c"}'::jsonb,'01-11','02-10'),
('cel_konfetti','cel','Konfettikanone','karneval',3500,2,0,'{}'::jsonb,'01-11','02-10')
on conflict (id) do update set name=excluded.name,coll=excluded.coll,price=excluded.price,rarity=excluded.rarity,min_level=excluded.min_level,data=excluded.data,win_from=excluded.win_from,win_to=excluded.win_to;
