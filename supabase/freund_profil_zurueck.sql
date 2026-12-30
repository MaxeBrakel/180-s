-- Rückweg zu migrations/20261230140117_freund_profil.sql. Löscht, wer Level, Erfolge und Skins zeigt. Freundschaften und Spiele bleiben.
-- Vorher freundesfreunde_zurueck.sql ausführen, falls die Freunde von Freunden schon eingespielt sind.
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
revoke all on function public._freund_bilanz(uuid,uuid[]) from public, anon, authenticated;
create or replace function public.freunde_liste() returns jsonb language plpgsql stable security definer set search_path to '' as $$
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
drop function public.freund_profil(uuid), public.freund_zeigen(boolean), public._freund_duelle(uuid,uuid[]);
drop table public.freund_zeigen;
