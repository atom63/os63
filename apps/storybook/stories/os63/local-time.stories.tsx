import type { WidgetSize } from '@atom63/ui-react/widgets'
import { LocalTimeWidgetView, localTimeFixtureData } from '@os63/widgets'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { WidgetResizePlayground, WidgetSizes } from './widget-story-helpers'

const SIZES = ['small', 'medium', 'large'] as const satisfies readonly WidgetSize[]

const meta: Meta<typeof LocalTimeWidgetView> = {
  title: 'OS63 Widgets/LocalTime',
  component: LocalTimeWidgetView,
}

export default meta

type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetSizes
      renderHosted={size => <LocalTimeWidgetView data={localTimeFixtureData} size={size} />}
      sizes={SIZES}
    />
  ),
}

export const ResizeTransition: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetResizePlayground
      defaultSize="medium"
      render={size => <LocalTimeWidgetView data={localTimeFixtureData} size={size} />}
      sizes={SIZES}
    />
  ),
}
