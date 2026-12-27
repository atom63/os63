import { Dialog, DialogContent } from '@atom63/ui-react'
import type { ReactNode } from 'react'
import { cn } from '../../../core/cn'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import { FlyoutPanel, type FlyoutPanelLayerMode } from '../flyout-panel/flyout-panel'
import { getAppsLauncherWidthClass } from './apps-layout'

const APPS_DIALOG_HEIGHT_CLASS = 'h-[min(38rem,calc(100dvh-2rem))]'

interface AppsShellProps {
  behavior: OsAppCenterBehavior
  children: ReactNode
  isOpen: boolean
  layerMode?: FlyoutPanelLayerMode
  onClose: () => void
}

export function AppsShell({
  behavior,
  children,
  isOpen,
  layerMode = 'fixed',
  onClose,
}: AppsShellProps) {
  const isStartMenu = behavior.variant === 'start-menu'

  if (isStartMenu) {
    return (
      <FlyoutPanel
        ariaLabel="Start menu"
        backdropLabel="Close App Center"
        className="contents"
        contentClassName={cn(
          'flex w-full flex-col',
          'max-h-[45rem] rounded-lg p-0',
          getAppsLauncherWidthClass(behavior.width, 'flyout')
        )}
        contentDataAttributes={{
          'data-app-center-default-view': behavior.defaultView,
          'data-app-center-variant': behavior.variant,
        }}
        contentSlot="os-app-center"
        heightVariant="available"
        layerClassName="items-end justify-center px-3 pb-[calc(var(--os-launcher-height,3rem)+0.75rem)]"
        layerMode={layerMode}
        onClose={onClose}
        open={isOpen}
      >
        {children}
      </FlyoutPanel>
    )
  }

  return (
    <Dialog
      onOpenChange={open => {
        if (!open) {
          onClose()
        }
      }}
      open={isOpen}
    >
      <DialogContent
        className={cn(
          'overflow-hidden p-0 pt-5',
          APPS_DIALOG_HEIGHT_CLASS,
          getAppsLauncherWidthClass(behavior.width, 'dialog')
        )}
        data-app-center-default-view={behavior.defaultView}
        data-app-center-variant={behavior.variant}
        data-slot="os-app-center"
        mobilePlacement="center"
        showCloseButton={false}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}
