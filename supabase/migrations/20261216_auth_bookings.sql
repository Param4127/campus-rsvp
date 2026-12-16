-- Campus RSVP: Milestone 2 — Bookings, RLS, and Atomic Reserve/Cancel RPCs
-- Run this in Supabase Dashboard -> SQL Editor for campus-rsvp.
-- Preserves existing public.events table and demo rows.

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_one_per_user_event unique (event_id, user_id)
);

create index if not exists idx_bookings_user_id on public.bookings (user_id);
create index if not exists idx_bookings_event_status on public.bookings (event_id, status);

alter table public.bookings enable row level security;

grant select on table public.bookings to authenticated;

drop policy if exists "Students can read only their own bookings" on public.bookings;
create policy "Students can read only their own bookings"
  on public.bookings
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Public count helper so Event Detail can show remaining spots without exposing other users' rows
create or replace function public.get_event_confirmed_count(p_event_id uuid)
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.bookings
  where event_id = p_event_id
    and status = 'confirmed';
$$;

grant execute on function public.get_event_confirmed_count(uuid) to anon, authenticated;

-- Atomic reservation function: derives user from auth.uid(), locks event row to serialize concurrent bookings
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
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Lock the event row so concurrent reservations for the same event serialize here
  select id, capacity, is_published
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

  return v_result;
end;
$$;

grant execute on function public.reserve_event(uuid) to authenticated;

-- Atomic cancellation function: derives user from auth.uid() and locks event row
create or replace function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_booking public.bookings;
  v_result public.bookings;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
    into v_booking
  from public.bookings
  where id = p_booking_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  -- Serialize with any concurrent reserve_event on the same event
  perform 1
  from public.events
  where id = v_booking.event_id
  for update;

  if v_booking.status = 'cancelled' then
    return v_booking;
  end if;

  update public.bookings
     set status = 'cancelled',
         updated_at = now()
   where id = v_booking.id
  returning * into v_result;

  return v_result;
end;
$$;

grant execute on function public.cancel_booking(uuid) to authenticated;

notify pgrst, 'reload schema';
