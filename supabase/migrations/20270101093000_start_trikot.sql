-- Neue Konten starten in einem der kostenlosen Trikots, sonst in Schwarz. Vorhandene Konten ändern sich nicht: Dort fasst create_profile das Trikot nie an.
-- Die App schickt bei jedem Speichern der Figur das Trikot mit, das gerade angezogen ist, auch gekaufte. Darum gibt es hier keinen Fehler.
-- PRÜFEN  supabase/nachbau.sh start_trikot_test.sql      ZURÜCK  start_trikot_zurueck.sql
do $do$
declare def text := pg_get_functiondef('public.create_profile(text,jsonb,text,text)'::regprocedure); alt text := $a$where id = p_shirt and type = 'shirt')$a$; neu text := $b$where id = p_shirt and type = 'shirt' and price = 0)$b$;
begin
  if position(neu in def) > 0 then return; end if;
  if position(alt in def) = 0 then raise exception 'In create_profile fehlt die erwartete Stelle, nichts geändert'; end if;
  execute replace(def, alt, neu);
end $do$;
