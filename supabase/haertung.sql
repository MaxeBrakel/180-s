-- 180's: Server-Korrekturen, eingespielt am 24.12.2026 (Migrationen haertung_1_spiele, haertung_2_konten_bilder). Block 5 noch nicht, Block 13 ist ersetzt.
-- Lokal gegen einen Nachbau der Live-Datenbank getestet (Postgres 16, live läuft 17). Jeder Block steht für sich, Ausnahme:
-- Block 2 und 4 brauchen Block 1. Reihenfolge ist egal, sonst von oben nach unten. Mehrfaches Einspielen schadet nicht.
-- BLOCK 5 ist abgeschaltet, erst muss die App geändert werden (siehe dort). Block 13 ist durch spiele_sperre.sql ersetzt (eingespielt 29.12.2026).
-- Zurücknehmen: siehe Zeile ZURÜCK je Block. Der alte Quelltext aller ersetzten Funktionen liegt in alt_funktionen.sql daneben.

------------------------------------------------------------------------------
-- BLOCK 1  Hilfsfunktionen (Zahlen und Statistik säubern)
-- WAS     Nur Zahlen im erlaubten Bereich, nur bekannte Felder, kurze Texte.
-- WARUM   Grundlage für Block 2 und 4. App merkt nichts.
-- ZURÜCK  erst Block 2 und 4 zurücknehmen, dann drop function public._su_rein(jsonb,int,int), public._zahl(jsonb,numeric,numeric,int);
------------------------------------------------------------------------------
create or replace function public._zahl(j jsonb, lo numeric, hi numeric, stellen int default 0) returns jsonb
language sql immutable set search_path to '' as $$
  select case when jsonb_typeof(j)='number' then to_jsonb(least(hi,greatest(lo,trunc((j#>>'{}')::numeric,stellen)))) end $$;

-- nd: höchstens so viele Pfeile, nv: höchstens so viele Aufnahmen
create or replace function public._su_rein(su jsonb, nd int, nv int) returns jsonb
language plpgsql immutable set search_path to '' as $$
declare r jsonb; e jsonb;
begin
  if jsonb_typeof(su) is distinct from 'object' then return '{}'::jsonb; end if;
  r := jsonb_build_object(
    'thrown',public._zahl(su->'thrown',0,nd), 'xd',public._zahl(su->'xd',0,nd), 'pts',public._zahl(su->'pts',0,180::numeric*nv),
    'f9p',public._zahl(su->'f9p',0,180::numeric*nv), 'f9d',public._zahl(su->'f9d',0,nd),
    'v100',public._zahl(su->'v100',0,nv), 'v140',public._zahl(su->'v140',0,nv), 'v180',public._zahl(su->'v180',0,nv),
    'hiv',public._zahl(su->'hiv',0,180), 'coa',public._zahl(su->'coa',0,nd), 'coh',public._zahl(su->'coh',0,nd), 'hico',public._zahl(su->'hico',0,180),
    'legs',public._zahl(su->'legs',0,100000), 'legsw',public._zahl(su->'legsw',0,nv), 'best',public._zahl(su->'best',0,nd),
    'dbl',public._zahl(su->'dbl',0,nd), 'trip',public._zahl(su->'trip',0,nd), 'bull',public._zahl(su->'bull',0,nd), 't20',public._zahl(su->'t20',0,nd),
    'marks',public._zahl(su->'marks',0,3::numeric*nd), 'rounds',public._zahl(su->'rounds',0,100000), 'avg',public._zahl(su->'avg',0,180,2));
  if jsonb_typeof(su->'multi')='boolean' then r := r || jsonb_build_object('multi',su->'multi'); end if;
  if jsonb_typeof(su->'label')='string' then r := r || jsonb_build_object('label',left(su->>'label',80)); end if;
  if jsonb_typeof(su->'vb')='array' and jsonb_array_length(su->'vb')=7 then
    r := r || jsonb_build_object('vb',(select jsonb_agg(coalesce(public._zahl(v,0,nv),'0'::jsonb) order by o) from jsonb_array_elements(su->'vb') with ordinality x(v,o))); end if;
  e := su->'res';
  if jsonb_typeof(e)='object' and e->>'key' ~ '^\w{1,24}$' then
    r := r || jsonb_build_object('res',jsonb_build_object('key',e->>'key','v',public._zahl(e->'v',-100000,100000,2),'txt',left(e->>'txt',80),
      'lo',case when jsonb_typeof(e->'lo')='boolean' then e->'lo' end)); end if;
  return jsonb_strip_nulls(r);
end $$;
revoke all on function public._zahl(jsonb,numeric,numeric,int), public._su_rein(jsonb,int,int) from public,anon,authenticated;

------------------------------------------------------------------------------
-- BLOCK 2  submit_match mit Türsteher (WICHTIGSTER BLOCK)
-- WAS     Die bisherige Funktion bleibt unverändert und heißt innen _submit_match_kern. Davor prüft eine neue submit_match: Größe, höchstens
--         16 Spieler und 8000 Pfeile, Zahlen in echten Grenzen, Bot-Stufe 1 bis 20, höchstens 60 Spiele je Stunde und 400 am Tag, jeder Spieler nur einmal.
--         Spieler werden während der Abrechnung gesperrt, damit gleichzeitige Aufrufe nicht doppelt zahlen.
-- WARUM   Heute (lokal belegt): ein Aufruf druckt 30 Millionen Münzen (legsw, bot). Mit einem eingecheckten Freund kann man dessen
--         Erfahrung auf minus 2 Millionen setzen, und ein kaputtes avg macht sein Konto dauerhaft unladbar (get_me bricht ab).
-- APP     Merkt nichts bei echten Spielen. Beim Stundenlimit steht absichtlich „Verbindung“ in der Meldung: js/cloud.js behält das Spiel dann
--         in der Warteschlange statt es zu löschen. Doppelt gesendete Spiele liefern jetzt players:[], bisher warf flush() dabei einen Fehler.
-- GRENZE  Wer die App nachbaut, kann weiter glaubwürdige Spiele erfinden. Erfolge zahlen so einmalig noch zehntausende Münzen.
-- ZURÜCK  drop function public.submit_match(jsonb); alter function public._submit_match_kern(jsonb) rename to submit_match;
--         grant execute on function public.submit_match(jsonb) to authenticated;
------------------------------------------------------------------------------
do $$ begin
  if to_regprocedure('public._submit_match_kern(jsonb)') is null then alter function public.submit_match(jsonb) rename to _submit_match_kern; end if;
end $$;
revoke all on function public._submit_match_kern(jsonb) from public,anon,authenticated;
create index if not exists matches_created_by_ended on public.matches(created_by, ended_at);

create or replace function public.submit_match(p jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); cid text := p->>'client_id'; m record; pl jsonb; neu jsonb := '[]'::jsonb; ids uuid[] := '{}'; pid uuid; nd int; nv int; ges int := 0; bot boolean;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if octet_length(p::text) > 1000000 then raise exception 'Spiel zu groß'; end if;
  if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'players') is distinct from 'array' or jsonb_array_length(p->'players') not between 1 and 16
    or cid is null or length(cid) not between 6 and 80 or cid like 'import-%' or coalesce(p->>'mode','') !~ '^[a-z0-9_]{1,24}$' or p->>'mode' = 'import' then
    raise exception 'Ungültiges Ergebnis'; end if;
  -- dasselbe Spiel zweimal gleichzeitig: der zweite wartet und bekommt die Antwort „schon da“
  perform pg_advisory_xact_lock(hashtextextended(cid,180));
  select id, verified, cam_ratio into m from public.matches where client_id = cid;
  if found then return jsonb_build_object('match',m.id,'dup',true,'verified',m.verified,'cam_ratio',m.cam_ratio,'players','[]'::jsonb); end if;

  for pl in select value from jsonb_array_elements(p->'players') loop
    if jsonb_typeof(pl) is distinct from 'object' then raise exception 'Ungültiges Ergebnis'; end if;
    if jsonb_typeof(pl->'visits') is distinct from 'array' then pl := pl || '{"visits":[]}'::jsonb; end if;
    if exists(select 1 from jsonb_array_elements(pl->'visits') v where jsonb_typeof(v) is distinct from 'object' or jsonb_typeof(v->'darts') is distinct from 'array') then raise exception 'Ungültiges Ergebnis'; end if;
    select count(*), coalesce(sum(jsonb_array_length(v->'darts')),0) into nv, nd from jsonb_array_elements(pl->'visits') v;
    if exists(select 1 from jsonb_array_elements(pl->'visits') v where jsonb_array_length(v->'darts') > 9) then raise exception 'Ungültiges Ergebnis'; end if;
    ges := ges + nd; bot := pl->>'kind' = 'bot'; pid := case when not bot then nullif(pl->>'player','')::uuid end;
    if pid = any(ids) then pid := null; end if;
    if pid is not null then ids := ids || pid; end if;
    neu := neu || jsonb_build_array(jsonb_build_object('player',pid,'name',left(coalesce(pl->>'name','?'),24),
      'kind',case when bot then 'bot' when pid is not null then 'p' else 'g' end,
      'bot',case when bot then coalesce(public._zahl(pl->'bot',1,20),'1'::jsonb) end,
      'won',coalesce(pl->'won' = 'true'::jsonb,false),
      'summary',public._su_rein(pl->'summary',nv*3,nv),'visits',pl->'visits'));
  end loop;
  if ges > 8000 then raise exception 'Spiel zu groß'; end if;

  -- immer in derselben Reihenfolge sperren, damit sich zwei Aufrufe nicht gegenseitig blockieren
  perform 1 from public.profiles where id = any(ids || uid) order by id for no key update;
  if (select count(*) from public.matches where created_by = uid and mode <> 'import' and ended_at > now() - interval '1 hour') >= 60
    or (select count(*) from public.matches where created_by = uid and mode <> 'import' and ended_at > now() - interval '1 day') >= 400 then
    raise exception 'Zu viele Spiele auf einmal, Verbindung bitte später erneut versuchen'; end if;

  return public._submit_match_kern(jsonb_build_object('client_id',cid,'station',p->>'station','mode',p->>'mode','multi',coalesce(p->'multi' = 'true'::jsonb,false),
    'started',public._zahl(p->'started',0,(extract(epoch from now())*1000)::bigint),
    'opts',case when jsonb_typeof(p->'opts')='object' and octet_length((p->'opts')::text) < 2000 then p->'opts' else '{}'::jsonb end,'players',neu));
end $$;
revoke all on function public.submit_match(jsonb) from public,anon,authenticated;
grant execute on function public.submit_match(jsonb) to authenticated;

------------------------------------------------------------------------------
-- BLOCK 3  Tagesgrenze für Spiel-Münzen
-- WAS     Match, Training und Level-Aufstieg zahlen zusammen höchstens 6000 am Tag, wie ohne Konto (docs/muenzen.md). Einmaliges (Erfolge, erster
--         Bot-Sieg, Willkommen, Übernahme) und Aufgaben bleiben ausgenommen. Damit wird ein Neun-Darter nicht gekürzt, anders als im alten Vorschlag.
-- WARUM   Bisher halbiert der Server ab 2000 nur, nach oben ist alles offen.
-- APP     Nur wer an einem Tag über 6000 käme, bekommt weniger. Die Aufschlüsselung kann dann mehr zeigen, als gutgeschrieben wurde.
-- ZURÜCK  drop trigger ledger_tagesgrenze on public.ledger; drop function public._ledger_tagesgrenze();
------------------------------------------------------------------------------
create or replace function public._ledger_tagesgrenze() returns trigger language plpgsql security definer set search_path to '' as $$
declare s bigint;
begin
  if new.amount <= 0 or not (new.reason in ('Match','Training') or new.reason like 'Level %') then return new; end if;
  select coalesce(sum(amount),0) into s from public.ledger where player = new.player and amount > 0 and (reason in ('Match','Training') or reason like 'Level %')
    and created_at >= (public._today()::timestamp at time zone 'Europe/Berlin');
  if s >= 6000 then return null; end if;
  new.amount := least(new.amount, 6000 - s); return new;
end $$;
revoke all on function public._ledger_tagesgrenze() from public,anon,authenticated;
create or replace trigger ledger_tagesgrenze before insert on public.ledger for each row execute function public._ledger_tagesgrenze();

------------------------------------------------------------------------------
-- BLOCK 4  import_local: nur einmal, nur echte Zahlen
-- WAS     Der Merker „übernommen“ wird in einem Schritt geprüft und gesetzt. Statistik läuft durch Block 1. Artikel nur bis zum eigenen Level und bis
--         30.000 Münzen Gesamtwert, billigste zuerst.
-- WARUM   Zwei gleichzeitige Aufrufe zahlen heute doppelt. Eine erfundene Artikelliste schenkt den ganzen Shop (Krone für 25.000 lokal belegt).
-- APP     Wer lokal Artikel für über 30.000 Münzen besitzt, verliert beim Anlegen des Kontos die teuersten.
-- ZURÜCK  alte Fassung aus alt_funktionen.sql
------------------------------------------------------------------------------
create or replace function public.import_local(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); c int; x int; lv int; mid uuid;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if octet_length(p::text) > 100000 then raise exception 'Daten zu groß'; end if;
  c := coalesce((public._zahl(p->'coins',0,3000))::int,0); x := coalesce((public._zahl(p->'xp',0,20000))::int,0);
  update public.profiles set imported = true, xp = xp + x where id = uid and not imported returning public.level_of(xp) into lv;
  if not found then raise exception 'Schon übernommen'; end if;
  if c > 0 then insert into public.ledger(player, amount, reason) values (uid, c, 'Übernahme vom Gerät'); end if;
  insert into public.matches(client_id, created_by, mode, opts) values ('import-' || uid, uid, 'import', '{}'::jsonb) on conflict do nothing returning id into mid;
  if mid is not null then insert into public.match_players(match, idx, player, name, kind, summary)
    values (mid, 0, uid, 'Übernahme', 'p', public._su_rein(p->'summary',300000,100000)); end if;
  if jsonb_typeof(p->'own') = 'array' then
    insert into public.inventory(player, item) select uid, id from (
      select i.id, sum(i.price) over (order by i.price, i.id) s from public.items i
       where i.price is not null and i.min_level <= lv and i.id in (select jsonb_array_elements_text(p->'own'))) q where s <= 30000 on conflict do nothing;
  end if;
  return public.get_me();
end $$;

------------------------------------------------------------------------------
-- BLOCK 5  claim_bonus: kein Freigeld, keine Doppelzahlung
-- WAS     Zeile sperren. Tagesplan nur, wenn an dem Tag schon mindestens ein Spiel auf dem Server liegt. Serien-Erfolge nur mit genügend Tagesplänen, Coach-Erfolge
--         erst ab drei Spielen an zwei Tagen.
-- WARUM   Heute holt jeder mit zehn Aufrufen 5.200 Münzen und den Titel ti_pro, ohne einen Pfeil zu werfen. Zwei Aufrufe zugleich können doppelt zahlen.
-- ERST NACH APP-ÄNDERUNG EINSPIELEN: Wer am Tag nur ein Spiel macht, meldet den Plan heute VOR dessen Übertragung und bekäme die 100 Münzen nicht.
--         js/coach.js muss den Bonus nach submit_match melden (und bei Fehler wiederholen).
-- ACHTUNG Die ältere Fassung in supabase/proposals/ NICHT nehmen: Sie verlangt zwei übertragene Spiele. js/coach.js meldet den Plan aber vor dem letzten
--         Spiel (submit_match startet erst danach), ehrliche Spieler gingen leer aus. Deshalb hier bewusst milder: 1 Spiel, 5 statt 7, 22 statt 30 Tagespläne.
-- ZURÜCK  alte Fassung aus alt_funktionen.sql
------------------------------------------------------------------------------
/* ABGELÖST durch supabase/migrations/20270101080000_coach_bonus.sql, hier nicht mehr einschalten.
create or replace function public.claim_bonus(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); amt int; v_reason text; d text; k text; need int; g int; t int;
begin
  if uid is null then return jsonb_build_object('error','nicht angemeldet'); end if;
  perform 1 from public.profiles where id = uid for no key update;
  if not found then return jsonb_build_object('error','kein Profil'); end if;
  if p_key like 'plan:%' then
    d := substr(p_key, 6);
    if d not in (to_char(public._today(),'YYYY-MM-DD'), to_char(public._today()-1,'YYYY-MM-DD')) then return jsonb_build_object('error','abgelaufen'); end if;
    if not exists(select 1 from public.match_players mp join public.matches m on m.id = mp.match
      where mp.player = uid and m.mode <> 'import' and (m.ended_at at time zone 'Europe/Berlin')::date = d::date) then return jsonb_build_object('error','erst spielen'); end if;
    amt := 100; v_reason := 'Coach-Tagesplan '||d;
  elsif p_key like 'badge:%' then
    k := substr(p_key,7);
    amt := case k when 'plan1' then 150 when 'plan7' then 500 when 'plan30' then 2000 when 'fixdbl' then 400 when 'fix45' then 400
      when 'fixco' then 400 when 'fixtr' then 400 when 'form5' then 400 when 'quiz10' then 250 when 'seg60' then 300 end;
    if amt is null then return jsonb_build_object('error','unbekannt'); end if;
    v_reason := 'Coach-Erfolg '||k;
    select count(*), count(distinct (m.ended_at at time zone 'Europe/Berlin')::date) into g, t from public.match_players mp join public.matches m on m.id = mp.match where mp.player = uid and m.mode <> 'import';
    need := case k when 'plan7' then 5 when 'plan30' then 22 else 0 end;
    if (need > 0 and (select count(*) from public.ledger where player = uid and reason like 'Coach-Tagesplan %') < need)
      or (k in ('plan1','seg60') and g < 1) or (k in ('fixdbl','fix45','fixco','fixtr','form5') and (g < 3 or t < 2)) then return jsonb_build_object('error','noch nicht erreicht'); end if;
  else return jsonb_build_object('error','unbekannt'); end if;
  if exists(select 1 from public.ledger l where l.player = uid and l.reason = v_reason) then return jsonb_build_object('ok',false,'dup',true); end if;
  insert into public.ledger(player, amount, reason) values (uid, amt, v_reason);
  if k = 'plan30' then insert into public.inventory(player,item) values (uid,'ti_pro') on conflict do nothing; end if;
  return jsonb_build_object('ok',true,'amount',amt);
end $$;
*/

------------------------------------------------------------------------------
-- BLOCK 6  cam_uploads („An 180's senden“): Grenzen, die man nicht umgehen kann
-- WAS     Die Uhrzeit setzt immer der Server, dazu eine Gesamtgrenze von 60 MB. Fremde dürfen nur noch die Felder schreiben, die die App schickt.
-- WARUM   Heute kann jeder ohne Konto created_at selbst auf 2000 setzen. Damit greift das Stundenlimit nie, je Zeile gehen bis 3,7 MB durch, bis die Platte voll ist.
-- APP     Merkt nichts. Ist die Kiste voll, kommt die vorhandene Meldung „Zu viele Uploads“.
-- ZURÜCK  grant all on public.cam_uploads to anon,authenticated; Funktion cam_uploads_limit aus alt_funktionen.sql
------------------------------------------------------------------------------
create or replace function public.cam_uploads_limit() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  new.created_at := now();
  if pg_total_relation_size('public.cam_uploads') > 60000000 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  if new.user_id is not null then
    if (select count(*) from cam_uploads where user_id=new.user_id and created_at>now()-interval '1 hour')>=20 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  else
    if (select count(*) from cam_uploads where user_id is null and created_at>now()-interval '1 hour')>=40 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  end if;
  return new;
end $$;
revoke all on public.cam_uploads from anon,authenticated;
grant insert(user_id,device,cal,frame,shots,n,nfix,note) on public.cam_uploads to anon,authenticated;

------------------------------------------------------------------------------
-- BLOCK 7  submit_learning sperren
-- WARUM   Wird von der App nirgends aufgerufen, nimmt aber je Aufruf bis zu 12 MB an, beliebig oft.  APP merkt nichts.
-- ZURÜCK  grant execute on function public.submit_learning(uuid,jsonb) to authenticated;
------------------------------------------------------------------------------
revoke all on function public.submit_learning(uuid,jsonb) from public,anon,authenticated;

------------------------------------------------------------------------------
-- BLOCK 8  Profil: Figur begrenzen, Name säubern
-- WAS     Figur höchstens 4096 Byte (gilt auch für direktes Schreiben). Im Namen fallen < > " & ` und unsichtbare Zeichen weg. Trikot nur, wenn es das gibt.
--         Ein Name, mit dem sich schon ein anderes Konto anmeldet, gilt als vergeben, auch wenn dieses sich umbenannt hat.
-- WARUM   Heute nimmt der Server Figuren von mehreren MB an (5 MB lokal belegt), sie gehen an jede Spielstation. create_profile prüft Zeichen im Namen nicht.
-- ACHTUNG Der alte Vorschlag mit 1024 Byte ist zu knapp: Drei gespeicherte Trikots plus getragenes können ihn erreichen.
-- ZURÜCK  alter table public.profiles drop constraint profiles_avatar_groesse; alte create_profile aus alt_funktionen.sql
------------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_avatar_groesse;
alter table public.profiles add constraint profiles_avatar_groesse check (jsonb_typeof(avatar)='object' and octet_length(avatar::text) <= 4096) not valid;

create or replace function public.create_profile(p_username text, p_avatar jsonb, p_pin text, p_shirt text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); n text := trim(regexp_replace(left(p_username,200),'[<>"&`[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]','','g'));
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if n is null or length(n) not between 2 and 16 then raise exception 'Der Name braucht 2 bis 16 Zeichen'; end if;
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

------------------------------------------------------------------------------
-- BLOCK 9  PIN an der Spielstation
-- WAS     Zusätzlich höchstens 20 Fehlversuche am Tag je Spieler und 10 je Stunde für den, der tippt. Versuche für einen Spieler laufen nacheinander. Kein künstliches Warten.
-- WARUM   Bisher 480 Versuche am Tag je Spieler, mit gleichzeitigen Aufrufen mehr: eine vierstellige PIN fällt in Tagen. Das Warten (0,6 s) belegt Datenbank-Plätze.
-- APP     Dieselbe Antwortform, neue Texte. Nach zu vielen Fehlern geht der QR-Code weiter.
-- ZURÜCK  alte Fassung aus alt_funktionen.sql, Spalte von darf bleiben
------------------------------------------------------------------------------
alter table public.pin_fails add column if not exists von uuid;
create index if not exists pin_fails_von on public.pin_fails(von, at);
create or replace function public.checkin_pin(p_station uuid, p_username text, p_pin text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); pr public.profiles; n15 int; n24 int;
begin
  if not exists(select 1 from public.stations where id = p_station and owner = uid) then raise exception 'Keine eigene Station'; end if;
  if (select count(*) from public.pin_fails where von = uid and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('error','Zu viele Fehlversuche. Versuch es später nochmal oder nimm den QR-Code'); end if;
  select * into pr from public.profiles where lower(username) = lower(trim(p_username));
  if pr.id is null then return jsonb_build_object('error','Name oder PIN falsch'); end if;
  if not pg_try_advisory_xact_lock(hashtextextended(pr.id::text,181)) then return jsonb_build_object('error','Gerade läuft schon ein Versuch. Gleich nochmal'); end if;
  delete from public.pin_fails where at < now() - interval '2 days';
  select count(*) filter (where at > now() - interval '15 minutes'), count(*) filter (where at > now() - interval '1 day') into n15, n24 from public.pin_fails where player = pr.id;
  if n15 >= 5 or n24 >= 20 then return jsonb_build_object('error',case when n24 >= 20 then 'Zu viele Fehlversuche heute. Bitte per QR-Code einchecken' else 'Zu viele Fehlversuche. In 15 Minuten nochmal oder per QR einchecken' end); end if;
  if pr.pin_hash is null then return jsonb_build_object('error','Keine PIN gesetzt. Bitte per QR einchecken'); end if;
  if p_pin is null or pr.pin_hash <> extensions.crypt(p_pin, pr.pin_hash) then
    insert into public.pin_fails(player, von) values (pr.id, uid);
    return jsonb_build_object('error','Name oder PIN falsch'); end if;
  delete from public.pin_fails where player = pr.id and von = uid;
  insert into public.station_sessions(station, player, expires) values (p_station, pr.id, now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return public.get_profile(pr.id);
end $$;

------------------------------------------------------------------------------
-- BLOCK 10  Sammelbox
-- WAS     Löschen und Zählen nur noch angemeldet und nur mit der eigenen Nummer. Ein Bild darf höchstens 12-mal ersetzt werden. Ersetzen zählt nicht mehr doppelt.
--         sammel_hole wartet bei falschem Schlüssel nicht mehr.
-- WARUM   Die Spendernummer geht alle 3 Sekunden über den Kamera-Kanal (6 Ziffern, offen). Wer sie mitliest, kann heute alle Bilder des Spielers löschen.
--         Dauerndes Ersetzen bläht die Tabelle auf, ohne dass die Grenze es merkt. Das Warten in sammel_hole (0,5 s, ohne Konto aufrufbar) belegt die wenigen
--         Datenbank-Plätze: etwa 20 Aufrufe je Sekunde würden die App für alle anhalten (gerechnet, nicht ausprobiert).
-- APP     saWeg ruft vorher sammel_an auf, ist also angemeldet. Das Kamera-Handy ohne Konto lädt weiter hoch. tools/sammelbox.py läuft weiter.
-- ZURÜCK  supabase/sammelbox.sql ab „create function“ mit „create or replace“, danach die grants dort, Spalte mal darf bleiben
------------------------------------------------------------------------------
alter table public.sammel add column if not exists mal int not null default 1;
create or replace function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); alt int; m int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d) is distinct from 'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  perform pg_advisory_xact_lock(180180);
  select groesse,mal into alt,m from public.sammel where token=p_token and key=p_key;
  if m>=12 then return 'falsch'; end if; g:=g-coalesce(alt,0);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>380000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0),coalesce(sum(groesse) filter(where t>now()-interval '1 day'),0) into s,h from public.sammel where token=p_token;
  if s+g>300000000 then return 'voll'; end if;
  if h+g>150000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g+coalesce(alt,0),p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now(),mal=public.sammel.mal+1;
  return 'ok';
end $$;
create or replace function public.sammel_stand(p_token uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('n',count(*),'b',coalesce(sum(groesse),0)) from public.sammel where token=(select token from public.sammel_teil where token=p_token and player=auth.uid()) $$;
create or replace function public.sammel_weg(p_token uuid) returns int language plpgsql security definer set search_path to '' as $$
declare n int; begin
  if not exists(select 1 from public.sammel_teil where token=p_token and player=auth.uid()) then raise exception 'nicht deine Bilder'; end if;
  delete from public.sammel where token=p_token; get diagnostics n=row_count; return n; end $$;
create or replace function public.sammel_hole(p_key text,p_ab bigint default 0,p_n int default 20) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if p_key is null or not exists(select 1 from public.sammel_schluessel where bis>now() and hash=encode(sha256(convert_to(p_key,'UTF8')),'hex')) then raise exception 'kein Zugriff'; end if;
  return (select coalesce(jsonb_agg(x order by x.id),'[]'::jsonb) from (select id,left(encode(sha256(convert_to(token::text,'UTF8')),'hex'),8) wer,key,t,d from public.sammel where id>p_ab order by id limit least(p_n,50)) x);
end $$;
revoke all on function public.sammel_weg(uuid),public.sammel_stand(uuid) from public,anon;

------------------------------------------------------------------------------
-- BLOCK 11  Neues Konto: Grenze je Internetanschluss
-- WAS     Höchstens 15 Konten je Stunde und 30 am Tag je Anschluss, dazu 20 Treffer je Stunde auf vorhandene Namen oder E-Mails. Gesamtgrenze 120 statt 40 je 10 Minuten.
--         Die Adresse wird nur als Prüfsumme und höchstens 2 Tage gespeichert. Passwörter werden so stark verschlüsselt wie bei Supabase üblich (10 statt 6 Runden).
-- WARUM   Heute sperrt ein Einzelner mit 40 Aufrufen die Anmeldung für alle, und jeder kann ohne Konto unbegrenzt fragen, ob eine E-Mail hier ein Konto hat.
-- APP     Dieselben Antworten. Zehn Freunde im selben WLAN passen durch. Bis 72 Byte Passwort, mehr hat auch bisher nichts gebracht.
-- UNKLAR  Ob der Server die Adresse (cf-connecting-ip) bis in die Datenbank durchreicht, ließ sich nur lesend nicht prüfen. Fehlt sie, gilt die alte Gesamtgrenze von 40.
-- ZURÜCK  alte Fassung aus alt_funktionen.sql, Spalten dürfen bleiben
------------------------------------------------------------------------------
alter table public.signup_log add column if not exists ip text, add column if not exists art text not null default 'neu';
create index if not exists signup_log_at on public.signup_log(at);
create or replace function public.register_account(p_username text, p_password text, p_email text default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare n text := trim(p_username); em text; uid uuid := gen_random_uuid(); real boolean := false; ip0 text; r record; fehl text;
begin
  if n is null or length(n) < 2 or length(n) > 16 then return jsonb_build_object('error','Der Name braucht 2 bis 16 Zeichen.'); end if;
  if n !~ '^[[:alnum:]äöüÄÖÜß _.-]+$' then return jsonb_build_object('error','Bitte nur Buchstaben, Zahlen, Leerzeichen, Punkt, Strich.'); end if;
  if p_password is null or length(p_password) < 6 then return jsonb_build_object('error','Das Passwort braucht mindestens 6 Zeichen.'); end if;
  if octet_length(p_password) > 72 then return jsonb_build_object('error','Das Passwort ist zu lang.'); end if;
  if length(p_email) > 200 then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
  begin ip0 := nullif(nullif(current_setting('request.headers',true),'')::json->>'cf-connecting-ip',''); exception when others then ip0 := null; end;
  if ip0 is not null then ip0 := left(encode(sha256(convert_to('180'||ip0,'UTF8')),'hex'),24); perform pg_advisory_xact_lock(hashtextextended(ip0,182)); end if;
  delete from public.signup_log where at < now() - interval '2 days';
  select count(*) filter (where art='neu' and at > now() - interval '10 minutes') alle, count(*) filter (where ip=ip0 and art='neu' and at > now() - interval '1 hour') std,
    count(*) filter (where ip=ip0 and art='neu' and at > now() - interval '1 day') tag, count(*) filter (where ip=ip0 and art='treffer' and at > now() - interval '1 hour') tr into r from public.signup_log;
  if r.alle >= (case when ip0 is null then 40 else 120 end) or r.std >= 15 or r.tag >= 30 or r.tr >= 20 then return jsonb_build_object('error','Gerade zu viele neue Konten. Bitte später nochmal.'); end if;
  if exists(select 1 from public.profiles where lower(username) = lower(n)) or exists(select 1 from auth.users where email = public.account_email(n)) then fehl := 'Den Namen gibt es schon.'; end if;
  if fehl is null and nullif(trim(p_email),'') is not null then
    em := lower(trim(p_email));
    if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or em like '%@spieler.invalid' then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
    if exists(select 1 from auth.users where email = em) then fehl := 'Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.'; end if;
    real := true;
  else em := public.account_email(n); end if;
  if fehl is not null then insert into public.signup_log(ip,art) values (ip0,'treffer'); return jsonb_build_object('error',fehl); end if;
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
  values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf',10)),now(),
         '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('username',n), now(), now(),'','','','');
  insert into auth.identities(id,user_id,provider_id,provider,identity_data,created_at,updated_at,last_sign_in_at)
  values(gen_random_uuid(),uid,uid::text,'email',jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),now(),now(),now());
  insert into public.signup_log(ip) values (ip0);
  return jsonb_build_object('email',em,'real',real);
end $$;

------------------------------------------------------------------------------
-- BLOCK 12  Tagesaufgaben: zwei gleichzeitige Aufrufe stören sich nicht mehr
-- WARUM   Öffnen zwei Geräte morgens zugleich die App, bricht get_me bei einem ab (doppelter Schlüssel).  APP merkt nichts.
-- ZURÜCK  alte Fassung aus alt_funktionen.sql
------------------------------------------------------------------------------
create or replace function public._ensure_quests(p uuid) returns void language plpgsql security definer set search_path to '' as $$
declare dper text := 'D' || to_char(public._today(),'YYYY-MM-DD'); wper text := 'W' || to_char(public._today(),'IYYY-IW');
begin
  if not exists(select 1 from public.player_quests where player = p and period = dper) then
    insert into public.player_quests(player, period, quest)
      select p, dper, id from public.quest_defs where kind = 'day' order by md5(p::text || dper || id) limit 3 on conflict do nothing;
  end if;
  if not exists(select 1 from public.player_quests where player = p and period = wper) then
    insert into public.player_quests(player, period, quest)
      select p, wper, id from public.quest_defs where kind = 'week' order by md5(p::text || wper || id) limit 3 on conflict do nothing;
  end if;
end $$;

------------------------------------------------------------------------------
-- BLOCK 13  WAHLWEISE, auskommentiert: Spiele nur für Beteiligte lesbar. ERSETZT durch spiele_sperre.sql
-- WARUM   Heute liest jeder Angemeldete alle Spiele, Pfeile und frei getippte Gastnamen aller Leute. Für einen Freundeskreis vertretbar, für Fremde nicht.
-- APP     js/cloud.js liest nur eigene Spiele samt Mitspielern, das bleibt. Kommt später eine Rangliste, braucht sie eine eigene Funktion.
-- ZURÜCK  die drei Regeln wieder mit using(true) anlegen
------------------------------------------------------------------------------
-- create or replace function public._meine_spiele() returns setof uuid language sql stable security definer set search_path to '' as $$
--   select match from public.match_players where player = auth.uid() union select id from public.matches where created_by = auth.uid() $$;
-- revoke all on function public._meine_spiele() from public,anon; grant execute on function public._meine_spiele() to authenticated;
-- alter policy "matches lesen" on public.matches using (id in (select public._meine_spiele()));
-- alter policy "match_players lesen" on public.match_players using (match in (select public._meine_spiele()));
-- alter policy "throws lesen" on public.throws using (match in (select public._meine_spiele()));
