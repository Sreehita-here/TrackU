# Build checklist

Tick an item only after it is tested. Items only the owner can check are confirmed by the owner.

## Phase 1: Setup, theme, layout, navigation

- [x] App runs on my laptop with no console errors
- [x] All routes open and the navigation highlights the current page
- [x] Sidebar shows on laptop, bottom bar on phone width
- [x] Light, Dark and System themes work and survive a refresh
- [x] Colours and font match section 6

## Phase 2: Database, security, Google login

- [x] SQL runs without errors and all four tables have Row Level Security on
- [x] "Continue with Google" signs in and opens `/tick`
- [x] Refreshing and reopening the browser keeps me signed in
- [x] Logged-out visitors are sent to `/login`
- [x] Cancelling Google sign-in shows the error message
- [x] A second account cannot see the first account's data
- [x] `.env` is not committed to Git and the Client Secret is not in the code

## Phase 3: Habits

- [x] I can add, edit and reorder habits
- [x] Empty and duplicate names are rejected
- [x] I can create, rename and delete categories
- [x] Archive and Restore work
- [x] Permanent delete asks me to type the name
- [x] Changes are still there after a refresh

## Phase 4: Tick section

- [x] Today list works on phone and month grid on laptop
- [x] Ticks save and remain after a refresh
- [x] Future and before-start boxes cannot be clicked
- [x] A failed save reverts the box and offers Retry
- [x] Habit names stay fixed while dates scroll
- [x] Keyboard controls work
- [x] 28, 29, 30 and 31-day months display correctly

## Tracker types (added after Phase 4)

- [x] The Habits list shows each habit's tracker next to its start date
- [x] I can set Daily, Weekly, Monthly or every-N-days when adding or editing a habit
- [x] A weekly habit shows one box per week in the day list and the month grid
- [x] A monthly habit shows one box for the whole month
- [x] A custom habit shows one box every N days, counted from its start date
- [x] A weekly, monthly or custom habit is never marked missed outside its own periods
- [x] The streak says weeks or months for those habits, not days
- [x] Boxes before the first period are a dash and boxes for a period that has not begun are faint

## Sub-habits (added after Tracker types)

A Daily habit can have sub-items (for example a Hobby with Art, Gaming, Singing, Reading). Ticking any sub-item marks the habit done for that day; the habit's own box is still there too.

- [x] A Daily habit can have sub-items, added, renamed and removed when creating or editing it
- [x] Only Daily habits offer sub-items, and a habit that already has sub-items stays Daily
- [x] Sub-items show under their habit in the Habits list
- [x] Each sub-item has its own box in the day list and the month grid
- [x] Ticking any sub-item marks the habit done for that day
- [x] Clicking the habit's own box when it is done clears the habit and all its sub-items for that day
- [x] Each sub-item keeps its own streak, and the habit's streak counts any day a sub-item was done
- [x] A sub-item name that repeats another sub-item of the same habit is rejected
- [x] Sub-items are still there after a refresh

## Phase 5: Progress

- [x] Statistics tests pass
- [x] Percentages match a hand count for one habit
- [x] Streaks are correct across a month and year boundary
- [x] Rings, daily chart, habit table and top habits match the grid
- [x] Empty periods show "–"
- [x] Past months and the 12-month history work

## Phase 6: Daily Notes

- [x] Today's note opens ready to type
- [x] Save works and shows its status
- [x] Past dates work and future dates are blocked
- [x] Search finds text and opens the right date
- [x] Offline text is not lost
- [x] A change from another device asks which version to keep

# Changes and edits

Work added or changed after `do.md` was written. `do.md` itself is left untouched.

## 2027-01-01 — Tracker types (built and tested)

A habit is no longer always a daily one. Each habit now has a **Tracker**: Daily (the default), Weekly, Monthly, or Custom — one box every N days, counted from the habit's start date. The Tracker sits beside the existing Categories, which are unchanged.

- Database: `habits.tracker_type` (`daily` | `weekly` | `monthly` | `custom`) and `habits.tracker_interval_days`.
- A tick is still one row in `ticks`, saved against the first day of its period (the Monday of a week, the 1st of a month).
- The Add/Edit habit dialog sets the Tracker; the Habits list shows it next to the start date.
- Both Tick views draw one box per period, and the Day row and streaks only count a habit's own periods.
- Changing a habit's Tracker keeps its old ticks; only the ones that line up with the new Tracker count.
- Touched: `types.ts`, `dates.ts`, `ticks.ts`, `stats.ts`, `useHabits.ts`, `HabitDialog.tsx`, `TodayList.tsx`, `MonthGrid.tsx`, `Tick.tsx`, `Habits.tsx`, `schema.sql`.

