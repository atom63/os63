import {
  type LocationPlace,
  LocalTimeWidgetView,
  LocationView,
  StickyNoteView,
  WeatherView,
  localTimeFixtureData,
  stickyNoteFixtureData,
  weatherFixtureData,
  widgetFixtureHandlers,
} from '@os63/widgets'
import {
  type WidgetSize,
  WIDGET_CANONICAL_CELL_PX,
  widgetPresentationStyle,
  widgetUnitStyle,
} from '@atom63/ui-react/widgets'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import {
  getWidgetReviewFrameStyle,
  OS63_WIDGET_UNIT_PX,
  ThemedWidgetTokenStyles,
  themeRadiusScale,
  widgetReviewEnvironments,
  widgetSizeFrames,
} from './widget-story-helpers'

type AuditState = 'default' | 'loading' | 'error' | 'empty' | 'long-content' | 'refreshing'

/**
 * Local craft axes — not a CI gate; product themes for manual Storybook matrices.
 *
 * There is deliberately no OS-system axis. `data-os-system` is consumed only by
 * the os63 desktop shell and window-constraint store, never by the widget
 * contract, `@atom63/ui-react/widgets`, or `@atom63/ui-react`, so looping it here
 * rendered two byte-identical cells per item and doubled every page for zero
 * signal. The toolbar's System global still stamps the root if it is ever needed.
 */
const auditModes = ['dark', 'light'] as const
const auditThemes = ['modern', 'aqua', 'retro', 'terminal'] as const

type AuditMode = (typeof auditModes)[number]
type AuditTheme = (typeof auditThemes)[number]

type AuditItem = {
  name: string
  render: (options?: { size?: WidgetSize; state?: AuditState }) => ReactNode
  sizes?: readonly WidgetSize[]
  states?: readonly AuditState[]
}

// Frame dimensions come from widgetSizeFrames (single source); the audit appends
// `max-w-full` so cells stay inside the responsive grid. `large` keeps its own
// aspect-square class instead of widgetSizeFrames' fixed-height size-[384px] so
// constrained cells stay square rather than clipping to a fixed height.
const frameClassNames = {
  small: widgetSizeFrames.small.className,
  medium: `${widgetSizeFrames.medium.className} max-w-full`,
  large: 'aspect-square w-[384px] max-w-full',
} as const satisfies Record<WidgetSize, string>
const widgetFootprints = ['small', 'medium', 'large'] as const satisfies readonly WidgetSize[]

function getError() {
  return new globalThis.Error('Audit fixture intentionally exercises the error state.')
}

const locationPlace: LocationPlace = {
  place: 'Los Angeles',
  timeZone: 'America/Los_Angeles',
  zoneLabel: 'PT',
}

function AuditCell({
  children,
  mode,
  name,
  size = 'large',
  state = 'default',
  theme,
}: {
  children: ReactNode
  /**
   * Pin the cell to one mode. Omit it — the default — and the cell inherits the
   * Mode toolbar like every other story.
   *
   * This used to default to `'dark'` and paint that class on every cell, so the
   * contact sheet and the state matrix rendered dark no matter what the toolbar
   * said. They are the two surfaces a reviewer actually opens, which is how a
   * widget could be broken in light for a long time without anyone seeing it:
   * the film frame washed out to grey metal and the review harness could not
   * show it. Only the theme matrix, which compares modes side by side, still
   * pins them on purpose.
   */
  mode?: AuditMode
  name: string
  size?: WidgetSize
  state?: AuditState
  /**
   * Pin the cell to one product theme. Omit it — the default — and the cell
   * inherits the Theme and Radius toolbars like every other story.
   *
   * This used to default to `'modern'` and stamp both `data-a63-theme` and
   * `data-a63-radius` on every cell. `ThemedWidgetTokenStyles` re-emits the
   * whole `--radius-*` ramp keyed on that radius attribute, so a pinned cell
   * FREEZES the radius axis: the contact sheets and matrices kept rendering
   * modern's `default` radius no matter what the Radius toolbar said, and the
   * widget chrome never squared off. Only the theme matrix, which compares
   * themes side by side, still pins them on purpose.
   */
  theme?: AuditTheme
}) {
  return (
    <article
      className={`${mode ?? ''} border-border bg-background text-foreground grid min-w-0 gap-2 rounded-lg border p-3`}
      data-product-theme={theme}
      data-a63-radius={theme ? themeRadiusScale(theme) : undefined}
      data-a63-theme={theme}
      data-widget-audit-cell
      data-widget-mode={mode ?? 'inherit'}
      data-widget-name={name}
      data-widget-size={size}
      data-widget-state={state}
      data-widget-theme={theme ?? 'inherit'}
      data-widget-token-scope
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-sm font-medium">{name}</h2>
        <span className="text-muted-foreground shrink-0 font-mono text-[11px] uppercase">
          {state} / {size}
        </span>
      </div>
      <div className="bg-muted/25 min-w-0 overflow-auto rounded-md p-3">
        <div className={frameClassNames[size]} style={widgetUnitStyle(OS63_WIDGET_UNIT_PX)}>
          {children}
        </div>
      </div>
    </article>
  )
}

