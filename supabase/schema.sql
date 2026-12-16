-- Campus RSVP: Milestone 1 Schema
-- Run this in the Supabase SQL Editor before running supabase/seed.sql.

create extension if not exists pgcrypto;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title_en text not null,
  title_hi text not null,
  description_en text not null,
  description_hi text not null,
  category text not null,
  club_name text not null,
  venue text not null,
  is_outdoor boolean not null default false,
  latitude double precision,
  longitude double precision,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer not null check (capacity > 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  constraint events_time_order check (ends_at > starts_at)
);

alter table public.events enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.events to anon, authenticated;

drop policy if exists "Published events are viewable by everyone" on public.events;
create policy "Published events are viewable by everyone"
  on public.events
  for select
  to anon, authenticated
  using (is_published = true);
