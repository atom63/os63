import type { ReactNode } from 'react'
import { cn } from '../../../../core/cn'
import { LAUNCHER_SCROLL_CLASSES } from '../config'

interface TaskbarLayoutProps {
  center: ReactNode
  left: ReactNode
  right: ReactNode
}

export function TaskbarLayout({ left, center, right }: TaskbarLayoutProps) {
  return (
    <div
      className="grid h-full w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
      data-slot="os-taskbar-layout"
    >
      <div className="flex min-w-0 items-center justify-start gap-2" data-taskbar-zone="left">
        {left}
      </div>
      <div
        className="flex min-w-0 items-center justify-center gap-2"
        data-slot="os-launcher-center"
        data-taskbar-zone="center"
      >
        {center}
      </div>
      <div className="flex min-w-0 items-center justify-end gap-2" data-taskbar-zone="right">
        {right}
      </div>
    </div>
  )
}

interface TaskbarPhoneLayoutProps {
  apps: ReactNode
  start: ReactNode
  tray: ReactNode
}

/** A phone keeps both ends in reach. The apps have the room between them, and scroll past it. */
export function TaskbarPhoneLayout({ apps, start, tray }: TaskbarPhoneLayoutProps) {
  return (
    <div className="flex h-full w-full min-w-0 items-center gap-2" data-slot="os-taskbar-layout">
      {start}
      <div
        className={cn('flex h-full flex-1 items-center', LAUNCHER_SCROLL_CLASSES)}
        data-slot="os-launcher-center"
        data-taskbar-zone="center"
      >
        <div className="mx-auto flex w-max shrink-0 items-center gap-2">{apps}</div>
      </div>
      {tray}
    </div>
  )
}
