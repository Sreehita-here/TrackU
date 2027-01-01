import {
  ChartColumn,
  ListChecks,
  ListTodo,
  NotebookPen,
  SquareCheck,
  type LucideIcon,
} from 'lucide-react'

/** The parts of the app, each with its own accent colour (index.css). */
export type Section = 'tick' | 'todo' | 'progress' | 'habits' | 'notes'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

/** The sections a user can move between: the sidebar and the phone bottom bar. */
export const PRIMARY_NAV: NavItem[] = [
  { to: '/tick', label: 'Tick', icon: SquareCheck },
  { to: '/todo', label: 'To-do', icon: ListTodo },
  { to: '/progress', label: 'Progress', icon: ChartColumn },
  { to: '/habits', label: 'Habits', icon: ListChecks },
  { to: '/notes', label: 'Notes', icon: NotebookPen },
]

/** The section a path belongs to, so the page can pick up its accent. */
export function sectionFor(pathname: string): Section {
  const first = pathname.split('/')[1] ?? ''
  if (first === 'todo' || first === 'progress' || first === 'habits' || first === 'notes') {
    return first
  }
  return 'tick'
}
