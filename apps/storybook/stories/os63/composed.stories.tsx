import type { WidgetSize } from '@atom63/ui-react/widgets'
import { type ComposedSpec, ComposedWidgetView } from '@os63/widgets'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { WidgetResizePlayground, WidgetSizes } from './widget-story-helpers'

const SIZES = ['small', 'medium', 'large'] as const satisfies readonly WidgetSize[]

/** One of each part but the countdown, which would change every day. */
const SPEC: ComposedSpec = {
  blocks: [
    { kind: 'figure', label: 'nights in Kyoto', value: '2' },
    {
      items: [
        { isDone: true, text: 'Book the train' },
        { isDone: false, text: 'Rent bikes' },
      ],
      kind: 'checklist',
    },
    { kind: 'progress', label: 'Saved', value: 60 },
  ],
  title: 'Trip',
}

const noop = () => undefined

const meta: Meta<typeof ComposedWidgetView> = {
  title: 'OS63 Widgets/Composed',
  component: ComposedWidgetView,
}

export default meta

type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetSizes
      renderHosted={size => <ComposedWidgetView onToggle={noop} size={size} spec={SPEC} />}
      sizes={SIZES}
    />
  ),
}

export const ResizeTransition: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetResizePlayground
      defaultSize="medium"
      render={size => <ComposedWidgetView onToggle={noop} size={size} spec={SPEC} />}
      sizes={SIZES}
    />
  ),
}
