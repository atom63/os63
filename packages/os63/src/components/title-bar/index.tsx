import { AppLogo } from '@atom63/brand'
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@atom63/ui-react'
import { AppMenuItems } from '@atom63/ui-react/desktop'
import { cn } from '../../core/cn'
import { useOs63 } from '../../provider'
import { MenuBarAppName } from './menu-bar-app-name'
import { MenuBarDateTime } from './menu-bar-date-time'
import { MenuBarStatus } from './menu-bar-status'
import { useSystemMenu } from './use-menu-bar-menus'

interface TitleBarProps {
  isWidgetsOpen?: boolean
  isControlCenterOpen?: boolean
  onOpenSearch?: () => void
  onToggleWidgets?: () => void
  onToggleControlCenter?: () => void
}

/**
 * TitleBar - macOS-style menu bar for the OS Desktop
 * Provides system controls, search, settings, and date/time. It is clear:
 * the text is dark or light by the wallpaper behind it, whatever mode the windows are in,
 * and only a wallpaper too uneven for one text colour gets a background under it.
 */
export function TitleBar({
  isWidgetsOpen = false,
  isControlCenterOpen = false,
  onOpenSearch,
  onToggleWidgets,
  onToggleControlCenter,
}: TitleBarProps) {
  const { wallpaperTone } = useOs63()
  const systemMenu = useSystemMenu()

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
        <div className="flex min-w-0 flex-1 items-center" data-slot="desktop-menu-bar-leading">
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
              <AppMenuItems items={systemMenu} />
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Active App Name (reactive to focused window) */}
          <MenuBarAppName />
        </div>

        {/* Right side - status icons, then the clock */}
        <div className="flex shrink-0 items-center" data-slot="desktop-menu-bar-trailing">
          <MenuBarStatus
            isControlCenterOpen={isControlCenterOpen}
            onOpenSearch={onOpenSearch}
            onToggleControlCenter={onToggleControlCenter}
          />

          <MenuBarDateTime isWidgetsOpen={isWidgetsOpen} onToggleWidgets={onToggleWidgets} />
        </div>
      </div>
    </header>
  )
}
