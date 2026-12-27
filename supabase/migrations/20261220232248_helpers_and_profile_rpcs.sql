
alter table public.achievements add column op text not null default 'ge';

create or replace function public.level_need(l int) returns int language sql immutable set search_path='' as $$ select 150 + 20*(l-1) $$;
create or replace function public.level_of(p_xp int) returns int language plpgsql immutable set search_path='' as $$
declare l int := 1; r int := coalesce(p_xp,0);
begin while r >= public.level_need(l) loop r := r - public.level_need(l); l := l + 1; end loop; return l; end $$;

create or replace function public.balance(p uuid) returns int language sql stable security definer set search_path='' as $$
  select coalesce(sum(amount),0)::int from public.ledger where player = p $$;

create or replace function public._may_play(p_station uuid, p_player uuid) returns boolean language sql stable security definer set search_path='' as $$
  select p_player = auth.uid() or exists(
    select 1 from public.station_sessions ss join public.stations s on s.id = ss.station
    where ss.station = p_station and ss.player = p_player and ss.expires > now() and s.owner = auth.uid()) $$;

create or replace function public._today() returns date language sql stable set search_path='' as $$ select (now() at time zone 'Europe/Berlin')::date $$;

create or replace function public._streak(p uuid) returns int language plpgsql stable security definer set search_path='' as $$
declare n int := 0; d date := public._today();
begin
  loop
    exit when not exists(select 1 from public.match_players mp join public.matches m on m.id = mp.match
      where mp.player = p and (m.ended_at at time zone 'Europe/Berlin')::date = d);
    n := n + 1; d := d - 1;
  end loop;
  return n;
end $$;

create or replace function public._ensure_quests(p uuid) returns void language plpgsql security definer set search_path='' as $$
declare dper text := 'D' || to_char(public._today(),'YYYY-MM-DD'); wper text := 'W' || to_char(public._today(),'IYYY-IW');
begin
  if not exists(select 1 from public.player_quests where player = p and period = dper) then
    insert into public.player_quests(player, period, quest)
      select p, dper, id from public.quest_defs where kind = 'day' order by md5(p::text || dper || id) limit 3;
  end if;
  if not exists(select 1 from public.player_quests where player = p and period = wper) then
    insert into public.player_quests(player, period, quest)
      select p, wper, id from public.quest_defs where kind = 'week' order by md5(p::text || wper || id) limit 3;
  end if;
end $$;

