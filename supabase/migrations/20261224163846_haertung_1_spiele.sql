create or replace function public._zahl(j jsonb, lo numeric, hi numeric, stellen int default 0) returns jsonb
language sql immutable set search_path to '' as $$
  select case when jsonb_typeof(j)='number' then to_jsonb(least(hi,greatest(lo,trunc((j#>>'{}')::numeric,stellen)))) end $$;

create or replace function public._su_rein(su jsonb, nd int, nv int) returns jsonb
language plpgsql immutable set search_path to '' as $$
declare r jsonb; e jsonb;
begin
  if jsonb_typeof(su) is distinct from 'object' then return '{}'::jsonb; end if;
  r := jsonb_build_object(
    'thrown',public._zahl(su->'thrown',0,nd), 'xd',public._zahl(su->'xd',0,nd), 'pts',public._zahl(su->'pts',0,180::numeric*nv),
    'f9p',public._zahl(su->'f9p',0,180::numeric*nv), 'f9d',public._zahl(su->'f9d',0,nd),
    'v100',public._zahl(su->'v100',0,nv), 'v140',public._zahl(su->'v140',0,nv), 'v180',public._zahl(su->'v180',0,nv),
    'hiv',public._zahl(su->'hiv',0,180), 'coa',public._zahl(su->'coa',0,nd), 'coh',public._zahl(su->'coh',0,nd), 'hico',public._zahl(su->'hico',0,180),
    'legs',public._zahl(su->'legs',0,100000), 'legsw',public._zahl(su->'legsw',0,nv), 'best',public._zahl(su->'best',0,nd),
    'dbl',public._zahl(su->'dbl',0,nd), 'trip',public._zahl(su->'trip',0,nd), 'bull',public._zahl(su->'bull',0,nd), 't20',public._zahl(su->'t20',0,nd),
    'marks',public._zahl(su->'marks',0,3::numeric*nd), 'rounds',public._zahl(su->'rounds',0,100000), 'avg',public._zahl(su->'avg',0,180,2));
  if jsonb_typeof(su->'multi')='boolean' then r := r || jsonb_build_object('multi',su->'multi'); end if;
  if jsonb_typeof(su->'label')='string' then r := r || jsonb_build_object('label',left(su->>'label',80)); end if;
  if jsonb_typeof(su->'vb')='array' and jsonb_array_length(su->'vb')=7 then
    r := r || jsonb_build_object('vb',(select jsonb_agg(coalesce(public._zahl(v,0,nv),'0'::jsonb) order by o) from jsonb_array_elements(su->'vb') with ordinality x(v,o))); end if;
  e := su->'res';
  if jsonb_typeof(e)='object' and e->>'key' ~ '^\w{1,24}$' then
    r := r || jsonb_build_object('res',jsonb_build_object('key',e->>'key','v',public._zahl(e->'v',-100000,100000,2),'txt',left(e->>'txt',80),
      'lo',case when jsonb_typeof(e->'lo')='boolean' then e->'lo' end)); end if;
  return jsonb_strip_nulls(r);
end $$;
revoke all on function public._zahl(jsonb,numeric,numeric,int), public._su_rein(jsonb,int,int) from public,anon,authenticated;

do $$ begin
  if to_regprocedure('public._submit_match_kern(jsonb)') is null then alter function public.submit_match(jsonb) rename to _submit_match_kern; end if;
end $$;
revoke all on function public._submit_match_kern(jsonb) from public,anon,authenticated;
create index if not exists matches_created_by_ended on public.matches(created_by, ended_at);

create or replace function public.submit_match(p jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); cid text := p->>'client_id'; m record; pl jsonb; neu jsonb := '[]'::jsonb; ids uuid[] := '{}'; pid uuid; nd int; nv int; ges int := 0; bot boolean;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if octet_length(p::text) > 1000000 then raise exception 'Spiel zu groß'; end if;
  if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'players') is distinct from 'array' or jsonb_array_length(p->'players') not between 1 and 16
    or cid is null or length(cid) not between 6 and 80 or cid like 'import-%' or coalesce(p->>'mode','') !~ '^[a-z0-9_]{1,24}$' or p->>'mode' = 'import' then
    raise exception 'Ungültiges Ergebnis'; end if;
  perform pg_advisory_xact_lock(hashtextextended(cid,180));
  select id, verified, cam_ratio into m from public.matches where client_id = cid;
  if found then return jsonb_build_object('match',m.id,'dup',true,'verified',m.verified,'cam_ratio',m.cam_ratio,'players','[]'::jsonb); end if;

  for pl in select value from jsonb_array_elements(p->'players') loop
    if jsonb_typeof(pl) is distinct from 'object' then raise exception 'Ungültiges Ergebnis'; end if;
    if jsonb_typeof(pl->'visits') is distinct from 'array' then pl := pl || '{"visits":[]}'::jsonb; end if;
    if exists(select 1 from jsonb_array_elements(pl->'visits') v where jsonb_typeof(v) is distinct from 'object' or jsonb_typeof(v->'darts') is distinct from 'array') then raise exception 'Ungültiges Ergebnis'; end if;
    select count(*), coalesce(sum(jsonb_array_length(v->'darts')),0) into nv, nd from jsonb_array_elements(pl->'visits') v;
    if exists(select 1 from jsonb_array_elements(pl->'visits') v where jsonb_array_length(v->'darts') > 9) then raise exception 'Ungültiges Ergebnis'; end if;
    ges := ges + nd; bot := coalesce(pl->>'kind' = 'bot',false); pid := case when not bot then nullif(pl->>'player','')::uuid end;
    if pid = any(ids) then pid := null; end if;
    if pid is not null then ids := ids || pid; end if;
    neu := neu || jsonb_build_array(jsonb_build_object('player',pid,'name',left(coalesce(pl->>'name','?'),24),
      'kind',case when bot then 'bot' when pid is not null then 'p' else 'g' end,
      'bot',case when bot then coalesce(public._zahl(pl->'bot',1,20),'1'::jsonb) end,
      'won',coalesce(pl->'won' = 'true'::jsonb,false),
      'summary',public._su_rein(pl->'summary',nv*3,nv),'visits',pl->'visits'));
  end loop;
  if ges > 8000 then raise exception 'Spiel zu groß'; end if;

  perform 1 from public.profiles where id = any(ids || uid) order by id for no key update;
  if (select count(*) from public.matches where created_by = uid and mode <> 'import' and ended_at > now() - interval '1 hour') >= 60
    or (select count(*) from public.matches where created_by = uid and mode <> 'import' and ended_at > now() - interval '1 day') >= 400 then
    raise exception 'Zu viele Spiele auf einmal, Verbindung bitte später erneut versuchen'; end if;

  return public._submit_match_kern(jsonb_build_object('client_id',cid,'station',p->>'station','mode',p->>'mode','multi',coalesce(p->'multi' = 'true'::jsonb,false),
    'started',public._zahl(p->'started',0,(extract(epoch from now())*1000)::bigint),
    'opts',case when jsonb_typeof(p->'opts')='object' and octet_length((p->'opts')::text) < 2000 then p->'opts' else '{}'::jsonb end,'players',neu));
end $$;
revoke all on function public.submit_match(jsonb) from public,anon,authenticated;
grant execute on function public.submit_match(jsonb) to authenticated;

create or replace function public._ledger_tagesgrenze() returns trigger language plpgsql security definer set search_path to '' as $$
declare s bigint;
begin
  if new.amount <= 0 or not (new.reason in ('Match','Training') or new.reason like 'Level %') then return new; end if;
  select coalesce(sum(amount),0) into s from public.ledger where player = new.player and amount > 0 and (reason in ('Match','Training') or reason like 'Level %')
    and created_at >= (public._today()::timestamp at time zone 'Europe/Berlin');
  if s >= 6000 then return null; end if;
  new.amount := least(new.amount, 6000 - s); return new;
end $$;
revoke all on function public._ledger_tagesgrenze() from public,anon,authenticated;
create or replace trigger ledger_tagesgrenze before insert on public.ledger for each row execute function public._ledger_tagesgrenze();

create or replace function public.import_local(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); c int; x int; lv int; mid uuid;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if octet_length(p::text) > 100000 then raise exception 'Daten zu groß'; end if;
  c := coalesce((public._zahl(p->'coins',0,3000))::int,0); x := coalesce((public._zahl(p->'xp',0,20000))::int,0);
  update public.profiles set imported = true, xp = xp + x where id = uid and not imported returning public.level_of(xp) into lv;
  if not found then raise exception 'Schon übernommen'; end if;
  if c > 0 then insert into public.ledger(player, amount, reason) values (uid, c, 'Übernahme vom Gerät'); end if;
  insert into public.matches(client_id, created_by, mode, opts) values ('import-' || uid, uid, 'import', '{}'::jsonb) on conflict do nothing returning id into mid;
  if mid is not null then insert into public.match_players(match, idx, player, name, kind, summary)
    values (mid, 0, uid, 'Übernahme', 'p', public._su_rein(p->'summary',300000,100000)); end if;
  if jsonb_typeof(p->'own') = 'array' then
    insert into public.inventory(player, item) select uid, id from (
      select i.id, sum(i.price) over (order by i.price, i.id) s from public.items i
       where i.price is not null and i.min_level <= lv and i.id in (select jsonb_array_elements_text(p->'own'))) q where s <= 30000 on conflict do nothing;
  end if;
  return public.get_me();
end $$;

create or replace function public._ensure_quests(p uuid) returns void language plpgsql security definer set search_path to '' as $$
declare dper text := 'D' || to_char(public._today(),'YYYY-MM-DD'); wper text := 'W' || to_char(public._today(),'IYYY-IW');
begin
  if not exists(select 1 from public.player_quests where player = p and period = dper) then
    insert into public.player_quests(player, period, quest)
      select p, dper, id from public.quest_defs where kind = 'day' order by md5(p::text || dper || id) limit 3 on conflict do nothing;
  end if;
  if not exists(select 1 from public.player_quests where player = p and period = wper) then
    insert into public.player_quests(player, period, quest)
      select p, wper, id from public.quest_defs where kind = 'week' order by md5(p::text || wper || id) limit 3 on conflict do nothing;
  end if;
end $$;
