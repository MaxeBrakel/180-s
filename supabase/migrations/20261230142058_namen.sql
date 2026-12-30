-- 180's: Unpassende und zu kurze Spielernamen. Eingespielt am 30.12.2026.
-- WAS     Neue Namen brauchen 3 bis 16 Zeichen, davon 2 Buchstaben, und nicht nur dasselbe Zeichen. Dazu kommt eine Liste gesperrter Namen.
-- LISTE   Steht nur in der Tabelle namen_sperre, NIE im Repo, auch nicht in Tests. Ohne Einträge gelten nur die Regeln zur Form. Eintragen direkt am Server, nicht als Migration.
-- TRIKOT  Der Name auf dem Trikot (Figur-Feld tr und ts) läuft bei jeder Änderung durch dieselbe Liste, auf allen Wegen. Passt er nicht, wird nur er geleert. Schon gespeicherte Trikots bleiben, bis sie geändert werden.
-- STATION Ein unpassender Name einer neuen Spielstation wird zu „Spielstation“.
-- ALTE    Wer schon ein Konto hat, behält seinen Namen und kann die Figur weiter speichern. Geprüft wird erst ein neuer Name.
-- WO      create_profile (Anlegen und Umbenennen) und register_account (davor, sonst bliebe ein Konto ohne Profil zurück).
-- PRÜFEN  supabase/nachbau.sh namen_test.sql
-- ZURÜCK  supabase/namen_zurueck.sql
create table public.namen_sperre(
  wort text not null,
  -- teil: überall im Namen. wort: nur als eigenes Wort. ganz: nur der ganze Name. zahl: Ziffernfolge. zeichen: einzelnes Zeichen. frei: harmloses Wort, das zufällig etwas Gesperrtes enthält
  art text not null check (art in ('teil','wort','ganz','zahl','zeichen','frei')),
  -- Vorbehalten, nicht anstößig (wie Namen von Betreuern): gilt nur für Spielernamen, auf dem Trikot ist es erlaubt
  amt boolean not null default false,
  primary key (wort, art),
  check (case art when 'zahl' then wort ~ '^[0-9]{2,}$' when 'zeichen' then length(wort) between 1 and 4 when 'ganz' then wort ~ '^[a-z0-9]{2,}$' when 'frei' then wort ~ '^[a-z]+( [a-z]+)*$' else wort ~ '^[a-z]{2,}$' end));
alter table public.namen_sperre enable row level security;
revoke all on public.namen_sperre from public, anon, authenticated;

-- Name in einfacher Schreibweise: kleine lateinische Buchstaben und Ziffern, Leerzeichen, für andere Trennzeichen ein Punkt.
-- Fremde Schriftzeichen, die aussehen wie lateinische, werden zu diesen. ae: Umlaute als ae, oe, ue, sonst als a, o, u
create function public._name_glatt(t text, ae boolean) returns text language plpgsql immutable set search_path to '' as $$
declare x text := lower(normalize(t, NFC));
begin
  if ae then x := replace(replace(replace(x,'ä','ae'),'ö','oe'),'ü','ue'); end if;
  x := lower(normalize(x, NFKD));
  x := regexp_replace(x, '[\u0300-\u036F\u0483-\u0489\u1AB0-\u1AFF\u1DC0-\u1DFF\u200B-\u200F\u2060-\u2069\u20D0-\u20FF\uFE00-\uFE0F\uFEFF\u00AD]', '', 'g');
  x := replace(replace(replace(x,'ß','ss'),'æ','ae'),'œ','oe');
  x := translate(x, 'авсԁеғɡнһіїјкӏморԛѕтуүѵԝхзбгцияոпьαβεϲδηικλμνορστυωχγζłøđħıɪȷŋɑəɛɔʀʏʙᴀᴄᴅᴇɢʜᴊᴋʟᴍɴᴏᴘᴛᴜᴠᴡᴢꜱƒ¥¢€@',
                       'abcdefghhiijklmopqstyyvwxebruurnnbabecdniklmvopotuwxyzlodhiijnaeeorybacdeghjklmnoptuvwzsfycea');
  x := translate(x, '🇦🇧🇨🇩🇪🇫🇬🇭🇮🇯🇰🇱🇲🇳🇴🇵🇶🇷🇸🇹🇺🇻🇼🇽🇾🇿', 'abcdefghijklmnopqrstuvwxyz');
  x := translate(x, '🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉', 'abcdefghijklmnopqrstuvwxyz');
  return regexp_replace(regexp_replace(x, '#', '*', 'g'), '[^a-z0-9$!|+* ]', '.', 'g');
end $$;

