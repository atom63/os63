import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { useSyncExternalStore } from 'react'

function subscribeToConnection(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

interface MenuBarStatusProps {
  isQuickSettingsOpen?: boolean
  onOpenSearch?: () => void
  onToggleQuickSettings?: () => void
}

/** The icons before the clock: the visitor's real connection, search and the control center. */
export function MenuBarStatus({
  isQuickSettingsOpen = false,
  onOpenSearch,
  onToggleQuickSettings,
}: MenuBarStatusProps) {
  const isOnline = useSyncExternalStore(subscribeToConnection, () => navigator.onLine)
  const ConnectionIcon = isOnline ? Icons.wifiFull : Icons.wifiOff

  return (
    <>
      <span
        aria-label={isOnline ? 'Online' : 'Offline'}
        className="hidden size-6 items-center justify-center sm:flex"
        data-slot="desktop-menu-bar-connection"
        role="img"
      >
        <ConnectionIcon className="size-4" />
      </span>
      <Button
        aria-label="Search"
        onClick={onOpenSearch}
        size="icon-xs"
        title="Search"
        tone="neutral"
        type="button"
        variant="ghost"
      >
        {/* eslint-disable-next-line atom63/no-component-override -- gap: Button dims its icon and has no full-contrast option; the menu bar's icons match its text. */}
        <Icons.search className="size-4 opacity-100" />
      </Button>
      <Button
        aria-label="Open quick settings"
        aria-pressed={isQuickSettingsOpen}
        onClick={onToggleQuickSettings}
        size="icon-xs"
        title="Quick settings"
        tone="neutral"
        type="button"
        variant={isQuickSettingsOpen ? 'secondary' : 'ghost'}
      >
        {/* eslint-disable-next-line atom63/no-component-override -- gap: Button dims its icon and has no full-contrast option; the menu bar's icons match its text. */}
        <Icons.controlCenter className="size-4 opacity-100" />
      </Button>
    </>
  )
}
