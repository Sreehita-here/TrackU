import type { ReactNode } from 'react'
import PageTitle from './PageTitle'

type PageHeaderProps = {
  title: string
  /** The controls that sit on the right: month pickers, add buttons, switches. */
  children?: ReactNode
}

/** One consistent page heading, so every screen lines up the same way. */
export default function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <PageTitle>{title}</PageTitle>
      {children !== undefined && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </header>
  )
}
