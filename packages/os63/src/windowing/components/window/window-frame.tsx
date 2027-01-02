import { Icons } from '@atom63/icons/icons'
import { Toolbar, ToolbarButton, ToolbarGroup } from '@atom63/ui-react'
import { Window as DesktopWindow, WindowMenubar } from '@atom63/ui-react/desktop'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useOs63 } from '../../../provider'
import { cn } from '../../core/cn'
import { BREAKPOINTS } from '../../core/constants/layout'
import { useWindowConstraintArea } from '../../core/hooks/use-window-constraint-area'
import { getDockFlight } from '../../core/dock-flight'
import { useGenie } from '../../core/genie-store'
import { getAppLaunchOrigin } from '../../core/launch-origin'
import type { PhoneStand } from '../../core/phone-window'
import type { Position, Size, Window } from '../../core/types'
import { getOverviewTransform, type OverviewPlacement } from '../../core/window-overview-layout'
import { WINDOW_TRANSITION } from '../../core/window-transitions'
import { ErrorBoundary } from '../error-boundary'
import { useDragResize } from './hooks/use-drag-resize'
import { useWindowManager } from './stores/window-manager'
import { useWindowChromeSlots, WindowChromeProvider } from './window-chrome'
import { WindowContent } from './window-content'
import { WindowResizeHandles } from './window-resize-handles'
import { WindowSideColumn } from './window-side-column'
import { WindowSnapPreview } from './window-snap-preview'
import { WindowTitleBar } from './window-title-bar'

interface WindowFrameProps {
  /** Why the window is on its way out, or null while it is open. */
  exit?: 'close' | 'minimize' | null
  isFocused: boolean
  onClose: () => void
  onFocus: () => void
  onMaximize: () => void
  onMinimize: () => void
  onMove: (position: Position) => void
  onResize: (size: Size) => void
  onSnap: (
    direction:
      | 'left'
      | 'right'
      | 'top'
      | 'bottom'
      | 'top-left'
      | 'top-right'
      | 'bottom-left'
      | 'bottom-right'
  ) => void
  /** The overview is open without this window. */
  isSetAside: boolean
  overviewPlacement: OverviewPlacement | null
  /** Where it stands on a phone, or null on a larger screen. */
  phoneStand: PhoneStand | null
  window: Window
}

const getWindowSizeBreakpoint = (width: number): string => {
  if (width < BREAKPOINTS.SM) return 'xs'
  if (width < BREAKPOINTS.MD) return 'sm'
  if (width < BREAKPOINTS.LG) return 'md'
  if (width < BREAKPOINTS.XL) return 'lg'
  return 'xl'
}

const getFrameTransition = (phoneStand: PhoneStand | null, isReduced: boolean | null) => {
  if (isReduced || phoneStand === 'uncovered') return { duration: 0 }
  if (phoneStand === 'covered') {
    // It stays until the window that comes in front covers it, so the wallpaper never shows between.
    return { delay: WINDOW_TRANSITION.dock.duration, duration: 0 }
  }
  if (phoneStand === null) return { type: 'tween' as const, ...WINDOW_TRANSITION.overview }
  const { duration } = WINDOW_TRANSITION.dock
  return {
    type: 'tween' as const,
    ...WINDOW_TRANSITION.dock,
    // Solid until it lies over its icon, and as soon as it leaves it.
    opacity:
      phoneStand === 'home'
        ? { delay: duration * 0.7, duration: duration * 0.3 }
        : { duration: duration * 0.3 },
  }
}

const getLaunchOrigin = (win: Window, useTaskbarOrigin: boolean) => {
  if (!useTaskbarOrigin) {
    return undefined
  }

  if (win.launchOrigin?.source === 'taskbar') {
    return win.launchOrigin
  }

  return getAppLaunchOrigin(win.appId, ['taskbar'])
}

