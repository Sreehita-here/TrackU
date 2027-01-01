import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Centered from '../components/layout/Centered'
import { useAuth } from '../hooks/useAuth'

/**
 * Where Google sends the user back. Supabase reads the tokens out of the URL for us;
 * we only have to wait for the session, or report a cancelled / failed sign-in.
 */
export default function AuthCallback() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const search = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const failed =
      search.has('error') ||
      hash.has('error') ||
      search.has('error_code') ||
      hash.has('error_code')

    if (failed) {
      navigate('/login', { replace: true, state: { failed: true } })
      return
    }

    if (loading) return

    navigate(session ? '/tick' : '/login', {
      replace: true,
      state: session ? undefined : { failed: true },
    })
  }, [loading, session, navigate])

  return (
    <Centered>
      <p className="text-18 text-muted">Signing you in…</p>
    </Centered>
  )
}