## 2027-01-01 — Sub-habits (built and tested)

A habit can now carry **sub-items**. For a habit like "Hobby", add Art, Gaming, Singing and Reading: ticking any one of them marks the hobby done for that day, and doing more than one also works.

- Database: `habits.parent_id`, a link from a sub-item to the habit it belongs to. The unique-name rule now counts by level, so two different habits can each have a sub-item named "Reading".
- A sub-item is a habit row of its own, so it keeps its own history and streak.
- Only Daily habits can have sub-items; a habit that already has them keeps the Daily tracker.
- The habit's own box counts as done when any sub-item is ticked. Clicking it when done clears the whole day: the habit and all of its sub-items.
- Touched: `schema.sql`, `types.ts`, `useHabits.ts`, `useTicks.ts`, `ticks.ts`, `stats.ts`, `HabitDialog.tsx`, `TodayList.tsx`, `MonthGrid.tsx`, `Tick.tsx`, `Habits.tsx`.

## 2027-01-01 — Top habits list (Phase 5 tweak)

Section 8.2 says "up to 10", changed at the owner's request.

- The Top habits list shows **5** habits instead of up to 10.
- Sub-items are listed as well, each on its own line with its habit in front, for example "Hobby › Art".
- A sub-item's line counts only its own days; the habit's line still counts every day any of its sub-items was done.
- Touched: `stats.ts` (optional `parentName` on a row), `TopHabits.tsx`, `Progress.tsx`.

## 2027-01-01 — Daily Notes (Phase 6)

Two changes to section 10, both at the owner's request:

1. **Save / Edit instead of autosave.** Section 10 says the note saves by itself one second after typing stops. It now waits for the **Save** button: a date is read-only until **Edit** is pressed, typing does nothing to the database, and **Save** writes the note and returns to the read view. The checklist box "Autosave works and shows its status" is reworded to "Save works and shows its status" to match.
2. **Decide later.** The "which version to keep" dialog can be closed with **Decide later**, which keeps the typed text as a local draft and leaves it unsaved rather than choosing for the user.

Everything else follows section 10 as written:

- One plain-text note per date; today opens in edit mode with the cursor at the end of the text.
- The left list shows dates with notes, newest first, first line as the preview; search filters it and the date picker opens any past or present date.
- Text that has not been saved is kept in `localStorage` per account and date, so leaving mid-edit, going offline or closing the tab does not lose it. Coming back to that date opens it ready to save again.
- Clearing a note deletes it; Delete asks for confirmation.
- A note changed on another device is detected before saving, and the dialog compares both versions side by side.
- Touched: `lib/notes.ts`, `hooks/useNotes.ts`, `pages/Notes.tsx`, `components/notes/NoteEditor.tsx`, `components/notes/NotesList.tsx`, `components/notes/ConflictDialog.tsx`.

## 2027-01-02 — UI polish pass + XP levels

Visual work across the whole app, plus one small game layer. No data or behaviour changed except where noted.

- **Light theme** made more defined and darker: canvas, ink, muted and line are deeper, and each section's accent is now a saturated, readable colour.
- **Dark theme** gets a **neon accent per section** — Tick green, Progress violet, Habits amber, Notes pink, Settings blue — with a soft glow on the active bars and boxes. This is a deliberate bend of section 6 (which asks for no glow): the glow is **dark-theme only**, so the light theme stays flat and paper-calm.
- The per-section accents work through **one CSS variable** (`--c-accent`) re-pointed by `[data-accent]` rules on the main area and on each nav link, so every accent in a section follows it without any component knowing the colour. The week tints and the Progress charts also follow the theme now.
- **Tick page** tidied: the two duplicated view switches were replaced by a single Day / Month-grid control, the header is aligned through a shared page header, and the day rows and month grid are neater.
- Also polished: page headers, dialogs, the month selector, the notes list/editor, the habits list, settings and the login card.

### XP levels (the "game" bit)