-- Suchmuster zu einem Eintrag. Jeder Buchstabe darf öfter kommen und als Ziffer geschrieben sein, ein Selbstlaut auch als Stern
create function public._name_muster(wort text, art text) returns text language plpgsql immutable set search_path to '' as $$
declare s text := case art when 'teil' then '[ .*]*' else '[.*]*' end; m text := ''; r record; k text;
begin
  for r in select (regexp_matches(wort, '((.)\2*)', 'g'))[1] lauf loop
    k := case left(r.lauf,1) when 'a' then '[a4*]' when 'b' then '[b8]' when 'e' then '[e3*]' when 'g' then '[g69]' when 'i' then '[i1!|*]' when 'l' then '[l1|]' when 'o' then '[o0*]'
      when 's' then '[s5$]' when 't' then '[t7+]' when 'u' then '[uv*]' when 'z' then '[z2]' else left(r.lauf,1) end;
    m := m || case when m = '' then '' else s end || k || '(?:' || s || k || ')' || case when length(r.lauf) = 1 then '*' else '{' || length(r.lauf) - 1 || ',}' end;
  end loop;
  return case art when 'teil' then '(?:^|[ .])' || m || '|' || replace(m, s, '') when 'wort' then '(?:^|[^a-z])' || m || '(?:$|[^a-z])' else '^[^a-z]*' || m || '[^a-z]*$' end;
end $$;

-- Steht der Name auf der Liste? mit_amt: auch die vorbehaltenen
create function public._name_gesperrt(n text, mit_amt boolean) returns boolean language plpgsql stable security definer set search_path to '' as $$
declare roh text := normalize(n, NFC); x text; t text[] := '{}'; r record; z text;
begin
  if exists(select 1 from public.namen_sperre where art = 'zeichen' and position(wort in roh) > 0) then return true; end if;
  z := public._name_glatt(roh, false);
  if exists(select 1 from public.namen_sperre where art = 'ganz' and (mit_amt or not amt) and wort ~ '[0-9]' and wort = regexp_replace(z,'[^a-z0-9]','','g')) then return true; end if;
  if exists(select 1 from regexp_matches(z, '[0-9](?:[ .*]*[0-9])*', 'g') m join public.namen_sperre s on s.art = 'zahl' and s.wort = regexp_replace(m[1],'[^0-9]','','g')) then return true; end if;
  -- Vier Lesarten: Umlaute auf zwei Arten, und mit oder ohne Trennung zwischen klein und GROSS
  for x in select distinct public._name_glatt(w, ae) from unnest(array[roh, regexp_replace(roh,'([[:lower:]])([[:upper:]])','\1 \2','g')]) w, unnest(array[true,false]) ae loop
    -- Reine Zahlen und Zahlen am Ende sind keine Buchstaben: Jahrgang und Rückennummer bleiben harmlos
    x := regexp_replace(x, '(^|[^a-z0-9$!|+])[0-9]{2,}(?=$|[^a-z0-9$!|+])', '\1~', 'g');
    x := regexp_replace(x, '([a-z]{2,})(?:[0-9]{2,}|[126-9])(?=$|[^a-z0-9$!|+])', '\1~', 'g');
    for r in select wort from public.namen_sperre where art = 'frei' and position(wort in x) > 0 order by length(wort) desc loop
      x := regexp_replace(x, '(^|[^a-z])' || r.wort || '(?=$|[^a-z])', '\1~', 'g'); end loop;
    -- Einzeln gesetzte Buchstaben (s o) wieder zusammenziehen
    t := t || x || regexp_replace(x, '(?<![a-z0-9$!|+])([a-z0-9$!|+])[ .*]+(?=[a-z0-9$!|+](?![a-z0-9$!|+]))', '\1', 'g');
  end loop;
  return exists(select 1 from public.namen_sperre s, unnest(t) y where s.art in ('teil','wort','ganz') and (mit_amt or not s.amt) and s.wort !~ '[0-9]' and y ~ public._name_muster(s.wort, s.art));
end $$;

-- Stimmt die Form? Ohne Liste, kostet fast nichts. Leer heißt: alles gut
create function public._name_form(n text) returns text language plpgsql immutable set search_path to '' as $$
declare c text := lower(regexp_replace(n,'[^[:alnum:]]','','g'));
begin
  if n is null or length(n) < 3 then return 'Der Name braucht mindestens 3 Zeichen.'; end if;
  if length(n) > 16 then return 'Der Name darf höchstens 16 Zeichen haben.'; end if;
  if length(regexp_replace(n,'[^[:alpha:]]','','g')) < 2 or replace(c, left(c,1), '') = '' then return 'Dieser Name geht nicht. Nimm bitte einen anderen.'; end if;
  return null;
