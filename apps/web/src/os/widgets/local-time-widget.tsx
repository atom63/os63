import { getClockName } from '@/config/cities'
import { deviceTimeZone, useCity } from '@/stores/location-store'
import { LocalTimeWidgetView } from '@os63/widgets'
import { memo } from 'react'
import type { WidgetProps } from './types'

/**
 * Local Time Widget
 *
 * Reads the device's clock, so it names the chosen city only when that city keeps the
 * device's time.
 */
export const LocalTimeWidget = memo(({ size }: WidgetProps) => {
  const location = getClockName(useCity(), deviceTimeZone)
  return <LocalTimeWidgetView data={{ location }} size={size} />
})

LocalTimeWidget.displayName = 'LocalTimeWidget'
