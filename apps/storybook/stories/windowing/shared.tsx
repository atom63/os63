import { Window } from '@atom63/ui-react/desktop'
import { Os63Provider } from '@atom63/os63'
import type { Position, Size, Window as WindowInstance, WindowState } from '@atom63/os63/windowing'
import {
  SidebarCheckboxItem,
  SidebarItem,
  SidebarSection,
  ToolbarPathInput,
  ToolbarSearchInput,
  WindowContent,
  type WindowFrame,
  WindowSidebar,
  WindowStatusBar,
  WindowToolbar,
} from '@atom63/os63/windowing'
import { Button, ButtonGroup } from '@atom63/ui-react'
import { Icons } from '@atom63/icons'
import type { ComponentProps, ReactNode } from 'react'

export type WindowFrameProps = ComponentProps<typeof WindowFrame>

export const CANVAS_SIZE = {
  width: 900,
  height: 560,
} as const

export const DEFAULT_WINDOW_POSITION: Position = { x: 96, y: 56 }
export const DEFAULT_WINDOW_SIZE: Size = { width: 680, height: 430 }

export function createStoryWindow({
  position,
  size,
  state,
}: {
  position: Position
  size: Size
  state: WindowState
}): WindowInstance {
  return {
    id: 'story-window',
    appId: 'story-app',
    title: 'Windowing Primitives',
    position,
    size,
    minSize: { width: 320, height: 240 },
    maxSize: { width: 960, height: 720 },
    state,
    zIndex: 10,
    mountPolicy: 'unmount-minimized',
    isResizable: true,
    isDraggable: true,
    isClosable: true,
    isMinimizable: true,
    isMaximizable: true,
    content: <WindowDemoContent />,
    metadata: {},
    menus: [],
  }
}

export function getSnappedGeometry(direction: Parameters<WindowFrameProps['onSnap']>[0]): {
  position: Position
  size: Size
} {
  const halfWidth = CANVAS_SIZE.width / 2
  const halfHeight = CANVAS_SIZE.height / 2

  switch (direction) {
    case 'left':
      return { position: { x: 0, y: 0 }, size: { width: halfWidth, height: CANVAS_SIZE.height } }
    case 'right':
      return {
        position: { x: halfWidth, y: 0 },
        size: { width: halfWidth, height: CANVAS_SIZE.height },
      }
    case 'top':
      return { position: { x: 0, y: 0 }, size: { width: CANVAS_SIZE.width, height: halfHeight } }
    case 'bottom':
      return {
        position: { x: 0, y: halfHeight },
        size: { width: CANVAS_SIZE.width, height: halfHeight },
      }
    case 'top-left':
      return { position: { x: 0, y: 0 }, size: { width: halfWidth, height: halfHeight } }
    case 'top-right':
      return { position: { x: halfWidth, y: 0 }, size: { width: halfWidth, height: halfHeight } }
    case 'bottom-left':
      return { position: { x: 0, y: halfHeight }, size: { width: halfWidth, height: halfHeight } }
    case 'bottom-right':
      return {
        position: { x: halfWidth, y: halfHeight },
        size: { width: halfWidth, height: halfHeight },
      }
    default:
      return { position: { x: 0, y: 0 }, size: { width: halfWidth, height: CANVAS_SIZE.height } }
  }
}

export function StoryCanvas({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,var(--color-primary)/0.18,transparent_32%),var(--color-background)] p-8">
      <div className="bg-muted/30 shadow-elevation-1 relative mx-auto h-140 w-225 overflow-hidden rounded-lg border">
        {children}
      </div>
    </div>
  )
}

export function WindowStoryPage({
  children,
  description,
  title,
}: {
  children: ReactNode
  description: string
  title: string
}) {
  return (
    <Os63Provider apps={[]}>
      <main className="bg-background text-foreground relative min-h-screen overflow-hidden p-6">
        <div
          aria-hidden
          className="from-category-blue-subtle via-category-violet-subtle to-category-purple-subtle pointer-events-none absolute inset-0 bg-linear-to-br"
        />
        <div className="bg-background/20 pointer-events-none absolute inset-0 backdrop-blur-[1px]" />
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-6">
          <header>
            <h1 className="text-xl font-semibold tracking-normal">{title}</h1>
            <p className="text-muted-foreground mt-1 max-w-3xl text-sm">{description}</p>
          </header>
          {children}
        </div>
      </main>
    </Os63Provider>
  )
}

export function WindowContractSurface({
  children,
  className,
  state = 'focused',
}: {
  children: ReactNode
  className?: string
  state?: 'focused' | 'inactive' | 'overview'
}) {
  return (
    <Window active={state !== 'inactive'} className={className}>
      {children}
    </Window>
  )
}

export function WindowShell({ children }: { children: ReactNode }) {
  return (
    <Os63Provider apps={[]}>
      <div className="bg-background min-h-screen p-8">
        <WindowContractSurface className="mx-auto max-w-5xl">{children}</WindowContractSurface>
      </div>
    </Os63Provider>
  )
}

export function WindowDemoContent() {
  return (
    <div className="flex h-full flex-col">
      <WindowToolbar
        left={
          <ButtonGroup size="icon-sm">
            <Button aria-label="Back" type="button" variant="outline">
              <Icons.arrowLeft aria-hidden className="size-4" />
            </Button>
            <Button aria-label="Forward" type="button" variant="outline">
              <Icons.arrowRight aria-hidden className="size-4" />
            </Button>
          </ButtonGroup>
        }
        middle={<ToolbarPathInput value="/os63/windowing/primitives" />}
        right={<ToolbarSearchInput onChange={() => {}} placeholder="Search" value="" />}
      />
      <div className="flex min-h-0 flex-1">
        <WindowSidebar isVisible width={188}>
          <SidebarSection title="Package">
            <SidebarItem icon="appWindow" isSelected label="Frame" onClick={() => {}} />
            <SidebarItem icon="sidebar" isSelected={false} label="Sidebar" onClick={() => {}} />
            <SidebarItem icon="rows" isSelected={false} label="Status" onClick={() => {}} />
          </SidebarSection>
          <SidebarSection title="States">
            <SidebarCheckboxItem isChecked label="Focused" onClick={() => {}} />
            <SidebarCheckboxItem isChecked={false} label="Resizing" onClick={() => {}} />
          </SidebarSection>
        </WindowSidebar>
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          <div className="grid flex-1 grid-cols-2 gap-3 p-4">
            <div className="bg-background rounded-md border p-3">
              <div className="text-sm font-medium">Frame chrome</div>
              <div className="text-muted-foreground mt-1 text-xs">
                Drag the title bar, resize from the edges, or use the traffic lights.
              </div>
            </div>
            <div className="bg-background rounded-md border p-3">
              <div className="text-sm font-medium">Composable body</div>
              <div className="text-muted-foreground mt-1 text-xs">
                Toolbars, sidebars, content, dialogs, and status bars stay independent.
              </div>
            </div>
          </div>
        </WindowContent>
      </div>
      <WindowStatusBar>Ready - 12 primitives - source package</WindowStatusBar>
    </div>
  )
}
