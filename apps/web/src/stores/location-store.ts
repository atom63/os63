import { cities, getCityForTimeZone, type City } from '@/config/cities'
import { setWeatherLocation } from '@os63/widgets/weather'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface LocationState {
  /** The city picked in Settings, or null to follow the device's time zone. */
  cityId: string | null
  setCityId: (cityId: string | null) => void
}

export const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
export const deviceCity = getCityForTimeZone(deviceTimeZone)

function resolveCity(cityId: string | null): City {
  return cities.find(city => city.id === cityId) ?? deviceCity
}

export const useLocationStore = create<LocationState>()(
  persist(
    set => ({
      cityId: null,
      setCityId: cityId => set({ cityId }),
    }),
    { name: 'os63:location', partialize: ({ cityId }) => ({ cityId }) }
  )
)

export function useCity(): City {
  return resolveCity(useLocationStore(state => state.cityId))
}

// The taskbar and the widgets share one weather client, so the place is set here once.
function syncWeatherLocation({ cityId }: LocationState) {
  const { latitude, longitude, name, timeZone } = resolveCity(cityId)
  setWeatherLocation({ label: name, latitude, longitude, timeZone })
}

syncWeatherLocation(useLocationStore.getState())
useLocationStore.subscribe(syncWeatherLocation)
