import { cities } from '@/config/cities'
import { deviceCity, useCity, useLocationStore } from '@/stores/location-store'
import {
  Button,
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from '@atom63/ui-react'
import { SettingsItem } from './settings-item'

const cityIds = cities.map(city => city.id).sort((a, b) => a.localeCompare(b))

export function LocationSection() {
  const city = useCity()
  const isAutomatic = useLocationStore(state => state.cityId === null)
  const setCityId = useLocationStore(state => state.setCityId)

  return (
    <SettingsItem
      description={
        isAutomatic
          ? 'Used by the Weather and Location widgets. Set from your time zone.'
          : 'Used by the Weather and Location widgets.'
      }
      title="City"
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Combobox
            autoHighlight
            items={cityIds}
            onValueChange={value => {
              if (value) setCityId(value)
            }}
            value={city.id}
          >
            <ComboboxInput aria-label="City" placeholder="Search for a city" />
            <ComboboxPopup>
              <ComboboxEmpty>No city found.</ComboboxEmpty>
              <ComboboxList>
                {(id: string) => (
                  <ComboboxItem key={id} value={id}>
                    {id}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxPopup>
          </Combobox>
        </div>
        {isAutomatic ? null : (
          <Button onClick={() => setCityId(null)} variant="outline">
            Use {deviceCity.name}
          </Button>
        )}
      </div>
    </SettingsItem>
  )
}
