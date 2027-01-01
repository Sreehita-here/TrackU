import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Centered from '../components/layout/Centered'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function Login() {
  const { session, loading } = useAuth()
  const location = useLocation()
  const [failed, setFailed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // The callback sends us back here with this flag when sign-in did not finish.
  const cameBackFailed = (location.state as { failed?: boolean } | null)?.failed === true

  if (loading) {
    return (
      <Centered>
        <p className="text-18 text-muted">Loading…</p>
      </Centered>
    )
  }

  // Already signed in: never show the login page.
  if (session) {
    return <Navigate to="/tick" replace />
  }

  async function handleSignIn() {
    setFailed(false)
    setSubmitting(true)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setFailed(true)
      setSubmitting(false)
    }
    // On success the browser leaves this page for Google, so there is nothing to reset.
  }

  return (
    <Centered>
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-md border border-line bg-surface p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-24 font-semibold tracking-tight text-ink">
            Track<span className="text-accent">U</span>
          </h1>
          <p className="text-15 text-muted">Build habits, one tick at a time.</p>
        </div>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={submitting}
          className="flex items-center justify-center gap-2 rounded-md border border-line bg-canvas px-4 py-2.5 text-15 font-medium text-ink transition-colors duration-150 hover:border-accent hover:text-accent disabled:opacity-60"
        >
          {submitting ? 'Opening Google…' : 'Continue with Google'}
        </button>
        {(failed || cameBackFailed) && (
          <p
            role="alert"
            className="rounded-md border border-line bg-canvas px-3 py-2 text-13 text-ink"
          >
            Sign-in didn&apos;t finish. Please try again.
          </p>
        )}
      </div>
    </Centered>
  )
}
