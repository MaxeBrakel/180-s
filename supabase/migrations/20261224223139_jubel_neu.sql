insert into public.items(id,type,name,coll,price,rarity,min_level,data,win_from,win_to) values
('cel_tanz','cel','Siegertanz','basis',0,0,0,'{}'::jsonb,null,null),
('cel_prost','cel','Prost','basis',0,0,0,'{}'::jsonb,null,null),
('cel_trikot','cel','Rückennummer','basis',0,1,0,'{}'::jsonb,null,null),
('cel_mikro','cel','Letzter Ton','premier',0,1,0,'{}'::jsonb,null,null),
('cel_ritt','cel','Pfeilritt','basis',0,2,0,'{}'::jsonb,null,null),
('cel_pokal','cel','Pokalkuss','masters',0,2,0,'{}'::jsonb,null,null)
on conflict (id) do nothing;
insert into public.inventory(player,item)
select p.id, i.id from public.profiles p cross join public.items i
where i.id in ('cel_tanz','cel_prost','cel_trikot','cel_mikro','cel_ritt','cel_pokal')
on conflict do nothing;
