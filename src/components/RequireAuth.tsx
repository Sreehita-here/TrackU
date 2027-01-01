import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Centered from './layout/Centered'

/** Guards every private route: waits for the session, then redirects if there is none. */
export default function RequireAuth() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <Centered>
        <p className="text-18 text-muted">Loading…</p>
      </Centered>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
