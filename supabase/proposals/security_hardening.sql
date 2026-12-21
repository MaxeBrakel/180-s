-- 180's – Vorschlag: Sicherheits-Härtung (NICHT automatisch eingespielt)
-- Befunde aus einer Nur-Lese-Prüfung der Produktion (Policies, Grants, Funktionsquellen).
-- Reihenfolge = Priorität. Jeder Block ist für sich einspielbar; vorher auf einem Branch testen.

------------------------------------------------------------------------------
-- 1) HOCH: Münzen über claim_bonus frei abholbar
--    claim_bonus('badge:plan30') usw. prüft nicht, ob der Erfolg erreicht wurde:
--    jeder angemeldete Nutzer holt sich per REST einmalig 150+500+2000+5*400+250+300
--    = 5.200 Münzen + Titel ti_pro; 'plan:<datum>' bringt täglich 100 (heute UND gestern).
--    Minimal-Fix: Badges/Plan nur, wenn der Spieler im passenden Zeitraum tatsächlich gespielt
--    hat, und alles in das gemeinsame Tageslimit (Block 2) einrechnen.
------------------------------------------------------------------------------
create or replace function public.claim_bonus(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); amt int; v_reason text; d text; need int;
begin
  if uid is null then return jsonb_build_object('error','nicht angemeldet'); end if;
  if not exists(select 1 from public.profiles where id = uid) then return jsonb_build_object('error','kein Profil'); end if;
  if p_key like 'plan:%' then
    d := substr(p_key, 6);
    -- nur noch der heutige Tag
    if d <> to_char(now() at time zone 'Europe/Berlin','YYYY-MM-DD') then return jsonb_build_object('error','abgelaufen'); end if;
    -- Tagesplan setzt Spielen voraus: heute mind. 2 eingereichte Spiele/Trainings
    if (select count(*) from public.match_players mp join public.matches m on m.id = mp.match
        where mp.player = uid and m.mode <> 'import' and (m.ended_at at time zone 'Europe/Berlin')::date = public._today()) < 2 then
      return jsonb_build_object('error','erst spielen'); end if;
    amt := 100; v_reason := 'Coach-Tagesplan '||d;
  elsif p_key like 'badge:%' then
    amt := case substr(p_key,7) when 'plan1' then 150 when 'plan7' then 500 when 'plan30' then 2000 when 'fixdbl' then 400 when 'fix45' then 400
      when 'fixco' then 400 when 'fixtr' then 400 when 'form5' then 400 when 'quiz10' then 250 when 'seg60' then 300 end;
    if amt is null then return jsonb_build_object('error','unbekannt'); end if;
    -- Plan-Badges nur mit entsprechend vielen abgeholten Tagesplänen
    need := case substr(p_key,7) when 'plan1' then 1 when 'plan7' then 7 when 'plan30' then 30 else 0 end;
    if need > 0 and (select count(*) from public.ledger where player = uid and reason like 'Coach-Tagesplan %') < need then
      return jsonb_build_object('error','noch nicht erreicht'); end if;
    -- übrige Coach-Erfolge: mindestens 20 eingereichte Spiele als grobe Plausibilität
    if need = 0 and (select count(*) from public.match_players where player = uid) < 20 then
      return jsonb_build_object('error','noch nicht erreicht'); end if;
    v_reason := 'Coach-Erfolg '||substr(p_key,7);
  else return jsonb_build_object('error','unbekannt'); end if;
  if exists(select 1 from public.ledger l where l.player = uid and l.reason = v_reason) then return jsonb_build_object('ok',false,'dup',true); end if;
  insert into public.ledger(player, amount, reason) values (uid, amt, v_reason);
  if p_key = 'badge:plan30' then insert into public.inventory(player,item) values (uid,'ti_pro') on conflict do nothing; end if;
  return jsonb_build_object('ok',true,'amount',amt);
end $$;

