import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { RADIUS_SCALES, ThemedWidgetTokenStyles, themeRadiusScale } from './widget-story-helpers'

/**
 * Chrome-only matrix.
 *
 * `Visual Audit / Theme Matrix` renders every widget across every theme — 208
 * surfaces resolving just 11 distinct chrome signatures, ~19x redundancy. It is
 * organised by WIDGET, but chrome varies by THEME x MODE x KIND: Profile and
 * Local Time have byte-identical chrome. So judging a rim there means scrolling
 * 224 cells to compare 8 things that are never adjacent.
 *
 * This story drops the content and puts every theme x mode side by side, which
 * is the only way a 1px difference in a rim is actually visible.
 *
 * Use `Visual Audit` for the question it was built for — does each widget's
 * CONTENT survive every size and state. Use this one for chrome.
 */

const THEMES = ['macos', 'windows', 'modern', 'aqua', 'retro', 'terminal'] as const
const MODES = ['dark', 'light'] as const
const SIZES = ['small', 'medium', 'large'] as const

/** Neutral filler so the eye reads the frame, not the widget. */
function Filler({ label }: { label: string }) {
  return (
    <div className="flex size-full flex-col justify-between p-3">
      <span className="text-[11px] font-medium tracking-wide uppercase opacity-60">{label}</span>
      <span className="font-mono text-2xl opacity-80">2:26</span>
    </div>
  )
}

const SIZE_FRAME = {
  large: 'h-[240px] w-[240px]',
  medium: 'h-[116px] w-[240px]',
  small: 'h-[116px] w-[116px]',
} as const satisfies Record<(typeof SIZES)[number], string>

function ThemeCell({
  children,
  label,
  mode,
  radius,
  theme,
}: {
  children: ReactNode
  label: string
  mode: (typeof MODES)[number]
  /** Override the theme's default scale to sweep the axis. */
  radius?: string
  theme: (typeof THEMES)[number]
}) {
  return (
    <div
      className={`${mode} bg-background text-foreground flex flex-col gap-2 rounded-lg p-4`}
      data-a63-mode={mode}
      data-a63-radius={radius ?? themeRadiusScale(theme)}
      data-a63-theme={theme}
      data-widget-chrome-cell
      data-widget-token-scope
    >
      <span className="text-muted-foreground font-mono text-[10px] uppercase">{label}</span>
      {children}
    </div>
  )
}

const meta: Meta = {
  parameters: { layout: 'fullscreen' },
  tags: ['!manifest'],
  title: 'OS63 Widgets/Chrome',
}

export default meta
type Story = StoryObj

/**
 * Every theme x mode at one size, all on screen at once. This is the view for
 * judging a rim gradient, a bevel direction, or a light-mode inversion.
 */
export const RimByTheme: Story = {
  render: () => (
    <div className="bg-background min-h-screen p-6">
      <ThemedWidgetTokenStyles />
      <h1 className="mb-1 text-base font-semibold">Widget chrome — rim by theme</h1>
      <p className="text-muted-foreground mb-5 text-sm">
        Content removed on purpose. Compare the frame: rim width, gradient direction, corner
        concentricity, and whether light mode inverts the gradient unreadably.
      </p>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {THEMES.flatMap(theme =>
          MODES.map(mode => (
            <ThemeCell
              key={`${theme}-${mode}`}
              label={`${theme} / ${mode}`}
              mode={mode}
              theme={theme}
            >
              <div className={SIZE_FRAME.medium}>
                <WidgetSurface className="size-full" size="medium">
                  <Filler label={theme} />
                </WidgetSurface>
              </div>
            </ThemeCell>
          ))
        )}
      </div>
    </div>
  ),
}

/** All three sizes per theme — checks the rim stays constant as the tile grows. */
export const RimBySize: Story = {
  render: () => (
    <div className="bg-background min-h-screen p-6">
      <ThemedWidgetTokenStyles />
      <h1 className="mb-1 text-base font-semibold">Widget chrome — rim across sizes</h1>
      <p className="text-muted-foreground mb-5 text-sm">
        The rim is a fixed width, so it should look identical at every size. A rim that appears to
        grow means it is deriving from the tile rather than the contract.
      </p>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {THEMES.map(theme => (
          <ThemeCell key={theme} label={theme} mode="dark" theme={theme}>
            <div className="flex flex-wrap items-start gap-3">
              {SIZES.map(size => (
                <div className={SIZE_FRAME[size]} key={size}>
                  <WidgetSurface className="size-full" size={size}>
                    <Filler label={size} />
                  </WidgetSurface>
                </div>
              ))}
            </div>
          </ThemeCell>
        ))}
      </div>
    </div>
  ),
}

/**
 * Weather shares outer chrome with every other tile. Condition artwork lives
 * on the face only — left is a standard tile, right is weather with the same
 * rim and shadow. Both should show exactly ONE edge (the rim), never a face
 * border inside it.
 */
export const WeatherSharesChrome: Story = {
  render: () => (
    <div className="bg-background min-h-screen p-6">
      <ThemedWidgetTokenStyles />
      <h1 className="mb-1 text-base font-semibold">Widget chrome — weather shares rim</h1>
      <p className="text-muted-foreground mb-5 text-sm">
        Left: standard tile. Right: weather face material inside the same rim and drop shadow. Outer
        chrome should match; only the face fill differs.
      </p>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {THEMES.map(theme => (
          <ThemeCell key={theme} label={theme} mode="dark" theme={theme}>
            <div className="flex flex-wrap items-start gap-3">
              <div className={SIZE_FRAME.small}>
                <WidgetSurface className="size-full" size="small">
                  <Filler label="standard" />
                </WidgetSurface>
              </div>
              <div
                className={SIZE_FRAME.small}
                data-widget-kind="weather"
                data-weather-tone="clear-day"
              >
                <WidgetSurface className="size-full" size="small">
                  <Filler label="weather" />
                </WidgetSurface>
              </div>
            </div>
          </ThemeCell>
        ))}
      </div>
    </div>
  ),
}

/**
 * The radius axis is a user control, so the chrome has to hold up across ALL of
 * it — not just at each theme's default. Retro is the one that proves it: its
 * bevel is per-side border color, which mitres around the corner arc. Earlier
 * attempts (a 135deg gradient, then positioned edge strips) both broke here,
 * and previewing retro only at its square default hid that.
 */
export const RimAcrossRadius: Story = {
  render: () => (
    <div className="bg-background min-h-screen p-6">
      <ThemedWidgetTokenStyles />
      <h1 className="mb-1 text-base font-semibold">Widget chrome — rim across the radius axis</h1>
      <p className="text-muted-foreground mb-5 text-sm">
        Every theme at every radius scale. The bevel and the rim gradient must stay continuous
        around the corner at each step — no flat spot, no break where an arc begins.
      </p>
      <div className="grid grid-cols-1 gap-3">
        {THEMES.map(theme => (
          <div className="flex flex-wrap items-start gap-3" key={theme}>
            {RADIUS_SCALES.map(scale => (
              <ThemeCell
                key={scale}
                label={`${theme} / ${scale}`}
                mode="dark"
                radius={scale}
                theme={theme}
              >
                <div className={SIZE_FRAME.small}>
                  <WidgetSurface className="size-full" size="small">
                    <Filler label={scale} />
                  </WidgetSurface>
                </div>
              </ThemeCell>
            ))}
          </div>
        ))}
      </div>
    </div>
  ),
}
