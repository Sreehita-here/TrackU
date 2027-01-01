# TrackU

A private habit tracker for laptop and phone, synced through your Google account.

Tick off habits day by day, watch your streaks and percentages build up, keep a plain-text
note for each day, and jot the day's small tasks on a pinned to-do sheet. Everything lives in
your own Supabase project, behind your Google login — no data is shared with anyone.

## Features

- **Tick** — a phone-friendly "Today" list and a laptop month grid. One box per habit per day
  (or per week / month / custom interval). Ticks save instantly and revert with a Retry if a
  save fails.
- **To-do** — a ruled sheet "pinned" to the wall for the day's tasks, with a done / total count
  in the corner. Cleared automatically the next day.
- **Progress** — month summary, weekly rings, a daily bar chart, a sortable habit table, top
  habits and a 12-month history. Streaks cross month and year boundaries.
- **Habits** — group habits into categories, add sub-items, reorder, archive and restore, and
  permanently delete (guarded by typing the habit's name).
- **Notes** — one plain-text note per date, with local drafts so nothing is lost while typing,
  plus a conflict dialog if the same note changed on another device.
- **Levels** — every tick earns XP, which builds levels and titles from Novice to Legend.
- **Themes** — light and dark, with a neon accent per section in the dark theme. Your choice is
  saved on the device.

## Tech stack

- React 19 + Vite + TypeScript (strict)
- Tailwind CSS v4
- React Router 7
- TanStack Query for data and caching
- Recharts for charts, date-fns for local dates
- Lucide for icons
- Supabase (Postgres, Auth with Google, Row Level Security) — no custom server
- Vitest for the statistics tests
- Deployed on Vercel

## Project structure

```
src/
  components/     UI grouped by area (layout, ticks, progress, habits, notes, gamification)
  hooks/          data + browser hooks (auth, theme, habits, ticks, notes, todos, ...)
  lib/            pure logic: types, dates, ticks, statistics, gamification, Supabase client
  pages/          one file per route
supabase/
  schema.sql      full database setup (all tables, policies, grants)
  todos.sql       incremental: adds only the to-do table
```

## Getting started

### 1. Prerequisites

- Node.js 20 or newer, and npm.

### 2. Install

```bash
npm install
```

### 3. Environment variables

Copy `.env.example` to `.env` and fill in the two values from your Supabase project
(dashboard → **Project Settings → API**):

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

The anon / publishable key is safe to expose in the browser. Never put the `service_role` key
in `.env` or in code. `.env` is git-ignored.

### 4. Create the database

1. Open your Supabase project → **SQL Editor → New query**.
2. Paste the whole of `supabase/schema.sql` and click **Run**. This creates every table and
   turns on Row Level Security, so each account can only ever see its own rows.

> Already have the tables and only need the to-do board? Run `supabase/todos.sql` instead —
> it adds just the `todos` table and leaves your other data untouched.

### 5. Turn on Google sign-in

1. In the **Google Cloud Console**, create a project and set up the OAuth consent screen
   (app name, support email, audience **External**).
2. Create an OAuth client of type **Web application**.
3. Authorized JavaScript origins: `http://localhost:5173` and your Vercel URL.
4. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
5. In **Supabase → Authentication → Providers**, enable **Google** and paste the Client ID and
   Client Secret (the secret goes only into the Supabase dashboard, never into code).
6. In **Supabase → Authentication → URL Configuration**, set the Site URL to your Vercel URL
   and add `http://localhost:5173/auth/callback` and `<vercel-url>/auth/callback` to the
   redirect list.
7. While the Google app is in **Testing**, add your Gmail under **Test users**. Publish the app
   when you want other people to be able to sign in.

### 6. Run it

```bash
npm run dev
```

Open <http://localhost:5173> and sign in with **Continue with Google**.

> Vite only reads `.env` at startup — restart the dev server after changing it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on port 5173 |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the statistics tests once |

## Deploying

The front end is a static single-page app, so Vercel + the GitHub integration is enough:

1. Import the repository into Vercel.
2. Add the two `VITE_*` environment variables in the project's settings.
3. Add a rewrite so that any path serves `index.html` — otherwise refreshing a page like
   `/progress` returns a 404, since those routes only exist in the browser.

Remember to add your Vercel URL to the Supabase redirect list and the Google client's origins.

## Notes

- Dates are the device's **local** calendar date (`YYYY-MM-DD`), never derived from
  `toISOString()`, so a tick at 00:15 is stored under the new day.
- The app refetches when the window regains focus, so two devices stay in step.
- Signing out clears the session and the whole React Query cache, so a different account can
  never see the previous one's data.
