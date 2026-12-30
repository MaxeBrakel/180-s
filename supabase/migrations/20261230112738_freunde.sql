-- 180's: Freunde. Eingespielt am 30.12.2026.
-- WAS     Anfrage über den genauen Spielernamen oder über einen Link. Erst wenn beide zugestimmt haben, liefert freunde_liste() fertige Summen.
-- ZUGRIFF Auf die Tabellen kommt niemand direkt, nur über die Funktionen unten. Kontonummern, Mail, Münzen, Training und einzelne Spiele gibt keine davon heraus.
-- NAMEN   Die Antwort auf eine Anfrage ist immer dieselbe, egal was danach daraus wird. Wer blockiert, ist für den anderen nirgends mehr zu sehen. Höchstens 10 Anfragen und Links am Tag.
-- ZEITEN  Summen gehen bis heute 0 Uhr deutscher Zeit, damit ständiges Abrufen nicht verrät, wann jemand spielt. Nur die eigene Bilanz gegeneinander ist sofort da.
-- BILANZ  Zählt ein Spiel zu zweit, wenn beide Konten darin stehen, oder online, wenn beide dasselbe Spiel (opts.gid) mit passendem Ergebnis gemeldet haben.
-- APP     Läuft mit und ohne diese Datei (js/freunde.js).
-- PRÜFEN  supabase/nachbau.sh freunde_test.sql
-- ZURÜCK  supabase/freunde_zurueck.sql
create table public.freunde(
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid not null references public.profiles(id) on delete cascade,
  seit timestamptz not null default now(),
  check (a < b), unique (a, b));
create index freunde_b on public.freunde(b);
-- an ist leer, wenn es den Namen nicht gibt. Der Fragende sieht nur, was er selbst getippt hat
create table public.freund_anfragen(
  id uuid primary key default gen_random_uuid(),
  von uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(name) <= 16),
  an uuid references public.profiles(id) on delete set null,
  am timestamptz not null default now(),
  nein timestamptz,
  weg boolean not null default false);
create unique index freund_anfragen_name on public.freund_anfragen(von, lower(name));
create index freund_anfragen_an on public.freund_anfragen(an);
create table public.freund_block(
  id uuid primary key default gen_random_uuid(),
  von uuid not null references public.profiles(id) on delete cascade,
  wen uuid not null references public.profiles(id) on delete cascade,
  unique (von, wen));
create index freund_block_wen on public.freund_block(wen);
create table public.freund_links(
  code bytea primary key,
  von uuid not null references public.profiles(id) on delete cascade,
  bis timestamptz not null default now() + interval '7 days');
create index freund_links_von on public.freund_links(von);
create table public.freund_zaehler(
  konto uuid primary key references public.profiles(id) on delete cascade,
  tag date not null,
  n int not null);
