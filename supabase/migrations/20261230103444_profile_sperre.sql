-- 180's: Profile, Kleiderschrank und Erfolge liest direkt nur der Spieler selbst. Eingespielt am 30.12.2026 (Migration profile_sperre).
-- WARUM   Gleiche Regel wie bei den Spielen (spiele_sperre): Eigenes liest man selbst, alles andere geht über geprüfte Funktionen.
-- APP     Fragt diese drei Tabellen nirgends direkt ab. Eigene Daten kommen über get_me, fremde an der Spielstation über station_players und checkin_pin, beide laufen mit eigenen Rechten.
-- PRÜFEN  supabase/nachbau.sh freunde_test.sql
-- ZURÜCK  alter policy "profiles lesen" on public.profiles using (true);
--         alter policy "inventar lesen" on public.inventory using (true);
--         alter policy "erfolge lesen" on public.player_achievements using (true);
alter policy "profiles lesen" on public.profiles using (id = (select auth.uid()));
alter policy "inventar lesen" on public.inventory using (player = (select auth.uid()));
alter policy "erfolge lesen" on public.player_achievements using (player = (select auth.uid()));
