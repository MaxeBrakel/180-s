-- Rückweg zu migrations/20261231163248_neue_tabellen.sql
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated;
