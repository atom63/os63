import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { useIsMobile } from '../../core/hooks/use-mobile'
import { useIsOnline } from '../../core/hooks/use-connection'
import { AgentStatusItem } from '../../desktop-agent'

interface MenuBarStatusProps {
  isControlCenterOpen?: boolean
  onOpenSearch?: () => void
  onToggleControlCenter?: () => void
}

/** The icons before the clock: the visitor's real connection, search and the control center. */
export function MenuBarStatus({
  isControlCenterOpen = false,
  onOpenSearch,
  onToggleControlCenter,
}: MenuBarStatusProps) {
  const isOnline = useIsOnline()
  const isPhone = useIsMobile()
  const ConnectionIcon = isOnline ? Icons.wifiFull : Icons.wifiOff

  return (
    <>
      {/* A finger would cover what it shows, so a phone has no agent yet. */}
      {!isPhone && <AgentStatusItem place="menu-bar" />}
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
        aria-expanded={isControlCenterOpen}
        aria-label="Control Center"
        onClick={onToggleControlCenter}
        size="icon-xs"
        title="Control Center"
        tone="neutral"
        type="button"
        variant={isControlCenterOpen ? 'secondary' : 'ghost'}
      >
        {/* eslint-disable-next-line atom63/no-component-override -- gap: Button dims its icon and has no full-contrast option; the menu bar's icons match its text. */}
        <Icons.controlCenter className="size-4 opacity-100" />
      </Button>
    </>
  )
}
