import { useQuickSettingsStore } from '../../stores/quick-settings-store'

export function DesktopBrightnessOverlay() {
  const brightness = useQuickSettingsStore(state => state.brightness)
  const dimAmount = 1 - brightness / 100

  if (dimAmount <= 0) {
    return null
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0"
      data-slot="desktop-brightness-overlay"
      style={{
        backgroundColor: `rgb(0 0 0 / ${dimAmount})`,
        zIndex: 'var(--z-layer-overlay)',
      }}
    />
  )
}
