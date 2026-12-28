import { useEffect, useState } from 'react'

export interface ClockTime {
  hours: number
  minutes: number
  seconds: number
}

const formatters = new Map<string, Intl.DateTimeFormat>()

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  const known = formatters.get(timeZone)
  if (known) return known
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  })
  formatters.set(timeZone, formatter)
  return formatter
}

/** The wall clock of a zone as if it were UTC, so two zones can be subtracted. */
function getWallClock(at: Date, timeZone?: string): number {
  if (!timeZone) {
    return Date.UTC(
      at.getFullYear(),
      at.getMonth(),
      at.getDate(),
      at.getHours(),
      at.getMinutes(),
      at.getSeconds()
    )
  }
  const parts = new Map(
    getFormatter(timeZone)
      .formatToParts(at)
      .map(part => [part.type, Number(part.value)])
  )
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? 0
  return Date.UTC(
    read('year'),
    read('month') - 1,
    read('day'),
    read('hour'),
    read('minute'),
    read('second')
  )
}

/** The time in a zone, or on the device without one. */
export function getClockTime(at: Date, timeZone?: string): ClockTime {
  const wall = new Date(getWallClock(at, timeZone))
  return {
    hours: wall.getUTCHours(),
    minutes: wall.getUTCMinutes(),
    seconds: wall.getUTCSeconds(),
  }
}

export function isNight({ hours }: ClockTime): boolean {
  return hours < 6 || hours >= 18
}

const DAY_MS = 24 * 60 * 60 * 1000

/** How a zone sits against the device's clock: the day it is there, and the hours between. */
export function getClockOffset(at: Date, timeZone: string): { day: string; hours: string } {
  const here = getWallClock(at)
  const there = getWallClock(at, timeZone)
  const days = Math.floor(there / DAY_MS) - Math.floor(here / DAY_MS)
  const minutes = Math.round((there - here) / 60_000)
  const size = Math.abs(minutes)
  const rest = size % 60
  const amount = `${Math.floor(size / 60)}${rest ? `:${String(rest).padStart(2, '0')}` : ''}`
  return {
    day: days === 0 ? 'Today' : days > 0 ? 'Tomorrow' : 'Yesterday',
    hours: `${minutes < 0 ? '−' : '+'}${amount}${size === 60 ? 'HR' : 'HRS'}`,
  }
}

/** The current time, once a second. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return now
}