------------------------------------------------------------------------------
-- 2) HOCH: submit_match vertraut dem Client vollständig
--    - "src":"cam" macht ein Spiel "Kamera-bestätigt" (+50 % Münzen, 9-Darter 5.000)
--    - summary (v180, hico, best, avg, legsw, won, bot) wird ungeprüft für Erfolge/Aufgaben genutzt
--    - Das Tageslimit (2.000) gilt nur für die Match-Buchung; Erfolge (bis 10.000 je),
--      Aufgaben, Level-Boni und "Bot erstmals geschlagen" laufen daran vorbei.
--    Ein gebasteltes JSON holt so in einem Aufruf zehntausende Münzen.
--    Vollständig lösbar nur durch serverseitiges Nachrechnen aus den Würfen; als
--    sofortige Schadensbegrenzung: hartes Tageslimit für ALLE Gutschriften + Ratenlimit.
------------------------------------------------------------------------------
create or replace function public._ledger_daily_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare earned int;
begin
  if new.amount <= 0 or new.reason in ('Willkommen','Übernahme vom Gerät') then return new; end if;
  select coalesce(sum(amount),0) into earned from public.ledger
   where player = new.player and amount > 0 and reason not in ('Willkommen','Übernahme vom Gerät')
     and (created_at at time zone 'Europe/Berlin')::date = public._today();
  if earned >= 6000 then return null; end if;               -- Buchung still verwerfen
  if earned + new.amount > 6000 then new.amount := 6000 - earned; end if;
  return new;
end $$;
drop trigger if exists ledger_daily_cap on public.ledger;
create trigger ledger_daily_cap before insert on public.ledger for each row execute function public._ledger_daily_cap();

create or replace function public._matches_rate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.mode <> 'import' and (select count(*) from public.matches where created_by = new.created_by and ended_at > now() - interval '1 hour') >= 40 then
    raise exception 'Zu viele Spiele in kurzer Zeit – bitte später erneut übertragen.';
  end if;
  return new;
end $$;
drop trigger if exists matches_rate on public.matches;
create trigger matches_rate before insert on public.matches for each row execute function public._matches_rate();
-- Zusätzlich in submit_match empfohlen (nicht hier ausformuliert, Funktion ist 13 KB):
--   * octet_length(p::text) < 400000 und höchstens 4000 Würfe pro Spiel (Speicher-Missbrauch über throws)
--   * v100/v140/v180/hico/best/legsw aus den visits/darts neu berechnen statt aus summary
--   * 'won' nur, wenn der Spieler im letzten Leg ausgecheckt hat; Bot-Stufe auf 1..20 begrenzen
--   * 'verified' nicht allein aus dd->>'src' ableiten (clientseitig fälschbar) – z. B. nur mit
--     hochgeladenen Lernaufnahmen (submit_learning) als Nachweis.

------------------------------------------------------------------------------
-- 3) MITTEL: Spielername per create_profile ohne Prüfung änderbar
--    register_account prüft 2–16 Zeichen und Zeichensatz, create_profile (on conflict do
--    update set username) aber nicht: per REST wird der Name zu beliebigem Text (HTML,
--    10 KB, Leerstring, Doppelgänger mit Unicode-Lookalikes). Client escaped inzwischen
--    überall, trotzdem serverseitig absichern:
------------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add constraint profiles_username_check
  check (length(username) between 2 and 16 and username ~ '^[[:alnum:]äöüÄÖÜß _.-]+$') not valid;
-- "not valid": alte Zeilen bleiben, neue/geänderte werden geprüft. Danach ggf.
-- select id, username from public.profiles where not (length(username) between 2 and 16 and username ~ '^[[:alnum:]äöüÄÖÜß _.-]+$');

------------------------------------------------------------------------------
-- 4) MITTEL: profiles.avatar ist per REST direkt beschreibbar (Spalten-UPDATE-Grant),
--    ohne Größen- oder Formatgrenze; der Inhalt wird an fremde Stationen ausgeliefert
--    (station_players/get_profile). Client bereinigt jetzt, Server sollte begrenzen:
------------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check
  check (jsonb_typeof(avatar) = 'object' and octet_length(avatar::text) < 1024) not valid;

