-- 180's: Freunde von Freunden. Eingespielt am 30.12.2026.
-- WAS     freund_liste() zeigt die Freunde eines Freundes, freunde_kreis() alle Freunde von Freunden gesammelt. freunde_liste() sagt dazu die eigene Antwort (kreis).
-- ZUGRIFF Eine Verbindung ist nur zu sehen, wenn beide Seiten es selbst eingeschaltet haben (freund_kreis_zeigen). Ohne Eintrag gilt Nein. Das ist getrennt von freund_zeigen.
-- LEVEL   Nur in freund_liste und nur bei Leuten, die auch meine Freunde sind und es Freunden zeigen.
-- NICHT   Keine Konto-Nummern, keine Zahl der ausgeblendeten Leute. Wer blockiert hat oder blockiert ist, fehlt für den anderen.
-- APP     Läuft mit und ohne diese Datei (js/freunde.js). Anfragen gehen weiter über freund_frage mit den Grenzen dort.
-- PRÜFEN  supabase/nachbau.sh freunde_test.sql
-- ZURÜCK  supabase/freundesfreunde_zurueck.sql
create table public.freund_kreis(
  konto uuid primary key references public.profiles(id) on delete cascade,
  an boolean not null);
alter table public.freund_kreis enable row level security;
revoke all on public.freund_kreis from public, anon, authenticated;

-- Die sichtbaren Freunde von p, so wie uid sie sehen darf. Leer, wenn p nicht zugestimmt hat
create function public._freund_sicht(uid uuid, p uuid) returns setof uuid language sql stable security definer set search_path to '' as $$
  select x.k from (select case when a = p then b else a end k from public.freunde where p in (a, b)) x join public.freund_kreis z on z.konto = x.k and z.an
  where x.k <> uid and exists(select 1 from public.freund_kreis where konto = p and an) and not public._freund_dicht(uid, x.k) $$;
-- Name und Figur, dazu das Level von gestern, wenn p mit uid befreundet ist und es Freunden zeigt
create function public._freund_karte(uid uuid, p uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select public._freund_kopf(p) || case when exists(select 1 from public.freund_zeigen where konto = p and an) and exists(select 1 from public.freunde where a = least(uid, p) and b = greatest(uid, p)) then
    (select jsonb_build_object('level', public.level_of(greatest(0, xp - coalesce((select sum(mp.xp) from public.match_players mp join public.matches ma on ma.id = mp.match
      where mp.player = p and ma.ended_at >= public._today()::timestamp at time zone 'Europe/Berlin'),0)::int))) from public.profiles where id = p) else '{}'::jsonb end $$;

/* ---------- Das darf die App aufrufen ---------- */
create or replace function public.freunde_liste() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); ids uuid[];
begin
  select coalesce(array_agg(case when a = uid then b else a end),'{}') into ids from public.freunde where a = uid or b = uid;
  return jsonb_build_object(
    'zeig', (select an from public.freund_zeigen where konto = uid),
    'kreis', (select an from public.freund_kreis where konto = uid),
    'ich', (select jsonb_build_object('m', m, 't', t) from public._freund_werte(array[uid])),
    'freunde', coalesce((select jsonb_agg(public._freund_kopf(w.konto) || jsonb_build_object('id', f.id, 'm', w.m, 't', w.t, 'bil', jsonb_build_array(coalesce(b.w,0), coalesce(b.l,0)), 'du', b.du, 'zeigt', coalesce(z.an,false)) order by f.seit)
      from public._freund_werte(ids) w join public.freunde f on f.a = least(uid, w.konto) and f.b = greatest(uid, w.konto) left join public._freund_duelle(uid, ids) b on b.konto = w.konto left join public.freund_zeigen z on z.konto = w.konto),'[]'::jsonb),
    'ein', coalesce((select jsonb_agg(public._freund_kopf(q.von) || jsonb_build_object('id', q.id) order by q.am desc) from (
      select * from (select distinct on (von) id, von, am from public.freund_anfragen where an = uid and nein is null and not weg and am > now() - interval '30 days' order by von, am desc) d order by am desc limit 50) q),'[]'::jsonb),
    'aus', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by am desc) from public.freund_anfragen where von = uid and not weg and am > now() - interval '30 days'),'[]'::jsonb),
    'block', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', public._freund_kopf(wen)->>'name') order by id) from public.freund_block where von = uid),'[]'::jsonb));
end $$;
-- Ob meine Freunde meine Freunde sehen und ich in deren Listen stehe. Beides zusammen, jederzeit neu
create function public.freund_kreis_zeigen(p_an boolean) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare uid uuid := public._freund_ich();
begin
  if p_an is null then return '{"error":"Bitte noch einmal."}'::jsonb; end if;
  insert into public.freund_kreis(konto, an) values (uid, p_an) on conflict (konto) do update set an = excluded.an;
  return '{"ok":true}'::jsonb;
end $$;
-- Freunde eines Freundes, p_id ist die Freundschaft. Ohne sein Ja steht dort nur {"zu":true}
create function public.freund_liste(p_id uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich(); wer uuid;
begin
  select case when a = uid then b else a end into wer from public.freunde where id = p_id and uid in (a, b);
  if wer is null then return '{"error":"Ihr seid keine Freunde mehr."}'::jsonb; end if;
  if not exists(select 1 from public.freund_kreis where konto = wer and an) then return '{"zu":true}'::jsonb; end if;
  return jsonb_build_object('l', coalesce((select jsonb_agg(k order by lower(k->>'name')) from (select public._freund_karte(uid, s) k from public._freund_sicht(uid, wer) s) q),'[]'::jsonb));
end $$;
-- Alle Freunde von Freunden, die ich noch nicht habe: jeder einmal, die mit den meisten Verbindungen zuerst, höchstens 50. ueber: Namen meiner Freunde, über die ich sie sehe
create function public.freunde_kreis() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := public._freund_ich();
begin
  return jsonb_build_object('l', coalesce((select jsonb_agg(public._freund_kopf(q.k) || jsonb_build_object('ueber', q.u) order by q.n desc, q.name) from (
    select s.k, count(*) n, jsonb_agg(public._freund_kopf(m.f)->>'name' order by m.f) u, lower(min(p.username)) name
    from (select case when a = uid then b else a end f from public.freunde where uid in (a, b)) m cross join lateral public._freund_sicht(uid, m.f) s(k) join public.profiles p on p.id = s.k
    where not exists(select 1 from public.freunde where a = least(uid, s.k) and b = greatest(uid, s.k))
    group by s.k order by n desc, name limit 50) q),'[]'::jsonb));
end $$;
do $$ declare f regprocedure; begin
  foreach f in array array['public._freund_sicht(uuid,uuid)','public._freund_karte(uuid,uuid)','public.freund_kreis_zeigen(boolean)','public.freund_liste(uuid)','public.freunde_kreis()']::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text !~ '(^|\.)_' then execute format('grant execute on function %s to authenticated', f); end if;
  end loop; end $$;
