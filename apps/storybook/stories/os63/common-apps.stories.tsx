import { CalculatorApp } from '@/os/apps/calculator'
import { NotesApp } from '@/os/apps/notes'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'OS63 Apps/Common Apps',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const Calculator: Story = {
  render: () => (
    <div className="bg-background flex min-h-screen items-center justify-center p-6">
      <div className="border-border shadow-elevation-4 h-130 w-90 overflow-hidden rounded-xl border">
        <CalculatorApp appId="calculator" windowId="story-calculator" />
      </div>
    </div>
  ),
}

export const NotesWithContent: Story = {
  render: () => (
    <div className="bg-background flex min-h-screen items-center justify-center p-6">
      <div className="border-border shadow-elevation-4 h-140 w-190 overflow-hidden rounded-xl border">
        <NotesApp appId="notes" windowId="story-notes" />
      </div>
    </div>
  ),
}

export const ThemeMatrix: Story = {
  tags: ['!manifest'],
  render: () => (
    <div className="bg-background text-foreground grid min-h-screen grid-cols-1 gap-6 p-6">
      {['macos', 'windows', 'modern', 'aqua', 'retro', 'terminal'].map(theme => (
        <section
          className="border-border grid grid-cols-1 gap-4 rounded-xl border p-4 lg:grid-cols-[360px_1fr]"
          data-a63-theme={theme}
          key={theme}
        >
          <div className="text-sm font-medium uppercase">{theme}</div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
            <div className="border-border h-130 overflow-hidden rounded-xl border">
              <CalculatorApp appId="calculator" windowId={`calculator-${theme}`} />
            </div>
            <div className="border-border h-130 overflow-hidden rounded-xl border">
              <NotesApp appId="notes" windowId={`notes-${theme}`} />
            </div>
          </div>
        </section>
      ))}
    </div>
  ),
}
