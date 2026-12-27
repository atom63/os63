import type { WeatherTone } from './types'

const STORAGE_KEY = 'atom63:weather-tone'

const TONES: ReadonlySet<string> = new Set<WeatherTone>([
  'clear-day',
  'clear-night',
  'fog',
  'overcast',
  'partly-cloudy-day',
  'partly-cloudy-night',
  'rain',
  'snow',
  'storm',
])

/** Keep the tone of the last weather fetched, for the next visit's skeleton. */
export function rememberWeatherTone(tone: WeatherTone) {
  try {
    localStorage.setItem(STORAGE_KEY, tone)
  } catch {
    // Storage blocked: the skeleton falls back to overcast.
  }
}

/**
 * The tone of the last weather this browser saw, so the skeleton opens on the
 * colour the loaded face will most likely have. Overcast before any visit.
 */
export function readLastWeatherTone(): WeatherTone {
  try {
    const tone = localStorage.getItem(STORAGE_KEY)
    if (tone && TONES.has(tone)) return tone as WeatherTone
  } catch {
    // Storage blocked: use the neutral tone.
  }
  return 'overcast'
}
