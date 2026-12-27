import { Icons } from '@atom63/icons/icons'
import { useEffect, useState } from 'react'

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

const dateFormatter = new Intl.DateTimeFormat('en-US')

interface TaskbarSystemAreaProps {
  isNotificationCenterOpen: boolean
  isQuickSettingsOpen: boolean
  onToggleNotificationCenter: () => void
  onToggleQuickSettings: () => void
}

export function TaskbarSystemArea({
  isNotificationCenterOpen,
  isQuickSettingsOpen,
  onToggleNotificationCenter,
  onToggleQuickSettings,
}: TaskbarSystemAreaProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      className="text-muted-foreground flex h-[var(--os-launcher-item-size,2.5rem)] shrink-0 items-center gap-1 rounded-md px-1 text-xs md:gap-2 md:px-2"
      data-slot="os-launcher-system-area"
    >
      <button
        aria-label="Open quick settings"
        aria-pressed={isQuickSettingsOpen}
        className="text-foreground focus-visible:outline-primary flex h-full items-center gap-1.5 rounded-md px-2 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid"
        data-active={isQuickSettingsOpen ? '' : undefined}
        data-slot="os-launcher-quick-settings"
        onClick={onToggleQuickSettings}
        type="button"
      >
        <span className="flex h-full items-center gap-1.5" data-slot="os-launcher-tray">
          <span className="inline-flex size-4 items-center justify-center">
            <span className="sr-only">Wi-Fi connected</span>
            <Icons.wifi aria-hidden className="size-4" />
          </span>
          <span className="inline-flex size-4 items-center justify-center">
            <span className="sr-only">Battery 80%</span>
            <Icons.battery aria-hidden className="size-4" />
          </span>
        </span>
      </button>
      <button
        aria-label="Open notification center"
        aria-pressed={isNotificationCenterOpen}
        className="text-foreground focus-visible:outline-primary flex h-full min-w-14 flex-col items-end justify-center rounded-md px-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid"
        data-active={isNotificationCenterOpen ? '' : undefined}
        data-slot="os-launcher-clock"
        onClick={onToggleNotificationCenter}
        type="button"
      >
        <span className="block text-end text-[0.6875rem] leading-[0.875rem]">
          {timeFormatter.format(now)}
        </span>
        <span className="text-muted-foreground block text-[0.6875rem] leading-[0.875rem]">
          {dateFormatter.format(now)}
        </span>
      </button>
    </div>
  )
}
