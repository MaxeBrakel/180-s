-- Automatisch erzeugt aus js/stuecke.js mit tools/stuecke-sql.js, nicht von Hand ändern. Mehrfaches Ausführen schadet nicht. Braucht 20270101090000_packs.sql.
-- Wer eine Stufe schon erreicht hat, bekommt das Stück beim Einspielen. RÜCKWEG  update public.leistungs_stufen set item = null; Verteiltes bleibt im Schrank
insert into public.items(id,type,name,coll,price,rarity,min_level,data,quelle) values
('hd_v_bronze','head','Bronzekrone','ach',null,1,0,'{"k":"v_bronze","c1":"#e8a468"}'::jsonb,'verdient'),
('hd_v_silber','head','Silberkrone','ach',null,2,0,'{"k":"v_silber","c1":"#f1f5fa"}'::jsonb,'verdient'),
('cel_drei','cel','Dreierregen','ach',null,2,0,'{"d":"Drei Riesenpfeile schlagen ein: links, rechts, hinten. Der letzte hebt die Figur in die Luft."}'::jsonb,'verdient'),
('hd_v_gold','head','Goldkrone mit Steinen','ach',null,3,0,'{"k":"v_gold","c1":"#ffcb45"}'::jsonb,'verdient'),
('sh_v_koenig','shirt','Königsumhang','ach',null,3,0,'{"c1":"#f4ead2","c2":"#a3122a","c3":"#f0b52f","c4":"#7d0c20","c5":"#f0b52f","pat":"umhang","w":"krone","saum":"pelz"}'::jsonb,'verdient'),
('hd_v_lorbeer','head','Lorbeerkranz','ach',null,1,0,'{"k":"kranz","st":1,"c1":"#3f9a4a"}'::jsonb,'verdient'),
('hd_v_silberkranz','head','Silberkranz','ach',null,2,0,'{"k":"kranz","st":2,"c1":"#d3dce6"}'::jsonb,'verdient'),
('hd_v_goldkranz','head','Goldkranz','ach',null,3,0,'{"k":"kranz","st":3,"c1":"#ffcb45"}'::jsonb,'verdient'),
('bd_v_finish','board','Finish-Board','ach',null,3,0,'{"th":{"dark":"#10291f","light":"#f0e4c0","red":"#c79a2e","green":"#1c7a4c","wire":"#e9c869","rim":"#0a1a13","num":"#fff6da","deko":"lorbeer"}}'::jsonb,'verdient'),
('sh_v_finish','shirt','Umhang Hohes Finish','ach',null,3,0,'{"c1":"#12302a","c2":"#0f6b58","c3":"#ffd35a","c4":"#d8432f","c5":"#ffd35a","pat":"umhang","w":"doppel","saum":"zacken"}'::jsonb,'verdient'),
('hd_v_fisch','head','Fischfang 170','ach',null,3,0,'{"k":"v_fisch","c1":"#2f9fd6"}'::jsonb,'verdient'),
('hd_v_strahlen','head','Strahlenkrone','ach',null,3,0,'{"k":"v_strahlen","c1":"#ffdf7a"}'::jsonb,'verdient')
on conflict (id) do update set type=excluded.type,name=excluded.name,coll=excluded.coll,price=null,rarity=excluded.rarity,data=excluded.data,quelle=excluded.quelle;
do $$ declare n int; begin
  update public.leistungs_stufen s set item = z.item, stueck = i.name from (values
    ('v180',1,'hd_v_bronze'),
    ('v180',2,'hd_v_silber'),
    ('v180',3,'cel_drei'),
    ('v180',4,'hd_v_gold'),
    ('v180',5,'sh_v_koenig'),
    ('fin100',1,'hd_v_lorbeer'),
    ('fin100',2,'hd_v_silberkranz'),
    ('fin100',3,'hd_v_goldkranz'),
    ('fin100',4,'bd_v_finish'),
    ('fin150',1,'sh_v_finish'),
    ('fin170',1,'hd_v_fisch'),
    ('neun',1,'hd_v_strahlen')) z(reihe,stufe,item) join public.items i on i.id = z.item where s.reihe = z.reihe and s.stufe = z.stufe;
  get diagnostics n = row_count; if n <> 12 then raise exception 'Nur % von 12 Stufen gefunden, nichts geändert', n; end if;
end $$;
