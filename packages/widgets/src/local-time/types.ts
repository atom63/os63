export interface ClockCity {
  name: string
  /** IANA zone, e.g. `Asia/Tokyo`. */
  timeZone: string
}

export interface LocalTimeData {
  /** The name on the device's own clock. */
  location: string
  /** Clocks beside the device's own at 2×1 and 2×2. The first three are drawn. */
  cities?: readonly ClockCity[]
}
