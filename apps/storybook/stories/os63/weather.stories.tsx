import type { WidgetSize } from '@atom63/ui-react/widgets'
import { weatherFixtureData } from '@os63/widgets'
import { WeatherView } from '@os63/widgets/weather'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useCallback, useState } from 'react'
import { WidgetResizePlayground, WidgetSizes } from './widget-story-helpers'

const SIZES = ['small', 'medium', 'large'] as const satisfies readonly WidgetSize[]
const THEMES = ['macos', 'windows', 'modern', 'aqua', 'retro', 'terminal'] as const
const THEME_TONES = {
  macos: 'clear-night',
  windows: 'clear-night',
  modern: 'clear-night',
  aqua: 'partly-cloudy-day',
  retro: 'rain',
  terminal: 'storm',
} as const

function WeatherWidget({ size }: { size: WidgetSize }) {
  const [unit, setUnit] = useState<'F' | 'C'>('F')
  const toggle = useCallback(() => setUnit(current => (current === 'F' ? 'C' : 'F')), [])
  return <WeatherView data={{ ...weatherFixtureData, unit, onToggleUnit: toggle }} size={size} />
}

const meta: Meta<typeof WeatherView> = {
  title: 'OS63 Widgets/Weather',
  component: WeatherView,
}

export default meta

type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  tags: ['!manifest'],
  render: () => <WidgetSizes renderHosted={size => <WeatherWidget size={size} />} sizes={SIZES} />,
}

export const ResizeTransition: Story = {
  tags: ['!manifest'],
  render: () => (
    <WidgetResizePlayground
      defaultSize="small"
      render={size => <WeatherWidget size={size} />}
      sizes={SIZES}
    />
  ),
}

export const ThemeMatrix: Story = {
  tags: ['!manifest'],
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="bg-media-stage grid min-h-screen grid-cols-1 gap-4 p-6">
      {THEMES.flatMap(theme =>
        (['light', 'dark'] as const).map(mode => (
          <section
            className={`${mode} grid min-w-0 grid-cols-[8rem_1fr] items-center gap-4 rounded-xl bg-[color:var(--a63-surface-page)] p-5 text-[color:var(--a63-text-primary)]`}
            data-a63-brand="blue"
            data-a63-mode={mode}
            data-a63-theme={theme}
            key={`${theme}-${mode}`}
          >
            <span className="text-sm text-[color:var(--a63-text-secondary)]">
              {theme} / {mode}
            </span>
            <div className="h-47 w-96">
              <WeatherView
                data={{ ...weatherFixtureData, tone: THEME_TONES[theme] }}
                size="medium"
              />
            </div>
          </section>
        ))
      )}
    </div>
  ),
}
