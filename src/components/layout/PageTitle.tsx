import type { ReactNode } from 'react'

export default function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-display text-24 font-bold tracking-tight text-ink wide:text-32">
      {children}
    </h1>
  )
}
