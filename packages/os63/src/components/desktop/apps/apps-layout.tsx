import { ScrollArea } from '@atom63/ui-react'
import type { ReactNode } from 'react'
import { cn } from '../../../core/cn'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'

type AppsLauncherPresentation = 'dialog' | 'flyout'

export function getAppsLauncherWidthClass(
  width: OsAppCenterBehavior['width'],
  presentation: AppsLauncherPresentation
) {
  if (width === 'compact') {
    return 'max-w-md'
  }

  if (width === 'wide') {
    return presentation === 'dialog' ? 'max-w-2xl' : 'max-w-[56rem]'
  }

  return 'max-w-[var(--os-flyout-width-start-menu,42rem)]'
}

interface AppsScrollBodyProps {
  children: ReactNode
  isStartMenu: boolean
}

export function AppsScrollBody({ children, isStartMenu }: AppsScrollBodyProps) {
  if (isStartMenu) {
    return (
      <ScrollArea
        className="bg-background/20 h-0 flex-1"
        data-slot="os-app-center-scroll"
        showScrollbarOnHover
        viewportClassName="px-3 py-2 sm:px-8 sm:py-5 md:px-12 md:py-6"
      >
        {children}
      </ScrollArea>
    )
  }

  return (
    <ScrollArea
      className="mt-4 h-0 min-h-0 flex-1"
      data-slot="os-app-center-scroll"
      showScrollbarOnHover
    >
      <div className="px-4 pb-5 sm:px-5">{children}</div>
    </ScrollArea>
  )
}

interface AppsHeaderProps {
  children: ReactNode
  isStartMenu: boolean
}

export function AppsHeader({ children, isStartMenu }: AppsHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3',
        isStartMenu
          ? 'border-border/60 bg-background/25 shrink-0 border-b px-3 py-2.5 sm:px-6 sm:py-4'
          : 'shrink-0 justify-center px-4 sm:px-5'
      )}
      data-slot="os-app-center-header"
    >
      {children}
    </div>
  )
}
