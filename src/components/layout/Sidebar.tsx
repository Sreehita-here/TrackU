import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import BrandMark from '../ui/BrandMark'
import { SPRING_SNAPPY } from '../ui/MotionPrimitives'
import { PRIMARY_NAV } from './nav'

export default function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 self-start flex-col border-r border-line bg-surface wide:flex">
      <div className="flex items-center gap-2.5 px-5 pt-6 pb-5">
        <BrandMark size={28} />
        <div className="flex flex-col leading-none">
          <span className="font-display text-18 font-bold tracking-tight text-ink">
            Track<span className="text-accent">U</span>
          </span>
          <span className="mt-0.5 font-mono text-11 tracking-wider text-subtle uppercase">
            Daily Studio
          </span>
        </div>
      </div>

      <div className="px-4 pb-2">
        <span className="font-mono text-11 tracking-[0.12em] text-subtle uppercase">
          Workspace
        </span>
      </div>

      <nav aria-label="Sections" className="flex flex-1 flex-col gap-1 px-3">
        {PRIMARY_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            data-accent={to.slice(1)}
            className={({ isActive }) =>
              [
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-14 transition-colors duration-150',
                isActive ? 'font-semibold text-accent' : 'font-medium text-muted hover:text-ink',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="glow-soft absolute inset-0 rounded-xl border border-accent/20 bg-accent/10"
                  />
                )}
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-bar"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full bg-accent"
                  />
                )}
                <Icon
                  aria-hidden="true"
                  size={18}
                  strokeWidth={isActive ? 2 : 1.7}
                  className="relative z-10 transition-transform duration-150 group-hover:scale-105"
                />
                <span className="relative z-10">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-line px-5 py-4">
        <p className="font-mono text-11 text-subtle">Synced via Google</p>
      </div>
    </aside>
  )
}
