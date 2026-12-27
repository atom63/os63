import type { ReactNode } from 'react'
import { cn } from '../../../core/cn'

interface AppsSectionProps {
  children: ReactNode
  isStartMenu?: boolean
  slot: string
  title: string
}

export function AppsSection({ children, isStartMenu = false, slot, title }: AppsSectionProps) {
  return (
    <section
      className={cn(isStartMenu ? 'mb-3 last:mb-0 sm:mb-7' : 'mb-5 last:mb-0')}
      data-slot={slot}
    >
      <h2
        className={cn(
          'text-muted-foreground text-xs font-medium uppercase',
          isStartMenu
            ? 'mb-1.5 tracking-[0.12em] sm:mb-3 sm:tracking-[0.14em]'
            : 'mb-2 tracking-[0.08em]'
        )}
        data-slot="os-app-center-section-heading"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}
