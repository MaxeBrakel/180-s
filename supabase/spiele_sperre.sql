-- 180's: Spiele und Pfeile liest nur, wer mitgespielt hat. NOCH NICHT EINGESPIELT.
-- WARUM   Der Coach liest die Übungen der letzten 14 Tage aus den Spielen im Konto (js/coach-konto.js). Heute darf jeder Angemeldete alle Spiele,
--         Pfeile und getippten Gastnamen aller Leute lesen. Mit dieser Datei liest ein Training nur noch der Spieler selbst.
-- APP     Liest nur Spiele, in denen der Angemeldete selbst mitgespielt hat (js/cloud.js, js/coach-konto.js). Sie läuft mit und ohne diese Datei.
--         Ergebnisse schreiben weiter nur die Funktionen des Servers, direkt schreiben darf niemand.
-- ANDERS  als Block 13 in haertung.sql: Wer ein Spiel an seiner Station nur übertragen hat, liest es nicht. Diese Datei ersetzt Block 13.
-- PRÜFEN  cat supabase/spiele_sperre.sql supabase/spiele_sperre_test.sql > /tmp/x.sql; supabase/nachbau.sh /tmp/x.sql
-- ZURÜCK  alter policy "matches lesen" on public.matches using (true);
--         alter policy "match_players lesen" on public.match_players using (true);
--         alter policy "throws lesen" on public.throws using (true);
--         drop function public._meine_spiele();
begin;
create or replace function public._meine_spiele() returns setof uuid language sql stable security definer set search_path to '' as $$
  select match from public.match_players where player = auth.uid() $$;
revoke all on function public._meine_spiele() from public, anon;
grant execute on function public._meine_spiele() to authenticated;
alter policy "matches lesen" on public.matches using (id in (select public._meine_spiele()));
alter policy "match_players lesen" on public.match_players using (match in (select public._meine_spiele()));
alter policy "throws lesen" on public.throws using (match in (select public._meine_spiele()));
commit;
