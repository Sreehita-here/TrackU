-- TrackU database schema.
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- Safe to re-run: it drops and recreates the five tables.

drop table if exists public.ticks cascade;
drop table if exists public.notes cascade;
drop table if exists public.todos cascade;
drop table if exists public.habits cascade;
drop table if exists public.categories cascade;

-- ── Tables ───────────────────────────────────────────────────────────────────

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now()
);

-- Category names are unique per user, ignoring case.
create unique index categories_user_name_key on public.categories (user_id, lower(name));

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Deleting a category leaves its habits in place, uncategorised.
  category_id uuid references public.categories (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  start_date date not null,
  archived_on date,
  -- How often the habit is ticked, and the gap for a custom one.
  tracker_type text not null default 'daily'
    check (tracker_type in ('daily', 'weekly', 'monthly', 'custom')),
  tracker_interval_days integer not null default 1
    check (tracker_interval_days between 1 and 365),
  -- A sub-item is a habit too, pointing at the habit it belongs to. Deleting the
  -- parent deletes its sub-items with it.
  parent_id uuid references public.habits (id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index habits_user_id_idx on public.habits (user_id);
create index habits_parent_id_idx on public.habits (parent_id);

-- Active names are unique per user within their own level, ignoring case: a
-- habit among habits, a sub-item among its parent's sub-items.
create unique index habits_active_name_key
  on public.habits (
    user_id,
    coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(name)
  )
  where archived_on is null;

create table public.ticks (
  -- A tick row existing means the habit was done that day.
  habit_id uuid not null references public.habits (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  primary key (habit_id, date)
);

create index ticks_user_id_date_idx on public.ticks (user_id, date);

create table public.notes (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  body text not null default '' check (char_length(body) <= 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- The daily to-do board. One row per task, tagged with the day it belongs to;
-- the app only ever loads today's rows, so the board resets each morning.
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  text text not null check (char_length(btrim(text)) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index todos_user_id_date_idx on public.todos (user_id, date);

-- Keep notes.updated_at accurate so two devices can detect a conflicting edit.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- ── Row Level Security ───────────────────────────────────────────────────────

alter table public.categories enable row level security;
alter table public.habits enable row level security;
alter table public.ticks enable row level security;
alter table public.notes enable row level security;
alter table public.todos enable row level security;

-- categories: only the owner may read or change a row.
create policy categories_select_own on public.categories
  for select using (auth.uid() = user_id);
create policy categories_insert_own on public.categories
  for insert with check (auth.uid() = user_id);
create policy categories_update_own on public.categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy categories_delete_own on public.categories
  for delete using (auth.uid() = user_id);

-- habits: only the owner, and the category (when set) must belong to that owner.
create policy habits_select_own on public.habits
  for select using (auth.uid() = user_id);
create policy habits_insert_own on public.habits
  for insert with check (
    auth.uid() = user_id
    and (
      category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = category_id and c.user_id = auth.uid()
      )
    )
  );
create policy habits_update_own on public.habits
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = category_id and c.user_id = auth.uid()
      )
    )
  );
create policy habits_delete_own on public.habits
  for delete using (auth.uid() = user_id);

-- ticks: only the owner, and the habit must belong to that owner.
create policy ticks_select_own on public.ticks
  for select using (auth.uid() = user_id);
create policy ticks_insert_own on public.ticks
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  );
create policy ticks_update_own on public.ticks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy ticks_delete_own on public.ticks
  for delete using (auth.uid() = user_id);

-- notes: only the owner.
create policy notes_select_own on public.notes
  for select using (auth.uid() = user_id);
create policy notes_insert_own on public.notes
  for insert with check (auth.uid() = user_id);
create policy notes_update_own on public.notes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy notes_delete_own on public.notes
  for delete using (auth.uid() = user_id);

-- todos: only the owner.
create policy todos_select_own on public.todos
  for select using (auth.uid() = user_id);
create policy todos_insert_own on public.todos
  for insert with check (auth.uid() = user_id);
create policy todos_update_own on public.todos
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy todos_delete_own on public.todos
  for delete using (auth.uid() = user_id);

-- ── Grants ───────────────────────────────────────────────────────────────────
-- Signed-in users get table access; Row Level Security decides which rows.

grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.habits to authenticated;
grant select, insert, update, delete on public.ticks to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, update, delete on public.todos to authenticated;
