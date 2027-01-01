-- RÜCKWEG für migrations/20270101095000_artikel.sql. Mehrfaches Ausführen schadet nicht. Vor packs_zurueck.sql ausführen, die App vorher zurückstellen.
-- Alte Preise und alle alten Artikel wie vorher. Von den neuen verschwinden die, die niemand hat. Gekauftes und Gezogenes bleibt im Schrank, ist aber nicht mehr zu bekommen.
begin;
lock table public.items, public.inventory in share row exclusive mode;
update public.items i set price = z.preis, quelle = 'shop' from (values
('ac_medal',12000),
('bd_karneval',5500),
('bd_mono',1900),
('bd_xmas',5500),
('cel_crown',16000),
('cel_funken',4000),
('cel_konfetti',3500),
('cel_puff',11000),
('fr_gala',2000),
('fr_gold',20000),
('fr_lime',1500),
('fr_premier',5000),
('fr_steel',400),
('hd_crown',25000),
('pa_gold',9000),
('sh_aurora',16000),
('sh_camo',2200),
('sh_carbon',5800),
('sh_champ',5200),
('sh_gala_gold',18000),
('sh_garde',9000),
('sh_u_baer',4500),
('sh_u_eule',4500),
('sh_u_fuchs',4500),
('sh_u_hirsch',4500),
('sx_gold',8000),
('ti_coach',6000),
('ti_dd',5500),
('ti_gala',2500),
('ti_hammer',1800),
('ti_jeck',2500)) z(id,preis) where i.id = z.id;
do $$ declare neu text[] := '{hd_leucht,sx_plusch,ac_koecher,fl_rochen,bd_vinyl,bd_bullauge,bd_kompass,ac_anker,ac_fernrohr,sx_gummi,hd_suedwester,fl_graete,sh_seemann,sh_anker,cel_leinen,bd_baum,bd_bauplan,ac_werkzeug,ac_kreide,sx_arbeit,hd_helm,hd_papier,fl_saege,sh_holz,sh_latz,pa_arbeit,bd_flicken,bd_deckel,bd_retro,ac_decke,ac_tee,sx_karo,hd_wickler,hd_schlaf,sh_schlaf,pa_schlaf,cel_kissen,ac_rekorder,ac_nieten,sx_roll,sx_plateau,hd_platte,fl_gabel,sh_noten,pa_schlag,cel_platten,cel_hammer,cel_kufen,cel_bienen,cel_limbo,bd_eisblume,bd_lebkuchen,ac_kugel,ac_faust,sx_fell,sx_schlitt,hd_geweih,hd_schnee,fl_zucker,fl_kristall,sh_rentier,bd_regen,sx_clown,hd_spitz,fl_herz,sh_frack}'; begin
  delete from public.items i where i.id = any(neu) and not exists(select 1 from public.inventory v where v.item = i.id);
  update public.items i set price = null, quelle = 'ruht' where i.id = any(neu);
end $$;
commit;
