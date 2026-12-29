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
import { useCallback, useState } from 'react'
import { useIsMobile } from '../../core/hooks/use-mobile'
import { useOs63 } from '../../provider'
import { clearOs63ShellStorage } from '../../stores/shell-reset'
import { getAllWidgets, isDesktopWidget } from '../../widgets/registry'
import { useWindowManager } from '../../windowing'
import { AppContextMenuItems } from '../files/app-context-menu-items'
import { desktopFileActions } from './use-desktop-menus'
import { useWidgetEditing } from './widgets'

interface DesktopContextMenuProps {
  children: React.ReactNode
}

export function DesktopContextMenu({ children }: DesktopContextMenuProps) {
  const [showRefreshDialog, setShowRefreshDialog] = useState(false)
  const { desktopFiles, theme, wallpaperConfig } = useOs63()
  const launchApp = useWindowManager(state => state.launchApp)
  const { start: startEditingWidgets } = useWidgetEditing()
  const isMobile = useIsMobile()
  const hasWidgets = getAllWidgets().some(isDesktopWidget)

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

  const currentTheme = theme?.theme

  const wallpapers = wallpaperConfig?.options ?? []
  const ungroupedWallpapers = [
    ...wallpapers.filter(({ group }) => !group),
    { id: 'none', name: 'None' },
  ]
  const wallpaperGroups = [...new Set(wallpapers.flatMap(({ group }) => group ?? []))]
  const renderWallpaper = ({ id, name }: { id: string; name: string }) => (
    <ContextMenuCheckboxItem
      checked={wallpaperConfig?.current === id}
      key={id}
      onCheckedChange={() => wallpaperConfig?.set(id)}
    >
      <span>{name}</span>
    </ContextMenuCheckboxItem>
  )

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

          {/* A phone has no widgets on its desktop. */}
          {hasWidgets && !isMobile && (
            <ContextMenuItem onClick={startEditingWidgets}>Edit Widgets…</ContextMenuItem>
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
                  {ungroupedWallpapers.map(renderWallpaper)}
                  {wallpaperGroups.length > 0 && <ContextMenuSeparator />}
                  {wallpaperGroups.map(group => (
                    <ContextMenuSub key={group}>
                      <ContextMenuSubTrigger>
                        <span>{group}</span>
                      </ContextMenuSubTrigger>
                      <ContextMenuSubContent className="w-48">
                        {wallpaperConfig.options
                          .filter(option => option.group === group)
                          .map(renderWallpaper)}
                      </ContextMenuSubContent>
                    </ContextMenuSub>
                  ))}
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
