insert into public.items(id,type,name,coll,price,rarity,min_level,data) values
('pa_dark','pants','Anthrazit','basis',0,0,0,'{"c1":"#2f3a4c"}'::jsonb),
('pa_black','pants','Schwarz','basis',0,0,0,'{"c1":"#1b1d22"}'::jsonb),
('pa_jeans','pants','Jeans','basis',400,0,0,'{"c1":"#2d4a7a"}'::jsonb),
('pa_khaki','pants','Chino','basis',600,0,0,'{"c1":"#a88a5a"}'::jsonb),
('pa_white','pants','Weiß','basis',900,0,0,'{"c1":"#e9e6df"}'::jsonb),
('pa_red','pants','Bühnenrot','premier',1500,1,0,'{"c1":"#b3122e"}'::jsonb),
('pa_green','pants','Tannengrün','gala',1200,1,0,'{"c1":"#0f5132"}'::jsonb),
('pa_gold','pants','Goldlamé','masters',9000,2,0,'{"c1":"#c9a23a"}'::jsonb),
('sx_white','shoes','Weiße Sneaker','basis',0,0,0,'{"c1":"#f2f2f2","c2":"#1b1e24"}'::jsonb),
('sx_black','shoes','Schwarze Sneaker','basis',0,0,0,'{"c1":"#1b1d22","c2":"#e9e9e9"}'::jsonb),
('sx_red','shoes','Rote Kicks','basis',500,0,0,'{"c1":"#e0312f","c2":"#ffffff"}'::jsonb),
('sx_neon','shoes','Neon-Runner','premier',1200,1,0,'{"c1":"#2fe08b","c2":"#111111"}'::jsonb),
('sx_gala','shoes','Gala-Treter','gala',1600,1,0,'{"c1":"#b3122e","c2":"#ffffff"}'::jsonb),
('sx_gold','shoes','Goldene Treter','masters',8000,2,0,'{"c1":"#e7b83c","c2":"#3a2a08"}'::jsonb),
('hd_band','head','Stirnband','basis',300,0,0,'{"k":"band","c1":"#e0312f"}'::jsonb),
('hd_cap_black','head','Cap Schwarz','basis',450,0,0,'{"k":"cap","c1":"#1b1d22","c2":"#e0312f"}'::jsonb),
('hd_cap_green','head','Cap Oche-Grün','basis',450,0,0,'{"k":"cap","c1":"#138a52","c2":"#0b3d22"}'::jsonb),
('hd_beanie','head','Wollmütze','nordic',700,0,0,'{"k":"beanie","c1":"#1f4fd1","c2":"#ffd23c"}'::jsonb),
('hd_phones','head','Kopfhörer','premier',2500,1,0,'{"k":"phones","c1":"#22262e"}'::jsonb),
('hd_santa','head','Weihnachtsmütze','gala',1500,1,0,'{"k":"santa","c1":"#c41a32"}'::jsonb),
('hd_crown','head','Krone','masters',25000,3,15,'{"k":"crown","c1":"#f5b93d"}'::jsonb),
('ac_wrist','acc','Schweißbänder','basis',300,0,0,'{"k":"wrist","c1":"#ffffff"}'::jsonb),
('ac_chain','acc','Goldkette','premier',3500,1,0,'{"k":"chain","c1":"#f5b93d"}'::jsonb),
('ac_medal','acc','Siegermedaille','masters',12000,2,0,'{"k":"medal","c1":"#f5b93d"}'::jsonb)
on conflict (id) do update set price=excluded.price,name=excluded.name,data=excluded.data;

insert into public.inventory(player,item) select p.id,i.id from public.profiles p cross join public.items i where i.price=0 on conflict do nothing;
update public.profiles set loadout = loadout || jsonb_build_object('pants', coalesce(loadout->>'pants','pa_dark'), 'shoes', coalesce(loadout->>'shoes','sx_white'));

create or replace function public.set_loadout(p jsonb)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := auth.uid(); k text; v text; lo jsonb;
begin
  select loadout into lo from public.profiles where id = uid;
  for k, v in select key, value #>> '{}' from jsonb_each(p) loop
    if k not in ('shirt','flight','board','title','frame','voice','cel','pants','shoes','head','acc') then continue; end if;
    if v is null then if k in ('title','frame','voice','head','acc') then lo := lo || jsonb_build_object(k, null); end if; continue; end if;
    if not exists(select 1 from public.inventory i join public.items it on it.id = i.item where i.player = uid and i.item = v and it.type = k) then
      raise exception 'Gegenstand % nicht im Besitz', v; end if;
    lo := lo || jsonb_build_object(k, v);
  end loop;
  update public.profiles set loadout = lo where id = uid;
  return lo;
end $function$;

create or replace function public.create_profile(p_username text, p_avatar jsonb, p_pin text, p_shirt text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if exists(select 1 from public.profiles where lower(username) = lower(trim(p_username)) and id <> uid) then raise exception 'Name vergeben'; end if;
  insert into public.profiles(id, username, avatar, pin_hash, loadout)
  values (uid, trim(p_username), coalesce(p_avatar,'{}'::jsonb),
          case when p_pin ~ '^\d{4}$' then extensions.crypt(p_pin, extensions.gen_salt('bf')) end,
          jsonb_build_object('shirt', coalesce(p_shirt,'sh_black'), 'flight','fl_basic','board','bd_classic','title',null,'pants','pa_dark','shoes','sx_white'))
  on conflict (id) do update set username = excluded.username, avatar = excluded.avatar;
  insert into public.inventory(player, item) select uid, id from public.items where price = 0 on conflict do nothing;
  if not exists(select 1 from public.ledger where player = uid and reason = 'Willkommen') then
    insert into public.ledger(player, amount, reason) values (uid, 300, 'Willkommen');
  end if;
  return public.get_me();
end $function$;
