import type { WidgetSize } from '@atom63/ui-react/widgets'
import { LocationView, weatherFixtureData } from '@os63/widgets'
import type { LocationPlace } from '@os63/widgets/location'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { WidgetResizePlayground, WidgetSizes } from './widget-story-helpers'

const SIZES = ['small', 'medium', 'large'] as const satisfies readonly WidgetSize[]

const place: LocationPlace = {
  place: 'Los Angeles',
  timeZone: 'America/Los_Angeles',
  zoneLabel: 'PT',
}

const meta: Meta<typeof LocationView> = {
  title: 'OS63 Widgets/Location',
  component: LocationView,
}

export default meta

type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetSizes
      renderHosted={size => <LocationView {...place} data={weatherFixtureData} size={size} />}
      sizes={SIZES}
    />
  ),
}

export const ResizeTransition: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetResizePlayground
      defaultSize="small"
      render={size => <LocationView {...place} data={weatherFixtureData} size={size} />}
      sizes={SIZES}
    />
  ),
}