function CompatibilityFrame({
  children,
  description,
  environment,
  label,
  size,
}: {
  children: ReactNode
  description: string
  environment: (typeof widgetReviewEnvironments)[number]
  label: string
  size: WidgetSize
}) {
  const scale = environment.unitPx / WIDGET_CANONICAL_CELL_PX
  const frameStyle = getWidgetReviewFrameStyle(size, environment)

  return (
    <article
      className="border-border bg-card grid min-w-0 grid-cols-1 gap-3 rounded-xl border p-4"
      data-widget-environment={environment.id}
      data-widget-size={size}
    >
      <header className="grid grid-cols-1 gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-medium">{label}</h3>
          <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
            {Math.round(scale * 1000) / 10}%
          </span>
        </div>
        <p className="text-muted-foreground text-xs">{description}</p>
        <p className="text-muted-foreground font-mono text-[11px] tabular-nums">
          {frameStyle.width} × {frameStyle.height}
        </p>
      </header>
      <div className="bg-muted/25 min-w-0 overflow-auto rounded-lg p-3">
        <div style={frameStyle}>
          <div
            data-widget-presentation-canvas=""
            style={widgetPresentationStyle(environment.unitPx)}
          >
            {children}
          </div>
        </div>
      </div>
    </article>
  )
}

function AuditShell({
  children,
  description,
  story,
  title,
}: {
  children: ReactNode
  description: string
  story: string
  title: string
}) {
  return (
    <main
      className="bg-background text-foreground min-h-screen p-6"
      data-widget-audit-story={story}
    >
      <ThemedWidgetTokenStyles />
      <div className="mx-auto grid max-w-360 grid-cols-1 gap-6">
        <header className="border-border flex flex-wrap items-end justify-between gap-4 border-b pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">{title}</h1>
            <p className="text-muted-foreground text-sm">{description}</p>
          </div>
          <span className="border-border bg-card rounded-full border px-3 py-1 font-mono text-xs uppercase">
            data-widget-audit-cell
          </span>
        </header>
        {children}
      </div>
    </main>
  )
}

const auditItems: AuditItem[] = [
  {
    name: 'Weather',
    render: ({ size = 'large', state = 'default' } = {}) => (
      <WeatherView
        data={state === 'default' || state === 'refreshing' ? weatherFixtureData : null}
        error={state === 'error' ? getError() : undefined}
        isLoading={state === 'loading'}
        isRefreshing={state === 'refreshing'}
        onRetry={widgetFixtureHandlers.noop}
        size={size}
      />
    ),
    sizes: ['small', 'medium', 'large'],
    states: ['default', 'loading', 'error', 'empty'],
  },
  {
    name: 'Local Time',
    render: ({ size = 'large' } = {}) => (
      <LocalTimeWidgetView data={localTimeFixtureData} size={size} />
    ),
    sizes: ['small', 'medium', 'large'],
  },
  {
    name: 'Sticky Note',
    render: ({ size = 'large', state = 'default' } = {}) => (
      <StickyNoteView
        size={size}
        data={
          state === 'long-content'
            ? {
                ...stickyNoteFixtureData,
                content: `${stickyNoteFixtureData.content} This deliberately longer audit copy checks wrapping, scrolling, and line-height inside the shared note widget.`,
              }
            : stickyNoteFixtureData
        }
      />
    ),
    states: ['default', 'long-content'],
  },
  {
    name: 'Location',
    render: ({ size = 'large', state = 'default' } = {}) => (
      <LocationView
        {...locationPlace}
        data={state === 'default' ? weatherFixtureData : null}
        error={state === 'error' ? getError() : null}
        isLoading={state === 'loading'}
        onRetry={() => {}}
        size={size}
      />
    ),
    sizes: ['small', 'medium', 'large'],
    states: ['default', 'loading', 'error'],
  },
]

