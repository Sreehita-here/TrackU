import type { ReactNode } from 'react'

type PanelProps = {
  title: string
  /** A short note shown beside the title, for example the month. */
  hint?: string
  children: ReactNode
}

/** One block of the Progress page: a quiet heading over a bordered card. */
export default function Panel({ title, hint, children }: PanelProps) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-3">
        <h2 className="flex items-center gap-2 text-13 font-medium tracking-wider text-muted uppercase">
          <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-accent" />
          {title}
        </h2>
        {hint && <span className="text-13 text-muted">{hint}</span>}
      </div>
      {children}
    </section>
  )
}
