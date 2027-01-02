import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import BrandMark from '../components/ui/BrandMark'
import { useAuth } from '../hooks/useAuth'

/**
 * Where Google sends the user back. Supabase reads the tokens out of the URL;
 * we simply wait for the session or report a cancelled / failed sign-in.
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
    <div
      data-accent="tick"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-4"
    >
      <motion.div
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
      >
        <BrandMark size={44} />
      </motion.div>
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="font-display text-18 font-semibold text-ink">Signing you in…</h1>
        <p className="font-mono text-12 text-muted">Syncing your private workspace</p>
      </div>
    </div>
  )
}
