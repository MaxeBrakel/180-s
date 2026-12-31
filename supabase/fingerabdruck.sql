-- Kurzer Abdruck der Datenbank: gleiche Zeilen heißt gleicher Aufbau. Liest nur, enthält keine Spielerdaten.
with r(rolle) as (values ('anon'),('authenticated')), z(art,name,wert) as (
  select 'funktion', p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', md5(regexp_replace(prosrc,'\s+','','g'))||prosecdef||coalesce(proconfig::text,'') from pg_proc p where pronamespace='public'::regnamespace
  union all select 'recht funktion', r.rolle||' '||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', has_function_privilege(r.rolle,p.oid,'execute')::text from pg_proc p, r where pronamespace='public'::regnamespace
  union all select 'recht tabelle', r.rolle||' '||c.relname||' '||v, has_any_column_privilege(r.rolle,c.oid,v)::text from pg_class c, r, unnest(array['select','insert','update']) v where relnamespace='public'::regnamespace and relkind='r'
  union all select 'recht neu', r.rolle||' '||o::text, exists(select 1 from pg_default_acl d, aclexplode(d.defaclacl) x where d.defaclnamespace='public'::regnamespace and d.defaclrole='postgres'::regrole and d.defaclobjtype=o and x.grantee=r.rolle::regrole)::text from r, unnest(array['r','S','f']::"char"[]) o
  union all select 'spalte', table_name||'.'||column_name, data_type||is_nullable||coalesce(column_default,'') from information_schema.columns where table_schema='public'
  union all select 'schutz', relname, relrowsecurity::text from pg_class where relnamespace='public'::regnamespace and relkind='r'
  union all select 'regel', tablename||'.'||policyname, cmd||roles::text||coalesce(qual,'')||coalesce(with_check,'') from pg_policies where schemaname='public'
  union all select 'index', indexname, indexdef from pg_indexes where schemaname='public'
  union all select 'bedingung', conrelid::regclass||'.'||conname, pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace and contype<>'n'
  union all select 'ausloeser', tgname, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal and tgrelid in (select oid from pg_class where relnamespace='public'::regnamespace)
  union all select 'katalog artikel', id, md5(jsonb_strip_nulls(to_jsonb(i))::text) from public.items i
  union all select 'katalog erfolge', id, md5(jsonb_strip_nulls(to_jsonb(a))::text) from public.achievements a
  union all select 'katalog aufgaben', id, md5(jsonb_strip_nulls(to_jsonb(q))::text) from public.quest_defs q)
select art, count(*) as anzahl, md5(string_agg(name||'='||wert, '|' order by name collate "C")) as abdruck from z group by art order by art collate "C";
