import { cn } from '@/lib/utils'
import type React from 'react'

interface SettingsItemProps {
  badge?: React.ReactNode
  cardClassName?: string
  children: React.ReactNode
  description?: string
  title: string
}

export function SettingsItem({
  title,
  description,
  children,
  badge,
  cardClassName,
}: SettingsItemProps) {
  return (
    <section className="space-y-2">
      <div className={cn('flex items-center gap-2', badge ? '' : 'block')}>
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        {badge}
        {description && !badge && (
          <p className="text-muted-foreground mt-1 text-xs">{description}</p>
        )}
      </div>
      {description && badge && <p className="text-muted-foreground -mt-1 text-xs">{description}</p>}

      <div
        className={cn(
          'border-border bg-muted/28 rounded-md border p-3 shadow-[inset_0_1px_0_color-mix(in_oklch,var(--background)_64%,transparent)]',
          cardClassName
        )}
        data-slot="settings-item-card"
      >
        {children}
      </div>
    </section>
  )
}
