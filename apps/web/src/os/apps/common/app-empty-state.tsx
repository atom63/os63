import { cn } from '@/lib/utils'
import type React from 'react'

interface AppEmptyStateProps {
  action?: React.ReactNode
  className?: string
  description: string
  icon?: React.ReactNode
  title: string
}

export function AppEmptyState({ action, className, description, icon, title }: AppEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex h-full min-h-60 flex-col items-center justify-center gap-3 p-8 text-center',
        className
      )}
      data-slot="app-empty-state"
    >
      {icon ? <div className="text-muted-foreground">{icon}</div> : null}
      <div className="space-y-1">
        <h2 className="text-foreground text-sm font-medium">{title}</h2>
        <p className="text-muted-foreground max-w-sm text-sm">{description}</p>
      </div>
      {action}
    </div>
  )
}
