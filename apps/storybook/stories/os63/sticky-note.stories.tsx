import type { WidgetSize } from '@atom63/ui-react/widgets'
import { StickyNoteView, stickyNoteFixtureData } from '@os63/widgets'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { WidgetResizePlayground, WidgetSizes } from './widget-story-helpers'

const SIZES = ['small', 'medium', 'large'] as const satisfies readonly WidgetSize[]

function StickyNoteWidget({ size }: { size: WidgetSize }) {
  const [content, setContent] = useState(stickyNoteFixtureData.content)
  return <StickyNoteView data={{ content, onChange: setContent }} size={size} />
}

const meta: Meta<typeof StickyNoteView> = {
  title: 'OS63 Widgets/StickyNote',
  component: StickyNoteView,
}

export default meta

type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetSizes renderHosted={size => <StickyNoteWidget size={size} />} sizes={SIZES} />
  ),
}

export const ResizeTransition: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetResizePlayground
      defaultSize="small"
      render={size => <StickyNoteWidget size={size} />}
      sizes={SIZES}
    />
  ),
}
