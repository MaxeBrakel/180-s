-- Prüft im Nachbau Kauf, Anlegen und Rückweg der Zauberschule: supabase/nachbau.sh zauberschule_test.sql
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-0000000000a1','authenticated','authenticated','a1@spieler.invalid'),('00000000-0000-4000-8000-0000000000a2','authenticated','authenticated','a2@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a2',false);
select public.create_profile('Zuschauer','{}'::jsonb,'4711','sh_red') is not null;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',false);
select public.create_profile('Zauberprobe','{}'::jsonb,'4711','sh_black') is not null;
do $$
declare u uuid := '00000000-0000-4000-8000-0000000000a1'; n int; b0 int; soll int; r record; lo jsonb; z jsonb;
begin
  select loadout into z from public.profiles where id = '00000000-0000-4000-8000-0000000000a2';
  select count(*), sum(price) into n, soll from public.items where coll = 'zauber';
  assert n = 12, 'zwölf Artikel, nicht ' || n;
  assert not exists(select 1 from public.items where coll = 'zauber' and (win_from is not null or win_to is not null or price <= 0)), 'dauerhaft und nie gratis';
  assert not exists(select 1 from public.inventory v join public.items i on i.id = v.item where i.coll = 'zauber'), 'niemand bekommt etwas geschenkt';
  begin perform public.buy_item('cel_puff'); assert false, 'ohne Münzen gekauft'; exception when others then assert sqlerrm = 'Zu wenig Münzen', sqlerrm; end;
  insert into public.ledger(player, amount, reason) values (u, soll + 700, 'Probe'); b0 := public.balance(u);
  for r in select * from public.items where coll = 'zauber' order by id loop
    perform public.buy_item(r.id); perform public.set_loadout(jsonb_build_object(r.type, r.id));
  end loop;
  assert public.balance(u) = b0 - soll, 'bezahlt wurde die Summe der Preise';
  select loadout into lo from public.profiles where id = u;
  assert lo->>'cel' like 'cel\_%' and lo->>'head' in ('hd_zauber','hd_kauz') and lo->>'acc' = 'ac_stab' and lo->>'shirt' like 'sh\_u\_%', 'angelegt: ' || lo;
  perform set_config('probe.b0', b0::text, false); perform set_config('probe.z', z::text, false);
end $$;
\i zauberschule_zurueck.sql
\i zauberschule_zurueck.sql
do $$
declare u uuid := '00000000-0000-4000-8000-0000000000a1'; lo jsonb;
begin
  assert public.balance(u) = current_setting('probe.b0')::int, 'alles zurückgezahlt, auch beim zweiten Mal nur einmal: ' || public.balance(u);
  select loadout into lo from public.profiles where id = u;
  assert lo->>'shirt' = 'sh_black' and lo->>'flight' = 'fl_basic' and lo->>'board' = 'bd_classic' and lo->>'cel' = 'cel_fist' and lo->>'head' is null and lo->>'acc' is null, 'Grundteile: ' || lo;
  assert (select loadout from public.profiles where id = '00000000-0000-4000-8000-0000000000a2') = current_setting('probe.z')::jsonb, 'andere Konten bleiben gleich';
  assert not exists(select 1 from public.items where coll = 'zauber'), 'Artikel weg';
end $$;
\i migrations/20261231120000_zauberschule.sql
\i migrations/20261231120000_zauberschule.sql
select 'Zauberschule: Kauf, Anlegen und Rückweg stimmen, ' || count(*) || ' Artikel' from public.items where coll = 'zauber';
delete from auth.users where email in ('a1@spieler.invalid','a2@spieler.invalid');