create or replace function public.player_stats(p uuid) returns jsonb language sql stable security definer set search_path='' as $$
  with s as (select mp.summary su, mp.won, m.mode, m.ended_at, m.verified from public.match_players mp join public.matches m on m.id = mp.match where mp.player = p)
  select jsonb_build_object(
    'darts', coalesce(sum((su->>'thrown')::int),0),
    'xd', coalesce(sum((su->>'xd')::int),0),
    'pts', coalesce(sum((su->>'pts')::int),0),
    'f9p', coalesce(sum((su->>'f9p')::int),0), 'f9d', coalesce(sum((su->>'f9d')::int),0),
    'v100', coalesce(sum((su->>'v100')::int),0), 'v140', coalesce(sum((su->>'v140')::int),0), 'v180', coalesce(sum((su->>'v180')::int),0),
    'hiV', coalesce(max((su->>'hiv')::int),0),
    'coA', coalesce(sum((su->>'coa')::int),0), 'coH', coalesce(sum((su->>'coh')::int),0),
    'hiCo', coalesce(max((su->>'hico')::int),0),
    'hiCoV', coalesce(max((su->>'hico')::int) filter (where verified),0),
    'legs', coalesce(sum((su->>'legs')::int),0), 'legsW', coalesce(sum((su->>'legsw')::int),0),
    'best', coalesce(min(nullif((su->>'best')::int,0)),0),
    'bestV', coalesce(min(nullif((su->>'best')::int,0)) filter (where verified),0),
    'm', count(*) filter (where (su->>'multi')::boolean), 'w', count(*) filter (where (su->>'multi')::boolean and won),
    'prN', count(*) filter (where not coalesce((su->>'multi')::boolean,false)),
    'crMarks', coalesce(sum((su->>'marks')::int) filter (where mode='cricket'),0), 'crRounds', coalesce(sum((su->>'rounds')::int) filter (where mode='cricket'),0),
    'botMax', coalesce(max((su->>'botwin')::int) filter (where won),0),
    'verifiedM', count(*) filter (where verified),
    'vb', jsonb_build_array(coalesce(sum((su->'vb'->>0)::int),0),coalesce(sum((su->'vb'->>1)::int),0),coalesce(sum((su->'vb'->>2)::int),0),coalesce(sum((su->'vb'->>3)::int),0),coalesce(sum((su->'vb'->>4)::int),0),coalesce(sum((su->'vb'->>5)::int),0),coalesce(sum((su->'vb'->>6)::int),0)),
    'prac', coalesce((select jsonb_object_agg(k, v) from (
        select su->'res'->>'key' k,
          case when bool_or(coalesce((su->'res'->>'lo')::boolean,false)) then min((su->'res'->>'v')::numeric) else max((su->'res'->>'v')::numeric) end v
        from s where su ? 'res' and coalesce((su->'res'->>'v')::numeric,0) > 0 group by 1) t),'{}'::jsonb),
    'avgs', coalesce((select jsonb_agg(jsonb_build_array((extract(epoch from ended_at)*1000)::bigint, (su->>'avg')::numeric) order by ended_at)
        from (select * from s where mode='x01' and coalesce((su->>'xd')::int,0) > 0 order by ended_at desc limit 60) a),'[]'::jsonb)
  ) from s $$;

