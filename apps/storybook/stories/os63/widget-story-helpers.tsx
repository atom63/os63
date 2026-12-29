import { Button, ScrollArea } from '@atom63/ui-react'
import {
  type WidgetSize,
  WIDGET_CANONICAL_CELL_PX,
  widgetPresentationStyle,
  widgetUnitStyle,
} from '@atom63/ui-react/widgets'
import {
  WIDGET_HOST_SIZE_TRANSITION_DURATION,
  WIDGET_HOST_SIZE_TRANSITION_EASE,
} from '@atom63/ui-react/widgets/runtime'
import type { ReactNode } from 'react'
import { useState } from 'react'

/**
 * One widget unit in px on the OS63 desktop (2 cells + gap). Stories publish
 * `--widget-u` from it so a design-unit-authored widget previews at the density
 * the desktop actually gives it, rather than at the `1px` fallback.
 *
 * This is the SAME number as `WIDGET_CANONICAL_CELL_PX`, by definition: the
 * canonical cell is documented as "OS63-sized 100% presentation width of one
 * widget cell". The OS63 desktop is the 100% column, not a scaled one.
 */
export const OS63_WIDGET_UNIT_PX = 188
export const ATOM63_REFERENCE_WIDGET_UNIT_PX = 258
/**
 * Representative narrow web cell. `widgetPresentationStyle` documents a real
 * defect on this path — at a 165px cell the 188px canvas once collapsed to 165,
 * scaled again to 144.8, and a 1×1 tile rendered 165×144.8 instead of square —
 * and it is the only direction the review sheets did not cover.
 */
export const NARROW_WEB_REFERENCE_WIDGET_UNIT_PX = 165
export const CANONICAL_WIDGET_GAP_PX = 8

export type WidgetReviewEnvironment = {
  description: string
  gapPx: number
  id: 'canonical' | 'narrow' | 'atom63'
  label: string
  unitPx: number
}

/**
 * Three environments, one per direction the presentation scale can go: below
 * 1, at 1, and above 1.
 *
 * There used to be a separate `os63` column at `OS63_WIDGET_UNIT_PX`. That is
 * 188 — the same value as `WIDGET_CANONICAL_CELL_PX` — so it rendered a
 * byte-identical tile to `canonical` and every sheet showed the same thing
 * twice. Its description compounded the problem by claiming "content renders at
 * 73.4% of canonical scale": 0.734 is `188 / 256`, the design-px-to-CSS-px
 * ratio of `--widget-u`, which applies to EVERY environment including canonical
 * itself. It was never a per-environment presentation scale, and the "% content
 * scale" line rendered directly beneath that prose already said 100%.
 *
 * A review surface that misstates its own conditions is worse than one column
 * short, so the duplicate is now the narrow cell the sheets never covered.
 */
export const widgetReviewEnvironments = [
  {
    id: 'narrow',
    label: 'Narrow web cell',
    description: 'Smallest supported fluid cell — the scale-down path, at 87.8%.',
    gapPx: 12,
    unitPx: NARROW_WEB_REFERENCE_WIDGET_UNIT_PX,
  },
  {
    id: 'canonical',
    label: 'Canonical · OS63 desktop',
    description:
      '100% presentation truth. The OS63 desktop cell IS the canonical cell, so this one column is both.',
    gapPx: CANONICAL_WIDGET_GAP_PX,
    unitPx: WIDGET_CANONICAL_CELL_PX,
  },
  {
    id: 'atom63',
    label: 'atom63.io reference',
    description: 'Representative fluid web cell at 137.2% — near the 137.5% presentation cap.',
    gapPx: 12,
    unitPx: ATOM63_REFERENCE_WIDGET_UNIT_PX,
  },
] as const satisfies readonly WidgetReviewEnvironment[]

export function getWidgetReviewFrameStyle(
  size: WidgetSize,
  environment: Pick<WidgetReviewEnvironment, 'gapPx' | 'unitPx'>
) {
  const columns = size === 'small' ? 1 : 2
  const rows = size === 'large' ? 2 : 1

  return {
    ...widgetUnitStyle(environment.unitPx),
    '--widget-gap': `${environment.gapPx}px`,
    '--widget-rows': String(rows),
    '--widget-span': String(columns),
    containerType: 'inline-size',
    height: `${rows * environment.unitPx + (rows - 1) * environment.gapPx}px`,
    width: `${columns * environment.unitPx + (columns - 1) * environment.gapPx}px`,
  }
}