const auditWidgetNames = auditItems.map(item => item.name)

type AuditArgs = {
  /** `all` renders every widget; any other value narrows the page to one. */
  widget: string
}

/**
 * Narrow the sheet to a single widget. The matrices multiply their own axes on
 * top of this list, so filtering here is what keeps a page reviewable — the
 * theme matrix is 4 themes x 2 modes per widget, which is a useful sheet for one
 * widget and an unreadable wall for twenty.
 */
function selectItems(widget: string) {
  return widget === 'all' ? auditItems : auditItems.filter(item => item.name === widget)
}

const meta: Meta<AuditArgs> = {
  title: 'OS63 Widgets/Visual Audit',
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    widget: {
      control: 'select',
      description: 'Limit the sheet to one widget, or render them all.',
      options: ['all', ...auditWidgetNames],
    },
  },
  args: {
    widget: 'all',
  },
  tags: ['!manifest'],
}

export default meta

type Story = StoryObj<AuditArgs>

export const OverviewContactSheet: Story = {
  render: ({ widget }) => (
    <AuditShell
      description="Default render for every shared widget-package surface, captured one cell at a time by the AI review harness."
      story="overview-contact-sheet"
      title="OS63 Widget Visual Audit"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {selectItems(widget).map(item => (
          <AuditCell key={item.name} name={item.name}>
            {item.render({ size: 'large', state: 'default' })}
          </AuditCell>
        ))}
      </div>
    </AuditShell>
  ),
}

export const StateMatrix: Story = {
  render: ({ widget }) => (
    <AuditShell
      description="Loading, error, empty, refreshing, and long-content states across every supported footprint."
      story="state-matrix"
      title="OS63 Widget State Matrix"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {selectItems(widget).flatMap(item =>
          (item.states ?? ['default']).flatMap(state =>
            (item.sizes ?? widgetFootprints).map(size => (
              <AuditCell
                key={`${item.name}-${state}-${size}`}
                name={item.name}
                size={size}
                state={state}
              >
                {item.render({ size, state })}
              </AuditCell>
            ))
          )
        )}
      </div>
    </AuditShell>
  ),
}

export const SizeMatrix: Story = {
  render: ({ widget }) => (
    <AuditShell
      description="Small, medium, and large frames for widgets with size-specific layouts."
      story="size-matrix"
      title="OS63 Widget Size Matrix"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {selectItems(widget).flatMap(item =>
          (item.sizes ?? ['large']).map(size => (
            <AuditCell key={`${item.name}-${size}`} name={item.name} size={size}>
              {item.render({ size, state: 'default' })}
            </AuditCell>
          ))
        )}
      </div>
    </AuditShell>
  ),
}

/**
 * Same-size contact sheet — the view for cross-widget craft review.
 *
 * SizeMatrix is organised by widget (each tile next to its other sizes). That
 * answers "does this widget survive every footprint?" This story flips the
 * axis: every small together, every medium together, every large together, so
 * chrome rims and header label styles can be compared side-by-side without
 * scrolling between distant cells.
 *
 * Widgets without an explicit `sizes` list still appear in every band — the
 * shared views accept `size`, and chrome consistency matters even when a
 * composition is primarily authored at one footprint.
 */
