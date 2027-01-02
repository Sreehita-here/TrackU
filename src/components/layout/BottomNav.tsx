import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { SPRING_SNAPPY } from '../ui/MotionPrimitives'
import { PRIMARY_NAV } from './nav'

export default function BottomNav() {
  return (
    <nav
      aria-label="Sections"
      className="glass-bar sticky bottom-0 z-30 flex border-t border-line wide:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {PRIMARY_NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          data-accent={to.slice(1)}
          className={({ isActive }) =>
            [
              'relative flex flex-1 flex-col items-center gap-1 pt-2.5 pb-2 text-11 transition-colors duration-150',
              isActive ? 'font-semibold text-accent' : 'font-medium text-muted',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId="bottomnav-active-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="glow-soft absolute top-0 h-[3px] w-10 rounded-full bg-accent"
                />
              )}
              <Icon
                aria-hidden="true"
                size={20}
                strokeWidth={isActive ? 2.1 : 1.6}
                className="transition-transform duration-150"
              />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
