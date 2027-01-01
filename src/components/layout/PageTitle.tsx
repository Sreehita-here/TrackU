import type { ReactNode } from 'react'

export default function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-24 font-semibold tracking-tight text-ink">{children}</h1>
}
