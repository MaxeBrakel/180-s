
create extension if not exists pgcrypto with schema extensions;

create table public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 2 and 16),
  pin_hash text,
  avatar jsonb not null default '{}'::jsonb,
  loadout jsonb not null default '{}'::jsonb,
  xp int not null default 0,
  imported boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index profiles_username_lower on public.profiles (lower(username));

create table public.stations(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'Spielstation',
  created_at timestamptz not null default now()
);
create table public.station_sessions(
  station uuid not null references public.stations(id) on delete cascade,
  player uuid not null references public.profiles(id) on delete cascade,
  expires timestamptz not null,
  primary key(station, player)
);
create table public.checkin_tokens(
  token text primary key,
  station uuid not null references public.stations(id) on delete cascade,
  expires timestamptz not null
);

create table public.matches(
  id uuid primary key default gen_random_uuid(),
  client_id text not null unique,
  station uuid references public.stations(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  mode text not null,
  opts jsonb not null default '{}'::jsonb,
  verified boolean not null default false,
  cam_ratio real not null default 0,
  started_at timestamptz,
  ended_at timestamptz not null default now()
);
create table public.match_players(
  match uuid not null references public.matches(id) on delete cascade,
  idx int not null,
  player uuid references public.profiles(id) on delete set null,
  name text not null,
  kind text not null,
  bot int,
  won boolean not null default false,
  summary jsonb not null default '{}'::jsonb,
  coins int not null default 0,
  xp int not null default 0,
  primary key(match, idx)
);
create index match_players_player on public.match_players(player);
create table public.throws(
  id bigserial primary key,
  match uuid not null references public.matches(id) on delete cascade,
  idx int not null,
  visit int not null,
  n int not null, m int not null,
  x real, y real,
  src text
);
create index throws_match on public.throws(match);

create table public.ledger(
  id bigserial primary key,
  player uuid not null references public.profiles(id) on delete cascade,
  amount int not null,
  reason text not null,
  ref uuid,
  created_at timestamptz not null default now()
);
create index ledger_player on public.ledger(player, created_at);

create table public.items(
  id text primary key,
  type text not null,
  name text not null,
  coll text not null,
  price int,
  rarity int not null default 0,
  min_level int not null default 0,
  data jsonb not null default '{}'::jsonb,
  win_from text, win_to text
);
create table public.inventory(
  player uuid not null references public.profiles(id) on delete cascade,
  item text not null references public.items(id),
  acquired timestamptz not null default now(),
  primary key(player, item)
);
create table public.achievements(
  id text primary key, name text not null, descr text not null,
  metric text not null, threshold numeric not null, coins int not null,
  title_item text references public.items(id), sort int not null default 0, tier int not null default 0
);
create table public.player_achievements(
  player uuid not null references public.profiles(id) on delete cascade,
  ach text not null references public.achievements(id),
  at timestamptz not null default now(),
  primary key(player, ach)
);
create table public.quest_defs(
  id text primary key, text text not null, metric text not null, goal int not null, coins int not null, kind text not null default 'day'
);
create table public.player_quests(
  player uuid not null references public.profiles(id) on delete cascade,
  period text not null,
  quest text not null references public.quest_defs(id),
  progress int not null default 0,
  done boolean not null default false,
  primary key(player, period, quest)
);
create table public.learning_samples(
  id bigserial primary key,
  player uuid not null references public.profiles(id) on delete cascade,
  match uuid references public.matches(id) on delete set null,
  img text not null,
  x real, y real,
  label text not null,
  detected text,
  corrected boolean not null default false,
  created_at timestamptz not null default now()
);

-- Rechte: lesen über Policies, schreiben nur über Funktionen
alter table public.profiles enable row level security;
alter table public.stations enable row level security;
alter table public.station_sessions enable row level security;
alter table public.checkin_tokens enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.throws enable row level security;
alter table public.ledger enable row level security;
alter table public.items enable row level security;
alter table public.inventory enable row level security;
alter table public.achievements enable row level security;
alter table public.player_achievements enable row level security;
alter table public.quest_defs enable row level security;
alter table public.player_quests enable row level security;
alter table public.learning_samples enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select (id, username, avatar, loadout, xp, created_at) on public.profiles to authenticated;
grant update (avatar) on public.profiles to authenticated;
grant select on public.stations, public.station_sessions, public.matches, public.match_players, public.throws,
  public.ledger, public.inventory, public.player_achievements, public.player_quests to authenticated;
grant select on public.items, public.achievements, public.quest_defs to anon, authenticated;

create policy "profiles lesen" on public.profiles for select to authenticated using (true);
create policy "eigenen avatar ändern" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "eigene stationen" on public.stations for select to authenticated using (owner = (select auth.uid()));
create policy "sessions sehen" on public.station_sessions for select to authenticated
  using (player = (select auth.uid()) or exists(select 1 from public.stations s where s.id = station and s.owner = (select auth.uid())));
create policy "matches lesen" on public.matches for select to authenticated using (true);
create policy "match_players lesen" on public.match_players for select to authenticated using (true);
create policy "throws lesen" on public.throws for select to authenticated using (true);
create policy "eigenes konto" on public.ledger for select to authenticated using (player = (select auth.uid()));
create policy "inventar lesen" on public.inventory for select to authenticated using (true);
create policy "erfolge lesen" on public.player_achievements for select to authenticated using (true);
create policy "eigene aufgaben" on public.player_quests for select to authenticated using (player = (select auth.uid()));
create policy "katalog" on public.items for select to anon, authenticated using (true);
create policy "erfolge katalog" on public.achievements for select to anon, authenticated using (true);
create policy "aufgaben katalog" on public.quest_defs for select to anon, authenticated using (true);
