insert into public.items(id,type,name,coll,price,rarity,min_level,data,win_from,win_to) values
('cel_fist','cel','Siegerfaust','basis',0,0,0,'{}'::jsonb,null,null),
('cel_nod','cel','Cooler Nicker','basis',0,0,0,'{}'::jsonb,null,null),
('cel_jump','cel','Luftsprung','basis',600,0,0,'{}'::jsonb,null,null),
('cel_spin','cel','Pirouette','basis',1500,1,0,'{}'::jsonb,null,null),
('cel_flex','cel','Muskelprotz','basis',2000,1,0,'{}'::jsonb,null,null),
('cel_crowd','cel','Publikum anheizen','premier',2500,1,0,'{}'::jsonb,null,null),
('cel_slide','cel','Kniefall','matchplay',5000,2,0,'{}'::jsonb,null,null),
('cel_fire','cel','Feuerwerk','masters',7000,2,0,'{}'::jsonb,null,null),
('cel_ice','cel','Eiskalt','nordic',5500,2,0,'{}'::jsonb,null,null),
('cel_snow','cel','Schneegestöber','gala',1800,1,0,'{}'::jsonb,'12-01','01-10'),
('cel_crown','cel','Krönung','masters',16000,3,10,'{}'::jsonb,null,null)
on conflict (id) do update set type=excluded.type,name=excluded.name,coll=excluded.coll,price=excluded.price,rarity=excluded.rarity,min_level=excluded.min_level,win_from=excluded.win_from,win_to=excluded.win_to;

create or replace function public.set_loadout(p jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); k text; v text; lo jsonb;
begin
  select loadout into lo from public.profiles where id = uid;
  for k, v in select key, value #>> '{}' from jsonb_each(p) loop
    if k not in ('shirt','flight','board','title','frame','voice','cel') then continue; end if;
    if v is null then if k in ('title','frame','voice') then lo := lo || jsonb_build_object(k, null); end if; continue; end if;
    if not exists(select 1 from public.inventory i join public.items it on it.id = i.item where i.player = uid and i.item = v and it.type = k) then
      raise exception 'Gegenstand % nicht im Besitz', v; end if;
    lo := lo || jsonb_build_object(k, v);
  end loop;
  update public.profiles set loadout = lo where id = uid;
  return lo;
end $f$;
-- Gratis-Jubel auch für bestehende Profile
insert into public.inventory(player,item) select p.id, i.id from public.profiles p cross join public.items i where i.price = 0 and i.type='cel' on conflict do nothing;
