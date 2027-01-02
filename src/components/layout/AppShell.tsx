import { AnimatePresence } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { sectionFor } from './nav'
import { PageTransition } from '../ui/MotionPrimitives'

export default function AppShell() {
  const { pathname } = useLocation()
  const section = sectionFor(pathname)

  return (
    <div data-accent={section} className="flex min-h-dvh bg-canvas text-ink">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 pt-5 pb-10 wide:px-10 wide:pt-7 wide:pb-12">
          <AnimatePresence mode="wait" initial={false}>
            <PageTransition key={section}>
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </main>
        <BottomNav />
      </div>
    </div>
  )
}
