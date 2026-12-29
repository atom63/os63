import { cn } from '../../core/cn'
import { useOs63 } from '../../provider'
import { MenuBarDateTime } from './menu-bar-date-time'
import { MenuBarMenus } from './menu-bar-row'
import { MenuBarStatus } from './menu-bar-status'

interface TitleBarProps {
  /** An app fills the screen under it, as on a phone, so its text follows the app and not the wallpaper. */
  isOverApp?: boolean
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
  isOverApp = false,
  isWidgetsOpen = false,
  isControlCenterOpen = false,
  onOpenSearch,
  onToggleWidgets,
  onToggleControlCenter,
}: TitleBarProps) {
  const { wallpaperTone } = useOs63()

  return (
    <header
      className="text-foreground sticky top-0 z-[var(--z-layer-header)] w-full"
      data-a63-mode={isOverApp ? undefined : wallpaperTone?.tone}
      data-slot="desktop-menu-bar"
    >
      <div
        className={cn(
          'flex w-full items-center justify-between ps-2 pe-1 pt-[env(safe-area-inset-top)]',
          // A picture both bright and dark along its top has no text colour that reads on all of it.
          !isOverApp && wallpaperTone?.isEven === false && 'bg-background/60'
        )}
        data-slot="desktop-menu-bar-surface"
        style={{ height: 'var(--os-menu-bar-height, 30px)' }}
      >
        {/* Left side - the system's menu, then those of the app in front */}
        <div className="flex min-w-0 flex-1 items-center" data-slot="desktop-menu-bar-leading">
          <MenuBarMenus />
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
