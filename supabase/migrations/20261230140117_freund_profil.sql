-- 180's: Freunde, Profil und Duelle. Eingespielt am 30.12.2026.
-- WAS     freund_profil() zeigt Level, Erfolge und Skins eines Freundes, freunde_liste() dazu die Werte aus den gemeinsamen Spielen (du).
-- ZUGRIFF Level, Erfolge und Skins gibt es nur von Freunden, die es selbst eingeschaltet haben (freund_zeigen). Ohne Eintrag gilt Nein.
-- ZEITEN  Erfolge ohne Datum. Neue Erfolge und Käufe stehen erst morgen in der Liste. Was gerade angelegt ist, sieht man sofort. Münzen, Preise und Käufe gibt keine Funktion heraus.
-- DUELLE  Dieselben Spiele wie in der Bilanz, aus einer Quelle. Schnitt, Doppel, 180er und Finish nur aus X01, Legs und Siege auch aus Cricket.
-- APP     Läuft mit und ohne diese Datei (js/freunde.js).
-- PRÜFEN  supabase/nachbau.sh freunde_test.sql
-- ZURÜCK  supabase/freund_profil_zurueck.sql
create table public.freund_zeigen(
  konto uuid primary key references public.profiles(id) on delete cascade,
  an boolean not null);
alter table public.freund_zeigen enable row level security;
revoke all on public.freund_zeigen from public, anon, authenticated;

-- Direkte Duelle von p gegen jeden aus ids: X01 und Cricket zu zweit, beide mit mindestens einem Treffer. w und l: gewonnen und verloren.
-- du: n Spiele, c davon Cricket, ich und er mit x X01-Spiele, p Punkte, d Pfeile, da und dh Doppel versucht und getroffen, v 180er, h Finish, l Legs (leer, wenn sie in einem der Spiele fehlen)
create function public._freund_duelle(p uuid, ids uuid[]) returns table(konto uuid, w int, l int, du jsonb) language sql stable security definer set search_path to '' as $$
  with r as (
    select mp.player k, mp.match, mp.idx, mp.won, ma.mode, mp.summary su, case when jsonb_typeof(ma.opts->'gid') = 'string' and length(ma.opts->>'gid') between 8 and 80 then ma.opts->>'gid' end gid
    from public.match_players mp join public.matches ma on ma.id = mp.match
    where mp.player = any(ids || p) and ma.mode in ('x01','cricket') and coalesce((mp.summary->>case ma.mode when 'x01' then 'pts' else 'marks' end)::int,0) > 0
      and (select count(*) from public.match_players o where o.match = mp.match and o.kind <> 'bot') = 2 and not exists(select 1 from public.match_players o where o.match = mp.match and o.kind = 'bot')),
  e as (
    select er.k, ich.won, ich.mode, ich.su ich, er.su er from r ich join r er on er.match = ich.match and er.idx <> ich.idx where ich.k = p and er.k <> p and er.won <> ich.won
    union all
    select er.k, bool_or(ich.won), min(ich.mode), (array_agg(ich.su order by ich.match))[1], (array_agg(er.su order by er.match))[1] from r ich join r er on er.gid = ich.gid and er.match <> ich.match where ich.k = p and er.k <> p
      -- Im Online-Spiel meldet jeder nur sich selbst, der andere steht dort als Gast
      and not exists(select 1 from public.match_players o where (o.match = ich.match and o.idx <> ich.idx or o.match = er.match and o.idx <> er.idx) and o.player is not null)
      -- Die Nummer kennt jeder im Raum. Meldet sich ein Dritter damit, zählt das Spiel für keinen
      and (select count(distinct o.player) from public.matches x join public.match_players o on o.match = x.id where x.opts->>'gid' = ich.gid) = 2
    group by er.k, ich.gid having count(distinct ich.won) = 1 and count(distinct er.won) = 1 and bool_or(ich.won) <> bool_or(er.won)),
  s as (
    select e.k, q.wer, jsonb_build_object(
      'x', count(*) filter (where x), 'p', coalesce(sum((q.su->>'pts')::int) filter (where x),0), 'd', coalesce(sum((q.su->>'xd')::int) filter (where x),0),
      'da', coalesce(sum((q.su->>'coa')::int) filter (where x),0), 'dh', coalesce(sum((q.su->>'coh')::int) filter (where x),0),
      'v', coalesce(sum((q.su->>'v180')::int) filter (where x),0), 'h', coalesce(max((q.su->>'hico')::int) filter (where x),0),
      'l', case when bool_and(q.su ? 'legsw') then sum((q.su->>'legsw')::int) end) j
    from e cross join lateral (values ('ich', e.ich), ('er', e.er)) q(wer, su) cross join lateral (select e.mode = 'x01' and coalesce((q.su->>'xd')::int,0) > 0 x) xx group by e.k, q.wer)
  select e.k, count(*) filter (where e.won)::int, count(*) filter (where not e.won)::int,
    jsonb_build_object('n', count(*), 'c', count(*) filter (where e.mode = 'cricket'), 'ich', (select j from s where s.k = e.k and wer = 'ich'), 'er', (select j from s where s.k = e.k and wer = 'er'))
  from e group by e.k $$;

