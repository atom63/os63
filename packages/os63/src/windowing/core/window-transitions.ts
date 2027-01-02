import { MOTION_SPRING } from '@atom63/styles/motion'

const WINDOW_EASE = [0.16, 1, 0.3, 1] as const

export const WINDOW_TRANSITION = {
  close: {
    duration: 0.16,
    ease: WINDOW_EASE,
  },
  /** Between a window's place on the desktop and its place in the Dock. */
  dock: {
    duration: 0.36,
    ease: [0.32, 0.08, 0.16, 1],
  },
  /** The same way, poured through a neck. Longer, because people watch it. */
  genie: {
    duration: 0.56,
    /** How much slower it goes with Shift held. */
    slowMotion: 6,
  },
  fast: {
    duration: 0.12,
    ease: WINDOW_EASE,
  },
  invoke: {
    duration: 0.22,
    ease: WINDOW_EASE,
  },
  medium: {
    duration: 0.18,
    ease: WINDOW_EASE,
  },
  overview: {
    duration: 0.22,
    ease: WINDOW_EASE,
  },
  /** Into its button in the taskbar. Windows is quicker about it than a Mac. */
  taskbar: {
    duration: 0.26,
    ease: [0.4, 0, 0.2, 1],
  },
  layoutSpring: MOTION_SPRING.springy,
} as const
