import { Os63Provider } from '@atom63/os63'
import {
  getWindowDrawerScope,
  useWindowDrawerStore,
  WindowDrawer,
  WindowDrawerContent,
  WindowDrawerFooter,
} from '@atom63/os63/windowing'
import { Button } from '@atom63/ui-react'
import { Icons } from '@atom63/icons'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

const meta = {
  title: 'OS63 Windowing/Window Drawer',
  component: WindowDrawer,
  args: {
    children: null,
    onOpenChange: () => undefined,
    open: false,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  // WindowDrawer reads the OS theme behaviour from useOs63().
  decorators: [
    Story => (
      <Os63Provider apps={[]}>
        <Story />
      </Os63Provider>
    ),
  ],
} satisfies Meta<typeof WindowDrawer>

export default meta

type Story = StoryObj<typeof meta>

const DETAILS = [
  ['Kind', 'Inspector'],
  ['Scope', 'Window attached'],
  ['Side', 'Right edge'],
  ['Behavior', 'Overlay'],
  ['Insets', 'OS aware'],
]

function DetailRows() {
  return (
    <div className="grid grid-cols-1 gap-2 text-sm">
      {DETAILS.map(([label, value]) => (
        <div
          className="bg-background/70 flex items-center justify-between gap-4 rounded-lg border px-3 py-2.5"
          key={label}
        >
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium">{value}</span>
        </div>
      ))}
    </div>
  )
}

function WindowAttachedExample() {
  const [open, setOpen] = useState(true)

  return (
    <div className="bg-background shadow-elevation-4 relative h-128 overflow-hidden rounded-2xl border">
      <div className="bg-muted/72 flex h-11 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <Icons.appFinder className="size-5 text-(--a63-text-accent)" />
          <span className="text-sm font-medium">Finder</span>
        </div>
        <Button onClick={() => setOpen(true)} size="sm" type="button" variant="outline">
          <Icons.sidebar className="size-4" />
          Inspector
        </Button>
      </div>
      <div className="grid h-[calc(100%-2.75rem)] grid-cols-1 place-items-center p-8 text-center">
        <div>
          <Icons.appWindow className="text-muted-foreground mx-auto size-10" />
          <p className="mt-3 font-medium">Window content area</p>
          <p className="text-muted-foreground text-sm">
            Drawer overlays this window without leaving the app frame.
          </p>
        </div>
      </div>
      <WindowDrawer
        description="Inspect the selected item without leaving the current window."
        onOpenChange={setOpen}
        open={open}
        scope="window"
        title="Selection details"
      >
        <WindowDrawerContent>
          <DetailRows />
        </WindowDrawerContent>
        <WindowDrawerFooter>
          <Button onClick={() => setOpen(false)} type="button" tone="muted" variant="ghost">
            Close
          </Button>
          <Button type="button">
            <Icons.check className="size-4" />
            Apply
          </Button>
        </WindowDrawerFooter>
      </WindowDrawer>
    </div>
  )
}

function DesktopAttachedExample() {
  const scope = getWindowDrawerScope('story-window')
  const openDrawer = useWindowDrawerStore(state => state.openDrawer)
  const closeDrawer = useWindowDrawerStore(state => state.closeDrawer)
  const activeDrawer = useWindowDrawerStore(state => state.drawers.get(scope) ?? null)
  const isOpen = activeDrawer === 'widgets'

  return (
    <div className="bg-background relative min-h-120 overflow-hidden rounded-2xl border p-6">
      <div className="max-w-lg">
        <h3 className="text-lg font-semibold">Desktop drawer state</h3>
        <p className="text-muted-foreground mt-1 text-sm">
          The helper store keeps one open drawer id per desktop/window scope.
        </p>
        <Button
          className="mt-4"
          onClick={() => openDrawer(scope, 'widgets')}
          type="button"
          variant="outline"
        >
          <Icons.layoutGrid className="size-4" />
          Open scoped drawer
        </Button>
      </div>
      <WindowDrawer
        description="A desktop-level drawer respects OS chrome insets."
        onOpenChange={nextOpen => {
          if (!nextOpen) {
            closeDrawer(scope)
          }
        }}
        open={isOpen}
        scope="desktop"
        side="bottom"
        title="Widget drawer"
        variant="floating"
      >
        <WindowDrawerContent className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {['Sticky Note', 'Profile Card', 'Local Time'].map(item => (
            <div className="bg-background/70 rounded-lg border p-3" key={item}>
              <p className="text-sm font-medium">{item}</p>
              <p className="text-muted-foreground mt-1 text-xs">Ready to place on desktop.</p>
            </div>
          ))}
        </WindowDrawerContent>
      </WindowDrawer>
    </div>
  )
}

export const WindowAttached: Story = {
  render: () => <WindowAttachedExample />,
}

export const DesktopAttached: Story = {
  render: () => <DesktopAttachedExample />,
}

export const InsetVariant: Story = {
  render: () => (
    <div className="bg-background shadow-elevation-4 relative h-96 overflow-hidden rounded-2xl border">
      <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
        Inset drawers sit closer to the host surface.
      </div>
      <WindowDrawer
        description="A quieter system-panel treatment for modern surfaces."
        onOpenChange={() => undefined}
        open
        scope="window"
        title="Inset drawer"
        variant="inset"
      >
        <WindowDrawerContent>
          <DetailRows />
        </WindowDrawerContent>
      </WindowDrawer>
    </div>
  ),
}
