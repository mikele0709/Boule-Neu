-- =====================================================================
-- Boule-Club App – Supabase-Schema
-- Im Supabase Dashboard unter "SQL Editor" einfügen und ausführen.
-- Das Skript kann mehrfach ausgeführt werden (Seed-Daten werden nicht doppelt angelegt).
-- =====================================================================

-- ---------- Tabellen ----------------------------------------------------

create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,          -- Name in der Einzelwertung
  team_name   text,                          -- Anzeigename in der Teamwertung (z. B. "DC Koch")
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.match_days (
  id          uuid primary key default gen_random_uuid(),
  play_date   date not null unique
);

-- Einzelwertung: Wert "0","1","2","3","x". Kein Eintrag = noch nicht gespielt.
create table if not exists public.scores (
  player_id    uuid not null references public.players(id)    on delete cascade,
  match_day_id uuid not null references public.match_days(id) on delete cascade,
  value        text not null check (value in ('0','1','2','3','x')),
  primary key (player_id, match_day_id)
);

-- Teamwertung: Wert "0","1","x". Kein Eintrag = noch nicht gespielt.
create table if not exists public.team_scores (
  player_id    uuid not null references public.players(id)    on delete cascade,
  match_day_id uuid not null references public.match_days(id) on delete cascade,
  value        text not null check (value in ('0','1','x')),
  primary key (player_id, match_day_id)
);

create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  event_date   date not null,
  event_time   time,
  title        text not null,
  location     text,
  description  text,
  created_at   timestamptz not null default now()
);

create table if not exists public.announcements (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  body          text not null default '',
  pinned        boolean not null default false,
  published_on  date not null default current_date,
  created_at    timestamptz not null default now()
);

create table if not exists public.champions (
  id          uuid primary key default gen_random_uuid(),
  year        int  not null,
  name        text not null,
  created_at  timestamptz not null default now()
);

-- Admin-Liste: nur diese Auth-Benutzer dürfen schreiben.
create table if not exists public.admins (
  user_id  uuid primary key references auth.users(id) on delete cascade
);

-- ---------- Hilfsfunktion ----------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Row Level Security -----------------------------------------
-- Lesen: jeder (auch ohne Login). Schreiben: nur Admins.

