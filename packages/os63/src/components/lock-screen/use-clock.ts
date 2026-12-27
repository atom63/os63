import { useEffect, useState } from 'react'

interface ClockState {
  date: string
  time: string
}

function getClockState(): ClockState {
  const now = new Date()

  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const time = `${hours}:${minutes}`

  const date = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return { time, date }
}

export function useClock(): ClockState {
  const [clock, setClock] = useState(getClockState)

  useEffect(() => {
    // Update at the start of every minute
    const now = new Date()
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds()

    const initialTimeout = setTimeout(() => {
      setClock(getClockState())

      // Then update every 60 seconds
      const interval = setInterval(() => {
        setClock(getClockState())
      }, 60_000)

      // Store interval for cleanup
      intervalRef = interval
    }, msUntilNextMinute)

    let intervalRef: ReturnType<typeof setInterval> | undefined

    return () => {
      clearTimeout(initialTimeout)
      if (intervalRef) {
        clearInterval(intervalRef)
      }
    }
  }, [])

  return clock
}
