import type { ReactNode } from 'react'

export default function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6">
      {children}
    </main>
  )
}
