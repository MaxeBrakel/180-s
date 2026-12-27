
drop function if exists public.buy_item_for(uuid, uuid, text);

create or replace function public._co_coins(c int) returns int language sql immutable set search_path='' as $$
  select case when c <= 0 then 0 when c <= 40 then 5 when c <= 80 then 10 when c <= 100 then 20 when c <= 130 then 40 when c <= 160 then 80 when c < 170 then 150 else 300 end $$;

create or replace function public.submit_match(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid(); st uuid := nullif(p->>'station','')::uuid; mid uuid;
  mode text := p->>'mode'; x01 boolean := (p->>'mode') = 'x01'; multi boolean := coalesce((p->>'multi')::boolean,false);
  pl jsonb; pidx int; v jsonb; vidx int; d jsonb; didx int; pid uuid; su jsonb;
  tot int; cam int; ratio real; ver boolean;
  brk jsonb; base int; amt int; vsum int; co int; ndarts int; lastd jsonb; won boolean;
  xp int; lv0 int; lv1 int; mult numeric; streak int; earned int; total int; bonus int; reduce int;
  hist_avg numeric; hist_n int; prev numeric; botw int; res jsonb := '[]'::jsonb; qdone jsonb; adone jsonb;
  stats jsonb; a record; q record; val numeric; dper text; wper text; mvals jsonb; k text;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  select id into mid from public.matches where client_id = p->>'client_id';
  if mid is not null then return jsonb_build_object('match', mid, 'dup', true); end if;
  for pl in select value from jsonb_array_elements(p->'players') loop
    pid := nullif(pl->>'player','')::uuid;
    if pid is not null and not public._may_play(st, pid) then raise exception 'Spieler % ist nicht eingecheckt', pl->>'name'; end if;
  end loop;

  select count(*), count(*) filter (where dd->>'src' = 'cam') into tot, cam
    from jsonb_array_elements(p->'players') pl2, jsonb_array_elements(pl2->'visits') vv, jsonb_array_elements(vv->'darts') dd
    where pl2->>'kind' <> 'bot' and coalesce(dd->>'src','') <> 'auto';
  ratio := case when tot > 0 then cam::real / tot else 0 end;
  ver := tot >= 9 and ratio >= 0.9;

  insert into public.matches(client_id, station, created_by, mode, opts, verified, cam_ratio, started_at)
  values (p->>'client_id', st, uid, mode, coalesce(p->'opts','{}'::jsonb), ver, ratio, to_timestamp(coalesce((p->>'started')::bigint, (extract(epoch from now())*1000)::bigint)/1000.0))
  returning id into mid;

  for pl, pidx in select value, (ordinality-1)::int from jsonb_array_elements(p->'players') with ordinality loop
    pid := nullif(pl->>'player','')::uuid; su := coalesce(pl->'summary','{}'::jsonb); won := coalesce((pl->>'won')::boolean,false);
    insert into public.match_players(match, idx, player, name, kind, bot, won, summary)
    values (mid, pidx, pid, left(coalesce(pl->>'name','?'),24), coalesce(pl->>'kind','g'), nullif(pl->>'bot','')::int, won, su);
    insert into public.throws(match, idx, visit, n, m, x, y, src)
      select mid, pidx, (vv.ordinality-1)::int, least(25,greatest(0,(dd->>'n')::int)), least(3,greatest(0,(dd->>'m')::int)), (dd->>'x')::real, (dd->>'y')::real, left(dd->>'src',8)
      from jsonb_array_elements(pl->'visits') with ordinality vv(val, ordinality), jsonb_array_elements(vv.val->'darts') dd;
    if pid is null then continue; end if;

    brk := '{}'::jsonb; base := 0;
    -- Aufnahmen und Checkouts
    if x01 then
      for v in select value from jsonb_array_elements(pl->'visits') loop
        select coalesce(sum(case when (dd->>'n')::int between 0 and 20 or (dd->>'n')::int = 25 then (dd->>'n')::int * least(case when (dd->>'n')::int=25 then 2 else 3 end,greatest(0,(dd->>'m')::int)) else 0 end),0), count(*)
          into vsum, ndarts from jsonb_array_elements(v->'darts') dd;
        if coalesce((v->>'bust')::boolean,false) then continue; end if;
        if vsum = 180 then brk := brk || jsonb_build_object('180er', coalesce((brk->>'180er')::int,0) + 50);
        elsif vsum >= 140 then brk := brk || jsonb_build_object('140+', coalesce((brk->>'140+')::int,0) + 15);
        elsif vsum >= 100 then brk := brk || jsonb_build_object('100+', coalesce((brk->>'100+')::int,0) + 5); end if;
        co := coalesce((v->>'co')::int,0);
        if co > 0 and co = vsum and co <= 170 then
          lastd := v->'darts'->(ndarts-1);
          brk := brk || jsonb_build_object('Checkouts', coalesce((brk->>'Checkouts')::int,0) + public._co_coins(co));
          if co = 170 then brk := brk || jsonb_build_object('Big Fish', 0); end if;
          if (lastd->>'n')::int = 25 and (lastd->>'m')::int = 2 then brk := brk || jsonb_build_object('Bull-Finish', coalesce((brk->>'Bull-Finish')::int,0) + 20); end if;
          if co = 2 and (lastd->>'n')::int = 1 then brk := brk || jsonb_build_object('Madhouse', coalesce((brk->>'Madhouse')::int,0) + 25); end if;
          if ndarts = 3 and (select count(distinct (dd->>'n')::int) = 1 and count(distinct (dd->>'m')::int) = 3 from jsonb_array_elements(v->'darts') dd) then
            brk := brk || jsonb_build_object('Shanghai-Finish', coalesce((brk->>'Shanghai-Finish')::int,0) + 100); end if;
        end if;
      end loop;
      if (select count(*) from jsonb_array_elements(pl->'visits') vv where (select coalesce(sum((dd->>'n')::int*(dd->>'m')::int),0) from jsonb_array_elements(vv->'darts') dd) = 180) >= 3
        and coalesce((su->>'legs')::int,1) = 1 then brk := brk || jsonb_build_object('Drei 180er', 200); end if;
      if ver and (p->'opts'->>'start')::int = 501 and coalesce((su->>'best')::int,0) > 0 then
        amt := case when (su->>'best')::int <= 9 then 5000 when (su->>'best')::int = 10 then 1000 when (su->>'best')::int = 11 then 500 when (su->>'best')::int = 12 then 250 else 0 end;
        if amt > 0 then brk := brk || jsonb_build_object((su->>'best') || '-Darter', amt); end if;
      end if;
    end if;
    if multi then
      if coalesce((su->>'legsw')::int,0) > 0 then brk := brk || jsonb_build_object('Legs', 10 * (su->>'legsw')::int); end if;
      if won then brk := brk || jsonb_build_object('Sieg', 25); end if;
      botw := 0;
      if won then select coalesce(max((o->>'bot')::int),0) into botw from jsonb_array_elements(p->'players') o where o->>'kind' = 'bot'; end if;
      if botw > 0 and not exists(select 1 from public.ledger where player = pid and reason = 'Bot ' || botw || ' erstmals geschlagen') then
        insert into public.ledger(player, amount, reason, ref) values (pid, 50 * botw, 'Bot ' || botw || ' erstmals geschlagen', mid);
        brk := brk || jsonb_build_object('Bot erstmals geschlagen', 50 * botw);
      end if;
      su := su || jsonb_build_object('botwin', botw);
      update public.match_players set summary = su where match = mid and idx = pidx;
    else
      if coalesce((su->'res'->>'v')::numeric,0) > 0 then
        brk := brk || jsonb_build_object('Training', 40);
        select case when coalesce((su->'res'->>'lo')::boolean,false) then min((s2.summary->'res'->>'v')::numeric) else max((s2.summary->'res'->>'v')::numeric) end into prev
          from public.match_players s2 where s2.player = pid and s2.match <> mid and s2.summary->'res'->>'key' = su->'res'->>'key' and coalesce((s2.summary->'res'->>'v')::numeric,0) > 0;
        if prev is not null and ((coalesce((su->'res'->>'lo')::boolean,false) and (su->'res'->>'v')::numeric < prev) or (not coalesce((su->'res'->>'lo')::boolean,false) and (su->'res'->>'v')::numeric > prev)) then
          brk := brk || jsonb_build_object('Neuer Bestwert', 100); su := su || jsonb_build_object('pb', true);
          update public.match_players set summary = su where match = mid and idx = pidx;
        end if;
      end if;
    end if;
    select coalesce(sum(value::int),0) into base from jsonb_each_text(brk) where key <> 'Bot erstmals geschlagen';
    -- über dem eigenen Schnitt
    if x01 and coalesce((su->>'xd')::int,0) >= 15 then
      select avg((s2.summary->>'avg')::numeric), count(*) into hist_avg, hist_n from public.match_players s2 join public.matches m2 on m2.id = s2.match
        where s2.player = pid and s2.match <> mid and m2.mode = 'x01' and m2.ended_at > now() - interval '30 days' and coalesce((s2.summary->>'xd')::int,0) >= 15;
      if hist_n >= 3 and (su->>'avg')::numeric > hist_avg then bonus := round(base * 0.2); if bonus > 0 then brk := brk || jsonb_build_object('Über deinem Schnitt', bonus); base := base + bonus; end if; end if;
    end if;
    -- Multiplikatoren
    streak := public._streak(pid); mult := 1;
    if ver then mult := mult + 0.5; end if;
    if streak > 1 then mult := mult + least(0.5, 0.1 * (streak - 1)); end if;
    total := round(base * mult);
    if total > base then brk := brk || jsonb_build_object(case when ver then 'Kamera-Bonus' else 'Serien-Bonus' end || case when ver and streak > 1 then ' + Serie' else '' end, total - base); end if;
    -- Tageslimit
    select coalesce(sum(amount),0) into earned from public.ledger where player = pid and amount > 0 and reason not like 'Kauf%' and (created_at at time zone 'Europe/Berlin')::date = public._today();
    if earned + total > 2000 then reduce := (earned + total - greatest(2000, earned)) / 2; total := total - reduce; brk := brk || jsonb_build_object('Tageslimit', -reduce); end if;
    if total <> 0 then insert into public.ledger(player, amount, reason, ref) values (pid, total, case when multi then 'Match' else 'Training' end, mid); end if;
    -- XP und Level
    xp := coalesce((su->>'thrown')::int,0) + 10*coalesce((su->>'v100')::int,0) + 15*coalesce((su->>'v140')::int,0) + 40*coalesce((su->>'v180')::int,0)
      + coalesce((su->>'hico')::int,0)/2 + 15*coalesce((su->>'legsw')::int,0) + case when won and multi then 60 else 0 end
      + case when not multi and coalesce((su->'res'->>'v')::numeric,0) > 0 then 40 else 0 end + coalesce((su->>'marks')::int,0);
    xp := least(xp, 2000);
    select public.level_of(profiles.xp) into lv0 from public.profiles where id = pid;
    update public.profiles set xp = profiles.xp + xp where id = pid;
    lv1 := public.level_of((select profiles.xp from public.profiles where id = pid));
    if lv1 > lv0 then insert into public.ledger(player, amount, reason, ref) values (pid, 50 * (lv1 - lv0), 'Level ' || lv1 || ' erreicht', mid); end if;
    -- Aufgaben
    perform public._ensure_quests(pid);
    dper := 'D' || to_char(public._today(),'YYYY-MM-DD'); wper := 'W' || to_char(public._today(),'IYYY-IW');
    mvals := jsonb_build_object('v100', coalesce((su->>'v100')::int,0), 'v140', coalesce((su->>'v140')::int,0), 'v180', coalesce((su->>'v180')::int,0),
      'co', coalesce((su->>'legsw')::int,0), 'co60', case when coalesce((su->>'hico')::int,0) > 60 then 1 else 0 end, 'co100', case when coalesce((su->>'hico')::int,0) >= 100 then 1 else 0 end,
      'dbl', coalesce((su->>'dbl')::int,0), 'trip', coalesce((su->>'trip')::int,0), 'darts', coalesce((su->>'thrown')::int,0),
      'prac', case when multi then 0 else 1 end, 'win', case when won and multi then 1 else 0 end, 'match', case when multi then 1 else 0 end, 'bull', coalesce((su->>'bull')::int,0),
      'bot3', case when coalesce(botw,0) >= 3 and won then 1 else 0 end, 't20', coalesce((su->>'t20')::int,0), 'cam', case when ver then 1 else 0 end,
      'cricket', case when mode = 'cricket' then 1 else 0 end);
    qdone := '[]'::jsonb;
    for q in select pq.period, pq.quest, pq.progress, d2.goal, d2.coins, d2.text, d2.metric from public.player_quests pq join public.quest_defs d2 on d2.id = pq.quest
             where pq.player = pid and pq.period in (dper, wper) and not pq.done loop
      val := coalesce((mvals->>q.metric)::int,0);
      if val > 0 then
        update public.player_quests set progress = least(q.goal, q.progress + val::int), done = q.progress + val >= q.goal where player = pid and period = q.period and quest = q.quest;
        if q.progress + val >= q.goal then
          insert into public.ledger(player, amount, reason, ref) values (pid, q.coins, 'Aufgabe: ' || q.text, mid);
          qdone := qdone || jsonb_build_object('text', q.text, 'coins', q.coins);
        end if;
      end if;
    end loop;
    -- Erfolge
    stats := public.player_stats(pid) || jsonb_build_object('match_avg', case when x01 and coalesce((su->>'xd')::int,0) >= 15 then (su->>'avg')::numeric else 0 end,
      'streak', streak, 'level', lv1, 'match_verified_avg', case when ver and x01 and coalesce((su->>'xd')::int,0) >= 15 then (su->>'avg')::numeric else 0 end);
    adone := '[]'::jsonb;
    for a in select * from public.achievements where id not in (select ach from public.player_achievements where player = pid) loop
      if a.metric like 'prac.%' then val := (stats->'prac'->>substr(a.metric,6))::numeric; else val := (stats->>a.metric)::numeric; end if;
      if val is not null and ((a.op = 'ge' and val >= a.threshold) or (a.op = 'le' and val > 0 and val <= a.threshold)) then
        insert into public.player_achievements(player, ach) values (pid, a.id);
        insert into public.ledger(player, amount, reason, ref) values (pid, a.coins, 'Erfolg: ' || a.name, mid);
        if a.title_item is not null then insert into public.inventory(player, item) values (pid, a.title_item) on conflict do nothing; end if;
        adone := adone || jsonb_build_object('id', a.id, 'name', a.name, 'descr', a.descr, 'coins', a.coins, 'title', a.title_item);
      end if;
    end loop;
    total := (select coalesce(sum(amount),0) from public.ledger where player = pid and ref = mid);
    update public.match_players set coins = total, xp = xp where match = mid and idx = pidx;
    res := res || jsonb_build_object('idx', pidx, 'player', pid, 'coins', total, 'xp', xp, 'lv0', lv0, 'lv1', lv1, 'breakdown', brk, 'quests', qdone, 'achievements', adone,
      'streak', streak, 'balance', public.balance(pid));
  end loop;
  return jsonb_build_object('match', mid, 'verified', ver, 'cam_ratio', ratio, 'players', res);
end $$;

create or replace function public.submit_learning(p_match uuid, p_samples jsonb) returns int language plpgsql security definer set search_path='' as $$
declare n int;
begin
  if not exists(select 1 from public.matches where id = p_match and verified and created_by = auth.uid()) then raise exception 'Nur verifizierte Spiele'; end if;
  insert into public.learning_samples(player, match, img, x, y, label, detected, corrected)
    select auth.uid(), p_match, left(s->>'img', 60000), (s->>'x')::real, (s->>'y')::real, left(s->>'label',8), left(s->>'detected',8), coalesce((s->>'corrected')::boolean,false)
    from jsonb_array_elements(p_samples) s limit 200;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.import_local(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); c int; x int;
begin
  if exists(select 1 from public.profiles where id = uid and imported) then raise exception 'Schon übernommen'; end if;
  c := least(3000, greatest(0, coalesce((p->>'coins')::int,0)));
  x := least(20000, greatest(0, coalesce((p->>'xp')::int,0)));
  update public.profiles set imported = true, xp = xp + x where id = uid;
  if c > 0 then insert into public.ledger(player, amount, reason) values (uid, c, 'Übernahme vom Gerät'); end if;
  insert into public.matches(client_id, created_by, mode, opts) values ('import-' || uid, uid, 'import', '{}'::jsonb) on conflict do nothing;
  insert into public.match_players(match, idx, player, name, kind, summary)
    select id, 0, uid, 'Übernahme', 'p', coalesce(p->'summary','{}'::jsonb) from public.matches where client_id = 'import-' || uid
    on conflict do nothing;
  insert into public.inventory(player, item) select uid, i.id from public.items i where i.id in (select jsonb_array_elements_text(coalesce(p->'own','[]'::jsonb))) and i.price is not null on conflict do nothing;
  return public.get_me();
end $$;

revoke execute on all functions in schema public from anon, public;
grant execute on function public.create_profile(text,jsonb,text,text), public.set_pin(text), public.set_loadout(jsonb), public.buy_item(text),
  public.get_profile(uuid), public.get_me(), public.register_station(text), public.checkin_pin(uuid,text,text), public.checkin_token_create(uuid),
  public.checkin_token_use(text), public.station_players(uuid), public.checkout_player(uuid,uuid), public.submit_match(jsonb),
  public.submit_learning(uuid,jsonb), public.import_local(jsonb), public.level_of(int), public.level_need(int) to authenticated;