create index matches_gid on public.matches((opts->>'gid'));
do $$ declare t text; begin
  foreach t in array array['freunde','freund_anfragen','freund_block','freund_links','freund_zaehler'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop; end $$;

/* ---------- Innere Helfer ---------- */
create function public._freund_ich() returns uuid language plpgsql stable security definer set search_path to '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.profiles where id = auth.uid()) then raise exception 'nicht angemeldet'; end if;
  return auth.uid();
end $$;
-- Name und Figur, gefiltert: nur bekannte Merkmale, keine Entwürfe und nichts sonst aus dem Profil
create function public._freund_kopf(p uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('name', left(regexp_replace(username,'[<>"&`[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]','','g'),16),
    'av', coalesce((select jsonb_object_agg(k, v) from jsonb_each(case when jsonb_typeof(avatar) = 'object' then avatar else '{}'::jsonb end) e(k, v)
      where k in ('skin','hc','ec','pc','hair','beard','eyes','glasses','g','w','h','eye','jaw','tr') and jsonb_typeof(v) in ('string','number') and octet_length(v::text) <= 204),'{}'::jsonb),
    'eq', coalesce((select jsonb_object_agg(k, v) from jsonb_each(case when jsonb_typeof(loadout) = 'object' then loadout else '{}'::jsonb end) e(k, v)
      where k in ('shirt','pants','shoes','head','acc') and jsonb_typeof(v) = 'string' and v#>>'{}' ~ '^\w{1,40}$'),'{}'::jsonb))
  from public.profiles where id = p $$;
create function public._freund_sperre(p uuid, q uuid) returns void language sql volatile security definer set search_path to '' as $$
  select pg_advisory_xact_lock(hashtextextended(least(p,q)::text || greatest(p,q)::text, 183)) $$;
create function public._freund_dicht(p uuid, q uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists(select 1 from public.freund_block where (von = p and wen = q) or (von = q and wen = p)) $$;
-- Ein Platz vom Tag. Falsch: Für heute ist es genug. Die Zeile sperrt zugleich zwei Anfragen desselben Kontos gegeneinander
create function public._freund_tag(p uuid) returns boolean language plpgsql volatile security definer set search_path to '' as $$
declare z int;
begin
  insert into public.freund_zaehler as f(konto, tag, n) values (p, public._today(), 1)
    on conflict (konto) do update set n = case when f.tag = excluded.tag then f.n + 1 else 1 end, tag = excluded.tag returning n into z;
  return z <= 10;
end $$;
-- Verbinden. Nur aufrufen, wenn beide zugestimmt haben und _freund_sperre gehalten wird. Falsch: Einer hat schon 100 Freunde
create function public._freund_neu(p uuid, q uuid) returns boolean language plpgsql volatile security definer set search_path to '' as $$
begin
  if (select count(*) from public.freunde where a = p or b = p) >= 100 or (select count(*) from public.freunde where a = q or b = q) >= 100 then return false; end if;
  insert into public.freunde(a, b) values (least(p,q), greatest(p,q)) on conflict do nothing;
  delete from public.freund_anfragen where (von = p and an = q) or (von = q and an = p);
  return true;
end $$;
-- p blockiert q: beide sehen nichts mehr voneinander, q bekommt keine Nachricht
create function public._freund_zu(p uuid, q uuid) returns void language plpgsql volatile security definer set search_path to '' as $$
begin
  insert into public.freund_block(von, wen) values (p, q) on conflict do nothing;
  delete from public.freunde where a = least(p,q) and b = greatest(p,q);
  delete from public.freund_anfragen where von = p and an = q;
  update public.freund_anfragen set nein = now() where von = q and an = p;
  delete from public.freund_links where von = p;
end $$;
-- Fertige Summen, m gesamt und t 30 Tage: x X01-Spiele, p Punkte, d Pfeile, da und dh Doppel versucht und getroffen, v 180er, h höchstes Finish, s Spiele gegen Menschen, g gewonnen.
-- Training und Spiele nur gegen Bots zählen nicht zu s und g. Alte Werte vom Gerät (import) gehen nur in die Gesamtzahlen
create function public._freund_werte(ids uuid[]) returns table(konto uuid, m jsonb, t jsonb) language sql stable security definer set search_path to '' as $$
  with h as (select public._today()::timestamp at time zone 'Europe/Berlin' heute), r as (
    select mp.player k, mp.won, mp.summary su, ma.mode, mi.alt or ma.ended_at < h.heute - interval '30 days' alt, mi.x and coalesce((mp.summary->>'xd')::int,0) > 0 x,
      not mi.alt and coalesce((mp.summary->>'multi')::boolean,false) and exists(select 1 from public.match_players o where o.match = mp.match and o.idx <> mp.idx and o.kind <> 'bot') s
    from h cross join public.match_players mp join public.matches ma on ma.id = mp.match
      cross join lateral (select ma.mode = 'import' alt, ma.mode in ('x01','import') x) mi
    where mp.player = any(ids) and ma.ended_at < h.heute),
  z as (
    select k, w.zeit, jsonb_build_object(
      'x', coalesce(sum(case when mode = 'import' then least(coalesce((su->>'legs')::int,0),1000) else 1 end) filter (where x),0),
      'p', coalesce(sum((su->>'pts')::int) filter (where x),0), 'd', coalesce(sum((su->>'xd')::int) filter (where x),0),
      'da', coalesce(sum((su->>'coa')::int) filter (where x),0), 'dh', coalesce(sum((su->>'coh')::int) filter (where x),0),
      'v', coalesce(sum((su->>'v180')::int) filter (where x),0), 'h', coalesce(max((su->>'hico')::int) filter (where x),0),
      's', count(*) filter (where s), 'g', count(*) filter (where s and won)) j
    from r cross join (values ('m'),('t')) w(zeit) where w.zeit = 'm' or not alt group by k, w.zeit)
  select i, coalesce((select j from z where k = i and zeit = 'm'), l.j), coalesce((select j from z where k = i and zeit = 't'), l.j)
  from unnest(ids) i cross join (select '{"x":0,"p":0,"d":0,"da":0,"dh":0,"v":0,"h":0,"s":0,"g":0}'::jsonb j) l $$;
-- Direkte Bilanz von p gegen jeden aus ids: X01 und Cricket zu zweit, beide mit mindestens einem Treffer
create function public._freund_bilanz(p uuid, ids uuid[]) returns table(konto uuid, w int, l int) language sql stable security definer set search_path to '' as $$
  with r as (
    select mp.player k, mp.match, mp.idx, mp.won, case when jsonb_typeof(ma.opts->'gid') = 'string' and length(ma.opts->>'gid') between 8 and 80 then ma.opts->>'gid' end gid
    from public.match_players mp join public.matches ma on ma.id = mp.match
    where mp.player = any(ids || p) and ma.mode in ('x01','cricket') and coalesce((mp.summary->>case ma.mode when 'x01' then 'pts' else 'marks' end)::int,0) > 0
      and (select count(*) from public.match_players o where o.match = mp.match and o.kind <> 'bot') = 2 and not exists(select 1 from public.match_players o where o.match = mp.match and o.kind = 'bot')),
  e as (
    select er.k, er.match::text spiel, ich.won from r ich join r er on er.match = ich.match and er.idx <> ich.idx where ich.k = p and er.k <> p and er.won <> ich.won
    union all
    select er.k, ich.gid, bool_or(ich.won) from r ich join r er on er.gid = ich.gid and er.match <> ich.match where ich.k = p and er.k <> p
      -- Im Online-Spiel meldet jeder nur sich selbst, der andere steht dort als Gast
      and not exists(select 1 from public.match_players o where (o.match = ich.match and o.idx <> ich.idx or o.match = er.match and o.idx <> er.idx) and o.player is not null)
      -- Die Nummer kennt jeder im Raum. Meldet sich ein Dritter damit, zählt das Spiel für keinen
      and (select count(distinct o.player) from public.matches x join public.match_players o on o.match = x.id where x.opts->>'gid' = ich.gid) = 2
    group by er.k, ich.gid having count(distinct ich.won) = 1 and count(distinct er.won) = 1 and bool_or(ich.won) <> bool_or(er.won))
  select e.k, count(*) filter (where e.won)::int, count(*) filter (where not e.won)::int from e group by e.k $$;

/* ---------- Das darf die App aufrufen ---------- */
create function public.freunde_liste() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); ids uuid[];
begin
  select coalesce(array_agg(case when a = uid then b else a end),'{}') into ids from public.freunde where a = uid or b = uid;
  return jsonb_build_object(
    'ich', (select jsonb_build_object('m', m, 't', t) from public._freund_werte(array[uid])),
    'freunde', coalesce((select jsonb_agg(public._freund_kopf(w.konto) || jsonb_build_object('id', f.id, 'm', w.m, 't', w.t, 'bil', jsonb_build_array(coalesce(b.w,0), coalesce(b.l,0))) order by f.seit)
      from public._freund_werte(ids) w join public.freunde f on f.a = least(uid, w.konto) and f.b = greatest(uid, w.konto) left join public._freund_bilanz(uid, ids) b on b.konto = w.konto),'[]'::jsonb),
    'ein', coalesce((select jsonb_agg(public._freund_kopf(q.von) || jsonb_build_object('id', q.id) order by q.am desc) from (
      select * from (select distinct on (von) id, von, am from public.freund_anfragen where an = uid and nein is null and not weg and am > now() - interval '30 days' order by von, am desc) d order by am desc limit 50) q),'[]'::jsonb),
    'aus', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by am desc) from public.freund_anfragen where von = uid and not weg and am > now() - interval '30 days'),'[]'::jsonb),
    'block', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', public._freund_kopf(wen)->>'name') order by id) from public.freund_block where von = uid),'[]'::jsonb));
end $$;

create function public.freund_frage(p_name text) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); n text := trim(left(p_name,60)); ziel uuid; zu timestamptz;
begin
  if n is null or length(n) not between 2 and 16 then return '{"error":"Bitte gib den genauen Spielernamen ein."}'::jsonb; end if;
  if exists(select 1 from public.profiles where id = uid and lower(username) = lower(n)) then return '{"error":"Das bist du selbst."}'::jsonb; end if;
  if not public._freund_tag(uid) then return '{"error":"Für heute sind es genug Anfragen. Morgen geht es weiter."}'::jsonb; end if;
  if (select count(*) from public.freund_anfragen where von = uid and not weg and am > now() - interval '30 days' and lower(name) <> lower(n)) >= 20 then
    return '{"error":"Du wartest schon auf 20 Antworten. Zieh erst eine Anfrage zurück."}'::jsonb; end if;
  select id into ziel from public.profiles where lower(username) = lower(n);
  if ziel is not null then
    perform public._freund_sperre(uid, ziel);
    if exists(select 1 from public.freunde where a = least(uid,ziel) and b = greatest(uid,ziel)) then return '{"error":"Ihr seid schon Freunde."}'::jsonb; end if;
    if exists(select 1 from public.freund_block where von = uid and wen = ziel) then return '{"error":"Den Spieler hast du blockiert. Heb das unter Freunde erst auf."}'::jsonb; end if;
    -- Hat der andere schon gefragt, wollen es beide
    perform 1 from public.freund_anfragen where von = ziel and an = uid and nein is null and not weg and am > now() - interval '30 days' for update;
    if found and not public._freund_dicht(uid, ziel) and public._freund_neu(uid, ziel) then return '{"ok":true,"freund":true}'::jsonb; end if;
    -- Ein Nein und eine Sperre gelten still weiter
    select max(nein) into zu from public.freund_anfragen where von = uid and an = ziel and nein > now() - interval '30 days';
    if public._freund_dicht(uid, ziel) then zu := now(); end if;
  end if;
  insert into public.freund_anfragen as f(von, name, an, nein) values (uid, n, ziel, zu)
    on conflict (von, lower(name)) do update set name = excluded.name, an = excluded.an, nein = excluded.nein, am = now(), weg = false;
  delete from public.freund_anfragen where von = uid and am < now() - interval '60 days' and (nein is null or nein < now() - interval '30 days');
  return '{"ok":true}'::jsonb;
end $$;

create function public.freund_antwort(p_id uuid, p_art text) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); wer uuid;
begin
  if p_art is null or p_art not in ('ja','nein','block') then raise exception 'Unbekannte Antwort'; end if;
  select von into wer from public.freund_anfragen where id = p_id and an = uid;
  if wer is not null then perform public._freund_sperre(uid, wer); end if;
  -- Erst mit der Sperre noch einmal nachsehen: Die Anfrage kann gerade zurückgezogen worden sein
  perform 1 from public.freund_anfragen where id = p_id and an = uid and nein is null and not weg and am > now() - interval '30 days' for update;
  if not found or p_art = 'ja' and public._freund_dicht(uid, wer) then return '{"error":"Die Anfrage gibt es nicht mehr."}'::jsonb; end if;
  if p_art = 'nein' then update public.freund_anfragen set nein = now() where von = wer and an = uid;
  elsif p_art = 'block' then perform public._freund_zu(uid, wer);
  elsif not public._freund_neu(uid, wer) then return '{"error":"Das geht gerade nicht. Einer von euch hat schon 100 Freunde."}'::jsonb; end if;
  return '{"ok":true}'::jsonb;
end $$;

create function public.freund_zurueck(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich();
begin update public.freund_anfragen set weg = true where id = p_id and von = uid; return '{"ok":true}'::jsonb; end $$;

-- p_id ist die Nummer der Freundschaft. Beides wirkt sofort und für beide Seiten
create function public.freund_ende(p_id uuid, p_block boolean default false) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); wer uuid;
begin
  select case when a = uid then b else a end into wer from public.freunde where id = p_id and uid in (a, b);
  if wer is null then return case when p_block then '{"error":"Die Freundschaft ist schon beendet. Blockiert ist niemand."}' else '{"ok":true}' end::jsonb; end if;
  perform public._freund_sperre(uid, wer);
  delete from public.freunde where a = least(uid,wer) and b = greatest(uid,wer);
  delete from public.freund_links where von = uid;   -- Sonst käme der andere mit einem alten Link gleich wieder herein
  if p_block then perform public._freund_zu(uid, wer); end if;
  return '{"ok":true}'::jsonb;
end $$;

create function public.freund_frei(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich();
begin delete from public.freund_block where id = p_id and von = uid; return '{"ok":true}'::jsonb; end $$;

-- Der Code steht nur in dieser Antwort. Gespeichert wird sein Fingerabdruck
create function public.freund_link() returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); c text := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','');
begin
  if not public._freund_tag(uid) then return '{"error":"Für heute sind es genug Anfragen und Links. Morgen geht es weiter."}'::jsonb; end if;
  delete from public.freund_links where von = uid and (bis < now() or code in (select code from public.freund_links where von = uid order by bis desc offset 9));
  insert into public.freund_links(code, von) values (sha256(convert_to(c,'UTF8')), uid);
  return jsonb_build_object('code', c);
end $$;

create function public._freund_link(uid uuid, c text, out wer uuid, out fehler text) language plpgsql stable security definer set search_path to '' as $$
begin
  if c ~ '^[0-9a-f]{64}$' then select von into wer from public.freund_links where code = sha256(convert_to(c,'UTF8')) and bis > now(); end if;
  if wer = uid then fehler := 'Das ist dein eigener Link. Schick ihn einem Freund.';
  elsif exists(select 1 from public.freunde where a = least(uid,wer) and b = greatest(uid,wer)) then fehler := 'Ihr seid schon Freunde.';
  elsif exists(select 1 from public.freund_block where von = uid and wen = wer) then fehler := 'Den Spieler hast du blockiert. Heb das unter Freunde erst auf.';
  elsif wer is null or public._freund_dicht(uid, wer) then fehler := 'Der Link gilt nicht mehr. Lass dir einen neuen schicken.'; end if;
end $$;
create function public.freund_link_zeig(p_code text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); r record;
begin select * into r from public._freund_link(uid, p_code); if r.fehler is not null then return jsonb_build_object('error', r.fehler); end if; return public._freund_kopf(r.wer); end $$;
create function public.freund_link_ja(p_code text) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); r record; c bytea := sha256(convert_to(coalesce(p_code,''),'UTF8')); v uuid;
begin
  select von into v from public.freund_links where code = c;
  if v is not null then perform public._freund_sperre(uid, v); end if;
  perform 1 from public.freund_links where code = c for update;   -- Ein Link, eine Person: Der Zweite wartet hier und findet ihn dann nicht mehr
  select * into r from public._freund_link(uid, p_code); if r.fehler is not null then return jsonb_build_object('error', r.fehler); end if;
  if not public._freund_neu(uid, r.wer) then return '{"error":"Das geht gerade nicht. Einer von euch hat schon 100 Freunde."}'::jsonb; end if;
  delete from public.freund_links where code = c; return '{"ok":true}'::jsonb;
end $$;

do $$ declare f regprocedure; begin
  for f in select oid from pg_proc where pronamespace = 'public'::regnamespace and (proname like '\_freund\_%' or proname like 'freund\_%' or proname = 'freunde_liste') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text !~ '(^|\.)_' then execute format('grant execute on function %s to authenticated', f); end if;
  end loop; end $$;
