import { Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { sectionFor } from './nav'

export default function AppShell() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        {/* data-accent gives every section its own accent colour (index.css). */}
        <main
          data-accent={sectionFor(pathname)}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 wide:px-10 wide:py-8"
        >
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </div>
  )
}
