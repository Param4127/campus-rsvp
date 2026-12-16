-- Campus RSVP: Ensure bookings SELECT grant, RLS policy, and PostgREST schema cache reload
-- Safe to run multiple times; preserves existing tables and rows.

grant usage on schema public to anon, authenticated;
grant select on table public.events to anon, authenticated;
grant select on table public.bookings to authenticated;

alter table public.bookings enable row level security;

drop policy if exists "Students can read only their own bookings" on public.bookings;
create policy "Students can read only their own bookings"
  on public.bookings
  for select
  to authenticated
  using (auth.uid() = user_id);

grant execute on function public.get_event_confirmed_count(uuid) to anon, authenticated;
grant execute on function public.reserve_event(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;

notify pgrst, 'reload schema';
