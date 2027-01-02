import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

/** Intentional, calm empty state card with icon badge and optional CTA. */
export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface text-accent elev-xs">
        <Icon aria-hidden="true" size={22} strokeWidth={1.6} />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="text-15 font-semibold text-ink">{title}</h3>
        <p className="text-13 leading-relaxed text-muted">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  )
}
