create table public.cam_uploads(
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  device text check (device is null or length(device)<300),
  cal jsonb,
  frame text check (frame is null or octet_length(frame)<700000),
  shots jsonb not null check (jsonb_typeof(shots)='array' and octet_length(shots::text)<3000000),
  n int, nfix int, note text check (note is null or length(note)<1000)
);
alter table public.cam_uploads enable row level security;
create policy cam_uploads_insert on public.cam_uploads for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
-- Schutz: höchstens 20 Uploads pro Stunde je Konto, 40 pro Stunde ohne Konto
create or replace function public.cam_uploads_limit() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.user_id is not null then
    if (select count(*) from cam_uploads where user_id=new.user_id and created_at>now()-interval '1 hour')>=20 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  else
    if (select count(*) from cam_uploads where user_id is null and created_at>now()-interval '1 hour')>=40 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.cam_uploads_limit() from public, anon, authenticated;
create trigger cam_uploads_limit before insert on public.cam_uploads for each row execute function public.cam_uploads_limit();