const getLaunchTransformOrigin = (
  win: Window,
  useTaskbarOrigin: boolean,
  frameRect?: Pick<DOMRect, 'x' | 'y'>
): string | undefined => {
  const launchOrigin = getLaunchOrigin(win, useTaskbarOrigin)
  if (!launchOrigin) {
    return undefined
  }

  const originCenterX = launchOrigin.x + launchOrigin.width / 2
  const originCenterY = launchOrigin.y + launchOrigin.height / 2
  const frameX = frameRect?.x ?? win.position.x
  const frameY = frameRect?.y ?? win.position.y

  return `${originCenterX - frameX}px ${originCenterY - frameY}px`
}

const WindowFrameComponent = ({
  exit = null,
  window: win,
  isFocused,
  onClose,
  onMinimize,
  onMaximize,
  onFocus,
  onResize,
  onMove,
  onSnap,
  isSetAside,
  overviewPlacement,
  phoneStand,
}: WindowFrameProps) => {
  const windowRef = useRef<HTMLDivElement>(null)
  const hasMountedRef = useRef(false)
  // Ref mutation during render is intentional (usePrevious pattern) — safe per React's ref contract.
  const prevStateRef = useRef(win.state)
  const isPhone = phoneStand !== null
  const { themeBehavior } = useOs63()
  const useTaskbarOrigin = themeBehavior.launcher.variant === 'taskbar' && !isPhone
  const prefersReducedMotion = useReducedMotion()
  const [hasEntered, setHasEntered] = useState(prefersReducedMotion)
  const [launchTransformOrigin, setLaunchTransformOrigin] = useState(() =>
    getLaunchTransformOrigin(win, useTaskbarOrigin)
  )
  // A window comes out of its place in the Dock and goes back into it.
  const isPoured = useGenie(state => state.flights.get(win.id)?.hasLanded === false)
  const getFlight = () => (prefersReducedMotion || isPoured ? null : getDockFlight(win))
  const [arrival, setArrival] = useState(getFlight)
  // Some apps stay mounted while their window is minimized. Their window makes the same way.
  const isAway = win.state === 'minimized' && win.mountPolicy === 'preserve-minimized'
  const [wasAway, setWasAway] = useState(isAway)
  const [isStowed, setIsStowed] = useState(isAway)
  if (wasAway !== isAway) {
    setWasAway(isAway)
    setIsStowed(false)
    if (!isAway) setArrival(getFlight())
  }
  useEffect(() => {
    if (!isAway) return
    const timer = setTimeout(() => setIsStowed(true), WINDOW_TRANSITION.dock.duration * 1000 + 50)
    return () => clearTimeout(timer)
  }, [isAway])
  const departure = exit === 'minimize' || isAway ? getFlight() : null
  const intoDock = departure && {
    opacity: 0,
    scale: departure.scale,
    transition: {
      type: 'tween' as const,
      ...WINDOW_TRANSITION.dock,
      // Solid until it lies over its place.
      opacity: { delay: WINDOW_TRANSITION.dock.duration * 0.8, duration: 0.07 },
    },
  }
  const isHidden = isAway && (isStowed || !departure)
  const flight = exit === null && !isAway ? arrival : departure
  const appComponent = useWindowManager(state => state.apps.get(win.appId)?.component)
  const isInOverview = overviewPlacement !== null
  const { insets } = useWindowConstraintArea()
  const isHelper = useWindowManager(state => Boolean(state.apps.get(win.appId)?.isHelper))
  const overviewTransform = overviewPlacement
    ? getOverviewTransform(win, overviewPlacement)
    : { scale: 1, x: 0, y: 0 }
  // On a phone, an app goes back into its icon in the Dock when the home screen comes up.
  const isAtHome = phoneStand === 'home' && !isInOverview
  const isBehind = (isAtHome || phoneStand === 'covered') && !isInOverview
  // Coming out of the overview it grows from its own middle, or it would jump towards the Dock.
  const pose = isInOverview ? 'overview' : phoneStand
  const [poses, setPoses] = useState({ before: pose, now: pose })
  if (poses.now !== pose) setPoses({ before: poses.now, now: pose })
  const growsFromMiddle = pose === 'overview' || poses.before === 'overview'
  const homeFlight =
    phoneStand === 'home' || phoneStand === 'front'
      ? getDockFlight({ ...win, launchOrigin: getAppLaunchOrigin(win.appId, ['dock']) })
      : null
  const { setBars, setLeading, setSidebar, setSidebarTool, setSurface, setTools, shape, slots } =
    useWindowChromeSlots(win.id, isPhone)
  // A phone has no traffic lights. What was opened from somewhere else, such as a file, leads back there.
  const hasPhoneClose = isPhone && (isHelper || Object.keys(win.metadata.appProps ?? {}).length > 0)
  const leading = useMemo(
    () =>
      shape?.hasLeading || hasPhoneClose ? (
        <>
          {hasPhoneClose && (
            <Toolbar aria-label="Window">
              <ToolbarGroup>
                <ToolbarButton aria-label="Close" onClick={onClose} size="icon">
                  <Icons.close aria-hidden />
                </ToolbarButton>
              </ToolbarGroup>
            </Toolbar>
          )}
          {shape?.hasLeading && <div className="contents" ref={setLeading} />}
        </>
      ) : undefined,
    [hasPhoneClose, onClose, setLeading, shape?.hasLeading]
  )
  const sidebarTool = useMemo(
    () => (shape?.hasSidebarTool ? <div className="contents" ref={setSidebarTool} /> : undefined),
    [setSidebarTool, shape?.hasSidebarTool]
  )
  const tools = useMemo(
    () => (shape?.hasTools ? <div className="contents" ref={setTools} /> : undefined),
    [setTools, shape?.hasTools]
  )
  const appProps = useMemo(
    () =>
      win.metadata.appProps && typeof win.metadata.appProps === 'object'
        ? (win.metadata.appProps as Record<string, unknown>)
        : {},
    [win.metadata]
  )
  const windowContent = useMemo(() => {
    if (win.content) {
      return win.content
    }

    if (!appComponent) {
      return null
    }

    const AppComponent = appComponent
    return <AppComponent appId={win.appId} windowId={win.id} {...appProps} />
  }, [appComponent, appProps, win.appId, win.content, win.id])

  const {
    isDragging,
    isResizing,
    showSnapPreview,
    handleMouseDownDrag,
    handleTouchStartDrag,
    handleMouseDownResize,
    handleTouchStartResize,
  } = useDragResize({
    window: win,
    windowRef,
    onMove,
    onResize,
    onMaximize,
    onSnap,
    onFocus,
  })

  useLayoutEffect(() => {
    if (isInOverview) {
      return
    }
    if (!useTaskbarOrigin) {
      setLaunchTransformOrigin(undefined)
      return
    }

    const frameRect = windowRef.current?.getBoundingClientRect()
    setLaunchTransformOrigin(getLaunchTransformOrigin(win, useTaskbarOrigin, frameRect))
  }, [isInOverview, win, useTaskbarOrigin])

  useEffect(() => {
    if (prefersReducedMotion) {
      setHasEntered(true)
      return
    }

    const frame = requestAnimationFrame(() => setHasEntered(true))
    return () => cancelAnimationFrame(frame)
  }, [prefersReducedMotion])

  // An inert window gives up the focus. It gets it back when it is still in front after the overview.
  const isInFrontRef = useRef(isFocused)
  isInFrontRef.current = isFocused
  useLayoutEffect(() => {
    if (!isInOverview) return
    const focused = document.activeElement
    if (!(focused instanceof HTMLElement) || !windowRef.current?.contains(focused)) return
    return () => {
      requestAnimationFrame(() => {
        const isFree = document.activeElement === document.body
        if (isInFrontRef.current && isFree) focused.focus({ preventScroll: true })
      })
    }
  }, [isInOverview])

  if (win.state === 'minimized' && !isAway) return null

  // Enable layout animation only on state transitions (maximize/snap/restore).
  // Drag/resize position commits are excluded (isDragging/isResizing guards).
  // Drag-to-snap fires the animation intentionally — the state changes and the
  // spring into snapped geometry is desirable UX, not a spurious commit.
  const stateJustChanged = prevStateRef.current !== win.state && !isDragging && !isResizing
  prevStateRef.current = win.state

  const isMaximized = win.state === 'maximized' || win.state === 'snapped'

  // Only track first mount for layout animation bookkeeping.
  if (!hasMountedRef.current) {
    hasMountedRef.current = true
  }

  const handleFrameClick = () => {
    if (isInOverview) {
      return
    }

    onFocus()
  }

  return (
    <>
      <WindowSnapPreview show={isInOverview ? null : showSnapPreview} />

      <motion.div
        animate={{
          ...overviewTransform,
          ...(isAtHome && { scale: homeFlight?.scale ?? 0.92 }),
          opacity: isSetAside || isBehind ? 0 : 1,
          // Also on a larger screen, where a window that was behind on a phone shows again.
          ...(isBehind ? { transitionEnd: { visibility: 'hidden' } } : { visibility: 'visible' }),
        }}
        className={cn(
          // The frame only ever takes focus from a press or a script; the title bar shows it.
          'absolute rounded-lg outline-none',
          isInOverview ? 'pointer-events-none overflow-visible' : 'pointer-events-auto',
          stateJustChanged && 'duration-normal ease-emphasized transition-[top,left,width,height]'
        )}
        data-overview-open={isInOverview ? '' : undefined}
        data-window-frame=""
        data-window-id={win.id}
        data-window-phone={isPhone ? '' : undefined}
        data-window-size={getWindowSizeBreakpoint(win.size.width)}
        initial={false}
        onClick={isInOverview ? undefined : handleFrameClick}
        ref={windowRef}
        style={{
          left: win.position.x,
          top: win.position.y,
          width: win.size.width,
          height: win.size.height,
          zIndex: win.zIndex,
          ...(isPhone && {
            '--os63-window-end': `${insets.bottomInset}px`,
            '--os63-window-start': `${insets.topInset}px`,
          }),
          contain: isInOverview || isDragging || isResizing ? 'layout style paint' : undefined,
          display: isHidden ? 'none' : undefined,
          pointerEvents: isAway || isPoured || exit || isSetAside || isBehind ? 'none' : undefined,
          transformOrigin: (!growsFromMiddle && homeFlight?.transformOrigin) || 'center center',
        }}
        tabIndex={isInOverview ? undefined : -1}
        transition={getFrameTransition(isInOverview ? null : phoneStand, prefersReducedMotion)}
      >
        <motion.div
          animate={
            isAway && intoDock
              ? intoDock
              : isInOverview || !launchTransformOrigin
                ? {
                    // Without a launch origin there is no scale-from-origin pop, but
                    // scale must stay controlled — otherwise a value left at 0 by the
                    // other branch (e.g. a frame remount during a system/theme switch)
                    // strands the window at scale(0) and it renders invisible.
                    opacity: hasEntered ? 1 : 0,
                    scale: hasEntered || !arrival ? 1 : arrival.scale,
                  }
                : {
                    opacity: hasEntered ? 1 : 0,
                    scale: hasEntered ? 1 : 0,
                  }
          }
          className={cn('flex h-full w-full flex-col', isInOverview && 'pointer-events-none')}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : intoDock
                ? intoDock
                : launchTransformOrigin && exit === 'minimize'
                  ? {
                      opacity: 0,
                      scale: 0,
                      transition: {
                        type: 'tween' as const,
                        ...WINDOW_TRANSITION.taskbar,
                        // Solid until it is small, so the eye can follow it to its button.
                        opacity: { delay: WINDOW_TRANSITION.taskbar.duration * 0.5, duration: 0.1 },
                      },
                    }
                  : { opacity: 0, scale: 0.96 }
          }
          initial={false}
          style={{
            transformOrigin: flight?.transformOrigin ?? launchTransformOrigin,
            // The genie draws it until it is back in its place.
            visibility: isPoured ? 'hidden' : undefined,
          }}
          transition={{
            type: 'tween',
            ...(isInOverview
              ? WINDOW_TRANSITION.medium
              : arrival
                ? WINDOW_TRANSITION.dock
                : WINDOW_TRANSITION.invoke),
            opacity: prefersReducedMotion ? WINDOW_TRANSITION.fast : WINDOW_TRANSITION.close,
          }}
        >
          <DesktopWindow
            active={isInOverview || isFocused}
            // Lifted to the theme's drag elevation while it moves.
            className={cn(
              'h-full w-full',
              isPhone && 'pt-(--os63-window-start)',
              isDragging && '[box-shadow:var(--a63-elevation-4)]!'
            )}
            // The overview shows the window as it is, for looking at only.
            inert={isInOverview || isSetAside || isBehind}
            maximized={isMaximized && !isInOverview}
            ref={setSurface}
          >
            <WindowTitleBar
              isClosable={win.isClosable}
              isDraggable={win.isDraggable}
              isMaximizable={win.isMaximizable}
              isMinimizable={win.isMinimizable}
              leading={leading}
              onClose={onClose}
              onDragStart={handleMouseDownDrag}
              onMaximize={onMaximize}
              onMinimize={onMinimize}
              onTouchStart={handleTouchStartDrag}
              sidebarTool={sidebarTool}
              title={shape?.title ?? win.title}
              variant={leading || sidebarTool || tools ? 'toolbar' : 'title'}
            >
              {tools}
            </WindowTitleBar>
            {shape?.hasBars ? (
              // The window lays its parts out in rows once it has a sidebar; this is the second one.
              <div className="col-span-full row-start-2 min-w-0 shrink-0" ref={setBars} />
            ) : (
              (shape?.hasMenus ?? true) && <WindowMenubar menus={win.menus} />
            )}
            <AnimatePresence>
              {shape?.hasSidebar && (
                <WindowSideColumn
                  isAnimated={shape.isChange}
                  key="sidebar"
                  slotRef={setSidebar}
                  windowId={win.id}
                />
              )}
            </AnimatePresence>

            <WindowContent
              isDragging={isDragging}
              isFocused={isFocused}
              isInOverview={isInOverview}
              isResizing={isResizing}
              windowState={isAway && !isHidden ? 'normal' : win.state}
            >
              <WindowChromeProvider value={slots}>
                <ErrorBoundary level="app">
                  <Suspense fallback={null}>{windowContent}</Suspense>
                </ErrorBoundary>
              </WindowChromeProvider>
            </WindowContent>
          </DesktopWindow>
        </motion.div>

        {win.isResizable && !isMaximized && !isInOverview && (
          <WindowResizeHandles
            onResizeStart={handleMouseDownResize}
            onTouchStart={handleTouchStartResize}
          />
        )}
      </motion.div>
    </>
  )
}

export const WindowFrame = memo(WindowFrameComponent, (prevProps, nextProps) => {
  return (
    prevProps.exit === nextProps.exit &&
    prevProps.window.id === nextProps.window.id &&
    prevProps.window.position.x === nextProps.window.position.x &&
    prevProps.window.position.y === nextProps.window.position.y &&
    prevProps.window.size.width === nextProps.window.size.width &&
    prevProps.window.size.height === nextProps.window.size.height &&
    prevProps.window.state === nextProps.window.state &&
    prevProps.window.zIndex === nextProps.window.zIndex &&
    prevProps.window.menus === nextProps.window.menus &&
    prevProps.window.metadata === nextProps.window.metadata &&
    prevProps.isSetAside === nextProps.isSetAside &&
    prevProps.phoneStand === nextProps.phoneStand &&
    prevProps.overviewPlacement === nextProps.overviewPlacement &&
    prevProps.isFocused === nextProps.isFocused
  )
})

WindowFrame.displayName = 'WindowFrame'
