-- Kollektion Zauberschule: 12 Artikel, das ganze Jahr zu haben, darum ohne Zeitraum. Mehrfaches Ausführen schadet nicht.
-- Preise stehen auch in js/catalog.js, js/look.js, js/cheer.js und index.html. test/zauberschule.js vergleicht sie mit dieser Datei.
-- Vor der App einspielen: Ohne diese Zeilen lehnt der Server den Kauf ab ("Nicht kaufbar"), Münzen gehen dabei keine weg. Ältere Fassungen der App übergehen, was sie nicht kennen.
-- Rückweg: zauberschule_zurueck.sql
insert into public.items(id,type,name,coll,price,rarity,min_level,data,win_from,win_to) values
('sh_u_fuchs','shirt','Umhang Haus Fuchs','zauber',4500,1,0,'{"c1":"#17223f","c2":"#1d2a52","c3":"#d9813f","c4":"#c96a2c","pat":"umhang","w":"fuchs"}'::jsonb,null,null),
('sh_u_eule','shirt','Umhang Haus Eule','zauber',4500,1,0,'{"c1":"#efe4cc","c2":"#5b3a94","c3":"#f1e3c2","c4":"#e9dab4","c5":"#dba545","pat":"umhang","w":"eule"}'::jsonb,null,null),
('sh_u_hirsch','shirt','Umhang Haus Hirsch','zauber',4500,1,0,'{"c1":"#3b2c20","c2":"#17503a","c3":"#c08a45","c4":"#9a6a32","pat":"umhang","w":"hirsch"}'::jsonb,null,null),
('sh_u_baer','shirt','Umhang Haus Bär','zauber',4500,1,0,'{"c1":"#1fa39c","c2":"#343a42","c3":"#35c4bb","c4":"#1f8f89","pat":"umhang","w":"baer"}'::jsonb,null,null),
('fl_zauber','flight','Sternenstaub','zauber',900,0,0,'{"c1":"#4b2f86","c2":"#ffc65a"}'::jsonb,null,null),
('bd_zauber','board','Mitternachtsturm','zauber',6000,2,0,'{"th":{"dark":"#1c1740","light":"#e6d9b8","red":"#7a3fb0","green":"#1d8a86","wire":"#c99a55","rim":"#0f0c26","num":"#ffd98a"}}'::jsonb,null,null),
('cel_funken','cel','Funkenwirbel','zauber',4000,1,0,'{}'::jsonb,null,null),
('cel_besen','cel','Besenflug','zauber',8000,2,0,'{}'::jsonb,null,null),
('cel_puff','cel','Verschwunden','zauber',11000,2,0,'{}'::jsonb,null,null),
('hd_zauber','head','Zauberhut','zauber',3500,1,0,'{"k":"zauber","c1":"#2b2350","c2":"#c8743a"}'::jsonb,null,null),
('hd_kauz','head','Käuzchen','zauber',5500,2,0,'{"k":"kauz","c1":"#8a5f3c","c2":"#f0dfbd"}'::jsonb,null,null),
('ac_stab','acc','Zauberstab','zauber',2800,1,0,'{"k":"stab","c1":"#6b3f22","c2":"#ffc65a"}'::jsonb,null,null)
on conflict (id) do update set type=excluded.type,name=excluded.name,coll=excluded.coll,price=excluded.price,rarity=excluded.rarity,min_level=excluded.min_level,data=excluded.data,win_from=excluded.win_from,win_to=excluded.win_to;
