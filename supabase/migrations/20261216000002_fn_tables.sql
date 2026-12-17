-- The v1 tables. Row level security is on with no policies, and anon and
-- authenticated get no privileges. Only SQL functions read and write them (H8).
-- This file runs before _private.sql, because the private helpers return a people row.

create table public.page (
  id int primary key check (id = 1),
  name text,
  due_date date,
  join_secret text,
  link_made_at timestamptz,
  setup_done_at timestamptz,
  closed_at timestamptz,
  notes_changed_at timestamptz not null default now()
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  user_id uuid unique references auth.users (id) on delete set null,
  name text,
  role text not null check (role in ('parent', 'helper', 'guest')),
  added_by uuid references public.people (id),
  joined_at timestamptz,
  removed_at timestamptz,
  people_seen_at timestamptz
);

create table public.people_events (
  id bigint generated always as identity primary key,
  person_id uuid not null references public.people (id),
  kind text not null check (kind in ('removed', 'restored')),
  done_by uuid not null references public.people (id),
  done_at timestamptz not null default now()
);

create table public.stages (
  id int generated always as identity primary key,
  position int not null unique check (position >= 1),
  label text not null
);

create table public.status_changes (
  id bigint generated always as identity primary key,
  stage_id int references public.stages (id) on delete set null,
  label text not null,
  note text check (char_length(note) <= 200),
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now()
);

alter table public.page enable row level security;
alter table public.people enable row level security;
alter table public.people_events enable row level security;
alter table public.stages enable row level security;
alter table public.status_changes enable row level security;

revoke all on public.page, public.people, public.people_events, public.stages, public.status_changes
  from public, anon, authenticated;