end $$;
-- Form und Liste. Warum ein Name gesperrt ist, verrät die Antwort nie
create function public._name_fehler(n text) returns text language plpgsql stable security definer set search_path to '' as $$
declare f text := public._name_form(n);
begin
  if f is null and public._name_gesperrt(n, true) then f := 'Dieser Name geht nicht. Nimm bitte einen anderen.'; end if;
  return f;
end $$;
-- Ein Trikot als Text, wie in js/trikot.js: Feld 15 ist die Nummer, der Name steht nach dem letzten Strich. Bis auf einen gesperrten Namen bleibt alles gleich
create function public._trikot_sauber(t text) returns text language plpgsql stable security definer set search_path to '' as $$
declare roh text := substring(t from '[^|]*$'); n text := trim(left(trim(regexp_replace(regexp_replace(normalize(roh,NFC),'[^[:alnum:] .''&-]','','g'),'\s+',' ','g')),12)); z text := substring(split_part(t,'|',15) from '^[0-9]{1,3}$');
begin
  if n <> '' and (public._name_gesperrt(n, false) or z is not null and public._name_gesperrt(n||' '||z, false)) then return left(t, length(t) - length(roh)); end if;
  return t;
end $$;
-- Läuft bei create_profile und beim direkten Schreiben der Figur. Trikots, die genauso schon gespeichert sind, werden nicht noch einmal geprüft
create function public._figur_pruefen() returns trigger language plpgsql security definer set search_path to '' as $$
declare da text[] := '{}';
begin
  if tg_op = 'INSERT' then
    -- create_profile versucht erst insert und dann update. Gibt es das Profil schon, prüft der zweite Lauf
    if exists(select 1 from public.profiles where id = new.id) then return new; end if;
  else
    if new.avatar is not distinct from old.avatar then return new; end if;
    if jsonb_typeof(old.avatar) = 'object' then
      da := array[old.avatar->>'tr'];
      if jsonb_typeof(old.avatar->'ts') = 'array' then da := da || array(select jsonb_array_elements_text(old.avatar->'ts')); end if;
    end if;
  end if;
  -- Zu große oder kaputte Figuren lehnt danach profiles_avatar_groesse ab
  if jsonb_typeof(new.avatar) is distinct from 'object' or octet_length(new.avatar::text) > 4096 then return new; end if;
  if jsonb_typeof(new.avatar->'tr') = 'string' and array_position(da, new.avatar->>'tr') is null then new.avatar := jsonb_set(new.avatar, '{tr}', to_jsonb(public._trikot_sauber(new.avatar->>'tr'))); end if;
  -- Die App kennt höchstens drei gespeicherte Trikots
  if jsonb_typeof(new.avatar->'ts') = 'array' then new.avatar := jsonb_set(new.avatar, '{ts}', coalesce((select jsonb_agg(case when jsonb_typeof(v) = 'string' and array_position(da, v#>>'{}') is null then to_jsonb(public._trikot_sauber(v#>>'{}')) else v end order by i)
    from jsonb_array_elements(new.avatar->'ts') with ordinality e(v,i) where i <= 3),'[]'::jsonb)); end if;
  return new;
end $$;
create trigger figur_pruefen before insert or update of avatar on public.profiles for each row execute function public._figur_pruefen();
revoke all on function public._name_glatt(text,boolean), public._name_muster(text,text), public._name_gesperrt(text,boolean), public._name_form(text), public._name_fehler(text), public._trikot_sauber(text), public._figur_pruefen() from public, anon, authenticated;

create or replace function public.create_profile(p_username text, p_avatar jsonb, p_pin text, p_shirt text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); n text := trim(regexp_replace(left(p_username,200),'[<>"&`[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u2800\u3164\uFFA0]','','g')); alt text; fehl text;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  -- Wer seinen Namen nicht ändert, behält ihn, auch wenn er älter ist als diese Regeln. So geht das Speichern der Figur weiter
  select username into alt from public.profiles where id = uid;
  if alt is not null and p_username = alt then n := alt; else fehl := public._name_fehler(n); if fehl is not null then raise exception '%', fehl; end if; end if;
  if exists(select 1 from public.profiles where lower(username) = lower(n) and id <> uid)
    or exists(select 1 from auth.users where email = public.account_email(n) and id <> uid) then raise exception 'Name vergeben'; end if;
  insert into public.profiles(id, username, avatar, pin_hash, loadout)
  values (uid, n, coalesce(p_avatar,'{}'::jsonb),
          case when p_pin ~ '^\d{4}$' then extensions.crypt(p_pin, extensions.gen_salt('bf')) end,
          jsonb_build_object('shirt', coalesce((select id from public.items where id = p_shirt and type = 'shirt'),'sh_black'), 'flight','fl_basic','board','bd_classic','title',null,'pants','pa_dark','shoes','sx_white'))
  on conflict (id) do update set username = excluded.username, avatar = excluded.avatar;
  insert into public.inventory(player, item) select uid, id from public.items where price = 0 on conflict do nothing;
  perform 1 from public.profiles where id = uid for no key update;
  if not exists(select 1 from public.ledger where player = uid and reason = 'Willkommen') then
    insert into public.ledger(player, amount, reason) values (uid, 300, 'Willkommen');
  end if;
  return public.get_me();
end $$;

create or replace function public.register_account(p_username text, p_password text, p_email text default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare n text := trim(p_username); em text; uid uuid := gen_random_uuid(); real boolean := false; ip0 text; r record; fehl text;
begin
  -- Auch unsichtbare Zeichen, die als Buchstabe gelten: create_profile nimmt sie heraus, der Name wäre dort plötzlich ein anderer
  if n !~ '^[[:alnum:]äöüÄÖÜß _.-]+$' or n ~ '[<>"&`[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u2800\u3164\uFFA0]' then return jsonb_build_object('error','Bitte nur Buchstaben, Zahlen, Leerzeichen, Punkt, Strich.'); end if;
  -- Gleiche Prüfung wie beim Profil, hier schon vorher: Sonst bliebe ein Konto ohne Profil zurück. Die Liste kommt erst nach der Bremse
  fehl := public._name_form(n); if fehl is not null then return jsonb_build_object('error',fehl); end if;
  if p_password is null or length(p_password) < 6 then return jsonb_build_object('error','Das Passwort braucht mindestens 6 Zeichen.'); end if;
  if octet_length(p_password) > 72 then return jsonb_build_object('error','Das Passwort ist zu lang.'); end if;
  if length(p_email) > 200 then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
  begin ip0 := nullif(nullif(current_setting('request.headers',true),'')::json->>'cf-connecting-ip',''); exception when others then ip0 := null; end;
  if ip0 is not null then ip0 := left(encode(sha256(convert_to('180'||ip0,'UTF8')),'hex'),24); perform pg_advisory_xact_lock(hashtextextended(ip0,182)); end if;
  delete from public.signup_log where at < now() - interval '2 days';
  select count(*) filter (where art='neu' and at > now() - interval '10 minutes') alle, count(*) filter (where ip=ip0 and art='neu' and at > now() - interval '1 hour') std,
    count(*) filter (where ip=ip0 and art='neu' and at > now() - interval '1 day') tag, count(*) filter (where ip=ip0 and art='treffer' and at > now() - interval '1 hour') tr into r from public.signup_log;
  if r.alle >= (case when ip0 is null then 40 else 120 end) or r.std >= 15 or r.tag >= 30 or r.tr >= 20 then return jsonb_build_object('error','Gerade zu viele neue Konten. Bitte später nochmal.'); end if;
  -- Eine Ablehnung zählt wie ein vergebener Name mit, sonst ließe sich die Liste ohne Konto beliebig oft abfragen
  if public._name_gesperrt(n, true) then fehl := 'Dieser Name geht nicht. Nimm bitte einen anderen.';
  elsif exists(select 1 from public.profiles where lower(username) = lower(n)) or exists(select 1 from auth.users where email = public.account_email(n)) then fehl := 'Den Namen gibt es schon.'; end if;
  if fehl is null and nullif(trim(p_email),'') is not null then
    em := lower(trim(p_email));
    if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or em like '%@spieler.invalid' then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
    if exists(select 1 from auth.users where email = em) then fehl := 'Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.'; end if;
    real := true;
  else em := coalesce(em, public.account_email(n)); end if;
  if fehl is not null then insert into public.signup_log(ip,art) values (ip0,'treffer'); return jsonb_build_object('error',fehl); end if;
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
  values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf',10)),now(),
         '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('username',n), now(), now(),'','','','');
  insert into auth.identities(id,user_id,provider_id,provider,identity_data,created_at,updated_at,last_sign_in_at)
  values(gen_random_uuid(),uid,uid::text,'email',jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),now(),now(),now());
  insert into public.signup_log(ip) values (ip0);
  return jsonb_build_object('email',em,'real',real);
end $$;

create or replace function public.register_station(p_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare sid uuid; n text := trim(left(regexp_replace(left(p_name,200),'[<>"&`[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]','','g'),40));
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select id into sid from public.stations where owner = auth.uid() order by created_at limit 1;
  if sid is null and public._name_gesperrt(n, false) then n := null; end if;
  if sid is null then insert into public.stations(owner, name) values (auth.uid(), coalesce(nullif(n,''),'Spielstation')) returning id into sid; end if;
  insert into public.station_sessions(station, player, expires) values (sid, auth.uid(), now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return sid;
end $$;
