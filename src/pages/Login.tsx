import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Moon, ShieldCheck, Sun } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import BrandMark from '../components/ui/BrandMark'
import { EASE_OUT_EXPO, MagneticButton, TiltCard } from '../components/ui/MotionPrimitives'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { supabase } from '../lib/supabase'

/**
 * Purely decorative visual motif previewing TrackU's signature rhythm grid.
 * Uses abstract cells (no fake user names or personal claims).
 */
const RHYTHM_PATTERN = [
  [1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
  [1, 0, 1, 1, 1, 1, 0, 1, 1, 1],
  [1, 1, 1, 1, 0, 1, 1, 1, 1, 0],
  [0, 1, 1, 1, 1, 1, 1, 0, 1, 1],
]

const CELL_COLORS = [
  'var(--c-accent-tick)',
  'var(--c-accent-progress)',
  'var(--c-accent-habits)',
  'var(--c-accent-notes)',
]

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

export default function Login() {
  const { session, loading } = useAuth()
  const { resolved, setTheme } = useTheme()
  const location = useLocation()
  const [failed, setFailed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const cameBackFailed = (location.state as { failed?: boolean } | null)?.failed === true

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-3"
        >
          <BrandMark size={38} />
          <p className="font-mono text-13 text-muted">Loading workspace…</p>
        </motion.div>
      </div>
    )
  }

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
  }

  return (
    <div
      data-accent="tick"
      className="relative flex min-h-dvh flex-col overflow-hidden bg-canvas text-ink"
    >
      {/* Subtle architectural background grid + ambient drift */}
      <div aria-hidden="true" className="atelier-grid pointer-events-none absolute inset-0 opacity-60" />
      <div
        aria-hidden="true"
        className="animate-drift pointer-events-none absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full opacity-25 blur-3xl dark:opacity-20"
        style={{ background: 'var(--c-accent-tick)' }}
      />
      <div
        aria-hidden="true"
        className="animate-drift-slow pointer-events-none absolute -right-24 -bottom-24 h-[420px] w-[420px] rounded-full opacity-20 blur-3xl dark:opacity-15"
        style={{ background: 'var(--c-accent-progress)' }}
      />

      {/* Top utility bar */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <BrandMark size={28} />
          <span className="font-display text-18 font-bold tracking-tight text-ink">
            Track<span className="text-accent">U</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
          aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface/80 text-muted backdrop-blur transition-colors duration-150 hover:border-accent/40 hover:text-accent elev-xs"
        >
          {resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </header>

      {/* Main asymmetric editorial split */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-8 wide:grid-cols-12 wide:gap-16 wide:py-12">
        {/* Left column: brand story & interactive 3D motif */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
          className="flex flex-col gap-8 wide:col-span-7"
        >
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface/85 px-3 py-1 font-mono text-11 tracking-wider text-muted uppercase backdrop-blur elev-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Editorial Habit Atelier
            </span>

            <h1 className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06] font-extrabold tracking-tight text-ink">
              Build quiet momentum,{' '}
              <span className="text-accent">one tick at a time.</span>
            </h1>

            <p className="max-w-lg text-15 leading-relaxed text-muted">
              A private space for daily habits, ruled to-do lists, honest progress rings, and
              calm daily notes — synced seamlessly across laptop and phone through your Google
              account.
            </p>
          </div>

          {/* Interactive 3D tilting visual preview */}
          <TiltCard
            intensity={5}
            className="hidden max-w-lg overflow-hidden rounded-2xl border border-line bg-surface/90 p-5 backdrop-blur elev-md wide:block"
          >
            <div className="relative flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                  <span className="font-mono text-11 font-medium tracking-wider text-muted uppercase">
                    Monthly Rhythm
                  </span>
                </div>
                <span className="font-mono text-11 text-subtle">Synced live</span>
              </div>

              <div className="flex flex-col gap-2.5">
                {RHYTHM_PATTERN.map((row, rowIndex) => (
                  <div key={rowIndex} className="grid grid-cols-10 gap-2">
                    {row.map((filled, colIndex) => (
                      <motion.div
                        key={colIndex}
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                          duration: 0.3,
                          delay: 0.25 + (rowIndex * 10 + colIndex) * 0.015,
                          ease: EASE_OUT_EXPO,
                        }}
                        className="grid aspect-square place-items-center rounded-md border"
                        style={
                          filled
                            ? {
                                backgroundColor: CELL_COLORS[rowIndex],
                                borderColor: CELL_COLORS[rowIndex],
                              }
                            : {
                                backgroundColor: 'var(--c-canvas)',
                                borderColor: 'var(--c-line)',
                              }
                        }
                      >
                        {filled === 1 && (
                          <Check
                            aria-hidden="true"
                            size={12}
                            strokeWidth={3}
                            className="text-white dark:text-canvas"
                          />
                        )}
                      </motion.div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </TiltCard>
        </motion.section>

        {/* Right column: Sign-in card */}
        <motion.section
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT_EXPO }}
          className="flex justify-center wide:col-span-5 wide:justify-end"
        >
          <div className="flex w-full max-w-sm flex-col gap-6 rounded-3xl border border-line bg-surface p-7 elev-lg">
            <div className="flex flex-col gap-2">
              <div className="mb-1 flex items-center gap-2.5">
                <BrandMark size={32} />
                <span className="font-mono text-11 tracking-widest text-subtle uppercase">
                  Sign in
                </span>
              </div>
              <h2 className="font-display text-24 font-bold tracking-tight text-ink">
                Welcome back
              </h2>
              <p className="text-14 text-muted">
                Continue with Google to open your private TrackU workspace.
              </p>
            </div>

            <MagneticButton
              type="button"
              onClick={handleSignIn}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-canvas px-4 py-3 text-14 font-semibold text-ink transition-all duration-150 hover:border-accent hover:bg-surface disabled:opacity-60 elev-xs"
            >
              <GoogleMark />
              <span>{submitting ? 'Opening Google…' : 'Continue with Google'}</span>
            </MagneticButton>

            {(failed || cameBackFailed) && (
              <p
                role="alert"
                className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-13 text-danger"
              >
                Sign-in didn&apos;t finish. Please try again.
              </p>
            )}

            <div className="flex items-center gap-2.5 border-t border-line pt-4 text-12 text-muted">
              <ShieldCheck aria-hidden="true" size={16} className="shrink-0 text-accent" />
              <span>Private by default. Your habits and notes belong only to your account.</span>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  )
}
