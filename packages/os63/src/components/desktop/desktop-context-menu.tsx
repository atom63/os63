import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@atom63/ui-react'
import type * as React from 'react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useOs63 } from '../../provider'
import { useDesktopItemsStore } from '../../stores/desktop-items-store'
import { clearOs63ShellStorage } from '../../stores/shell-reset'
import { getAllWidgets, isDesktopWidget } from '../../widgets/registry'
import { useWindowManager } from '../../windowing'
import { AppContextMenuItems } from '../files/app-context-menu-items'
import { desktopFileActions } from './use-desktop-menus'

interface DesktopContextMenuProps {
  children: React.ReactNode
}

export function DesktopContextMenu({ children }: DesktopContextMenuProps) {
  const [showRefreshDialog, setShowRefreshDialog] = useState(false)
  const { desktopFiles, theme, wallpaperConfig } = useOs63()
  const launchApp = useWindowManager(state => state.launchApp)
  const addWidgetInstance = useDesktopItemsStore(state => state.addWidgetInstance)

  const handleRefresh = useCallback(() => {
    setShowRefreshDialog(true)
  }, [])

  const handleConfirmRefresh = useCallback(() => {
    clearOs63ShellStorage()
    globalThis.location.reload()
  }, [])

  const handleOpenSettings = useCallback(() => {
    launchApp('settings')
  }, [launchApp])

  const handleToggleTheme = useCallback(
    (checked: boolean) => {
      theme?.setTheme(checked ? 'dark' : 'light')
    },
    [theme]
  )

  const handleAddWidget = useCallback(
    (widgetId: string) => {
      const created = addWidgetInstance(widgetId)
      if (!created) {
        toast.error('Not enough space to add widget')
      }
    },
    [addWidgetInstance]
  )

  const desktopWidgets = useMemo(() => getAllWidgets().filter(isDesktopWidget), [])

  const currentTheme = theme?.theme

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={children as React.ReactElement} />
        <ContextMenuContent className="w-56">
          {desktopFiles && (
            <>
              <AppContextMenuItems items={desktopFiles.getDesktopMenu(desktopFileActions)} />
              <ContextMenuSeparator />
            </>
          )}

          {/* Add Widget submenu */}
          {desktopWidgets.length > 0 && (
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <span>Add Widget</span>
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="w-48">
                {desktopWidgets.map(widget => (
                  <ContextMenuItem key={widget.id} onClick={() => handleAddWidget(widget.id)}>
                    <span>{widget.name}</span>
                  </ContextMenuItem>
                ))}
              </ContextMenuSubContent>
            </ContextMenuSub>
          )}

          {/* Wallpaper submenu */}
          {wallpaperConfig && (
            <>
              <ContextMenuSeparator />
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <span>Change Wallpaper</span>
                </ContextMenuSubTrigger>
                <ContextMenuSubContent className="w-48">
                  {[...wallpaperConfig.options, { id: 'none', name: 'None' }].map(
                    ({ id, name }) => (
                      <ContextMenuCheckboxItem
                        checked={wallpaperConfig.current === id}
                        key={id}
                        onCheckedChange={() => wallpaperConfig.set(id)}
                      >
                        <span>{name}</span>
                      </ContextMenuCheckboxItem>
                    )
                  )}
                </ContextMenuSubContent>
              </ContextMenuSub>
            </>
          )}

          <ContextMenuSeparator />

          {/* Theme toggle */}
          {theme && (
            <ContextMenuCheckboxItem
              checked={currentTheme === 'dark'}
              onCheckedChange={handleToggleTheme}
            >
              <span>Dark Mode</span>
            </ContextMenuCheckboxItem>
          )}

          <ContextMenuSeparator />

          {/* Settings */}
          <ContextMenuItem onClick={handleOpenSettings}>
            <span>Settings</span>
          </ContextMenuItem>

          {/* Refresh */}
          <ContextMenuItem onClick={handleRefresh}>
            <span>Refresh</span>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {/* Refresh Confirmation Dialog */}
      <AlertDialog onOpenChange={setShowRefreshDialog} open={showRefreshDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Refresh Desktop</AlertDialogTitle>
            <AlertDialogDescription>
              This will reset OS63 desktop layout, window state, dock pins, and recent items. Host
              app data and personalization settings are left untouched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmRefresh}>Refresh</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
