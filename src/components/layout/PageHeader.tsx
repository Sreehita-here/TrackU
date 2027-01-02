import type { ReactNode } from 'react'
import PageTitle from './PageTitle'

type PageHeaderProps = {
  title: string
  children?: ReactNode
}

/** One consistent page heading, with subtle section accent underline dot. */
export default function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pb-1">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="glow-soft h-6 w-1 rounded-full bg-accent wide:h-7" />
        <PageTitle>{title}</PageTitle>
      </div>
      {children !== undefined && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </header>
  )
}
