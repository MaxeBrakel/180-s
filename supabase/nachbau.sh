#!/bin/bash
# Baut die Datenbank in einem leeren, lokalen Postgres aus migrations/ neu auf und vergleicht sie mit dem Abdruck des Live-Servers.
# Aufruf: supabase/nachbau.sh   Braucht nur Postgres (ab 16). Berührt den echten Server nie.
set -e
cd "$(dirname "$0")"
B=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1); D=$(mktemp -d); O="$D/daten"
als(){ if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$D"
trap 'als "$B/pg_ctl" -D "$O" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
als "$B/initdb" -D "$O" -U postgres -A trust --locale=C.UTF-8 -E UTF8 >/dev/null
als "$B/pg_ctl" -D "$O" -w -l "$D/log" -o "-c listen_addresses='' -c wal_level=logical -k $D" start >/dev/null
P(){ als psql -h "$D" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
# Das bringt Supabase von Haus aus mit
P <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema extensions; create schema auth; create publication supabase_realtime;
grant usage on schema public, extensions, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
create table auth.users(instance_id uuid, id uuid primary key, aud text, role text, email text, encrypted_password text, email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz, last_sign_in_at timestamptz, is_anonymous boolean default false, confirmation_token text, recovery_token text, email_change text, email_change_token_new text, email_change_token_current text, phone_change text, phone_change_token text, reauthentication_token text);
create table auth.identities(id uuid primary key, user_id uuid references auth.users(id) on delete cascade, provider_id text, provider text, identity_data jsonb, created_at timestamptz, updated_at timestamptz, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
SQL
for f in migrations/*.sql; do
 # Dieser Schritt prüft sich an einem echten Konto. In einer leeren Datenbank braucht er dafür ein Probekonto
 case $f in *_aufgaben_ziel.sql) P >/dev/null <<'SQL'
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-000000000180','authenticated','authenticated','probe@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000180',false);
select public.create_profile('Probekonto','{}'::jsonb,'4711','sh_black');
SQL
 esac
 P -1 < "$f" >/dev/null 2>"$D/err" || { echo "FEHLER in $f"; cat "$D/err"; exit 1; }; echo "ok $f"
done
P -c "delete from auth.users where email='probe@spieler.invalid'"
P -A -t -F ' | ' < fingerabdruck.sql > "$D/ist"
if diff abdruck.txt "$D/ist"; then echo 'GLEICH: Der Nachbau entspricht dem Live-Server (abdruck.txt)'; else echo 'ANDERS: siehe Zeilen oben'; exit 1; fi
if [ -n "$1" ]; then P < "$1"; fi
