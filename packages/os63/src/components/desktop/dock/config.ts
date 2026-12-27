import type { SpringOptions } from 'motion/react'

export const DOCK_CONFIG = {
  spring: { mass: 0.1, stiffness: 150, damping: 12 } as SpringOptions,
  magnification: 70,
  distance: 200,
  panelHeight: 64,
  baseItemSize: 48,
  taskbarItemSize: 40,
  taskbarPanelHeight: 48,
  mobileItemSize: 56,
  mobilePanelHeight: 72,
}

export const LAUNCHER_MOTION = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1] as const,
}

export const LAUNCHER_SCROLL_CLASSES =
  'min-w-0 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

/** Shrink-wrap launcher buttons so img overflow cannot stretch the layout shell. */
export const LAUNCHER_ITEM_SHELL_CLASS = 'inline-flex shrink-0 w-fit max-w-full leading-none'

/**
 * Must be block-level `flex` (NOT `inline-flex`). An inline-level button sits on
 * the text baseline inside its wrapper (e.g. the base-ui popover-trigger div), so
 * the wrapper's line box reserves a few px of descender space below it — a 48px
 * button yields a ~50.5px wrapper, which misaligns icons in the bottom-aligned
 * dock row. See #194.
 */
export const LAUNCHER_ITEM_BUTTON_CLASS =
  'relative flex shrink-0 items-center justify-center min-h-0 min-w-0'

export const LAUNCHER_ITEM_TAP = {
  scale: 0.9,
  transition: { type: 'spring' as const, stiffness: 400, damping: 20 },
}

export const dockItemVariants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      opacity: LAUNCHER_MOTION,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      opacity: LAUNCHER_MOTION,
    },
  },
}
