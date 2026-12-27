import { type AppIcon, Icons } from '@atom63/icons'
import type { Meta, StoryObj } from '@storybook/react-vite'

function IconGrid({ icons, size }: { icons: Record<string, AppIcon>; size?: number }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-4">
      {Object.entries(icons).map(([name, Icon]) => (
        <div
          className="border-border flex flex-col items-center gap-2 rounded-lg border p-4"
          key={name}
        >
          <Icon size={size ?? 24} />
          <span className="text-muted-foreground font-mono text-xs">{name}</span>
        </div>
      ))}
    </div>
  )
}

function SizingDemo() {
  const sizes = [12, 16, 20, 24, 32, 48]
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-3 text-sm font-medium">
          Via <code className="bg-muted rounded px-1 py-0.5 text-xs">size</code> prop (explicit px)
        </p>
        <div className="flex items-end gap-4">
          {sizes.map(s => (
            <div className="flex flex-col items-center gap-1" key={s}>
              <Icons.shuffle size={s} />
              <span className="text-muted-foreground text-xs">{s}px</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm font-medium">
          Via <code className="bg-muted rounded px-1 py-0.5 text-xs">className</code> (Tailwind)
        </p>
        <div className="flex items-end gap-4">
          {['size-3', 'size-4', 'size-5', 'size-6', 'size-8', 'size-12'].map(cls => (
            <div className="flex flex-col items-center gap-1" key={cls}>
              <Icons.shuffle className={cls} />
              <span className="text-muted-foreground text-xs">{cls}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm font-medium">
          Via parent <code className="bg-muted rounded px-1 py-0.5 text-xs">[&_svg]:size-*</code>{' '}
          selector (how widget buttons work)
        </p>
        <div className="flex items-end gap-4">
          {[
            '[&_svg]:size-3',
            '[&_svg]:size-4',
            '[&_svg]:size-5',
            '[&_svg]:size-6',
            '[&_svg]:size-8',
          ].map(cls => (
            <div className="flex flex-col items-center gap-1" key={cls}>
              <div className={cls}>
                <Icons.shuffle />
              </div>
              <span className="text-muted-foreground text-xs">{cls}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ButtonDemo() {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        Icons inside buttons are sized by the button's{' '}
        <code className="bg-muted rounded px-1 py-0.5 text-xs">
          [&_svg:not([class*='size-'])]:size-*
        </code>{' '}
        selector — no explicit size needed on the icon.
      </p>
      <div className="flex items-center gap-3">
        <button
          className="border-border hover:bg-accent inline-flex size-8 items-center justify-center rounded-md border transition-colors sm:size-7 [&_svg:not([class*='size-'])]:size-4 sm:[&_svg:not([class*='size-'])]:size-3.5"
          type="button"
        >
          <Icons.shuffle aria-hidden />
        </button>
        <span className="text-muted-foreground text-xs">icon-sm (size-8 / size-7)</span>
      </div>
      <div className="flex items-center gap-3">
        <button
          className="border-border hover:bg-accent inline-flex size-11 items-center justify-center rounded-md border transition-colors sm:size-10 [&_svg:not([class*='size-'])]:size-5 sm:[&_svg:not([class*='size-'])]:size-4.5"
          type="button"
        >
          <Icons.shuffle aria-hidden />
        </button>
        <span className="text-muted-foreground text-xs">icon-xl (size-11 / size-10)</span>
      </div>
    </div>
  )
}

const meta: Meta = {
  title: 'Icons',
}

export default meta

type Story = StoryObj<typeof meta>

export const AllIcons: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="mb-1 text-lg font-semibold">Icons</h3>
        <p className="text-muted-foreground mb-4 text-sm">
          SVG icons from{' '}
          <code className="bg-muted rounded px-1 py-0.5 text-xs">@atom63/icons/icons</code>. Mixes
          lucide-react and iconify (material symbols, etc.). All render as {'<svg>'}, sized
          uniformly via className, size prop, or parent selectors.
        </p>
      </div>
      <IconGrid icons={Icons as unknown as Record<string, AppIcon>} />
    </div>
  ),
}

export const Sizing: Story = {
  render: () => <SizingDemo />,
}

export const InButtons: Story = {
  render: () => <ButtonDemo />,
}
