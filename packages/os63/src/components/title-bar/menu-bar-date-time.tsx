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
  isNotificationCenterOpen?: boolean
  onToggleNotificationCenter?: () => void
}

function MenuBarDateTimeComponent({
  isNotificationCenterOpen = false,
  onToggleNotificationCenter,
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
      formattedDate: dateFormatter.format(currentTime),
      formattedTime: timeFormatter.format(currentTime),
    }),
    [currentTime]
  )

  return (
    <button
      aria-label="Open notification center"
      aria-pressed={isNotificationCenterOpen}
      className="text-foreground hover:bg-accent focus-visible:outline-primary/35 duration-fast flex cursor-pointer items-center space-x-2 rounded-sm px-1.5 py-0.5 text-sm transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-solid"
      data-active={isNotificationCenterOpen ? '' : undefined}
      data-slot="desktop-menu-bar-notifications"
      onClick={onToggleNotificationCenter}
      type="button"
    >
      <span>{formattedDate}</span>
      <span>{formattedTime}</span>
    </button>
  )
}

export const MenuBarDateTime = memo(MenuBarDateTimeComponent)
