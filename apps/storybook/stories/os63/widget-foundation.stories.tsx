import { Icons } from '@atom63/icons'
import {
  WidgetCard,
  WidgetCardContent,
  WidgetCardHeader,
  WidgetCardTitle,
} from '@atom63/ui-react/widgets/primitives'
import { WidgetContentFallback, WidgetHostLoadingShell } from '@atom63/ui-react/widgets/runtime'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { widgetSizeFrames } from './widget-story-helpers'

const meta: Meta = {
  title: 'OS63 Widgets/Foundation',
  parameters: {
    layout: 'padded',
  },
}

export default meta

type Story = StoryObj<typeof meta>

export const PrimitivesCardShell: Story = {
  name: 'Primitives / Card Shell',
  render: () => (
    <WidgetCard className="w-80" size="medium">
      <WidgetCardHeader>
        <WidgetCardTitle icon={<Icons.widgetDuotone className="size-4" />}>
          Widget Card
        </WidgetCardTitle>
      </WidgetCardHeader>
      <WidgetCardContent className="grid grid-cols-1 pt-4">
        <p className="text-muted-foreground text-sm">
          Foundation primitives provide the shared card shell. Content views render inside this
          layout in app adapters or headless demos.
        </p>
        <div className="border-border/60 bg-muted/30 rounded-md border px-3 py-2 font-mono text-xs">
          @atom63/ui-react/widgets/primitives
        </div>
      </WidgetCardContent>
    </WidgetCard>
  ),
}

export const RuntimeModuleFallback: Story = {
  name: 'Runtime / Host Loading Shell',
  render: () => (
    <div className={widgetSizeFrames.small.className}>
      <WidgetHostLoadingShell size="small" />
    </div>
  ),
}

export const RuntimeContentFallback: Story = {
  name: 'Runtime / Content Fallback',
  render: () => (
    <WidgetCard className="flex min-h-48 w-80 flex-col" size="medium">
      <WidgetCardHeader>
        <WidgetCardTitle icon={<Icons.widgetDuotone className="size-4" />}>Weather</WidgetCardTitle>
      </WidgetCardHeader>
      <WidgetCardContent className="flex min-h-0 flex-1 flex-col p-0">
        <WidgetContentFallback />
      </WidgetCardContent>
    </WidgetCard>
  ),
}
