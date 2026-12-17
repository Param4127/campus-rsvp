-- Campus RSVP: Fix PL/pgSQL FOUND overwrite regression in public.reserve_event(uuid)
-- Root cause: `SELECT count(*) INTO v_confirmed_count` always returns 1 row and sets
-- FOUND = true, causing `IF FOUND THEN` to run `UPDATE ... WHERE id = NULL` instead
-- of `INSERT` when no prior booking exists, returning a row with all NULL fields.
--
-- Fix: Check `v_existing.id is not null` instead of `FOUND`.
-- Preserves RLS, auth.uid() check, FOR UPDATE row locking, capacity, and duplicate protection.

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

  if v_existing.id is not null and v_existing.status = 'confirmed' then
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

  if v_existing.id is not null then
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

notify pgrst, 'reload schema';
