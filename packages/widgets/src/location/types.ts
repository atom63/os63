import type { WeatherData } from '../weather/types'

export interface LocationPlace {
  /** Display name of the place, e.g. `Irvine`. */
  place: string
  /** IANA zone the clock reads, e.g. `America/Los_Angeles`. */
  timeZone: string
  /** Short zone suffix beside the date, e.g. `PT`. */
  zoneLabel: string
}

export interface LocationData extends LocationPlace {
  /** Conditions at the place. Null while loading or after a failed fetch. */
  data: WeatherData | null
  error?: Error | null
  isLoading?: boolean
  onRetry?: () => void
  /**
   * What fills the right half at 2×1. `clock` (default) is the zone's clock
   * panel; `forecast` swaps it for the coming days, for hosts that already show
   * the time in another widget. Other sizes always show the clock.
   */
  aside?: 'clock' | 'forecast'
}
