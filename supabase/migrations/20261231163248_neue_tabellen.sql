-- Neue Tabellen und Zähler bekommen Rechte für die App nur noch, wenn sie in ihrer Migration stehen: grant select on public.xyz to authenticated;
-- Vorhandene Tabellen und ihre Rechte ändern sich nicht. Funktionen brauchen wie bisher ein eigenes revoke und grant.
-- PRÜFEN  supabase/nachbau.sh serverpflege_test.sql      ZURÜCK  neue_tabellen_zurueck.sql
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
