import { Icons } from '@atom63/icons/icons'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '../../../../core/cn'
import { describeBattery, getBatteryIcon } from '../../../../core/battery-icon'
import { useBattery } from '../../../../core/hooks/use-battery'
import { useIsOnline } from '../../../../core/hooks/use-connection'

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

const dateFormatter = new Intl.DateTimeFormat('en-US')

interface TrayButtonProps {
  children: ReactNode
  className?: string
  isOpen: boolean
  label: string
  onToggle: () => void
  slot: string
}

function TrayButton({ children, className, isOpen, label, onToggle, slot }: TrayButtonProps) {
  return (
    <button
      aria-expanded={isOpen}
      aria-label={label}
      className={cn(
        'text-foreground focus-visible:outline-primary flex h-full items-center px-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid',
        className
      )}
      data-active={isOpen ? '' : undefined}
      data-slot={slot}
      onClick={onToggle}
      type="button"
    >
      {children}
    </button>
  )
}

interface TaskbarSystemAreaProps {
  /** A phone shows the time itself, above everything. */
  hasClock?: boolean
  isCalendarOpen: boolean
  isQuickSettingsOpen: boolean
  onToggleCalendar: () => void
  onToggleQuickSettings: () => void
}

/** The end of the taskbar: what the device reports, and the clock. Each opens its panel. */
export function TaskbarSystemArea({
  hasClock = true,
  isCalendarOpen,
  isQuickSettingsOpen,
  onToggleCalendar,
  onToggleQuickSettings,
}: TaskbarSystemAreaProps) {
  const [now, setNow] = useState(() => new Date())
  const isOnline = useIsOnline()
  const battery = useBattery()
  const batteryIcon = getBatteryIcon(battery)
  const ConnectionIcon = isOnline ? Icons.wifiFull : Icons.wifiOff
  const BatteryIcon = batteryIcon && Icons[batteryIcon]
  const batteryText = describeBattery(battery)
  const time = timeFormatter.format(now)
  const date = dateFormatter.format(now)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      className="flex h-[var(--os-launcher-item-size,2.5rem)] shrink-0 items-center gap-0.5"
      data-slot="os-launcher-system-area"
    >
      <TrayButton
        className="gap-2"
        isOpen={isQuickSettingsOpen}
        label={[
          'Quick settings',
          isOnline ? 'online' : 'offline',
          ...(batteryText ? [`battery ${batteryText}`] : []),
        ].join(', ')}
        onToggle={onToggleQuickSettings}
        slot="os-launcher-quick-settings"
      >
        <ConnectionIcon aria-hidden className="size-4" />
        {BatteryIcon && <BatteryIcon aria-hidden className="size-4" />}
      </TrayButton>
      {hasClock && (
        <TrayButton
          className="min-w-14 flex-col items-end justify-center text-xs leading-4 tabular-nums"
          isOpen={isCalendarOpen}
          label={`Calendar, ${time}, ${date}`}
          onToggle={onToggleCalendar}
          slot="os-launcher-clock"
        >
          <span>{time}</span>
          <span>{date}</span>
        </TrayButton>
      )}
    </div>
  )
}
