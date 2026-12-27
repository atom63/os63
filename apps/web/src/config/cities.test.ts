import { describe, expect, it } from 'vitest'
import { cities, getCityForTimeZone, getClockName } from './cities'

describe('cities', () => {
  it('gives every city its own id and a time zone the browser knows', () => {
    expect(new Set(cities.map(city => city.id)).size).toBe(cities.length)
    for (const { timeZone } of cities) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone })).not.toThrow()
    }
  })

  it('starts in the city of the device time zone', () => {
    expect(getCityForTimeZone('Asia/Tokyo').name).toBe('Tokyo')
    expect(getCityForTimeZone('America/Los_Angeles').name).toBe('Los Angeles')
  })

  it('falls back to a city whose clock reads the same', () => {
    // Detroit is not listed; it keeps New York time.
    expect(getCityForTimeZone('America/Detroit').name).toBe('New York')
    // Older names some browsers still report.
    expect(getCityForTimeZone('Asia/Calcutta').name).toBe('Mumbai')
    expect(getCityForTimeZone('Asia/Katmandu').name).toBe('Kathmandu')
  })

  it('starts within an hour of the device clock in every time zone', () => {
    const hour = (timeZone: string) => {
      const at = new Date(Date.UTC(2026, 0, 15, 12))
      return Date.parse(at.toLocaleString('en-US', { timeZone })) / 3_600_000
    }
    // Only Greenland, Antarctic and ocean zones are further from a listed city.
    const remote = /^(?:Antarctica|Atlantic|Etc|Pacific)\/|\/(?:Godthab|Nuuk|Noronha|Scoresbysund)$/
    const far = Intl.supportedValuesOf('timeZone').filter(
      zone => Math.abs(hour(zone) - hour(getCityForTimeZone(zone).timeZone)) > 1
    )
    expect(far.filter(zone => !remote.test(zone))).toEqual([])
  })

  it('never puts a city on a clock it does not keep', () => {
    const tokyo = getCityForTimeZone('Asia/Tokyo')
    expect(getClockName(tokyo, 'Asia/Tokyo')).toBe('Tokyo')
    expect(getClockName(tokyo, 'America/Detroit')).toBe('New York')
    expect(getClockName(tokyo, 'Pacific/Chatham')).toBe('Chatham')
  })
})
