-- Prüft im Nachbau das Trikot neuer Konten: supabase/nachbau.sh start_trikot_test.sql
insert into auth.users(id,aud,role,email) select ('00000000-0000-4000-8000-0000000000d'||g)::uuid,'authenticated','authenticated','d'||g||'@spieler.invalid' from generate_series(1,5) g;
do $$ declare s text; i int := 0; soll text; ist text; u uuid; teuer text := (select id from public.items where type = 'shirt' and price > 0 order by price desc limit 1); begin
  foreach s in array array['sh_red','sh_white',teuer,'fl_basic','gibtsnicht'] loop
    i := i + 1; u := set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000d'||i,false)::uuid; soll := case when i < 3 then s else 'sh_black' end;
    ist := public.create_profile('Probe d'||i,'{}'::jsonb,'4711',s)->'loadout'->>'shirt';
    if ist is distinct from soll or not exists(select 1 from public.inventory where player = u and item = ist) then raise exception 'FEHLER % gab %', s, ist; end if; raise notice 'ok % gibt %', s, ist;
  end loop;
  -- Vorhandenes Konto mit gekauftem Trikot speichert seine Figur
  insert into public.ledger(player,amount,reason) values (u,100000,'Probe'); update public.profiles set xp = 100000 where id = u; insert into public.inventory values (u,teuer); perform public.set_loadout(jsonb_build_object('shirt',teuer));
  if public.create_profile('Probe d5','{"hair":"iro"}'::jsonb,null,teuer)->'loadout'->>'shirt' <> teuer then raise exception 'FEHLER gekauftes Trikot verloren'; end if; raise notice 'ok gekauftes Trikot bleibt beim Speichern der Figur an';
end $$;
select 'ALLES OK' as start_trikot;
