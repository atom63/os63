import { Icons } from '@atom63/icons/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { useShellSession } from '../../stores/shell-session-store'
import { useWindowManager } from '../../windowing'
import { MenuBarAppName } from './menu-bar-app-name'
import { MenuBarDateTime } from './menu-bar-date-time'
import { MenuBarHome } from './menu-bar-home'
import { MenuBarSettings } from './menu-bar-settings'

interface TitleBarProps {
  isNotificationCenterOpen?: boolean
  isQuickSettingsOpen?: boolean
  onToggleNotificationCenter?: () => void
  onToggleQuickSettings?: () => void
}

/**
 * TitleBar - macOS-style menu bar for the OS Desktop
 * Provides system controls, search, settings, and date/time
 */
export function TitleBar({
  isNotificationCenterOpen = false,
  isQuickSettingsOpen = false,
  onToggleNotificationCenter,
  onToggleQuickSettings,
}: TitleBarProps) {
  // Use selectors to avoid subscribing to entire store
  const lock = useShellSession(state => state.lock)
  const reboot = useShellSession(state => state.reboot)
  const launchApp = useWindowManager(state => state.launchApp)
  const toggleOverview = useWindowManager(state => state.toggleOverview)

  return (
    <header className="sticky top-0 z-[var(--z-layer-header)] w-full" data-slot="desktop-menu-bar">
      <div
        className="bg-card/50 flex w-full items-center justify-between px-4 py-0"
        data-slot="desktop-menu-bar-surface"
        style={{ height: 'var(--os-menu-bar-height, 40px)' }}
      >
        {/* Left side - Logo Menu + App Name */}
        <div
          className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto"
          data-slot="desktop-menu-bar-leading"
        >
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  aria-label="System menu"
                  className="duration-normal flex cursor-pointer items-center transition-all hover:opacity-70 focus:outline-none"
                  data-slot="desktop-menu-bar-system-trigger"
                  type="button"
                />
              }
            >
              <Icons.home className="size-4" />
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

        {/* Right side - Control Center */}
        <div className="flex shrink-0 items-center space-x-3" data-slot="desktop-menu-bar-trailing">
          {/* Control Buttons */}
          <div className="flex items-center space-x-1">
            <MenuBarHome />
            <MenuBarSettings isOpen={isQuickSettingsOpen} onToggle={onToggleQuickSettings} />
          </div>

          <MenuBarDateTime
            isNotificationCenterOpen={isNotificationCenterOpen}
            onToggleNotificationCenter={onToggleNotificationCenter}
          />
        </div>
      </div>
    </header>
  )
}

// Export all components