/** Hosted widget footprints — mirrors the OS63 desktop grid cells. */
const widgetSizeBoxes: Record<WidgetSize, string> = {
  small: 'size-[188px]',
  medium: 'h-[188px] w-[384px]',
  large: 'size-[384px]',
}

const widgetSizeDims: Record<WidgetSize, { height: string; width: string }> = {
  small: { height: '188px', width: '188px' },
  medium: { height: '188px', width: '384px' },
  large: { height: '384px', width: '384px' },
}

export const widgetSizeFrames = {
  small: { className: widgetSizeBoxes.small, label: 'Small' },
  medium: { className: widgetSizeBoxes.medium, label: 'Medium' },
  large: { className: widgetSizeBoxes.large, label: 'Large' },
} as const

const BOX_EASE = `cubic-bezier(${WIDGET_HOST_SIZE_TRANSITION_EASE.join(',')})`
const BOX_TRANSITION =
  `width ${WIDGET_HOST_SIZE_TRANSITION_DURATION}s ${BOX_EASE},` +
  ` height ${WIDGET_HOST_SIZE_TRANSITION_DURATION}s ${BOX_EASE}`

function WidgetStorySection({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="space-y-3">
      <h3 className="text-muted-foreground text-xs font-medium tracking-normal uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function WidgetEnvironmentSizes({
  environment,
  hostedClassName,
  renderHosted,
  sizes,
}: {
  environment: WidgetReviewEnvironment
  hostedClassName?: string
  renderHosted: (size: WidgetSize) => ReactNode
  sizes: readonly WidgetSize[]
}) {
  const scale = environment.unitPx / WIDGET_CANONICAL_CELL_PX

  return (
    <WidgetStorySection title={environment.label}>
      <div className="grid grid-cols-1 gap-1">
        <p className="text-foreground text-sm">{environment.description}</p>
        <p className="text-muted-foreground font-mono text-xs tabular-nums">
          {Math.round(scale * 1000) / 10}% content scale · {environment.unitPx}px unit
        </p>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        {sizes.map(size => {
          const frameStyle = getWidgetReviewFrameStyle(size, environment)

          return (
            <div className="grid grid-cols-1 gap-2" key={size}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-foreground text-sm font-medium capitalize">{size}</span>
                <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
                  {frameStyle.width} × {frameStyle.height}
                </span>
              </div>
              <ScrollArea className="max-w-full" orientation="both">
                <div className={hostedClassName} style={frameStyle}>
                  <div
                    data-widget-presentation-canvas=""
                    style={widgetPresentationStyle(environment.unitPx)}
                  >
                    {renderHosted(size)}
                  </div>
                </div>
              </ScrollArea>
            </div>
          )
        })}
      </div>
    </WidgetStorySection>
  )
}

function getPlaygroundBounds(sizes: readonly WidgetSize[]) {
  let maxWidth = 0
  let maxHeight = 0

  for (const size of sizes) {
    const dims = widgetSizeDims[size]
    maxWidth = Math.max(maxWidth, Number.parseFloat(dims.width))
    maxHeight = Math.max(maxHeight, Number.parseFloat(dims.height))
  }

  return { height: `${maxHeight}px`, width: `${maxWidth}px` }
}

/** Canonical design truth followed by production endpoint previews. */
export function WidgetSizes({
  hostedClassName,
  renderHosted,
  sizes,
}: {
  hostedClassName?: string
  renderHosted: (size: WidgetSize) => ReactNode
  sizes: readonly WidgetSize[]
}) {
  return (
    <div className="bg-background flex flex-col gap-10 rounded-2xl p-6">
      {widgetReviewEnvironments.map(environment => (
        <WidgetEnvironmentSizes
          environment={environment}
          hostedClassName={hostedClassName}
          key={environment.id}
          renderHosted={renderHosted}
          sizes={sizes}
        />
      ))}
    </div>
  )
}

