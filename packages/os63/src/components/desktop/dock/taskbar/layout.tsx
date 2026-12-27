import type { ReactNode } from 'react'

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
