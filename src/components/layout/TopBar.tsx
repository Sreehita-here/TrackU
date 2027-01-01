import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import Dialog from '../Dialog'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { supabase } from '../../lib/supabase'

/**
 * The strip along the top of every signed-in screen: the brand on a phone, and
 * on the right the light/dark switch and the account picture. Clicking the
 * picture asks first, then signs out.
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
    // On success, RequireAuth sends me to /login as soon as the session clears.
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 wide:px-10">
        <span className="text-18 font-semibold tracking-tight text-ink wide:hidden">TrackU</span>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
            className="rounded-md p-2 text-muted transition-colors duration-150 hover:text-accent"
          >
            {resolved === 'dark' ? (
              <Sun aria-hidden="true" size={20} strokeWidth={1.5} />
            ) : (
              <Moon aria-hidden="true" size={20} strokeWidth={1.5} />
            )}
          </button>
          <button
            type="button"
            aria-label={`Account: ${name}`}
            onClick={() => setAsking(true)}
            className="rounded-full transition-opacity duration-150 hover:opacity-80"
          >
            {avatar !== undefined ? (
              <img
                src={avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full border border-line object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas text-13 font-medium text-muted">
                {name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </button>
        </div>
      </div>

      <Dialog open={asking} onClose={() => setAsking(false)} title="Sign out">
        <p className="text-15 text-muted">
          Sign out of TrackU
          {session?.user.email !== undefined ? ` (${session.user.email})` : ''}? You can sign back
          in any time.
        </p>
        {failed && (
          <p role="alert" className="text-13 text-muted">
            Could not sign out. Please try again.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void signOut()
            }}
            disabled={signingOut}
            className="rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 disabled:opacity-50"
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </Dialog>
    </header>
  )
}
