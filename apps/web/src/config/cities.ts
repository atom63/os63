/** Places the weather widget can show. Coordinates are the city centre. */
export interface City {
  country: string
  id: string
  latitude: number
  longitude: number
  name: string
  timeZone: string
}

// The first city of a time zone is the default for a device in that zone, so the largest leads.
const CITY_ROWS = [
  ['New York', 'United States', 40.7128, -74.006, 'America/New_York'],
  ['Atlanta', 'United States', 33.749, -84.388, 'America/New_York'],
  ['Boston', 'United States', 42.3601, -71.0589, 'America/New_York'],
  ['Miami', 'United States', 25.7617, -80.1918, 'America/New_York'],
  ['Washington, D.C.', 'United States', 38.9072, -77.0369, 'America/New_York'],
  ['Chicago', 'United States', 41.8781, -87.6298, 'America/Chicago'],
  ['Austin', 'United States', 30.2672, -97.7431, 'America/Chicago'],
  ['Dallas', 'United States', 32.7767, -96.797, 'America/Chicago'],
  ['Houston', 'United States', 29.7604, -95.3698, 'America/Chicago'],
  ['Denver', 'United States', 39.7392, -104.9903, 'America/Denver'],
  ['Salt Lake City', 'United States', 40.7608, -111.891, 'America/Denver'],
  ['Phoenix', 'United States', 33.4484, -112.074, 'America/Phoenix'],
  ['Los Angeles', 'United States', 34.0522, -118.2437, 'America/Los_Angeles'],
  ['Portland', 'United States', 45.5152, -122.6784, 'America/Los_Angeles'],
  ['San Diego', 'United States', 32.7157, -117.1611, 'America/Los_Angeles'],
  ['San Francisco', 'United States', 37.7749, -122.4194, 'America/Los_Angeles'],
  ['Seattle', 'United States', 47.6062, -122.3321, 'America/Los_Angeles'],
  ['Anchorage', 'United States', 61.2181, -149.9003, 'America/Anchorage'],
  ['Honolulu', 'United States', 21.3069, -157.8583, 'Pacific/Honolulu'],
  ['Toronto', 'Canada', 43.6532, -79.3832, 'America/Toronto'],
  ['Montreal', 'Canada', 45.5019, -73.5674, 'America/Toronto'],
  ['Vancouver', 'Canada', 49.2827, -123.1207, 'America/Vancouver'],
  ['Halifax', 'Canada', 44.6488, -63.5752, 'America/Halifax'],
  ["St. John's", 'Canada', 47.5615, -52.7126, 'America/St_Johns'],
  ['Mexico City', 'Mexico', 19.4326, -99.1332, 'America/Mexico_City'],
  ['San Juan', 'Puerto Rico', 18.4655, -66.1057, 'America/Puerto_Rico'],
  ['Caracas', 'Venezuela', 10.4806, -66.9036, 'America/Caracas'],
  ['Bogotá', 'Colombia', 4.711, -74.0721, 'America/Bogota'],
  ['Lima', 'Peru', -12.0464, -77.0428, 'America/Lima'],
  ['Santiago', 'Chile', -33.4489, -70.6693, 'America/Santiago'],
  ['São Paulo', 'Brazil', -23.5505, -46.6333, 'America/Sao_Paulo'],
  ['Rio de Janeiro', 'Brazil', -22.9068, -43.1729, 'America/Sao_Paulo'],
  ['Buenos Aires', 'Argentina', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'],
  ['Reykjavik', 'Iceland', 64.1466, -21.9426, 'Atlantic/Reykjavik'],
  ['London', 'United Kingdom', 51.5072, -0.1276, 'Europe/London'],
  ['Dublin', 'Ireland', 53.3498, -6.2603, 'Europe/Dublin'],
  ['Lisbon', 'Portugal', 38.7223, -9.1393, 'Europe/Lisbon'],
  ['Paris', 'France', 48.8566, 2.3522, 'Europe/Paris'],
  ['Madrid', 'Spain', 40.4168, -3.7038, 'Europe/Madrid'],
  ['Barcelona', 'Spain', 41.3874, 2.1686, 'Europe/Madrid'],
  ['Berlin', 'Germany', 52.52, 13.405, 'Europe/Berlin'],
  ['Munich', 'Germany', 48.1351, 11.582, 'Europe/Berlin'],
  ['Amsterdam', 'Netherlands', 52.3676, 4.9041, 'Europe/Amsterdam'],
  ['Brussels', 'Belgium', 50.8503, 4.3517, 'Europe/Brussels'],
  ['Zurich', 'Switzerland', 47.3769, 8.5417, 'Europe/Zurich'],
  ['Vienna', 'Austria', 48.2082, 16.3738, 'Europe/Vienna'],
  ['Rome', 'Italy', 41.9028, 12.4964, 'Europe/Rome'],
  ['Milan', 'Italy', 45.4642, 9.19, 'Europe/Rome'],
  ['Copenhagen', 'Denmark', 55.6761, 12.5683, 'Europe/Copenhagen'],
  ['Oslo', 'Norway', 59.9139, 10.7522, 'Europe/Oslo'],
  ['Stockholm', 'Sweden', 59.3293, 18.0686, 'Europe/Stockholm'],
  ['Helsinki', 'Finland', 60.1699, 24.9384, 'Europe/Helsinki'],
  ['Warsaw', 'Poland', 52.2297, 21.0122, 'Europe/Warsaw'],
  ['Prague', 'Czechia', 50.0755, 14.4378, 'Europe/Prague'],
  ['Athens', 'Greece', 37.9838, 23.7275, 'Europe/Athens'],
  ['Istanbul', 'Türkiye', 41.0082, 28.9784, 'Europe/Istanbul'],
  ['Moscow', 'Russia', 55.7558, 37.6173, 'Europe/Moscow'],
  ['Cairo', 'Egypt', 30.0444, 31.2357, 'Africa/Cairo'],
  ['Casablanca', 'Morocco', 33.5731, -7.5898, 'Africa/Casablanca'],
  ['Accra', 'Ghana', 5.6037, -0.187, 'Africa/Accra'],
  ['Lagos', 'Nigeria', 6.5244, 3.3792, 'Africa/Lagos'],
  ['Nairobi', 'Kenya', -1.2921, 36.8219, 'Africa/Nairobi'],
  ['Johannesburg', 'South Africa', -26.2041, 28.0473, 'Africa/Johannesburg'],
  ['Jerusalem', 'Israel', 31.7683, 35.2137, 'Asia/Jerusalem'],
  ['Riyadh', 'Saudi Arabia', 24.7136, 46.6753, 'Asia/Riyadh'],
  ['Tehran', 'Iran', 35.6892, 51.389, 'Asia/Tehran'],
  ['Dubai', 'United Arab Emirates', 25.2048, 55.2708, 'Asia/Dubai'],
  ['Kabul', 'Afghanistan', 34.5553, 69.2075, 'Asia/Kabul'],
  ['Karachi', 'Pakistan', 24.8607, 67.0011, 'Asia/Karachi'],
  ['Tashkent', 'Uzbekistan', 41.2995, 69.2401, 'Asia/Tashkent'],
  ['Almaty', 'Kazakhstan', 43.222, 76.8512, 'Asia/Almaty'],
  ['Mumbai', 'India', 19.076, 72.8777, 'Asia/Kolkata'],
  ['Bengaluru', 'India', 12.9716, 77.5946, 'Asia/Kolkata'],
  ['Delhi', 'India', 28.6139, 77.209, 'Asia/Kolkata'],
  ['Kathmandu', 'Nepal', 27.7172, 85.324, 'Asia/Kathmandu'],
  ['Dhaka', 'Bangladesh', 23.8103, 90.4125, 'Asia/Dhaka'],
  ['Yangon', 'Myanmar', 16.8409, 96.1735, 'Asia/Yangon'],
  ['Bangkok', 'Thailand', 13.7563, 100.5018, 'Asia/Bangkok'],
  ['Jakarta', 'Indonesia', -6.2088, 106.8456, 'Asia/Jakarta'],
  ['Ho Chi Minh City', 'Vietnam', 10.8231, 106.6297, 'Asia/Ho_Chi_Minh'],
  ['Manila', 'Philippines', 14.5995, 120.9842, 'Asia/Manila'],
  ['Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
  ['Shanghai', 'China', 31.2304, 121.4737, 'Asia/Shanghai'],
  ['Beijing', 'China', 39.9042, 116.4074, 'Asia/Shanghai'],
  ['Chengdu', 'China', 30.5728, 104.0668, 'Asia/Shanghai'],
  ['Guangzhou', 'China', 23.1291, 113.2644, 'Asia/Shanghai'],
  ['Shenzhen', 'China', 22.5431, 114.0579, 'Asia/Shanghai'],
  ['Hong Kong', 'China', 22.3193, 114.1694, 'Asia/Hong_Kong'],
  ['Taipei', 'Taiwan', 25.033, 121.5654, 'Asia/Taipei'],
  ['Seoul', 'South Korea', 37.5665, 126.978, 'Asia/Seoul'],
  ['Tokyo', 'Japan', 35.6762, 139.6503, 'Asia/Tokyo'],
  ['Osaka', 'Japan', 34.6937, 135.5023, 'Asia/Tokyo'],
  ['Sydney', 'Australia', -33.8688, 151.2093, 'Australia/Sydney'],
  ['Melbourne', 'Australia', -37.8136, 144.9631, 'Australia/Melbourne'],
  ['Brisbane', 'Australia', -27.4698, 153.0251, 'Australia/Brisbane'],
  ['Adelaide', 'Australia', -34.9285, 138.6007, 'Australia/Adelaide'],
  ['Darwin', 'Australia', -12.4634, 130.8456, 'Australia/Darwin'],
  ['Perth', 'Australia', -31.9523, 115.8613, 'Australia/Perth'],
  ['Auckland', 'New Zealand', -36.8509, 174.7645, 'Pacific/Auckland'],
] as const

export const cities: readonly City[] = CITY_ROWS.map(
  ([name, country, latitude, longitude, timeZone]) => ({
    country,
    id: `${name}, ${country}`,
    latitude,
    longitude,
    name,
    timeZone,
  })
)

/** Minutes ahead of UTC. */
function getOffset(timeZone: string, at: Date): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find(part => part.type === 'timeZoneName')?.value
  const [, sign, hours, minutes] = /GMT([+-])(\d+):(\d+)/.exec(name ?? '') ?? []
  return sign ? Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes)) : 0
}

