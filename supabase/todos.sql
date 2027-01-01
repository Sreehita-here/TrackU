-- TrackU — the daily to-do board (section: To-do).
-- Adds one table. Run this once in the Supabase SQL editor
-- (Dashboard → SQL Editor → New query → paste → Run).
-- Safe to re-run: it drops and recreates only the to-do table, so your
-- habits, ticks, categories and notes are left alone.

drop table if exists public.todos cascade;

create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The board is per day: the app only ever loads and shows today's rows, so
  -- yesterday's list is simply gone tomorrow.
  date date not null,
  text text not null check (char_length(btrim(text)) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index todos_user_id_date_idx on public.todos (user_id, date);

-- ── Row Level Security ───────────────────────────────────────────────────────

alter table public.todos enable row level security;

-- todos: only the owner may read or change a row.
create policy todos_select_own on public.todos
  for select using (auth.uid() = user_id);
create policy todos_insert_own on public.todos
  for insert with check (auth.uid() = user_id);
create policy todos_update_own on public.todos
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy todos_delete_own on public.todos
  for delete using (auth.uid() = user_id);

-- ── Grants ───────────────────────────────────────────────────────────────────

grant select, insert, update, delete on public.todos to authenticated;
