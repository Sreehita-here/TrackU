import { NavLink } from 'react-router-dom'
import { PRIMARY_NAV } from './nav'

export default function BottomNav() {
  return (
    <nav
      aria-label="Sections"
      className="sticky bottom-0 z-10 flex border-t border-line bg-surface wide:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {PRIMARY_NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          data-accent={to.slice(1)}
          className={({ isActive }) =>
            [
              'relative flex flex-1 flex-col items-center gap-1 pt-2.5 pb-2 text-13 transition-colors duration-150',
              isActive ? 'font-medium text-accent' : 'text-muted',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <span
                aria-hidden="true"
                className={[
                  'absolute top-0 h-0.5 w-8 rounded-full bg-accent transition-opacity duration-150',
                  isActive ? 'opacity-100' : 'opacity-0',
                ].join(' ')}
              />
              <Icon aria-hidden="true" size={20} strokeWidth={1.5} />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
