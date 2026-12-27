import {
  ToolbarPathInput,
  ToolbarSearchInput,
  WindowContent,
  WindowStatusBar,
  WindowTitleBar,
  WindowToolbar,
} from '@atom63/os63/windowing'
import { Button, ButtonGroup } from '@atom63/ui-react'
import { Icons } from '@atom63/icons'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { WindowShell } from './shared'

const meta = {
  title: 'OS63 Windowing/Interactive/Chrome',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

function ChromeDemo() {
  const [query, setQuery] = useState('')

  return (
    <WindowShell>
      <WindowTitleBar
        isClosable
        isDraggable
        isMaximizable
        isMinimizable
        onClose={() => {}}
        onDragStart={() => {}}
        onMaximize={() => {}}
        onMinimize={() => {}}
        title="Chrome Primitives"
      />
      <WindowToolbar
        left={
          <div className="flex items-center gap-2">
            <ButtonGroup size="icon-sm">
              <Button aria-label="Back" type="button" variant="outline">
                <Icons.arrowLeft aria-hidden className="size-4" />
              </Button>
              <Button aria-label="Forward" type="button" variant="outline">
                <Icons.arrowRight aria-hidden className="size-4" />
              </Button>
            </ButtonGroup>
            <ButtonGroup size="icon-sm">
              <Button aria-label="Grid view" data-pressed type="button" variant="outline">
                <Icons.layoutGrid aria-hidden className="size-4" />
              </Button>
              <Button aria-label="List view" type="button" variant="outline">
                <Icons.layoutList aria-hidden className="size-4" />
              </Button>
            </ButtonGroup>
            <ButtonGroup size="icon-sm">
              <Button aria-label="Settings" type="button" variant="outline">
                <Icons.settings aria-hidden className="size-4" />
              </Button>
              <Button aria-label="More settings" type="button" variant="outline">
                <Icons.chevronDown aria-hidden className="size-4" />
              </Button>
            </ButtonGroup>
          </div>
        }
        middle={<ToolbarPathInput value="/os63/windowing/chrome" />}
        right={<ToolbarSearchInput onChange={setQuery} placeholder="Filter" value={query} />}
      />
      <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
        <div className="grid flex-1 grid-cols-1 gap-4 p-6 md:grid-cols-3">
          <div className="bg-background rounded-md border p-4">
            <div className="text-sm font-medium">WindowTitleBar</div>
            <p className="text-muted-foreground mt-1 text-sm">
              Traffic lights, title, drag affordance.
            </p>
          </div>
          <div className="bg-background rounded-md border p-4">
            <div className="text-sm font-medium">WindowToolbar</div>
            <p className="text-muted-foreground mt-1 text-sm">
              Left, middle, and right tool zones.
            </p>
          </div>
          <div className="bg-background rounded-md border p-4">
            <div className="text-sm font-medium">WindowStatusBar</div>
            <p className="text-muted-foreground mt-1 text-sm">
              Low-priority app state at the bottom.
            </p>
          </div>
        </div>
      </WindowContent>
      <WindowStatusBar>Query: {query || 'none'} - Ready</WindowStatusBar>
    </WindowShell>
  )
}

export const Bars: Story = {
  render: () => <ChromeDemo />,
}
