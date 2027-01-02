import type { ReactNode } from 'react'

type PanelProps = {
  title: string
  hint?: string
  children: ReactNode
  className?: string
}

/** One refined block of the Progress bento dashboard. */
export default function Panel({ title, hint, children, className = '' }: PanelProps) {
  return (
    <section
      className={`flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 elev-sm ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
          <span aria-hidden="true" className="h-2.5 w-1 rounded-full bg-accent" />
          {title}
        </h2>
        {hint && <span className="font-mono text-11 text-subtle">{hint}</span>}
      </div>
      {children}
    </section>
  )
}
