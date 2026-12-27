import {
  SidebarCheckboxItem,
  SidebarItem,
  SidebarSection,
  ToolbarButtonGroup,
  WindowContent,
  WindowSidebar,
  WindowSidebarToggle,
  WindowStatusBar,
  WindowTitleBar,
  WindowToolbar,
} from '@atom63/os63/windowing'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { WindowShell } from './shared'

const meta = {
  title: 'OS63 Windowing/Interactive/Sidebar',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

function SidebarDemo() {
  const [isVisible, setIsVisible] = useState(true)
  const [width, setWidth] = useState(220)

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
        title="Sidebar Primitives"
      />
      <WindowToolbar
        left={
          <ToolbarButtonGroup>
            <WindowSidebarToggle
              isVisible={isVisible}
              onToggle={() => setIsVisible(current => !current)}
            />
          </ToolbarButtonGroup>
        }
      />
      <div className="relative flex h-107.5">
        <WindowSidebar isVisible={isVisible} onWidthChange={setWidth} width={width}>
          <SidebarSection title="Surfaces">
            <SidebarItem count={3} icon="appWindow" isSelected label="Windows" onClick={() => {}} />
            <SidebarItem
              count={5}
              icon="columns3"
              isSelected={false}
              label="Panels"
              onClick={() => {}}
            />
            <SidebarItem icon="rows" isSelected={false} label="Toolbars" onClick={() => {}} />
          </SidebarSection>
          <SidebarSection title="Toggles">
            <SidebarCheckboxItem isChecked label="Glass chrome" onClick={() => {}} />
            <SidebarCheckboxItem isChecked={false} label="Compact mode" onClick={() => {}} />
          </SidebarSection>
        </WindowSidebar>
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          <div className="text-muted-foreground flex flex-1 items-center justify-center p-6 text-sm">
            Resize the sidebar from its trailing edge or toggle it from the toolbar.
          </div>
        </WindowContent>
      </div>
      <WindowStatusBar>Sidebar: {isVisible ? width : 0}px</WindowStatusBar>
    </WindowShell>
  )
}

export const Resizable: Story = {
  render: () => <SidebarDemo />,
}
