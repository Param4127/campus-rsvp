# Campus RSVP

A lightweight, mobile-friendly campus event & club management web app built with **React + Vite**, **Supabase Auth**, **Supabase PostgreSQL** (with Row Level Security and atomic RPC functions), and **Open-Meteo** weather forecasts.

## Features
- **Event Catalog & Filtering**: Browse published campus events with a category filter (`All`, `Cultural`, `Tech`, `Sports`) and loading/empty/error states.
- **Bilingual UI (English & Hindi)**: Switch between `EN` and `हिं` across headings, labels, status messages, and `Asia/Kolkata` date/time formatting.
- **Supabase Auth**: Email signup, login, and logout with password validation and email-verification feedback.
- **Atomic Seat Reservations**: Reserve a spot on Event Detail (signed-out visitors are routed to `/login` and returned to the same event after sign-in) and manage/cancel bookings on **My Bookings**.
- **Outdoor Weather Forecast**: Fetches hourly temperature and rain chance from Open-Meteo for outdoor events with valid coordinates within the 16-day forecast window, with a 5-second timeout and fallback states.
- **Accessibility & Responsive Design**: Light/Dark mode toggle and adjustable text size (`Normal`, `Large`, `Extra Large`) persisted in `localStorage`, skip-to-content link, `:focus-visible` outlines, and clean mobile/tablet/desktop layouts.

## Environment Setup
1. Copy `.env.example` to `.env.local` beside `package.json`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your Supabase project credentials in `.env.local` (never commit `.env.local`):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
   ```

## Supabase SQL Execution Order
Run these files in **Supabase Dashboard → SQL Editor** in the following exact order:

1. **`supabase/schema.sql`** — Creates `public.events`, enables Row Level Security, grants `usage` on `public` and `select` on `public.events` to `anon` and `authenticated`, and creates the `is_published = true` read policy.
2. **`supabase/seed.sql`** — Inserts the 3 demo events (including the outdoor event tomorrow in `Asia/Kolkata` with coordinates for Open-Meteo).
3. **`supabase/migrations/20261216_auth_bookings.sql`** — Creates `public.bookings`, enables RLS so students can read only their own bookings, and creates the `reserve_event`, `cancel_booking`, and `get_event_confirmed_count` functions.

## Local Run Commands
```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```
