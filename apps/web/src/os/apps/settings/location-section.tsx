import { cities } from '@/config/cities'
import { deviceCity, useCity, useLocationStore } from '@/stores/location-store'
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  Switch,
} from '@atom63/ui-react'
import { SettingsGroup, SettingsRow } from './settings-group'

const cityIds = cities.map(city => city.id).sort((a, b) => a.localeCompare(b))

export function LocationSection() {
  const city = useCity()
  const isAutomatic = useLocationStore(state => state.cityId === null)
  const setCityId = useLocationStore(state => state.setCityId)

  return (
    <SettingsGroup note="The Weather and Local Time widgets show this city.">
      <SettingsRow
        description={`Follows this device: ${deviceCity.name}`}
        label="Set the city from the time zone"
      >
        {({ controlId, descriptionId }) => (
          <Switch
            aria-describedby={descriptionId}
            checked={isAutomatic}
            id={controlId}
            onCheckedChange={checked => setCityId(checked ? null : city.id)}
          />
        )}
      </SettingsRow>
      <SettingsRow label="City">
        {({ controlId }) => (
          <div className="w-56 max-w-full">
            <Combobox
              autoHighlight
              disabled={isAutomatic}
              items={cityIds}
              onValueChange={value => {
                if (value) setCityId(value)
              }}
              value={city.id}
            >
              <ComboboxInput id={controlId} placeholder="Search for a city" />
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
        )}
      </SettingsRow>
    </SettingsGroup>
  )
}
