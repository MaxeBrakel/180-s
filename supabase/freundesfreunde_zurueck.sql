-- Rückweg zu migrations/20261230172650_freundesfreunde.sql. Löscht, wer seine Freunde zeigt. Freundschaften bleiben.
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
drop function public.freunde_kreis(), public.freund_liste(uuid), public.freund_kreis_zeigen(boolean), public._freund_sicht(uuid,uuid), public._freund_karte(uuid,uuid);
drop table public.freund_kreis;
