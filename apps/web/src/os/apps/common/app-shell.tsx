import { cn } from '@/lib/utils'
import { WindowScrollArea } from '@atom63/os63/windowing'
import type React from 'react'

interface CommonAppShellProps {
  children: React.ReactNode
  className?: string
  'data-slot'?: string
  footer?: React.ReactNode
  toolbar?: React.ReactNode
}

export function CommonAppShell({
  children,
  className,
  'data-slot': dataSlot = 'common-app-shell',
  footer,
  toolbar,
}: CommonAppShellProps) {
  return (
    <section
      className={cn('text-foreground flex h-full min-h-0 flex-col', className)}
      data-slot={dataSlot}
    >
      {toolbar}
      <WindowScrollArea>{children}</WindowScrollArea>
      {footer}
    </section>
  )
}
