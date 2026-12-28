import { Button } from '@atom63/ui-react'
import { memo, useEffect, useMemo, useState } from 'react'

// Create formatters once at module level (Intl.DateTimeFormat is expensive to create)
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

interface MenuBarDateTimeProps {
  isWidgetsOpen?: boolean
  onToggleWidgets?: () => void
}

function MenuBarDateTimeComponent({
  isWidgetsOpen = false,
  onToggleWidgets,
}: MenuBarDateTimeProps) {
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Only recalculate when time changes (which it does every second)
  const { formattedDate, formattedTime } = useMemo(
    () => ({
      formattedDate: dateFormatter.format(currentTime).replaceAll(',', ''),
      formattedTime: timeFormatter.format(currentTime),
    }),
    [currentTime]
  )

  return (
    <Button
      aria-label="Open widgets"
      aria-pressed={isWidgetsOpen}
      className="tabular-nums"
      data-slot="desktop-menu-bar-clock"
      onClick={onToggleWidgets}
      size="xs"
      tone="neutral"
      type="button"
      variant={isWidgetsOpen ? 'secondary' : 'ghost'}
    >
      <span className="hidden sm:inline">{formattedDate}</span>
      <span>{formattedTime}</span>
    </Button>
  )
}

export const MenuBarDateTime = memo(MenuBarDateTimeComponent)
