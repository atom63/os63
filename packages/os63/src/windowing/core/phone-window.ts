import type { WindowConstraintArea } from './constants/layout'
import type { Window } from './types'

/**
 * A window as a phone shows it: edge to edge, under the menu bar and the Dock, with nothing to drag or
 * resize. Only what is drawn changes. The window keeps its own place for a larger screen.
 */
export function toPhoneWindow(
  window: Window,
  { height, insets, width }: WindowConstraintArea
): Window {
  return {
    ...window,
    isClosable: false,
    isDraggable: false,
    isMaximizable: false,
    isMinimizable: false,
    isResizable: false,
    position: { x: 0, y: -insets.topInset },
    size: { height: insets.topInset + height + insets.bottomInset, width },
    state: window.state === 'minimized' ? 'minimized' : 'maximized',
  }
}

/**
 * Where a window stands on a phone, which shows one at a time: in front, uncovered by the close of the
 * one before it, covered by the one in front, or put away behind the home screen.
 */
export type PhoneStand = 'front' | 'uncovered' | 'covered' | 'home'