------------------------------------------------------------------------------
-- 5) MITTEL: PIN-Brute-Force an der Spielstation
--    Jeder kann sich per register_station eine Station anlegen und dann checkin_pin für
--    beliebige Namen probieren. Limit: 5 Fehlversuche/15 min pro Ziel-Konto => 480/Tag,
--    eine 4-stellige PIN fällt im Mittel nach ~10 Tagen. Wer eingecheckt ist, sieht
--    Statistik/Münzstand und darf Spiele im Namen des Opfers einreichen (XP/Erfolge).
--    Vorschlag: zusätzlich Tageslimit pro Ziel-Konto und pro Station.
------------------------------------------------------------------------------
alter table public.pin_fails add column if not exists station uuid;
create index if not exists pin_fails_player_at on public.pin_fails(player, at);
create index if not exists pin_fails_station_at on public.pin_fails(station, at);
-- In checkin_pin nach der Stations-Prüfung ergänzen:
--   if (select count(*) from public.pin_fails where station = p_station and at > now() - interval '1 hour') >= 15
--      then return jsonb_build_object('error','Zu viele Fehlversuche an dieser Station – später nochmal'); end if;
--   if (select count(*) from public.pin_fails where player = pr.id and at > now() - interval '24 hours') >= 20
--      then return jsonb_build_object('error','Zu viele Fehlversuche – bitte per QR einchecken'); end if;
-- und beim Fehlversuch: insert into public.pin_fails(player, station) values (pr.id, p_station);
-- Außerdem: "Keine PIN gesetzt" erst NACH der Fehlversuchs-Zählung melden (Nutzer-Enumeration).

------------------------------------------------------------------------------
-- 6) NIEDRIG: Check-in-Code ist 10 Minuten mehrfach nutzbar
--    Wer den Code/QR sieht (über die Schulter, Foto), kann sich ebenfalls einchecken.
--    Vorschlag: Code nach erster Nutzung löschen (in checkin_token_use):
--      delete from public.checkin_tokens where token = upper(trim(p_token));
------------------------------------------------------------------------------

------------------------------------------------------------------------------
-- 7) NIEDRIG: überflüssige Grants auf cam_uploads
--    anon/authenticated haben SELECT und UPDATE (RLS blockt mangels Policy, aber
--    Verteidigung in der Tiefe). Nur INSERT wird gebraucht.
------------------------------------------------------------------------------
revoke select, update, delete on public.cam_uploads from anon, authenticated;
-- cam_uploads_limit: 40 anonyme Uploads/Stunde GLOBAL – ein Angreifer kann das Kontingent
-- für alle anonymen Nutzer aufbrauchen (DoS). Besser anonym gar nicht oder pro device-Hash.

------------------------------------------------------------------------------
-- 8) NIEDRIG: register_account markiert fremde E-Mails sofort als bestätigt
--    email_confirmed_at = now() auch bei echter Adresse: man kann ein Konto mit der
--    E-Mail einer anderen Person anlegen ("E-Mail-Squatting"); die echte Person kann sich
--    danach nicht mehr mit ihrer Adresse registrieren. Vorschlag: echte Adressen nur über
--    auth.updateUser (mit Bestätigungs-Link) setzen, in register_account nur
--    @spieler.invalid-Adressen anlegen. Globales Signup-Limit 40/10 min ist ebenfalls
--    von einem einzelnen Angreifer ausschöpfbar.
--    Außerdem: "Leaked Password Protection" im Auth-Dashboard aktivieren (Advisor-Hinweis).
------------------------------------------------------------------------------

------------------------------------------------------------------------------
-- 9) INFO (Datenschutz): matches, match_players, throws sind für JEDEN angemeldeten Nutzer
--    komplett lesbar – inkl. frei eingegebener Gast-Namen und Stations-IDs.
--    Vorschlag: nur Teilnehmer und Stationsbesitzer lesen lassen:
------------------------------------------------------------------------------
-- drop policy "matches lesen" on public.matches;
-- create policy "matches lesen" on public.matches for select to authenticated using (
--   created_by = (select auth.uid())
--   or exists(select 1 from public.match_players mp where mp.match = matches.id and mp.player = (select auth.uid())));
-- (analog für match_players und throws über matches)
