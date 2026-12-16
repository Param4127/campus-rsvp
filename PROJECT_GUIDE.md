# Campus RSVP — Project Guide for Judges

This guide maps each part of Campus RSVP to the exact files in the repository and explains how the authentication, database, weather, and accessibility flows work.

## 1. Routes & App Shell
- **`src/main.jsx`**: Mounts the React application and loads `src/styles.css`.
- **`src/App.jsx`**: Sets up `BrowserRouter` with four routes:
  - `/` → `EventsPage` (published event catalog + category filter)
  - `/events/:slug` → `EventDetailPage` (event details, weather forecast, reserve/cancel)
  - `/login` → `AuthPage` (student login and signup)
  - `/bookings` → `MyBookingsPage` (signed-in student's reservations)
  - Also renders the sticky `Navbar` with links, signed-in email, logout button, dark-mode toggle, text-size selector, and `EN` / `हिं` language switcher.

## 2. Supabase Client & Authentication
- **`src/lib/supabase.js`**: Creates the Supabase client using `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from `.env.local` (never privileged service-role keys). Exposes `isSupabaseConfigured` to show a clear setup message if env vars are missing.
- **`src/context/AuthContext.jsx`**: Wraps the app in `AuthProvider`, restores the active session via `supabase.auth.getSession()`, listens to `onAuthStateChange`, and exposes `signIn`, `signUp`, and `signOut`.
- **`src/pages/AuthPage.jsx`**: Handles email/password validation (minimum 6 characters), toggles between login and signup, shows an email-verification notice when Supabase requires confirmation, and redirects back to `location.state.from` (so a visitor sent from an event returns to that same event).

## 3. Booking UI & Database Migration
- **`supabase/schema.sql`** & **`supabase/seed.sql`**: Defines `public.events` with RLS, `SELECT` grants for `anon` and `authenticated`, and 3 demo events.
- **`supabase/migrations/20261216_auth_bookings.sql`**:
  - Creates `public.bookings` with a `unique (event_id, user_id)` constraint so each student can hold at most one booking per event.
  - Enables RLS so authenticated students can `select` only rows where `auth.uid() = user_id`.
  - Defines `reserve_event(p_event_id)` and `cancel_booking(p_booking_id)` as `security definer` functions that derive the student from `auth.uid()` and lock the parent `public.events` row (`FOR UPDATE`) to serialize concurrent reservations and prevent overbooking the last spot.
  - Defines `get_event_confirmed_count(p_event_id)` so Event Detail can show remaining spots without exposing other students' bookings.
- **`src/pages/EventDetailPage.jsx`**: Displays remaining capacity (`spotsLeft / capacity`) and lets signed-in students reserve or cancel a spot (or sends signed-out visitors to `/login`).
- **`src/pages/MyBookingsPage.jsx`**: Queries the signed-in student's bookings joined with `events`, handles loading/empty/error states, and cancels confirmed bookings via `cancel_booking`.

## 4. Open-Meteo Weather Integration
- **`src/lib/openMeteo.js`** *(the only file calling the external weather API)*:
  - Queries `https://api.open-meteo.com/v1/forecast` with `hourly=temperature_2m,precipitation_probability`, `timezone=Asia/Kolkata`, and `forecast_days=16`.
  - Checks whether the event is within the 16-day forecast window before fetching, enforces a 5-second `AbortController` timeout, and selects the forecast hour matching the event's `Asia/Kolkata` local time.
- **`src/pages/EventDetailPage.jsx`**: Calls `fetchOutdoorEventWeather` only when `is_outdoor` is true and coordinates are valid, rendering loading, outside-window, unavailable, or live forecast states with visible Open-Meteo attribution. Booking works independently if weather fails.

## 5. Language & Accessibility Controls
- **`src/App.jsx`**: Persists `theme` (`light` / `dark`) and `textSize` (`normal` / `large` / `xlarge`) in `localStorage` and sets `data-theme` and `data-text-size` on `<html>`. Translates all navbar and display controls into English and Hindi (`EN` / `हिं`).
- **`src/lib/format.js`**: Formats event dates and times in `Asia/Kolkata` (`en-IN` / `hi-IN`).
- **`src/styles.css`**: Defines light and dark CSS color tokens, root `font-size` scaling (`100%`, `112.5%`, `125%`), a keyboard-accessible `.skip-link`, `:focus-visible` outlines, and responsive wrapping rules for phone, tablet, and desktop widths.
