import { useEffect, useSyncExternalStore } from 'react'
import { getWeatherTone, resolveCurrentWeatherCode, type OpenMeteoWeatherResponse } from './data'
import { rememberWeatherTone } from './last-tone'
import {
  fetchOpenMeteoWeather,
  WEATHER_LOCATION_SEATTLE,
  type WeatherLocation,
} from './weather-source'

const STALE_TIME_MS = 30 * 60 * 1000

type WeatherClientStatus = 'idle' | 'loading' | 'ready' | 'error'

interface WeatherClientSnapshot {
  error: Error | null
  location: WeatherLocation
  raw: OpenMeteoWeatherResponse | null
  status: WeatherClientStatus
}

let snapshot: WeatherClientSnapshot = {
  error: null,
  location: WEATHER_LOCATION_SEATTLE,
  raw: null,
  status: 'idle',
}
let fetchedAt = 0
let fetchPromise: Promise<void> | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

function setSnapshot(partial: Partial<WeatherClientSnapshot>) {
  snapshot = { ...snapshot, ...partial }
  emit()
}

export function subscribeWeatherClient(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getWeatherClientSnapshot(): WeatherClientSnapshot {
  return snapshot
}

export async function ensureWeatherClientData(force = false): Promise<void> {
  const isFresh = snapshot.raw !== null && Date.now() - fetchedAt < STALE_TIME_MS
  if (!force && isFresh) {
    return
  }

  if (fetchPromise) {
    return fetchPromise
  }

  setSnapshot({ error: null, status: 'loading' })

  const { location } = snapshot
  const request = fetchOpenMeteoWeather(location)
    .then(raw => {
      // The place changed while this was loading: its reading belongs to the old one.
      if (snapshot.location !== location) return
      fetchedAt = Date.now()
      if (raw?.current) {
        rememberWeatherTone(
          getWeatherTone(resolveCurrentWeatherCode(raw), raw.current.is_day === 1)
        )
      }
      setSnapshot({ error: null, raw, status: 'ready' })
    })
    .catch((error: unknown) => {
      if (snapshot.location !== location) return
      setSnapshot({
        error: error instanceof Error ? error : new Error('Failed to fetch weather data'),
        status: 'error',
      })
    })
    .finally(() => {
      if (fetchPromise === request) fetchPromise = null
    })
  fetchPromise = request

  return request
}

/** Point the shared client at another place. Seattle until a host sets one. */
export function setWeatherLocation(location: WeatherLocation) {
  const current = snapshot.location
  if (
    current.label === location.label &&
    current.latitude === location.latitude &&
    current.longitude === location.longitude
  ) {
    return
  }

  fetchedAt = 0
  fetchPromise = null
  setSnapshot({ error: null, location, raw: null, status: 'idle' })
  if (listeners.size > 0) void ensureWeatherClientData()
}

export function useWeatherClient() {
  const client = useSyncExternalStore(
    subscribeWeatherClient,
    getWeatherClientSnapshot,
    getWeatherClientSnapshot
  )

  useEffect(() => {
    void ensureWeatherClientData()
  }, [])

  return {
    ...client,
    refetch: () => ensureWeatherClientData(true),
  }
}

export function resetWeatherClientForTests() {
  snapshot = {
    error: null,
    location: WEATHER_LOCATION_SEATTLE,
    raw: null,
    status: 'idle',
  }
  fetchedAt = 0
  fetchPromise = null
  listeners.clear()
}
