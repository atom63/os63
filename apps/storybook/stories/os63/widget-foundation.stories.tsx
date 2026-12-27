import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { Icons } from '@atom63/icons'
import {
  WidgetCatalogEmpty,
  WidgetCatalogGrid,
  WidgetCatalogTile,
  WidgetHostDragPlaceholder,
  WidgetHostNotFound,
  WidgetHostOptionsButton,
} from '@os63/widgets/host'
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

export const HostCatalogTile: Story = {
  name: 'Host / Catalog Tile Chrome',
  render: () => (
    <WidgetCatalogGrid className="w-60">
      <WidgetCatalogTile
        columnSpan={2}
        gridColumnHeight={1}
        gridColumnWidth={2}
        options={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<WidgetHostOptionsButton aria-label="Widget options" visible />}
            />
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem>
                <Icons.plus aria-hidden className="size-4" />
                Add to desktop
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
        widgetId="demo"
        widgetName="Widget"
      >
        <div className="bg-muted/20 grid size-full grid-cols-1 place-items-center p-4 text-center">
          <span className="text-muted-foreground text-xs">Widget preview</span>
        </div>
      </WidgetCatalogTile>
    </WidgetCatalogGrid>
  ),
}

export const HostCatalogTileIdle: Story = {
  name: 'Host / Catalog Tile (Hover Reveal)',
  render: () => (
    <div className="grid grid-cols-1 gap-2">
      <p className="text-muted-foreground max-w-sm text-sm">
        The drag handle appears when you hover the tile or the handle itself. The more menu stays
        hidden until you hover the top-right pill or focus it with the keyboard.
      </p>
      <WidgetCatalogGrid className="w-60">
        <WidgetCatalogTile
          columnSpan={2}
          gridColumnHeight={1}
          gridColumnWidth={2}
          options={
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<WidgetHostOptionsButton aria-label="Widget options" />}
              />
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem>
                  <Icons.plus aria-hidden className="size-4" />
                  Add to desktop
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
          widgetId="demo"
          widgetName="Widget"
        >
          <div className="bg-muted/20 grid size-full grid-cols-1 place-items-center p-4 text-center">
            <span className="text-muted-foreground text-xs">Widget preview</span>
          </div>
        </WidgetCatalogTile>
      </WidgetCatalogGrid>
    </div>
  ),
}

export const HostDragPlaceholders: Story = {
  name: 'Host / Drag Placeholders',
  render: () => (
    <div className="flex flex-wrap gap-6">
      <div className="border-border/40 relative h-36 w-40 rounded-xl border">
        <WidgetHostDragPlaceholder name="Weather" />
      </div>
    </div>
  ),
}

export const HostCatalogEmpty: Story = {
  name: 'Host / Catalog Empty',
  render: () => <WidgetCatalogEmpty />,
}

export const HostNotFound: Story = {
  name: 'Host / Not Found',
  render: () => (
    <div className={widgetSizeFrames.small.className}>
      <WidgetHostNotFound widgetId="missing-widget" />
    </div>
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
