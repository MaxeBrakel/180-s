-- Rückweg für 20270101093000_start_trikot.sql
do $do$ declare def text := pg_get_functiondef('public.create_profile(text,jsonb,text,text)'::regprocedure); begin
  execute replace(def, $b$where id = p_shirt and type = 'shirt' and price = 0)$b$, $a$where id = p_shirt and type = 'shirt')$a$);
end $do$;
