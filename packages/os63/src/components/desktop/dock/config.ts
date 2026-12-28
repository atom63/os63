import type { SpringOptions } from 'motion/react'

export const DOCK_CONFIG = {
  /** Between two icons, and around the row. */
  gap: 4,
  padding: 6,
  /** How far from the pointer icons still grow, in icons. */
  reach: 3.5,
  spring: { mass: 0.1, stiffness: 150, damping: 12 } as SpringOptions,
  /** On a phone, whatever size is set. */
  phoneItemSize: 48,
}

/** The panel around a row of icons, with its padding and edge. */
export const getDockHeight = (itemSize: number) => itemSize + 2 * DOCK_CONFIG.padding + 2

export const TASKBAR_ITEM_SIZE = 40

export const LAUNCHER_MOTION = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1] as const,
}

export const LAUNCHER_SCROLL_CLASSES =
  'min-w-0 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

/** Shrink-wrap launcher buttons so img overflow cannot stretch the layout shell. */
export const LAUNCHER_ITEM_SHELL_CLASS = 'inline-flex shrink-0 w-fit max-w-full leading-none'

export const dockItemVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { opacity: LAUNCHER_MOTION } },
  exit: { opacity: 0, transition: { opacity: LAUNCHER_MOTION } },
}
