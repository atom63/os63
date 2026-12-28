import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useQuickSettingsStore } from '../../stores/quick-settings-store'

/** Night Shift: the whole screen a little warmer. White turns to cream, black stays black. */
export function DesktopNightShiftOverlay() {
  const reduceMotion = useReducedMotion()
  const isOn = useQuickSettingsStore(state => state.isNightShift)

  return (
    <AnimatePresence initial={false}>
      {isOn && (
        <motion.div
          animate={{ opacity: 0.25 }}
          aria-hidden
          className="bg-category-amber pointer-events-none fixed inset-0 mix-blend-multiply"
          data-slot="desktop-night-shift-overlay"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          // eslint-disable-next-line atom63/no-inline-style, atom63/internal-primitive -- the layer of the brightness overlay, over everything the desktop draws
          style={{ zIndex: 'var(--z-layer-overlay)' }}
          transition={{ duration: reduceMotion ? 0 : 0.6 }}
        />
      )}
    </AnimatePresence>
  )
}