Every ticked period is worth **10 XP**, and XP fills levels: level 1 costs 100 XP and each level after costs 50 more, with titles running Novice → Legend. It is worked out from the ticks already loaded, so **nothing is stored and no database change was needed**. A small "Level N" pill sits in the Tick header and moves as you tick; a full card sits at the top of Progress.

- Touched: `lib/gamification.ts` (new), `components/gamification/Level.tsx` (new), `index.css`, `components/layout/PageHeader.tsx` (new), `AppShell.tsx`, `Sidebar.tsx`, `BottomNav.tsx`, `MobileTopBar.tsx`, `nav.ts`, `MonthSelector.tsx`, `Dialog.tsx`, `ThemeControl.tsx`, `components/ticks/*`, `components/progress/*`, `components/notes/*`, `components/habits/*`, `pages/Tick.tsx`, `pages/Progress.tsx`, `pages/Habits.tsx`, `pages/Notes.tsx`, `pages/Settings.tsx`, `pages/Login.tsx`.

## 2027-01-02 — Tick grid fixes + the To-do board

### Tick / month grid
- The tick boxes were sitting at the left of each column instead of in the middle. The box was a block-level flex, so `text-center` could not centre it; it is now an inline box, so every box lines up with its date and its Day %.
- The date header used a see-through tint, so rows scrolling up showed through it. The header keeps a solid surface with the week tint on its own layer behind the text, and the sticky layers were re-stacked (corner > date header > row headers), so **nothing overlaps** while scrolling.
- Touched: `components/ticks/TickBox.tsx`, `components/ticks/MonthGrid.tsx`.

### To-do board (new section)
- A new **To-do** section: a cream ruled sheet, pinned in the middle, with the day's tasks and a **done / total** count in the top-right corner. Add with the bottom line or the Add task row, click a task to edit it, and delete from the hover button. Each task has a rounded tick-off circle.
- It is **per day only** — the board loads just today's rows, so it is blank again tomorrow; nothing is kept long term. The list is per account behind Row Level Security.
- Needs one table. Setup step:

  1. Open your Supabase project → **SQL Editor** → **New query**.
  2. Paste the whole of `supabase/todos.sql` and click **Run**. (This adds only the `todos` table, leaving your habits, ticks and notes untouched.)
  3. Reload the app and open **To-do** in the sidebar (or the bottom bar on a phone).

- A paper page cannot be square and shadowless, so the sheet uses rounded corners, a soft drop shadow and a ruled-line background — small deliberate bends of section 6, dark theme or light.
- Touched: `supabase/todos.sql` (new), `supabase/schema.sql`, `hooks/useTodos.ts` (new), `pages/Todo.tsx` (new), `App.tsx`, `components/layout/nav.ts`, `index.css`.

### Tick / day list
- In the **Today** (day) list the tick box now sits in the **middle** of each row: the name (and the period, for weekly/monthly habits) is on the left, the box is centred, and the streak is on the right. Both side columns share the spare space equally, so the box lands exactly in the middle on ordinary rows and sub-item rows alike.
- Touched: `components/ticks/TodayList.tsx`.

### Top bar: account picture + theme switch (Settings removed)
- The **Settings** section is gone (both the sidebar link and the phone's top-right icon), since its only contents were the theme picker and the Sign out button. The `/settings` route, `pages/Settings.tsx`, `components/ThemeControl.tsx` and the unused `settings` accent were removed with it.
- A single **top bar** now sits at the top of every signed-in screen. On the right it shows:
  - a **light/dark switch** (Sun/Moon icon) that flips the theme with one click, and
  - the **Google account picture**, which opens a small **"Sign out"** confirmation; confirming signs out and `RequireAuth` returns to the login screen. If no picture is available, the first letter of the name is shown instead.
- Touched: `components/layout/TopBar.tsx` (new), `components/layout/AppShell.tsx`, `components/layout/nav.ts`, `components/layout/Sidebar.tsx`, `App.tsx`, `index.css`; removed `MobileTopBar.tsx`, `pages/Settings.tsx`, `components/ThemeControl.tsx`.
- Signing out now also **clears the whole React Query cache** (habits, ticks, notes, tasks), so a later sign-in as a different account can never show the previous one's data. It is handled in `hooks/useAuth.tsx` on the `SIGNED_OUT` auth event, which covers the button, an expired session and another tab alike.