const yearOffsets = new Map<string, readonly [number, number]>()

/** A zone's offsets in January and July, so daylight saving counts in both hemispheres. */
function getYearOffsets(timeZone: string): readonly [number, number] {
  const known = yearOffsets.get(timeZone)
  if (known) return known
  const year = new Date().getUTCFullYear()
  const offsets = [
    getOffset(timeZone, new Date(Date.UTC(year, 0, 15))),
    getOffset(timeZone, new Date(Date.UTC(year, 6, 15))),
  ] as const
  yearOffsets.set(timeZone, offsets)
  return offsets
}

function getClockDistance(a: string, b: string): number {
  const [aJanuary, aJuly] = getYearOffsets(a)
  const [bJanuary, bJuly] = getYearOffsets(b)
  return Math.abs(aJanuary - bJanuary) + Math.abs(aJuly - bJuly)
}

/** Whether two zones read the same time all year. */
export function hasSameClock(a: string, b: string): boolean {
  return a === b || getClockDistance(a, b) === 0
}

/** The city to start with: one in the device's zone, or the one whose clock is closest to it. */
export function getCityForTimeZone(timeZone: string): City {
  const inZone = cities.find(city => city.timeZone === timeZone)
  if (inZone) return inZone

  const distances = cities.map(city => getClockDistance(city.timeZone, timeZone))
  return cities[distances.indexOf(Math.min(...distances))]
}

/** The name to put on the device's own clock: `city` when it keeps that time, else the zone's. */
export function getClockName(city: City, timeZone: string): string {
  if (hasSameClock(city.timeZone, timeZone)) return city.name
  const home = getCityForTimeZone(timeZone)
  if (hasSameClock(home.timeZone, timeZone)) return home.name
  return timeZone.split('/').at(-1)?.replaceAll('_', ' ') ?? timeZone
}

const WORLD_CLOCK_ZONES = [
  'America/New_York',
  'Europe/London',
  'Asia/Tokyo',
  'America/Los_Angeles',
] as const

/** Three cities to show beside a clock in `timeZone`, none of them on the same time. */
export function getWorldClockCities(timeZone: string): City[] {
  return WORLD_CLOCK_ZONES.filter(zone => !hasSameClock(zone, timeZone))
    .slice(0, 3)
    .map(getCityForTimeZone)
}
