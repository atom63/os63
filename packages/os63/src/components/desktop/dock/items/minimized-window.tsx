import {
  type MotionValue,
  motion,
  useIsPresent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import { useWindowManager } from '../../../../windowing'
import {
  getGenieDuration,
  MINIMIZED_PICTURE_FILL,
  useGenie,
} from '../../../../windowing/core/genie-store'
import { getWindowSnapshot, type WindowSnapshot } from '../../../../windowing/core/window-snapshot'
import { WINDOW_TRANSITION } from '../../../../windowing/core/window-transitions'
import type { Window } from '../../../../windowing/core/types'
import { AppIconRealistic } from '../../items/icons/app-icon-realistic'
import { DockMenu } from '../dock-menu'
import { DockLabel } from './dock-label'
import { showWindow } from './dock-item-menu'
import { LauncherItemButton } from './launcher-item-button'
import { useOverviewLauncherAction } from './use-overview-launcher-action'

function Picture({ size, snapshot }: { size: MotionValue<number>; snapshot: WindowSnapshot }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const { element, height, restoreScroll, width } = snapshot
  const scale = useTransform(
    size,
    value => (value * MINIMIZED_PICTURE_FILL) / Math.max(width, height)
  )

  useLayoutEffect(() => {
    hostRef.current?.replaceChildren(element)
    restoreScroll()
  }, [element, restoreScroll])

  return (
    <motion.div
      className="absolute top-1/2 left-1/2 shrink-0 -translate-1/2 contain-strict"
      inert
      ref={hostRef}
      // eslint-disable-next-line atom63/no-inline-style -- the size of the window, shrunk to its place
      style={{ height, scale, width }}
    />
  )
}

/** After a reload there is no picture yet, so a blank window stands in for it. */
function BlankWindow({ window: { size } }: { window: Window }) {
  const ratio = size.width / size.height
  return (
    <span
      className="bg-card border-border shadow-elevation-1 flex flex-col overflow-hidden rounded-sm border"
      // eslint-disable-next-line atom63/no-inline-style -- the shape of the window
      style={{
        height: `${(ratio > 1 ? MINIMIZED_PICTURE_FILL / ratio : MINIMIZED_PICTURE_FILL) * 100}%`,
        width: `${(ratio > 1 ? MINIMIZED_PICTURE_FILL : MINIMIZED_PICTURE_FILL * ratio) * 100}%`,
      }}
    >
      <span className="bg-muted h-1/5 w-full" />
    </span>
  )
}

/** The button that was pressed goes away with its place, so the window takes the focus over. */
const focusFrame = (windowId: string) =>
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`[data-window-id="${CSS.escape(windowId)}"]`)
      ?.focus({ preventScroll: true })
  )

/** A minimized window in a place of its own, until it is opened again. */
function MinimizedWindowComponent({ windowId }: { windowId: string }) {
  const current = useWindowManager(state => state.windows.get(windowId))
  const lastWindow = useRef(current)
  if (current) lastWindow.current = current
  const closeWindow = useWindowManager(state => state.closeWindow)
  const isPresent = useIsPresent()
  const prefersReducedMotion = useReducedMotion()
  const [snapshot] = useState(() => getWindowSnapshot(windowId))
  const open = useOverviewLauncherAction(() => {
    showWindow(windowId)
    focusFrame(windowId)
  })

  const flight = useGenie(state => state.flights.get(windowId))

  const window = lastWindow.current
  if (!window) return null

  const { duration, ease } = WINDOW_TRANSITION.dock
  return (
    <motion.div
      animate={{ opacity: flight && !flight.hasLanded ? 0 : 1, width: 'auto' }}
      className="flex items-end justify-center"
      exit={{ opacity: 0, width: 0 }}
      inert={!isPresent}
      initial={{ opacity: 0, width: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              duration,
              ease,
              // A window that is poured out of its place needs it until it is gone.
              delay: flight && !isPresent ? getGenieDuration(flight) : 0,
              // The picture takes over as the window lands on it, and goes at once when it leaves.
              opacity:
                isPresent && !flight
                  ? { delay: duration * 0.75, duration: 0.1 }
                  : { duration: flight ? 0 : 0.06 },
            }
      }
    >
      <DockMenu
        getItems={() => [
          { id: 'open', label: 'Open', run: open },
          { id: 'close', label: 'Close', run: () => closeWindow(windowId) },
        ]}
      >
        <LauncherItemButton
          aria-label={`${window.title}, minimized window`}
          data-minimized-window-id={windowId}
          data-slot="os-launcher-window"
          onClick={open}
        >
          {size => (
            <>
              {snapshot ? (
                <Picture size={size} snapshot={snapshot} />
              ) : (
                <BlankWindow window={window} />
              )}
              <span
                className="pointer-events-none absolute end-0 bottom-0 size-2/5"
                data-slot="os-launcher-window-app"
              >
                <AppIconRealistic appId={window.appId} />
              </span>
              <DockLabel>{window.title}</DockLabel>
            </>
          )}
        </LauncherItemButton>
      </DockMenu>
      {/* The gap is part of the width that opens. */}
      <span aria-hidden className="w-1 shrink-0" />
    </motion.div>
  )
}

export const MinimizedWindow = memo(MinimizedWindowComponent)
