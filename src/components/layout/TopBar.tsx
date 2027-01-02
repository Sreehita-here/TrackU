import { useState } from 'react'
import { motion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import Dialog from '../Dialog'
import BrandMark from '../ui/BrandMark'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { supabase } from '../../lib/supabase'

/**
 * The refined glass strip along the top of every signed-in screen.
 */
export default function TopBar() {
  const { session } = useAuth()
  const { resolved, setTheme } = useTheme()
  const [asking, setAsking] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [failed, setFailed] = useState(false)

  const meta = (session?.user.user_metadata ?? {}) as Record<string, unknown>
  const avatar =
    typeof meta.avatar_url === 'string'
      ? meta.avatar_url
      : typeof meta.picture === 'string'
        ? meta.picture
        : undefined
  const name =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    session?.user.email ||
    'Account'

  async function signOut() {
    setSigningOut(true)
    setFailed(false)
    const { error } = await supabase.auth.signOut()
    if (error) {
      setSigningOut(false)
      setFailed(true)
      return
    }
    setSigningOut(false)
    setAsking(false)
  }

  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-line">
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center gap-3 px-4 wide:px-10">
        <div className="flex items-center gap-2 wide:hidden">
          <BrandMark size={24} />
          <span className="font-display text-18 font-bold tracking-tight text-ink">
            Track<span className="text-accent">U</span>
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9, rotate: resolved === 'dark' ? 30 : -30 }}
            aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
            className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors duration-150 hover:border-accent/40 hover:text-accent elev-xs"
          >
            {resolved === 'dark' ? (
              <Sun aria-hidden="true" size={17} strokeWidth={1.8} />
            ) : (
              <Moon aria-hidden="true" size={17} strokeWidth={1.8} />
            )}
          </motion.button>

          <button
            type="button"
            aria-label={`Account: ${name}`}
            onClick={() => setAsking(true)}
            className="flex items-center gap-2 rounded-full border border-line bg-surface p-0.5 pr-0.5 transition-all duration-150 hover:border-accent/40 wide:pr-3 elev-xs"
          >
            {avatar !== undefined ? (
              <img
                src={avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-13 font-semibold text-accent">
                {name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="hidden max-w-36 truncate text-13 font-medium text-ink wide:block">
              {name.split(' ')[0]}
            </span>
          </button>
        </div>
      </div>

      <Dialog open={asking} onClose={() => setAsking(false)} title="Sign out">
        <p className="text-14 leading-relaxed text-muted">
          Sign out of TrackU
          {session?.user.email !== undefined ? (
            <>
              {' '}
              (<span className="font-mono text-13 text-ink">{session.user.email}</span>)
            </>
          ) : null}
          ? Your synced habits and notes will be waiting when you return.
        </p>
        {failed && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-13 text-danger"
          >
            Could not sign out. Please try again.
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="rounded-xl border border-line bg-surface px-4 py-2 text-13 font-medium text-muted transition-colors duration-150 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void signOut()
            }}
            disabled={signingOut}
            className="rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </Dialog>
    </header>
  )
}