do $$
declare t text;
begin
  foreach t in array array['players','match_days','scores','team_scores',
                           'events','announcements','champions'] loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists "public read"  on public.%I', t);
    execute format('drop policy if exists "admin insert" on public.%I', t);
    execute format('drop policy if exists "admin update" on public.%I', t);
    execute format('drop policy if exists "admin delete" on public.%I', t);

    execute format('create policy "public read" on public.%I
                    for select to anon, authenticated using (true)', t);
    execute format('create policy "admin insert" on public.%I
                    for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admin update" on public.%I
                    for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admin delete" on public.%I
                    for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- admins: ein eingeloggter Benutzer darf nur seine eigene Zeile lesen (für den Admin-Check).
-- Schreiben ist über die API nicht möglich, Admins werden nur per SQL eingetragen.
alter table public.admins enable row level security;
drop policy if exists "read own admin row" on public.admins;
create policy "read own admin row" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ---------- Seed: Spieler (14) ------------------------------------------

insert into public.players (name, team_name, sort_order) values
    ('Michael Grell', 'Michael Grell', 1),
    ('Werner Brickwedel', 'Werner Brickwedel', 2),
    ('Manfred Dammeyer', 'Manfred Dammeyer', 3),
    ('Achim Hirschberg', 'Achim Hirschberg', 4),
    ('Martin Hencken', 'Martin Hencken', 5),
    ('Ingo Schwake', 'Ingo Schwake', 6),
    ('Ronald Klonus', 'Ronald Klonus', 7),
    ('Dieter Brüning', 'Dieter Brüning', 8),
    ('Dirk-Christian Koch', 'DC Koch', 9),
    ('Michael Rodenberg', 'Michael Rodenberg', 10),
    ('Gerd Vetter', 'Gerd Vetter', 11),
    ('Klaty', 'Klaty', 12),
    ('Jürgen Wiegmann', 'Jürgen Wiegmann', 13),
    ('Heinz-Herbert Koop', 'HHKoop', 14)
on conflict (name) do nothing;

-- ---------- Seed: 52 Spieltage (mittwochs, 07.10.2026 bis 29.09.2027) ---

insert into public.match_days (play_date)
select d::date
from generate_series('2026-10-07'::date, '2027-09-29'::date, interval '7 days') as d
on conflict (play_date) do nothing;

-- ---------- Seed: Einzelwertung (156 Einträge, 07.10.26 bis 16.12.26 + 30.06.27) ---
-- Leere Felder aus deiner Tabelle werden nicht angelegt (= noch nicht gespielt).

insert into public.scores (player_id, match_day_id, value)
select p.id, d.id, v.value
from (values
    ('Michael Grell', '2026-10-07', 'x'),
    ('Michael Grell', '2026-10-14', 'x'),
    ('Michael Grell', '2026-10-21', '3'),
    ('Michael Grell', '2026-10-28', '2'),
    ('Michael Grell', '2026-11-04', '3'),
    ('Michael Grell', '2026-11-11', 'x'),
    ('Michael Grell', '2026-11-18', '3'),
    ('Michael Grell', '2026-11-25', '3'),
    ('Michael Grell', '2026-12-02', '3'),
    ('Michael Grell', '2026-12-09', '2'),
    ('Michael Grell', '2026-12-16', '1'),
    ('Michael Grell', '2027-06-30', 'x'),
    ('Werner Brickwedel', '2026-10-07', '2'),
    ('Werner Brickwedel', '2026-10-14', '3'),
    ('Werner Brickwedel', '2026-10-21', 'x'),
    ('Werner Brickwedel', '2026-10-28', '3'),
    ('Werner Brickwedel', '2026-11-04', 'x'),
    ('Werner Brickwedel', '2026-11-11', '0'),
    ('Werner Brickwedel', '2026-11-18', '2'),
    ('Werner Brickwedel', '2026-11-25', '1'),
    ('Werner Brickwedel', '2026-12-02', '0'),
    ('Werner Brickwedel', '2026-12-09', '3'),
    ('Werner Brickwedel', '2026-12-16', '3'),
    ('Manfred Dammeyer', '2026-10-07', '3'),
    ('Manfred Dammeyer', '2026-10-14', 'x'),
    ('Manfred Dammeyer', '2026-10-21', 'x'),
    ('Manfred Dammeyer', '2026-10-28', '2'),
    ('Manfred Dammeyer', '2026-11-04', '1'),
    ('Manfred Dammeyer', '2026-11-11', '0'),
    ('Manfred Dammeyer', '2026-11-18', '3'),
    ('Manfred Dammeyer', '2026-11-25', '0'),
    ('Manfred Dammeyer', '2026-12-02', '0'),
    ('Manfred Dammeyer', '2026-12-09', '3'),
    ('Manfred Dammeyer', '2026-12-16', '2'),
    ('Achim Hirschberg', '2026-10-07', '0'),
    ('Achim Hirschberg', '2026-10-14', '1'),
    ('Achim Hirschberg', '2026-10-21', '1'),
    ('Achim Hirschberg', '2026-10-28', '1'),
    ('Achim Hirschberg', '2026-11-04', '2'),
    ('Achim Hirschberg', '2026-11-11', '2'),
    ('Achim Hirschberg', '2026-11-18', '2'),
    ('Achim Hirschberg', '2026-11-25', '2'),
    ('Achim Hirschberg', '2026-12-02', '0'),
    ('Achim Hirschberg', '2026-12-09', '1'),
    ('Achim Hirschberg', '2026-12-16', '0'),
    ('Martin Hencken', '2026-10-07', 'x'),
    ('Martin Hencken', '2026-10-14', '1'),
    ('Martin Hencken', '2026-10-21', '2'),
    ('Martin Hencken', '2026-10-28', 'x'),
    ('Martin Hencken', '2026-11-04', '1'),
    ('Martin Hencken', '2026-11-11', '2'),
    ('Martin Hencken', '2026-11-18', '0'),
    ('Martin Hencken', '2026-11-25', '3'),
    ('Martin Hencken', '2026-12-02', '2'),
    ('Martin Hencken', '2026-12-09', '1'),
    ('Martin Hencken', '2026-12-16', '0'),
    ('Ingo Schwake', '2026-10-07', '3'),
    ('Ingo Schwake', '2026-10-14', 'x'),
    ('Ingo Schwake', '2026-10-21', '0'),
    ('Ingo Schwake', '2026-10-28', '1'),
    ('Ingo Schwake', '2026-11-04', '3'),
    ('Ingo Schwake', '2026-11-11', '1'),
    ('Ingo Schwake', '2026-11-18', '1'),
    ('Ingo Schwake', '2026-11-25', '0'),
    ('Ingo Schwake', '2026-12-02', '1'),
    ('Ingo Schwake', '2026-12-09', '2'),
    ('Ingo Schwake', '2026-12-16', '0'),
    ('Ronald Klonus', '2026-10-07', '2'),
    ('Ronald Klonus', '2026-10-14', '2'),
    ('Ronald Klonus', '2026-10-21', 'x'),
    ('Ronald Klonus', '2026-10-28', 'x'),
    ('Ronald Klonus', '2026-11-04', 'x'),
    ('Ronald Klonus', '2026-11-11', '3'),
    ('Ronald Klonus', '2026-11-18', 'x'),
    ('Ronald Klonus', '2026-11-25', '3'),
    ('Ronald Klonus', '2026-12-02', '1'),
    ('Ronald Klonus', '2026-12-09', '0'),
    ('Ronald Klonus', '2026-12-16', 'x'),
    ('Dieter Brüning', '2026-10-07', 'x'),
    ('Dieter Brüning', '2026-10-14', '2'),
    ('Dieter Brüning', '2026-10-21', '2'),
    ('Dieter Brüning', '2026-10-28', 'x'),
    ('Dieter Brüning', '2026-11-04', '2'),
    ('Dieter Brüning', '2026-11-11', '3'),
    ('Dieter Brüning', '2026-11-18', 'x'),
    ('Dieter Brüning', '2026-11-25', '0'),
    ('Dieter Brüning', '2026-12-02', '2'),
    ('Dieter Brüning', '2026-12-09', 'x'),
    ('Dieter Brüning', '2026-12-16', 'x'),
    ('Dirk-Christian Koch', '2026-10-07', '1'),
    ('Dirk-Christian Koch', '2026-10-14', 'x'),
    ('Dirk-Christian Koch', '2026-10-21', '1'),
    ('Dirk-Christian Koch', '2026-10-28', '3'),
    ('Dirk-Christian Koch', '2026-11-04', '0'),
    ('Dirk-Christian Koch', '2026-11-11', '2'),
    ('Dirk-Christian Koch', '2026-11-18', '0'),
    ('Dirk-Christian Koch', '2026-11-25', '1'),
    ('Dirk-Christian Koch', '2026-12-02', '3'),
    ('Dirk-Christian Koch', '2026-12-09', '0'),
    ('Dirk-Christian Koch', '2026-12-16', '0'),
    ('Michael Rodenberg', '2026-10-07', 'x'),
    ('Michael Rodenberg', '2026-10-14', '3'),
    ('Michael Rodenberg', '2026-10-21', '3'),
    ('Michael Rodenberg', '2026-10-28', '0'),
    ('Michael Rodenberg', '2026-11-04', 'x'),
    ('Michael Rodenberg', '2026-11-11', '0'),
    ('Michael Rodenberg', '2026-11-18', 'x'),
    ('Michael Rodenberg', '2026-11-25', 'x'),
    ('Michael Rodenberg', '2026-12-02', 'x'),
    ('Michael Rodenberg', '2026-12-09', 'x'),
    ('Michael Rodenberg', '2026-12-16', 'x'),
    ('Gerd Vetter', '2026-10-07', 'x'),
    ('Gerd Vetter', '2026-10-14', '0'),
    ('Gerd Vetter', '2026-10-21', '0'),
    ('Gerd Vetter', '2026-10-28', 'x'),
    ('Gerd Vetter', '2026-11-04', 'x'),
    ('Gerd Vetter', '2026-11-11', '0'),
    ('Gerd Vetter', '2026-11-18', '1'),
    ('Gerd Vetter', '2026-11-25', 'x'),
    ('Gerd Vetter', '2026-12-02', 'x'),
    ('Gerd Vetter', '2026-12-09', 'x'),
    ('Gerd Vetter', '2026-12-16', 'x'),
    ('Klaty', '2026-10-07', '1'),
    ('Klaty', '2026-10-14', '0'),
    ('Klaty', '2026-10-21', 'x'),
    ('Klaty', '2026-10-28', 'x'),
    ('Klaty', '2026-11-04', 'x'),
    ('Klaty', '2026-11-11', 'x'),
    ('Klaty', '2026-11-18', 'x'),
    ('Klaty', '2026-11-25', 'x'),
    ('Klaty', '2026-12-02', 'x'),
    ('Klaty', '2026-12-09', 'x'),
    ('Klaty', '2026-12-16', 'x'),
    ('Klaty', '2027-06-30', 'x'),
    ('Jürgen Wiegmann', '2026-10-07', '0'),
    ('Jürgen Wiegmann', '2026-10-14', 'x'),
    ('Jürgen Wiegmann', '2026-10-21', 'x'),
    ('Jürgen Wiegmann', '2026-10-28', '0'),
    ('Jürgen Wiegmann', '2026-11-04', '0'),
    ('Jürgen Wiegmann', '2026-11-11', '0'),
    ('Jürgen Wiegmann', '2026-11-18', 'x'),
    ('Jürgen Wiegmann', '2026-11-25', '0'),
    ('Jürgen Wiegmann', '2026-12-02', 'x'),
    ('Jürgen Wiegmann', '2026-12-09', 'x'),
    ('Jürgen Wiegmann', '2026-12-16', 'x'),
    ('Heinz-Herbert Koop', '2026-10-07', 'x'),
    ('Heinz-Herbert Koop', '2026-10-14', 'x'),
    ('Heinz-Herbert Koop', '2026-10-21', 'x'),
    ('Heinz-Herbert Koop', '2026-10-28', 'x'),
    ('Heinz-Herbert Koop', '2026-11-04', 'x'),
    ('Heinz-Herbert Koop', '2026-11-11', 'x'),
    ('Heinz-Herbert Koop', '2026-11-18', 'x'),
    ('Heinz-Herbert Koop', '2026-11-25', 'x'),
    ('Heinz-Herbert Koop', '2026-12-02', 'x'),
    ('Heinz-Herbert Koop', '2026-12-09', 'x'),
    ('Heinz-Herbert Koop', '2026-12-16', 'x')
) as v(name, day, value)
join public.players    p on p.name      = v.name
join public.match_days d on d.play_date = v.day::date
on conflict (player_id, match_day_id) do nothing;

-- ---------- Seed: Teamwertung (142 Einträge) --------------------------------
-- Am 18.11.26 war in deiner Teamwertung für alle Spieler nichts eingetragen.

insert into public.team_scores (player_id, match_day_id, value)
select p.id, d.id, v.value
from (values
    ('Dirk-Christian Koch', '2026-10-07', '1'),
    ('Dirk-Christian Koch', '2026-10-14', 'x'),
    ('Dirk-Christian Koch', '2026-10-21', '1'),
    ('Dirk-Christian Koch', '2026-10-28', '0'),
    ('Dirk-Christian Koch', '2026-11-04', '1'),
    ('Dirk-Christian Koch', '2026-11-11', '0'),
    ('Dirk-Christian Koch', '2026-11-25', 'x'),
    ('Dirk-Christian Koch', '2026-12-02', '1'),
    ('Dirk-Christian Koch', '2026-12-09', '0'),
    ('Dirk-Christian Koch', '2026-12-16', '1'),
    ('Ronald Klonus', '2026-10-07', '1'),
    ('Ronald Klonus', '2026-10-14', '1'),
    ('Ronald Klonus', '2026-10-21', 'x'),
    ('Ronald Klonus', '2026-10-28', 'x'),
    ('Ronald Klonus', '2026-11-04', 'x'),
    ('Ronald Klonus', '2026-11-11', '1'),
    ('Ronald Klonus', '2026-11-25', '0'),
    ('Ronald Klonus', '2026-12-02', '1'),
    ('Ronald Klonus', '2026-12-09', 'x'),
    ('Ronald Klonus', '2026-12-16', 'x'),
    ('Achim Hirschberg', '2026-10-07', '0'),
    ('Achim Hirschberg', '2026-10-14', '0'),
    ('Achim Hirschberg', '2026-10-21', '0'),
    ('Achim Hirschberg', '2026-10-28', '0'),
    ('Achim Hirschberg', '2026-11-04', '1'),
    ('Achim Hirschberg', '2026-11-11', '0'),
    ('Achim Hirschberg', '2026-11-25', '1'),
    ('Achim Hirschberg', '2026-12-02', '1'),
    ('Achim Hirschberg', '2026-12-09', '1'),
    ('Achim Hirschberg', '2026-12-16', '0'),
    ('Dieter Brüning', '2026-10-07', 'x'),
    ('Dieter Brüning', '2026-10-14', '0'),
    ('Dieter Brüning', '2026-10-21', '0'),
    ('Dieter Brüning', '2026-10-28', 'x'),
    ('Dieter Brüning', '2026-11-04', '1'),
    ('Dieter Brüning', '2026-11-11', '1'),
    ('Dieter Brüning', '2026-11-25', '1'),
    ('Dieter Brüning', '2026-12-02', '0'),
    ('Dieter Brüning', '2026-12-09', 'x'),
    ('Dieter Brüning', '2026-12-16', 'x'),
    ('Michael Grell', '2026-10-07', 'x'),
    ('Michael Grell', '2026-10-14', 'x'),
    ('Michael Grell', '2026-10-21', '1'),
    ('Michael Grell', '2026-10-28', '1'),
    ('Michael Grell', '2026-11-04', '0'),
    ('Michael Grell', '2026-11-11', 'x'),
    ('Michael Grell', '2026-11-25', '0'),
    ('Michael Grell', '2026-12-02', '0'),
    ('Michael Grell', '2026-12-09', '1'),
    ('Michael Grell', '2026-12-16', '0'),
    ('Michael Grell', '2027-06-30', 'x'),
    ('Martin Hencken', '2026-10-07', 'x'),
    ('Martin Hencken', '2026-10-14', '1'),
    ('Martin Hencken', '2026-10-21', '0'),
    ('Martin Hencken', '2026-10-28', 'x'),
    ('Martin Hencken', '2026-11-04', '0'),
    ('Martin Hencken', '2026-11-11', '0'),
    ('Martin Hencken', '2026-11-25', '1'),
    ('Martin Hencken', '2026-12-02', '0'),
    ('Martin Hencken', '2026-12-09', '0'),
    ('Martin Hencken', '2026-12-16', '1'),
    ('Ingo Schwake', '2026-10-07', 'x'),
    ('Ingo Schwake', '2026-10-14', 'x'),
    ('Ingo Schwake', '2026-10-21', 'x'),
    ('Ingo Schwake', '2026-10-28', '0'),
    ('Ingo Schwake', '2026-11-04', '0'),
    ('Ingo Schwake', '2026-11-11', 'x'),
    ('Ingo Schwake', '2026-11-25', 'x'),
    ('Ingo Schwake', '2026-12-02', '1'),
    ('Ingo Schwake', '2026-12-09', '1'),
    ('Ingo Schwake', '2026-12-16', '1'),
    ('Werner Brickwedel', '2026-10-07', '0'),
    ('Werner Brickwedel', '2026-10-14', 'x'),
    ('Werner Brickwedel', '2026-10-21', 'x'),
    ('Werner Brickwedel', '2026-10-28', '1'),
    ('Werner Brickwedel', '2026-11-04', 'x'),
    ('Werner Brickwedel', '2026-11-11', '1'),
    ('Werner Brickwedel', '2026-11-25', '0'),
    ('Werner Brickwedel', '2026-12-02', '0'),
    ('Werner Brickwedel', '2026-12-09', '0'),
    ('Werner Brickwedel', '2026-12-16', '0'),
    ('Jürgen Wiegmann', '2026-10-07', 'x'),
    ('Jürgen Wiegmann', '2026-10-14', 'x'),
    ('Jürgen Wiegmann', '2026-10-21', 'x'),
    ('Jürgen Wiegmann', '2026-10-28', '1'),
    ('Jürgen Wiegmann', '2026-11-04', 'x'),
    ('Jürgen Wiegmann', '2026-11-11', 'x'),
    ('Jürgen Wiegmann', '2026-11-25', 'x'),
    ('Jürgen Wiegmann', '2026-12-02', 'x'),
    ('Jürgen Wiegmann', '2026-12-09', 'x'),
    ('Jürgen Wiegmann', '2026-12-16', 'x'),
    ('Michael Rodenberg', '2026-10-07', 'x'),
    ('Michael Rodenberg', '2026-10-14', 'x'),
    ('Michael Rodenberg', '2026-10-21', '1'),
    ('Michael Rodenberg', '2026-10-28', 'x'),
    ('Michael Rodenberg', '2026-11-04', 'x'),
    ('Michael Rodenberg', '2026-11-11', 'x'),
    ('Michael Rodenberg', '2026-11-25', 'x'),
    ('Michael Rodenberg', '2026-12-02', 'x'),
    ('Michael Rodenberg', '2026-12-09', 'x'),
    ('Michael Rodenberg', '2026-12-16', 'x'),
    ('Gerd Vetter', '2026-10-07', 'x'),
    ('Gerd Vetter', '2026-10-14', 'x'),
    ('Gerd Vetter', '2026-10-21', 'x'),
    ('Gerd Vetter', '2026-10-28', 'x'),
    ('Gerd Vetter', '2026-11-04', 'x'),
    ('Gerd Vetter', '2026-11-11', 'x'),
    ('Gerd Vetter', '2026-11-25', 'x'),
    ('Gerd Vetter', '2026-12-02', 'x'),
    ('Gerd Vetter', '2026-12-09', 'x'),
    ('Gerd Vetter', '2026-12-16', 'x'),
    ('Klaty', '2026-10-07', 'x'),
    ('Klaty', '2026-10-14', 'x'),
    ('Klaty', '2026-10-21', 'x'),
    ('Klaty', '2026-10-28', 'x'),
    ('Klaty', '2026-11-04', 'x'),
    ('Klaty', '2026-11-11', 'x'),
    ('Klaty', '2026-11-25', 'x'),
    ('Klaty', '2026-12-02', 'x'),
    ('Klaty', '2026-12-09', 'x'),
    ('Klaty', '2026-12-16', 'x'),
    ('Klaty', '2027-06-30', 'x'),
    ('Manfred Dammeyer', '2026-10-07', 'x'),
    ('Manfred Dammeyer', '2026-10-14', 'x'),
    ('Manfred Dammeyer', '2026-10-21', 'x'),
    ('Manfred Dammeyer', '2026-10-28', 'x'),
    ('Manfred Dammeyer', '2026-11-04', 'x'),
    ('Manfred Dammeyer', '2026-11-11', 'x'),
    ('Manfred Dammeyer', '2026-11-25', 'x'),
    ('Manfred Dammeyer', '2026-12-02', 'x'),
    ('Manfred Dammeyer', '2026-12-09', 'x'),
    ('Manfred Dammeyer', '2026-12-16', 'x'),
    ('Heinz-Herbert Koop', '2026-10-07', 'x'),
    ('Heinz-Herbert Koop', '2026-10-14', 'x'),
    ('Heinz-Herbert Koop', '2026-10-21', 'x'),
    ('Heinz-Herbert Koop', '2026-10-28', 'x'),
    ('Heinz-Herbert Koop', '2026-11-04', 'x'),
    ('Heinz-Herbert Koop', '2026-11-11', 'x'),
    ('Heinz-Herbert Koop', '2026-11-25', 'x'),
    ('Heinz-Herbert Koop', '2026-12-02', 'x'),
    ('Heinz-Herbert Koop', '2026-12-09', 'x'),
    ('Heinz-Herbert Koop', '2026-12-16', 'x')
) as v(name, day, value)
join public.players    p on p.name      = v.name
join public.match_days d on d.play_date = v.day::date
on conflict (player_id, match_day_id) do nothing;

-- ---------- Admins eintragen --------------------------------------------
-- 1. Im Dashboard unter Authentication > Users zwei Benutzer anlegen
--    (E-Mail + Passwort, "Auto Confirm User" aktivieren).
-- 2. Danach folgendes Statement mit den echten E-Mail-Adressen ausführen:
--
-- insert into public.admins (user_id)
-- select id from auth.users
-- where email in ('admin1@beispiel.de', 'admin2@beispiel.de')
-- on conflict do nothing;
