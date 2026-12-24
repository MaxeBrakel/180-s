-- claim_bonus: Coach-Bonus nur für wirklich übertragene Spiele. Ersetzt den abgeschalteten Block 5 in haertung.sql (dort NICHT einschalten,
-- er lehnt Pläne ab, die ohne Netz gespielt und erst Tage später übertragen wurden).
--
-- REIHENFOLGE
--  1. App live stellen (js/coach.js und js/cloud.js holen den Bonus erst nach submit_match ab und versuchen es wieder).
--  2. Mindestens einen Tag warten. Wer die alte App noch offen hat, holt den Bonus vor dem Spiel ab und versucht es nicht noch einmal.
--  3. Diese Datei einspielen.
-- Mit der alten Server-Fassung arbeitet die neue App auch zusammen, nur zahlt die alte Pläne höchstens bis gestern. Ältere warten in der App.
--
-- WAS     Tagesplan bis 14 Tage zurück, wenn es ein Spiel gibt, das spätestens an dem Tag begann und frühestens an dem Tag ankam. Dazu braucht jeder Plan
--         ein eigenes übertragenes Spiel. Serien-Erfolge nur mit genügend Plänen, Verbesserungs-Erfolge erst ab drei Spielen an zwei Tagen.
--         Zeile gesperrt: gleichzeitige Aufrufe zahlen nur einmal.
-- GRENZE  quiz10 bleibt ohne Nachweis (250 Münzen, einmalig), das Quiz kennt der Server nicht.
-- ZURÜCK  claim_bonus aus vor_haertung.sql
create or replace function public.claim_bonus(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); amt int; v_reason text; d date; k text; need int; g int; t int; pl int;
begin
  if uid is null then return jsonb_build_object('error','nicht angemeldet'); end if;
  perform 1 from public.profiles where id = uid for no key update;
  if not found then return jsonb_build_object('error','kein Profil'); end if;
  if p_key ~ '^plan:\d{4}-\d{2}-\d{2}$' then
    begin d := substr(p_key,6)::date; exception when others then return jsonb_build_object('error','unbekannt'); end;
    v_reason := 'Coach-Tagesplan '||to_char(d,'YYYY-MM-DD'); amt := 100;
  elsif p_key like 'badge:%' then
    k := substr(p_key,7);
    amt := case k when 'plan1' then 150 when 'plan7' then 500 when 'plan30' then 2000 when 'fixdbl' then 400 when 'fix45' then 400
      when 'fixco' then 400 when 'fixtr' then 400 when 'form5' then 400 when 'quiz10' then 250 when 'seg60' then 300 end;
    if amt is null then return jsonb_build_object('error','unbekannt'); end if;
    v_reason := 'Coach-Erfolg '||k;
  else return jsonb_build_object('error','unbekannt'); end if;
  -- schon bezahlt: immer so antworten, auch wenn der Tag längst vorbei ist. Die App hakt den Bonus dann ab
  if exists(select 1 from public.ledger l where l.player = uid and l.reason = v_reason) then return jsonb_build_object('ok',false,'dup',true); end if;

  select count(*), count(distinct (least(coalesce(m.started_at,m.ended_at),m.ended_at) at time zone 'Europe/Berlin')::date) into g, t
    from public.match_players mp join public.matches m on m.id = mp.match where mp.player = uid and m.mode <> 'import';
  select count(*) into pl from public.ledger where player = uid and reason like 'Coach-Tagesplan %';
  if d is not null then
    if d > public._today() then return jsonb_build_object('error','erst spielen'); end if;
    if d < public._today() - 14 then return jsonb_build_object('error','abgelaufen'); end if;
    if g <= pl or not exists(select 1 from public.match_players mp join public.matches m on m.id = mp.match
      where mp.player = uid and m.mode <> 'import' and (m.ended_at at time zone 'Europe/Berlin')::date >= d
        and (greatest(coalesce(m.started_at,m.ended_at), m.ended_at - interval '21 days') at time zone 'Europe/Berlin')::date <= d) then
      return jsonb_build_object('error','erst spielen'); end if;
  else
    need := case k when 'plan1' then 1 when 'plan7' then 5 when 'plan30' then 22 else 0 end;
    if pl < need or (k = 'seg60' and g < 1) or (k in ('fixdbl','fix45','fixco','fixtr','form5') and (g < 3 or t < 2)) then
      return jsonb_build_object('error','noch nicht erreicht'); end if;
  end if;
  insert into public.ledger(player, amount, reason) values (uid, amt, v_reason);
  if k = 'plan30' then insert into public.inventory(player,item) values (uid,'ti_pro') on conflict do nothing; end if;
  return jsonb_build_object('ok',true,'amount',amt);
end $$;
revoke all on function public.claim_bonus(text) from public,anon,authenticated;
grant execute on function public.claim_bonus(text) to authenticated;
