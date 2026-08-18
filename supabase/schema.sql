-- Suggested PostgreSQL / Supabase schema for later sync.
-- Local app currently stores the same models in the browser.

create table if not exists users (
  id uuid primary key,
  name text not null,
  pin_hash text not null,
  created_at timestamptz not null default now(),
  last_project_id uuid
);

create table if not exists projects (
  id uuid primary key,
  user_id uuid not null references users (id) on delete cascade,
  name text not null,
  description text,
  color text not null,
  created_at timestamptz not null default now(),
  archived boolean not null default false
);

create table if not exists time_sessions (
  id uuid primary key,
  user_id uuid not null references users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz,
  duration integer,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists one_active_session
  on time_sessions (user_id)
  where end_time is null;
