import { NavLink } from 'react-router-dom'
import { PRIMARY_NAV } from './nav'

export default function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 self-start flex-col border-r border-line bg-surface wide:flex">
      <div className="px-5 py-5">
        <span className="text-18 font-semibold tracking-tight text-ink">TrackU</span>
      </div>
      <nav aria-label="Sections" className="flex flex-col gap-0.5 px-2">
        {PRIMARY_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            data-accent={to.slice(1)}
            className={({ isActive }) =>
              [
                'group relative flex items-center gap-2.5 rounded-md border px-3 py-2 text-15 transition-colors duration-150',
                isActive
                  ? 'border-line bg-canvas font-medium text-accent'
                  : 'border-transparent text-muted hover:text-ink',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden="true"
                  className={[
                    'absolute left-0 h-4 w-0.5 rounded-full bg-accent transition-opacity duration-150',
                    isActive ? 'opacity-100' : 'opacity-0',
                  ].join(' ')}
                />
                <Icon aria-hidden="true" size={18} strokeWidth={1.5} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