create or replace function public.create_profile(p_username text, p_avatar jsonb, p_pin text, p_shirt text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if exists(select 1 from public.profiles where lower(username) = lower(trim(p_username)) and id <> uid) then raise exception 'Name vergeben'; end if;
  insert into public.profiles(id, username, avatar, pin_hash, loadout)
  values (uid, trim(p_username), coalesce(p_avatar,'{}'::jsonb),
          case when p_pin ~ '^\d{4}$' then extensions.crypt(p_pin, extensions.gen_salt('bf')) end,
          jsonb_build_object('shirt', coalesce(p_shirt,'sh_black'), 'flight','fl_basic','board','bd_classic','title',null))
  on conflict (id) do update set username = excluded.username, avatar = excluded.avatar;
  insert into public.inventory(player, item) select uid, id from public.items where price = 0 on conflict do nothing;
  if not exists(select 1 from public.ledger where player = uid and reason = 'Willkommen') then
    insert into public.ledger(player, amount, reason) values (uid, 300, 'Willkommen');
  end if;
  return public.get_me();
end $$;

create or replace function public.set_pin(p_pin text) returns boolean language plpgsql security definer set search_path='' as $$
begin
  if p_pin !~ '^\d{4}$' then raise exception 'PIN muss 4 Ziffern haben'; end if;
  update public.profiles set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')) where id = auth.uid();
  return found;
end $$;

create or replace function public.set_loadout(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); k text; v text; lo jsonb;
begin
  select loadout into lo from public.profiles where id = uid;
  for k, v in select key, value #>> '{}' from jsonb_each(p) loop
    if k not in ('shirt','flight','board','title','frame','voice') then continue; end if;
    if v is null then if k in ('title','frame','voice') then lo := lo || jsonb_build_object(k, null); end if; continue; end if;
    if not exists(select 1 from public.inventory i join public.items it on it.id = i.item where i.player = uid and i.item = v and it.type = k) then
      raise exception 'Gegenstand % nicht im Besitz', v; end if;
    lo := lo || jsonb_build_object(k, v);
  end loop;
  update public.profiles set loadout = lo where id = uid;
  return lo;
end $$;

create or replace function public.buy_item(p_item text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); it public.items; bal int; lv int; md text := to_char(public._today(),'MM-DD');
begin
  select * into it from public.items where id = p_item;
  if it.id is null or it.price is null then raise exception 'Nicht kaufbar'; end if;
  if exists(select 1 from public.inventory where player = uid and item = p_item) then raise exception 'Schon im Besitz'; end if;
  if it.win_from is not null and not (case when it.win_from <= it.win_to then md between it.win_from and it.win_to else md >= it.win_from or md <= it.win_to end) then
    raise exception 'Kollektion gerade nicht erhältlich'; end if;
  select public.level_of(xp) into lv from public.profiles where id = uid;
  if lv < it.min_level then raise exception 'Erst ab Level %', it.min_level; end if;
  perform 1 from public.profiles where id = uid for update;
  bal := public.balance(uid);
  if bal < it.price then raise exception 'Zu wenig Münzen'; end if;
  insert into public.ledger(player, amount, reason) values (uid, -it.price, 'Kauf: ' || it.name);
  insert into public.inventory(player, item) values (uid, p_item);
  return public.get_me();
end $$;

create or replace function public.get_profile(p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare pr public.profiles;
begin
  select * into pr from public.profiles where id = p;
  if pr.id is null then return null; end if;
  return jsonb_build_object('id', pr.id, 'username', pr.username, 'avatar', pr.avatar, 'loadout', pr.loadout, 'xp', pr.xp,
    'level', public.level_of(pr.xp), 'stats', public.player_stats(p),
    'achievements', coalesce((select jsonb_object_agg(ach, (extract(epoch from at)*1000)::bigint) from public.player_achievements where player = p),'{}'::jsonb),
    'inventory', coalesce((select jsonb_agg(item) from public.inventory where player = p),'[]'::jsonb));
end $$;

create or replace function public.get_me() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); base jsonb;
begin
  if uid is null or not exists(select 1 from public.profiles where id = uid) then return null; end if;
  perform public._ensure_quests(uid);
  base := public.get_profile(uid);
  return base || jsonb_build_object(
    'coins', public.balance(uid),
    'has_pin', (select pin_hash is not null from public.profiles where id = uid),
    'streak', public._streak(uid),
    'quests', coalesce((select jsonb_agg(jsonb_build_object('id', q.quest, 'period', q.period, 'progress', q.progress, 'done', q.done, 'text', d.text, 'goal', d.goal, 'coins', d.coins, 'kind', d.kind) order by d.kind, q.quest)
       from public.player_quests q join public.quest_defs d on d.id = q.quest
       where q.player = uid and q.period in ('D' || to_char(public._today(),'YYYY-MM-DD'), 'W' || to_char(public._today(),'IYYY-IW'))),'[]'::jsonb),
    'ledger', coalesce((select jsonb_agg(jsonb_build_object('a', amount, 'r', reason, 't', (extract(epoch from created_at)*1000)::bigint)) from (select * from public.ledger where player = uid order by id desc limit 40) l),'[]'::jsonb),
    'history', coalesce((select jsonb_agg(h) from (
       select jsonb_build_object('t', (extract(epoch from m.ended_at)*1000)::bigint, 'mode', m.mode, 'label', mp.summary->>'label', 'won', mp.won, 'multi', (mp.summary->>'multi')::boolean,
         'res', mp.summary->'res'->>'txt', 'avg', (mp.summary->>'avg')::numeric, 'verified', m.verified, 'coins', mp.coins,
         'vs', (select string_agg(o.name, ', ') from public.match_players o where o.match = m.id and o.idx <> mp.idx)) h
       from public.match_players mp join public.matches m on m.id = mp.match where mp.player = uid order by m.ended_at desc limit 40) x),'[]'::jsonb));
end $$;
