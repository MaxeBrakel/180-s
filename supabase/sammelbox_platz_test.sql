-- Prüft sammelbox_platz und den Rückweg. NUR im lokalen Nachbau, nie am echten Server. Die Größen sind eingetragen, nicht wirklich belegt
\set ON_ERROR_STOP on
\pset tuples_only on
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-000000000001','authenticated','authenticated','p1@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false); select public.sammel_an(true) tk \gset
create function pg_temp.ein(t uuid, k text) returns text language sql as $$ select public.sammel_ein(t,k,jsonb_build_object('leer','data:image/jpeg;base64,/9j/'||repeat('A',650000),'d','[]'::jsonb)) $$;
insert into public.sammel(token,key,groesse,d,t) values(:'tk','alt0',279334101,'{}',now()-interval '2 days');
do $$ declare t uuid := (select token from public.sammel_teil); n int := 0; r text; begin
  loop r := pg_temp.ein(t,'neu'||lpad(n::text,3,'0')); exit when r<>'ok'; n := n+1; end loop;
  perform pg_temp.ok(n between 150 and 158 and r='voll','vom heutigen Stand passen noch '||n||' Aufnahmen zu 650 kB, dann „'||r||'“');
end $$;
delete from public.sammel where key<>'alt0'; update public.sammel set groesse=1000;
insert into public.sammel(token,key,groesse,d) values(:'tk','heute',149900000,'{}');
do $$ begin if exists(select 1 from information_schema.columns where table_name='sammel_teil' and column_name='tag_b') then execute 'update public.sammel_teil set tag_b=149900000,tag_ab=now()'; end if; end $$;
select pg_temp.ok(pg_temp.ein(:'tk','mehr')='morgen','150 MB am Tag gelten weiter');
