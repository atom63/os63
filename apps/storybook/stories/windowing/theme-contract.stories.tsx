import { Os63Provider } from '@atom63/os63'
import {
  OS_SYSTEM_OPTIONS,
  type OsSystemId,
  SidebarCheckboxItem,
  SidebarItem,
  SidebarSection,
  ToolbarPathInput,
  ToolbarSearchInput,
  WindowBanner,
  WindowContent,
  WindowDialog,
  WindowDialogBackdrop,
  WindowDialogContent,
  WindowDialogDescription,
  WindowDialogFooter,
  WindowDialogHeader,
  WindowDialogPanel,
  WindowDialogTitle,
  WindowDialogViewport,
  WindowLoading,
  WindowSidebar,
  WindowStatusBar,
  WindowTitleBar,
  WindowToolbar,
} from '@atom63/os63/windowing'
import { Button, ButtonGroup } from '@atom63/ui-react'
import { Icons } from '@atom63/icons'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { WindowContractSurface, WindowStoryPage } from './shared'

const meta = {
  title: 'OS63 Windowing/Theme Contract',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>
type ChromeState = 'focused' | 'inactive' | 'overview'

const chromeStates: ChromeState[] = ['focused', 'inactive', 'overview']

const chromeStateLabels: Record<ChromeState, string> = {
  focused: 'Focused',
  inactive: 'Inactive',
  overview: 'Overview',
}

function ContractSection({
  children,
  description,
  title,
}: {
  children: ReactNode
  description: string
  title: string
}) {
  return (
    <section className="grid grid-cols-1 gap-3">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-muted-foreground mt-1 max-w-3xl text-xs">{description}</p>
      </div>
      {children}
    </section>
  )
}

function FrameStateCard({ state }: { state: ChromeState }) {
  return (
    <WindowContractSurface className="h-57.5" state={state}>
      <WindowTitleBar
        isClosable
        isDraggable
        isMaximizable
        isMinimizable
        onClose={() => {}}
        onDragStart={() => {}}
        onMaximize={() => {}}
        onMinimize={() => {}}
        title={chromeStateLabels[state]}
      />
      <div className="text-muted-foreground grid h-40 grid-cols-1 place-items-center p-4 text-sm">
        <div className="bg-background/70 rounded-md border px-3 py-2">
          {chromeStateLabels[state]} material
        </div>
      </div>
      <WindowStatusBar>{state}</WindowStatusBar>
    </WindowContractSurface>
  )
}

function SystemChromeCard({
  state = 'focused',
  systemId,
}: {
  state?: ChromeState
  systemId: OsSystemId
}) {
  const system = OS_SYSTEM_OPTIONS.find(option => option.id === systemId)
  const isFocused = state === 'focused' || state === 'overview'

  return (
    <Os63Provider apps={[]} system={systemId}>
      <WindowContractSurface state={state}>
        <WindowTitleBar
          isClosable
          isDraggable
          isMaximizable
          isMinimizable
          onClose={() => {}}
          onDragStart={() => {}}
          onMaximize={() => {}}
          onMinimize={() => {}}
          title={system?.name ?? systemId}
        />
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
          middle={<ToolbarPathInput value={`/os63/${systemId}/${state}`} />}
          right={<ToolbarSearchInput onChange={() => {}} placeholder="Find" value="" />}
        />
        <WindowContent
          isDragging={false}
          isFocused={isFocused}
          isResizing={false}
          windowState="normal"
        >
          <div className="grid grid-cols-1 gap-3 p-5">
            <div className="max-w-md">
              <div className="text-sm font-medium">{chromeStateLabels[state]}</div>
              <div className="text-muted-foreground mt-1 text-sm">
                {system?.behavior.controlSide} controls, {system?.behavior.windowControlStyle}
              </div>
            </div>
          </div>
        </WindowContent>
        <WindowStatusBar>{system?.name ?? systemId}</WindowStatusBar>
      </WindowContractSurface>
    </Os63Provider>
  )
}

function SidebarContractCard({
  isVisible,
  label,
  width,
}: {
  isVisible: boolean
  label: string
  width: number
}) {
  return (
    <WindowContractSurface className="h-65">
      <div className="flex h-full">
        <WindowSidebar isVisible={isVisible} width={width}>
          <SidebarSection title="Contract">
            <SidebarItem icon="appWindow" isSelected label="Selected" onClick={() => {}} />
            <SidebarItem icon="rows" isSelected={false} label="Rest item" onClick={() => {}} />
          </SidebarSection>
          <SidebarSection title="State">
            <SidebarCheckboxItem isChecked label="Checked" onClick={() => {}} />
            <SidebarCheckboxItem isChecked={false} label="Unchecked" onClick={() => {}} />
          </SidebarSection>
        </WindowSidebar>
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          <div className="text-muted-foreground grid flex-1 grid-cols-1 place-items-center p-4 text-sm">
            {label}
          </div>
        </WindowContent>
      </div>
    </WindowContractSurface>
  )
}

function ContentSurfaceCard() {
  return (
    <WindowContractSurface className="h-65">
      <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
        <div className="grid flex-1 grid-cols-1 place-items-center p-4 text-center">
          <div>
            <div className="text-sm font-medium">WindowContent</div>
            <div className="text-muted-foreground mt-1 text-xs">Default body surface</div>
          </div>
        </div>
      </WindowContent>
    </WindowContractSurface>
  )
}

function DialogContractCard() {
  const [open, setOpen] = useState(true)

  return (
    <WindowContractSurface className="flex h-80 flex-col">
      <WindowTitleBar
        isClosable
        isDraggable
        isMaximizable
        isMinimizable
        onClose={() => {}}
        onDragStart={() => {}}
        onMaximize={() => {}}
        onMinimize={() => {}}
        title="Overlay"
      />
      <WindowToolbar />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          <div className="grid flex-1 grid-cols-1 place-items-center">
            <Button onClick={() => setOpen(true)} type="button">
              Open dialog
            </Button>
          </div>
        </WindowContent>
        <WindowDialog
          description="Scoped overlay panel"
          onOpenChange={setOpen}
          open={open}
          title="Window Dialog"
        />
      </div>
      <WindowStatusBar>Overlay scope</WindowStatusBar>
    </WindowContractSurface>
  )
}

function DialogPrimitiveAnatomyCard() {
  return (
    <WindowContractSurface className="flex h-90 flex-col">
      <WindowTitleBar
        isClosable
        isDraggable
        isMaximizable
        isMinimizable
        onClose={() => {}}
        onDragStart={() => {}}
        onMaximize={() => {}}
        onMinimize={() => {}}
        title="Dialog Primitive Anatomy"
      />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          <div className="text-muted-foreground grid flex-1 grid-cols-1 place-items-center p-4 text-center text-sm">
            <div>
              <div className="text-foreground font-medium">Window-scoped dialog slots</div>
              <div className="mt-1 text-xs">Backdrop, viewport, panel, header, body, footer.</div>
            </div>
          </div>
        </WindowContent>
        <WindowDialogBackdrop />
        <WindowDialogViewport className="p-5">
          <WindowDialogPanel>
            <WindowDialogHeader>
              <WindowDialogTitle>Primitive panel</WindowDialogTitle>
              <WindowDialogDescription>
                Direct slot composition for the theme contract.
              </WindowDialogDescription>
            </WindowDialogHeader>
            <WindowDialogContent>
              <div className="text-muted-foreground grid grid-cols-1 gap-2 text-sm leading-5">
                <p>
                  Body content sits directly on the dialog material so the outer panel remains the
                  primary container.
                </p>
                <div className="border-border/60 flex items-center justify-between border-t pt-2 text-xs">
                  <span>Scope</span>
                  <span className="text-foreground font-medium">Window surface</span>
                </div>
              </div>
            </WindowDialogContent>
            <WindowDialogFooter>
              <Button type="button" variant="outline">
                Cancel
              </Button>
              <Button type="button">Apply</Button>
            </WindowDialogFooter>
          </WindowDialogPanel>
        </WindowDialogViewport>
      </div>
      <WindowStatusBar>Primitive slot breakdown</WindowStatusBar>
    </WindowContractSurface>
  )
}

function FeedbackContractCard() {
  return (
    <WindowContractSurface className="flex h-80 flex-col">
      <WindowBanner isVisible message="Neutral banner" />
      <WindowBanner isVisible message="Info banner" variant="info" />
      <WindowBanner isVisible message="Success banner" variant="success" />
      <WindowBanner isVisible message="Warning banner" variant="warning" />
      <WindowBanner isVisible message="Destructive banner" variant="destructive" />
      <div className="grid flex-1 grid-cols-1 place-items-center p-4">
        <WindowLoading message="Loading primitive..." />
      </div>
      <WindowStatusBar>Feedback primitives</WindowStatusBar>
    </WindowContractSurface>
  )
}

function FrameStatesSection() {
  return (
    <ContractSection
      description="Outer frame material, border, shadow, and status treatment across focus states."
      title="Frame States"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {chromeStates.map(state => (
          <FrameStateCard key={state} state={state} />
        ))}
      </div>
    </ContractSection>
  )
}

function ChromeSystemsSection() {
  return (
    <ContractSection
      description="Title bar and toolbar composition for each OS system while sharing the same theme variables."
      title="System Chrome"
    >
      <div className="grid grid-cols-1 gap-6">
        {OS_SYSTEM_OPTIONS.map(system => (
          <div className="grid grid-cols-1 gap-3" key={system.id}>
            <div className="text-muted-foreground text-xs font-medium">{system.name}</div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {chromeStates.map(state => (
                <SystemChromeCard
                  key={`${system.id}-${state}`}
                  state={state}
                  systemId={system.id}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </ContractSection>
  )
}

function SurfacesSection() {
  return (
    <ContractSection
      description="Body, sidebar, and collapsed-sidebar states with border ownership visible in composition."
      title="Surfaces And Sidebar"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <ContentSurfaceCard />
        <SidebarContractCard isVisible label="Compact sidebar" width={168} />
        <SidebarContractCard isVisible label="Expanded sidebar" width={220} />
        <SidebarContractCard isVisible={false} label="Hidden sidebar" width={220} />
      </div>
    </ContractSection>
  )
}

function OverlaysSection() {
  return (
    <ContractSection
      description="Window-scoped overlay primitives plus transient feedback surfaces."
      title="Overlays And Feedback"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DialogContractCard />
        <DialogPrimitiveAnatomyCard />
        <FeedbackContractCard />
      </div>
    </ContractSection>
  )
}

export const AllContractSurfaces: Story = {
  name: 'All Contract Surfaces',
  render: () => (
    <WindowStoryPage
      description="Top-down review bench for the windowing theme contract across frame states, system chrome, surfaces, sidebar, overlays, and feedback."
      title="Windowing Theme Contract"
    >
      <div className="grid grid-cols-1 gap-8">
        <FrameStatesSection />
        <ChromeSystemsSection />
        <SurfacesSection />
        <OverlaysSection />
      </div>
    </WindowStoryPage>
  ),
}

export const FrameStates: Story = {
  name: 'Frame States',
  render: () => (
    <WindowStoryPage
      description="Focused, inactive, and overview frame states."
      title="Windowing Frame States"
    >
      <FrameStatesSection />
    </WindowStoryPage>
  ),
}

export const SystemChrome: Story = {
  name: 'System Chrome',
  render: () => (
    <WindowStoryPage
      description="System-dependent chrome structure with shared theme materials."
      title="Windowing System Chrome"
    >
      <ChromeSystemsSection />
    </WindowStoryPage>
  ),
}

export const SurfacesAndSidebar: Story = {
  name: 'Surfaces And Sidebar',
  render: () => (
    <WindowStoryPage
      description="Window content surfaces and sidebar states."
      title="Windowing Surfaces And Sidebar"
    >
      <SurfacesSection />
    </WindowStoryPage>
  ),
}

export const OverlaysAndFeedback: Story = {
  name: 'Overlays And Feedback',
  render: () => (
    <WindowStoryPage
      description="Scoped overlays, banners, loading, and status surfaces."
      title="Windowing Overlays And Feedback"
    >
      <OverlaysSection />
    </WindowStoryPage>
  ),
}

export const DialogPrimitiveAnatomy: Story = {
  name: 'Dialog Primitive Anatomy',
  render: () => (
    <WindowStoryPage
      description="Slot-level review of the window-scoped dialog primitive anatomy."
      title="Window Dialog Primitive Anatomy"
    >
      <div className="max-w-3xl">
        <DialogPrimitiveAnatomyCard />
      </div>
    </WindowStoryPage>
  ),
}