/** Interactive resize playground — outer box tweens in sync with hosted content crossfade. */
export function WidgetResizePlayground({
  className,
  defaultSize,
  render,
  sizes,
}: {
  className?: string
  defaultSize?: WidgetSize
  render: (size: WidgetSize) => ReactNode
  sizes: readonly WidgetSize[]
}) {
  const [size, setSize] = useState<WidgetSize>(defaultSize ?? sizes[0] ?? 'small')
  const bounds = getPlaygroundBounds(sizes)

  return (
    <div className="bg-background flex flex-col items-center gap-6 rounded-2xl p-8">
      <div className="flex flex-wrap justify-center gap-2">
        {sizes.map(value => (
          <Button
            key={value}
            onClick={() => setSize(value)}
            size="sm"
            type="button"
            variant={value === size ? 'default' : 'outline'}
          >
            {value}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-1 place-items-center" style={bounds}>
        <div
          className={className}
          style={{
            ...widgetUnitStyle(OS63_WIDGET_UNIT_PX),
            ...widgetSizeDims[size],
            transition: BOX_TRANSITION,
          }}
        >
          {render(size)}
        </div>
      </div>
    </div>
  )
}

/**
 * A theme's default radius scale. Retro and terminal are SQUARE by default —
 * their character depends on it: retro's four-strip bevel is rectangular, so a
 * rounded corner leaves an arc the strips cannot follow, and terminal is a CRT
 * panel. Mirrors THEME_RADIUS_SCALE in the design-system repository's
 * `packages/ui-react/src/components/story-probes.tsx`.
 */
const THEME_RADIUS_SCALE = {
  aqua: 'default',
  macos: 'default',
  modern: 'default',
  retro: 'none',
  terminal: 'none',
  windows: 'default',
} as const

export type WidgetStoryTheme = keyof typeof THEME_RADIUS_SCALE

export function themeRadiusScale(theme: WidgetStoryTheme): string {
  return THEME_RADIUS_SCALE[theme]
}

/**
 * Re-emit the foundation --radius-* ramp per radius scale.
 *
 * The ramp is declared once at `:root` as
 * `calc(--corner-radius * k * --radius-multiplier)`, so it FREEZES to the root
 * multiplier — stamping [data-a63-radius] on a nested wrapper does not
 * re-resolve it. Redeclaring it here, keyed by the scale attribute, lets each
 * themed cell preview at its own default radius. Coefficients mirror
 * `tokens/foundation/radius.css` in `@atom63/styles`.
 */
export const RADIUS_SCALES = ['none', 'subtle', 'default', 'round'] as const

const RADIUS_MULTIPLIER: Record<string, number> = {
  default: 1,
  none: 0,
  round: 1.5,
  subtle: 0.5,
}

const RADIUS_STEPS: Array<[string, number]> = [
  ['--radius-2xs', 0.2],
  ['--radius-xs', 0.4],
  ['--radius-sm', 0.6],
  ['--radius-md', 0.8],
  ['--radius', 0.8],
  ['--radius-lg', 1],
  ['--radius-xl', 1.4],
  ['--radius-2xl', 1.8],
  ['--radius-3xl', 2.2],
  ['--radius-4xl', 2.6],
]

const RADIUS_RAMP_CSS = Object.entries(RADIUS_MULTIPLIER)
  .map(([scale, m]) => {
    const decls = [
      `--radius-multiplier: ${m};`,
      ...RADIUS_STEPS.map(([name, k]) => `${name}: calc(var(--corner-radius) * ${k} * ${m});`),
    ].join('\n  ')
    return `:where([data-widget-token-scope][data-a63-radius='${scale}']) {\n  ${decls}\n}`
  })
  .join('\n')

/**
 * Drop once per story. Pair with `data-widget-token-scope` on each themed cell,
 * and stamp `data-a63-radius={themeRadiusScale(theme)}` so retro and terminal
 * preview square the way they ship.
 */
export function ThemedWidgetTokenStyles() {
  return <style>{RADIUS_RAMP_CSS}</style>
}
