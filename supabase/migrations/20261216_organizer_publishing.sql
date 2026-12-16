-- Campus RSVP: Minimal Organizer Publishing Migration (Additive)
-- Run this in Supabase Dashboard -> SQL Editor on campus-rsvp.

create table if not exists public.organizers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  label text,
  created_at timestamptz not null default now()
);

alter table public.organizers enable row level security;

grant select on table public.organizers to authenticated;

drop policy if exists "Users can check their own organizer status" on public.organizers;
create policy "Users can check their own organizer status"
  on public.organizers
  for select
  to authenticated
  using (auth.uid() = user_id);

grant insert on table public.events to authenticated;

drop policy if exists "Organizers can publish events" on public.events;
create policy "Organizers can publish events"
  on public.events
  for insert
  to authenticated
  with check (
    is_published = true
    and exists (
      select 1
      from public.organizers o
      where o.user_id = auth.uid()
    )
  );

notify pgrst, 'reload schema';

-- After running this migration, allowlist your organizer user ID in SQL Editor:
-- insert into public.organizers (user_id, label)
-- values ('<YOUR_AUTH_USER_UUID>', 'Campus Organizer')
-- on conflict (user_id) do nothing;
