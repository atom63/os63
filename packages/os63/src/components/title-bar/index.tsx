import { AppLogo } from '@atom63/brand'
import { Icons } from '@atom63/icons/icons'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { cn } from '../../core/cn'
import { useOs63 } from '../../provider'
import { useShellSession } from '../../stores/shell-session-store'
import { useWindowManager } from '../../windowing'
import { MenuBarAppName } from './menu-bar-app-name'
import { MenuBarDateTime } from './menu-bar-date-time'
import { MenuBarStatus } from './menu-bar-status'

interface TitleBarProps {
  isNotificationCenterOpen?: boolean
  isQuickSettingsOpen?: boolean
  onOpenSearch?: () => void
  onToggleNotificationCenter?: () => void
  onToggleQuickSettings?: () => void
}

/**
 * TitleBar - macOS-style menu bar for the OS Desktop
 * Provides system controls, search, settings, and date/time. It is clear:
 * the text is dark or light by the wallpaper behind it, whatever mode the windows are in,
 * and only a wallpaper too uneven for one text colour gets a background under it.
 */
export function TitleBar({
  isNotificationCenterOpen = false,
  isQuickSettingsOpen = false,
  onOpenSearch,
  onToggleNotificationCenter,
  onToggleQuickSettings,
}: TitleBarProps) {
  const { wallpaperTone } = useOs63()
  // Use selectors to avoid subscribing to entire store
  const lock = useShellSession(state => state.lock)
  const reboot = useShellSession(state => state.reboot)
  const launchApp = useWindowManager(state => state.launchApp)
  const toggleOverview = useWindowManager(state => state.toggleOverview)

  return (
    <header
      className="text-foreground sticky top-0 z-[var(--z-layer-header)] w-full"
      data-a63-mode={wallpaperTone?.tone}
      data-slot="desktop-menu-bar"
    >
      <div
        className={cn(
          'flex w-full items-center justify-between px-2',
          // A picture both bright and dark along its top has no text colour that reads on all of it.
          wallpaperTone?.isEven === false && 'bg-background/60'
        )}
        data-slot="desktop-menu-bar-surface"
        style={{ height: 'var(--os-menu-bar-height, 30px)' }}
      >
        {/* Left side - System menu, then the app in front */}
        <div
          className="flex min-w-0 flex-1 items-center overflow-x-auto"
          data-slot="desktop-menu-bar-leading"
        >
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  aria-label="System menu"
                  data-slot="desktop-menu-bar-system-trigger"
                  size="xs"
                  tone="neutral"
                  variant="ghost"
                />
              }
            >
              {/* eslint-disable-next-line atom63/no-component-override -- gap: Button dims its icon and has no full-contrast option; the menu bar's icons match its text. */}
              <AppLogo className="size-4 opacity-100" height={16} variant="symbol" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={6}>
              <DropdownMenuItem onClick={() => launchApp('about-system')}>
                <Icons.info className="size-4" />
                About This System
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => launchApp('settings')}>
                <Icons.settings2 className="size-4" />
                System Settings...
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleOverview}>
                <Icons.layoutGrid className="size-4" />
                Window Overview
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={lock}>
                <Icons.lock className="size-4" />
                Lock Screen
              </DropdownMenuItem>
              <DropdownMenuItem onClick={reboot}>
                <Icons.refreshCw className="size-4" />
                Reboot
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Active App Name (reactive to focused window) */}
          <MenuBarAppName />
        </div>

        {/* Right side - status icons, then the clock */}
        <div className="flex shrink-0 items-center" data-slot="desktop-menu-bar-trailing">
          <MenuBarStatus
            isQuickSettingsOpen={isQuickSettingsOpen}
            onOpenSearch={onOpenSearch}
            onToggleQuickSettings={onToggleQuickSettings}
          />

          <MenuBarDateTime
            isNotificationCenterOpen={isNotificationCenterOpen}
            onToggleNotificationCenter={onToggleNotificationCenter}
          />
        </div>
      </div>
    </header>
  )
}