export const BySizeContactSheet: Story = {
  render: ({ widget }) => (
    <AuditShell
      description="All widgets grouped by footprint. Scan each band for shared chrome (outer rim) and header label style before judging individual content."
      story="by-size-contact-sheet"
      title="OS63 Widget By-Size Contact Sheet"
    >
      <div className="grid grid-cols-1 gap-10">
        {widgetFootprints.map(size => {
          const items = selectItems(widget).filter(item =>
            (item.sizes ?? widgetFootprints).includes(size)
          )

          if (items.length === 0) return null

          return (
            <section className="grid grid-cols-1 gap-4" data-widget-size-band={size} key={size}>
              <div className="border-border flex flex-wrap items-end justify-between gap-3 border-b pb-3">
                <div>
                  <h2 className="text-lg font-semibold capitalize">{size}</h2>
                  <p className="text-muted-foreground text-sm">
                    Compare outer chrome and header labels across every widget at this footprint.
                  </p>
                </div>
                <span className="text-muted-foreground font-mono text-xs uppercase tabular-nums">
                  {items.length} widgets · {size}
                </span>
              </div>
              <div
                className={
                  size === 'small'
                    ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
                    : size === 'medium'
                      ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
                      : 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
                }
              >
                {items.map(item => (
                  <AuditCell key={`${size}-${item.name}`} name={item.name} size={size}>
                    {item.render({ size, state: 'default' })}
                  </AuditCell>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </AuditShell>
  ),
}

/**
 * The design source of truth beside the two production consumption contexts.
 * Defaults to one widget because each selection renders nine large comparison
 * frames (three footprints across three environments).
 */
export const DesignTruth: Story = {
  args: {
    widget: auditWidgetNames[0] ?? 'all',
  },
  render: ({ widget }) => (
    <AuditShell
      description="Canonical 100% geometry beside OS63 fixed-grid and atom63.io fluid-grid references. Use this to separate missing composition from endpoint scaling."
      story="design-truth"
      title="Widget Design Truth"
    >
      <div className="grid grid-cols-1 gap-8">
        {selectItems(widget).map(item => (
          <section className="grid grid-cols-1 gap-4" key={item.name}>
            <div className="border-border border-b pb-3">
              <h2 className="text-lg font-semibold">{item.name}</h2>
              <p className="text-muted-foreground text-sm">
                Review the canonical canvas first, then compare endpoint density and legibility.
              </p>
            </div>
            {widgetReviewEnvironments.map(environment => (
              <section className="grid grid-cols-1 gap-3" key={environment.id}>
                <div>
                  <h3 className="font-medium">{environment.label}</h3>
                  <p className="text-muted-foreground text-sm">{environment.description}</p>
                </div>
                <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
                  {widgetFootprints.map(size => (
                    <CompatibilityFrame
                      description={`${environment.label} · ${size}`}
                      environment={environment}
                      key={`${environment.id}-${size}`}
                      label={`${size} footprint`}
                      size={size}
                    >
                      {item.render({ size, state: 'default' })}
                    </CompatibilityFrame>
                  ))}
                </div>
              </section>
            ))}
          </section>
        ))}
      </div>
    </AuditShell>
  ),
}

/**
 * Defaults to ONE widget: this story multiplies 4 themes x 2 modes per item, so
 * `all` is a 160-cell sweep. Switch the `widget` control to compare a single
 * widget's material across themes, which is what this sheet is actually for.
 */
export const ThemeMatrix: Story = {
  args: {
    widget: auditWidgetNames[0] ?? 'all',
  },
  render: ({ widget }) => (
    <AuditShell
      description="Default widget renders across product themes and light/dark modes."
      story="theme-matrix"
      title="OS63 Widget Theme Matrix"
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {selectItems(widget).flatMap(item =>
          auditThemes.flatMap(theme =>
            auditModes.map(mode => (
              <AuditCell
                key={`${item.name}-${theme}-${mode}`}
                mode={mode}
                name={item.name}
                theme={theme}
              >
                {item.render({ size: 'large', state: 'default' })}
              </AuditCell>
            ))
          )
        )}
      </div>
    </AuditShell>
  ),
}
