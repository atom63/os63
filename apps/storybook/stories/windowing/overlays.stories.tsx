import {
  WindowContent,
  WindowDialog,
  WindowStatusBar,
  WindowTitleBar,
  WindowToolbar,
} from '@atom63/os63/windowing'
import { Button } from '@atom63/ui-react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { WindowShell } from './shared'

const meta = {
  title: 'OS63 Windowing/Interactive/Overlays',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

function DialogDemo() {
  return (
    <WindowShell>
      <DialogPreview />
    </WindowShell>
  )
}

function DialogPreview() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <WindowTitleBar
        isClosable
        isDraggable
        isMaximizable
        isMinimizable
        onClose={() => {}}
        onDragStart={() => {}}
        onMaximize={() => {}}
        onMinimize={() => {}}
        title="Overlay Primitives"
      />
      <WindowToolbar />
      <div className="relative flex h-107.5 overflow-hidden">
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          <div className="flex flex-1 items-center justify-center">
            <Button onClick={() => setOpen(true)} type="button">
              Open dialog
            </Button>
          </div>
        </WindowContent>
        <WindowDialog
          description="This overlay is scoped to the window surface rather than the full page."
          onOpenChange={setOpen}
          open={open}
          title="Scoped Dialog"
        />
      </div>
      <WindowStatusBar>Dialog scoped to window bounds</WindowStatusBar>
    </>
  )
}

export const Dialog: Story = {
  render: () => <DialogDemo />,
}
