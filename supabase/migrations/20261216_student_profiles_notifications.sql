-- Campus RSVP: Student Profiles & In-App Booking Notifications (Additive)
-- Run this in Supabase Dashboard -> SQL Editor on campus-rsvp.
-- Preserves existing bookings, capacity checks, and organizer access.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant select, insert, update on table public.profiles to authenticated;

drop policy if exists "Students can read only their own profile" on public.profiles;
create policy "Students can read only their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Students can insert their own profile" on public.profiles;
create policy "Students can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Students can update only their own profile" on public.profiles;
create policy "Students can update only their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Auto-create profile row from signup metadata (works even with email verification)
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  title_en text not null,
  title_hi text not null,
  message_en text not null,
  message_hi text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

grant select, update on table public.notifications to authenticated;

drop policy if exists "Students can read only their own notifications" on public.notifications;
create policy "Students can read only their own notifications"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Students can update only their own notifications" on public.notifications;
create policy "Students can update only their own notifications"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Update reserve_event to atomically insert one notification in the same transaction
create or replace function public.reserve_event(p_event_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_event record;
  v_confirmed_count integer;
  v_existing public.bookings;
  v_result public.bookings;
  v_ist_time text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select id, title_en, title_hi, venue, starts_at, capacity, is_published
    into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found or not v_event.is_published then
    raise exception 'Event not found or not published';
  end if;

  select *
    into v_existing
  from public.bookings
  where event_id = p_event_id
    and user_id = v_user_id
  for update;

  if found and v_existing.status = 'confirmed' then
    raise exception 'You have already reserved a spot for this event';
  end if;

  select count(*)::integer
    into v_confirmed_count
  from public.bookings
  where event_id = p_event_id
    and status = 'confirmed';

  if v_confirmed_count >= v_event.capacity then
    raise exception 'This event is at full capacity';
  end if;

  if found then
    update public.bookings
       set status = 'confirmed',
           updated_at = now()
     where id = v_existing.id
    returning * into v_result;
  else
    insert into public.bookings (event_id, user_id, status)
    values (p_event_id, v_user_id, 'confirmed')
    returning * into v_result;
  end if;

  v_ist_time := to_char(v_event.starts_at at time zone 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM') || ' IST';

  insert into public.notifications (
    user_id,
    event_id,
    title_en,
    title_hi,
    message_en,
    message_hi
  )
  values (
    v_user_id,
    v_event.id,
    'Spot Confirmed: ' || v_event.title_en,
    'सीट पक्की: ' || v_event.title_hi,
    v_event.title_en || ' · ' || v_ist_time || ' · ' || v_event.venue,
    v_event.title_hi || ' · ' || v_ist_time || ' · ' || v_event.venue
  );

  return v_result;
end;
$$;

grant execute on function public.reserve_event(uuid) to authenticated;

notify pgrst, 'reload schema';