/* ---------- Das darf die App aufrufen ---------- */
create or replace function public.freunde_liste() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); ids uuid[];
begin
  select coalesce(array_agg(case when a = uid then b else a end),'{}') into ids from public.freunde where a = uid or b = uid;
  return jsonb_build_object(
    'zeig', (select an from public.freund_zeigen where konto = uid),
    'ich', (select jsonb_build_object('m', m, 't', t) from public._freund_werte(array[uid])),
    'freunde', coalesce((select jsonb_agg(public._freund_kopf(w.konto) || jsonb_build_object('id', f.id, 'm', w.m, 't', w.t, 'bil', jsonb_build_array(coalesce(b.w,0), coalesce(b.l,0)), 'du', b.du, 'zeigt', coalesce(z.an,false)) order by f.seit)
      from public._freund_werte(ids) w join public.freunde f on f.a = least(uid, w.konto) and f.b = greatest(uid, w.konto) left join public._freund_duelle(uid, ids) b on b.konto = w.konto left join public.freund_zeigen z on z.konto = w.konto),'[]'::jsonb),
    'ein', coalesce((select jsonb_agg(public._freund_kopf(q.von) || jsonb_build_object('id', q.id) order by q.am desc) from (
      select * from (select distinct on (von) id, von, am from public.freund_anfragen where an = uid and nein is null and not weg and am > now() - interval '30 days' order by von, am desc) d order by am desc limit 50) q),'[]'::jsonb),
    'aus', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by am desc) from public.freund_anfragen where von = uid and not weg and am > now() - interval '30 days'),'[]'::jsonb),
    'block', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', public._freund_kopf(wen)->>'name') order by id) from public.freund_block where von = uid),'[]'::jsonb));
end $$;
drop function public._freund_bilanz(uuid, uuid[]);

-- Ob meine Freunde Level, Erfolge und Skins von mir sehen. Gilt für alle Freunde und jederzeit neu
create function public.freund_zeigen(p_an boolean) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich();
begin
  if p_an is null then return '{"error":"Bitte noch einmal."}'::jsonb; end if;
  insert into public.freund_zeigen(konto, an) values (uid, p_an) on conflict (konto) do update set an = excluded.an;
  return '{"ok":true}'::jsonb;
end $$;
-- Profil eines Freundes, p_id ist die Freundschaft. Ohne sein Ja steht dort nur {"zu":true}
create function public.freund_profil(p_id uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); wer uuid; heute timestamptz := public._today()::timestamp at time zone 'Europe/Berlin';
begin
  select case when a = uid then b else a end into wer from public.freunde where id = p_id and uid in (a, b);
  if wer is null then return '{"error":"Ihr seid keine Freunde mehr."}'::jsonb; end if;
  if not exists(select 1 from public.freund_zeigen where konto = wer and an) then return '{"zu":true}'::jsonb; end if;
  return (select jsonb_build_object(
    'level', public.level_of(greatest(0, xp - coalesce((select sum(mp.xp) from public.match_players mp join public.matches ma on ma.id = mp.match where mp.player = wer and ma.ended_at >= heute),0)::int)),
    'eq', coalesce((select jsonb_object_agg(k, v) from jsonb_each(case when jsonb_typeof(loadout) = 'object' then loadout else '{}'::jsonb end) e(k, v)
      where k in ('flight','board','cel','title') and jsonb_typeof(v) = 'string' and v#>>'{}' ~ '^\w{1,40}$'),'{}'::jsonb),
    'ach', coalesce((select jsonb_agg(ach order by ach) from public.player_achievements where player = wer and at < heute),'[]'::jsonb),
    'own', coalesce((select jsonb_agg(i.id order by i.id) from public.inventory v join public.items i on i.id = v.item where v.player = wer and v.acquired < heute and i.price is distinct from 0),'[]'::jsonb))
    from public.profiles where id = wer);
end $$;
do $$ declare f regprocedure; begin
  foreach f in array array['public._freund_duelle(uuid,uuid[])','public.freund_zeigen(boolean)','public.freund_profil(uuid)']::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text !~ '(^|\.)_' then execute format('grant execute on function %s to authenticated', f); end if;
  end loop; end $$;
