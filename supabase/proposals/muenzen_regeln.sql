-- 180's: Vorschlag Münz-Regeln (NICHT eingespielt, NICHT gegen eine Datenbank getestet)
-- Ziel: mit und ohne Konto gelten dieselben Bedingungen. Regeln und Beträge: docs/muenzen.md
-- Vor dem Einspielen auf einem Branch testen. Niemand verliert Münzen oder Artikel, alles gilt nur für neue Buchungen.

------------------------------------------------------------------------------
-- 1) claim_bonus mit Nachweis. Ersetzt Block 1 aus security_hardening.sql (nur eine der beiden Fassungen einspielen).
--    Zusätzlich zu dort: Erfolge für Verbesserung frühestens nach drei Spieltagen und höchstens einer pro Woche,
--    Formkurve frühestens zwei Wochen nach dem ersten Spiel. Entspricht js/coach.js (checkFix).
--    Grenze: Ob Quote oder Average wirklich gestiegen sind, prüft auch diese Fassung nicht.
------------------------------------------------------------------------------
create or replace function public.claim_bonus(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); k text; amt int; v_reason text; need int; games int; days int; first_at timestamptz;
begin
  if uid is null then return jsonb_build_object('error','nicht angemeldet'); end if;
  -- Zeile sperren: zwei gleichzeitige Aufrufe zahlen nicht doppelt
  perform 1 from public.profiles where id = uid for update;
  if not found then return jsonb_build_object('error','kein Profil'); end if;

  if p_key like 'plan:%' then
    if substr(p_key,6) <> to_char(now() at time zone 'Europe/Berlin','YYYY-MM-DD') then return jsonb_build_object('error','abgelaufen'); end if;
    -- drei Übungen, davon höchstens eine das Quiz (wird nicht übertragen)
    if (select count(*) from public.match_players mp join public.matches m on m.id = mp.match
        where mp.player = uid and m.mode <> 'import' and (m.ended_at at time zone 'Europe/Berlin')::date = public._today()) < 2 then
      return jsonb_build_object('error','erst spielen'); end if;
    amt := 100; v_reason := 'Coach-Tagesplan '||substr(p_key,6);

  elsif p_key like 'badge:%' then
    k := substr(p_key,7);
    amt := case k when 'plan1' then 150 when 'plan7' then 500 when 'plan30' then 2000 when 'fixdbl' then 400 when 'fix45' then 400
      when 'fixco' then 400 when 'fixtr' then 400 when 'form5' then 400 when 'quiz10' then 250 when 'seg60' then 300 end;
    if amt is null then return jsonb_build_object('error','unbekannt'); end if;
    v_reason := 'Coach-Erfolg '||k;
    need := case k when 'plan1' then 1 when 'plan7' then 7 when 'plan30' then 30 else 0 end;
    if need > 0 and (select count(*) from public.ledger where player = uid and reason like 'Coach-Tagesplan %') < need then
      return jsonb_build_object('error','noch nicht erreicht'); end if;

    select count(*), count(distinct (m.ended_at at time zone 'Europe/Berlin')::date), min(m.ended_at)
      into games, days, first_at
      from public.match_players mp join public.matches m on m.id = mp.match where mp.player = uid and m.mode <> 'import';
    if k in ('fixdbl','fix45','fixco','fixtr','form5') then
      if games < 20 or days < 3 then return jsonb_build_object('error','noch nicht erreicht'); end if;
      if k = 'form5' and first_at > now() - interval '14 days' then return jsonb_build_object('error','noch nicht erreicht'); end if;
      -- 6 Tage 12 Stunden: etwas Luft gegenüber den sieben Tagen im Client
      if exists(select 1 from public.ledger where player = uid and created_at > now() - interval '6 days 12 hours' and reason <> v_reason
                and reason in ('Coach-Erfolg fixdbl','Coach-Erfolg fix45','Coach-Erfolg fixco','Coach-Erfolg fixtr','Coach-Erfolg form5')) then
        return jsonb_build_object('error','höchstens einer pro Woche'); end if;
    elsif k = 'seg60' and games < 1 then return jsonb_build_object('error','noch nicht erreicht');
    end if;
  else return jsonb_build_object('error','unbekannt'); end if;

  if exists(select 1 from public.ledger l where l.player = uid and l.reason = v_reason) then return jsonb_build_object('ok',false,'dup',true); end if;
  insert into public.ledger(player, amount, reason) values (uid, amt, v_reason);
  if p_key = 'badge:plan30' then insert into public.inventory(player,item) values (uid,'ti_pro') on conflict do nothing; end if;
  return jsonb_build_object('ok',true,'amount',amt);
end $$;

------------------------------------------------------------------------------
-- 2) submit_match angleichen. Der Quelltext liegt nicht im Projekt, deshalb hier nur die Bedingungen:
--   * "Übung beendet" (40) nur mit Ergebnis > 0, bei mode = 'scoring' erst ab Ergebnis 10 (Ø je Aufnahme),
--     und nur, wenn in mindestens der Hälfte der Aufnahmen ein Pfeil mit src <> 'auto' steht
--   * "Neuer Bestwert" (100) nur zusammen mit "Übung beendet", je Übung einmal am Tag, höchstens dreimal am Tag
--   * Spiel-Münzen: ab 2000 am Tag die Hälfte (gibt es schon), bei 6000 am Tag Schluss
--   * Erfolge über 50 Münzen, die an einer Leistung hängen, ohne Kamera-Bestätigung nur 50
--     (Liste der Ausnahmen: ACH_FREE in index.html)
-- Hinweis zu Block 2 in security_hardening.sql: Der Auslöser dort deckelt auch einmalige Erfolge. Ein Neun-Darter
-- (10000) würde auf 6000 gekürzt. Vorher einmalige Erfolge ausnehmen, so wie es der Client macht.
------------------------------------------------------------------------------
