import { Icons } from '@atom63/icons/icons'
import { Button, Card, DestinationLink, ScrollArea, Slider } from '@atom63/ui-react'
import { MOTION_SPRING } from '@atom63/styles/motion'
import {
  animate,
  AnimatePresence,
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  usePresence,
  useReducedMotion,
} from 'motion/react'
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { cn } from '../../core/cn'
import { useIsMobile } from '../../core/hooks/use-mobile'
import { useWindowManager } from '../../windowing'
import { WINDOW_TRANSITION } from '../../windowing/core/window-transitions'
import { COMPONENT_CATALOG, TOKEN_TYPES } from './catalog.generated'
import { countComponents, findParts, type Part, type PartRect } from './find-parts'
import { getLabelPlace, placeLabels } from './place-labels'
import { readTokens } from './read-tokens'
import { isSmall, WindowStage } from './window-stage'

const DOCS_URL = 'https://system.atom63.io'
const PANEL_WIDTH = 288
const PANEL_HEIGHT = 440
const PANEL_MARGIN = 24
/** In seconds. People watch it come apart, and want it back at once. */
const OPENING = 0.7
const CLOSING = 0.35
/** What the menu bar and the Dock take from the height. */
const TOP = 40
const BOTTOM = 96

/** At the end of the screen, so the window has the rest to turn in. */
function getPanelStyle(): CSSProperties {
  const height = Math.min(PANEL_HEIGHT, window.innerHeight - TOP - BOTTOM)
  return {
    height,
    left: window.innerWidth - PANEL_WIDTH - PANEL_MARGIN,
    top: TOP + (window.innerHeight - TOP - BOTTOM - height) / 2,
    width: PANEL_WIDTH,
  }
}

/** What the panel leaves free between the menu bar and the Dock. */
function getRoom(isMobile: boolean): PartRect {
  if (isMobile) {
    return { height: window.innerHeight * 0.48, width: window.innerWidth, x: 0, y: TOP }
  }
  return {
    height: window.innerHeight - TOP - BOTTOM,
    width: window.innerWidth - PANEL_WIDTH - PANEL_MARGIN * 2,
    x: 0,
    y: TOP,
  }
}

interface Measured {
  parts: readonly Part[]
  place: PartRect
}

const isSameRect = (a: PartRect, b: PartRect) =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height

const isSame = (a: Measured, b: Measured) =>
  isSameRect(a.place, b.place) &&
  a.parts.length === b.parts.length &&
  a.parts.every((part, index) => {
    const other = b.parts[index]
    return other && part.element === other.element && isSameRect(part.rect, other.rect)
  })

/** The window's place and its parts, measured again when the window changes. */
function useParts(frame: HTMLElement) {
  const measure = useCallback((): Measured => {
    const { height, width, x, y } = frame.getBoundingClientRect()
    return { parts: findParts(frame), place: { height, width, x, y } }
  }, [frame])
  const [measured, setMeasured] = useState(measure)

  useLayoutEffect(() => {
    let request = 0
    let hasChanged = false
    // Taking the window apart again is work, so it is done only when there is something new to show.
    const update = () => {
      cancelAnimationFrame(request)
      request = requestAnimationFrame(() => {
        const next = measure()
        const isNew = hasChanged
        hasChanged = false
        setMeasured(last => (!isNew && isSame(last, next) ? last : next))
      })
    }
    // The window may still be on its way in.
    const settled = setTimeout(update, 400)
    const sizes = new ResizeObserver(update)
    sizes.observe(frame)
    const changes = new MutationObserver(records => {
      // Where the window stands is measured. That the stage hides it is no change to what is in it.
      const isPlace = records.every(
        ({ attributeName, target }) =>
          attributeName === 'style' && (target === frame || target === frame.firstElementChild)
      )
      if (!isPlace) hasChanged = true
      update()
    })
    changes.observe(frame, { attributes: true, childList: true, subtree: true })
    window.addEventListener('resize', update)
    return () => {
      clearTimeout(settled)
      cancelAnimationFrame(request)
      sizes.disconnect()
      changes.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [frame, measure])

  return measured
}

interface OutlineProps {
  hasLabel: boolean
  /** The window comes together, and is to look like itself when it has. */
  isLeaving: boolean
  isMarked: boolean
  isQuiet: boolean
  onChoose: (name: string) => void
  onPoint: (part: Part | null) => void
  part: Part
  /** The corner of the window, which its parts are placed from. */
  origin: { x: number; y: number }
}

const LABEL_PLACES = {
  above: 'bottom-full mb-0.5 origin-bottom-left',
  below: 'top-full mt-0.5 origin-top-left',
  inside: 'top-0 origin-top-left',
}

/** Lies over one part of the window. The list has the same choices for the keyboard. */
function Outline({
  hasLabel,
  isLeaving,
  isMarked,
  isQuiet,
  onChoose,
  onPoint,
  origin,
  part,
}: OutlineProps) {
  const { name, rect } = part
  return (
    // eslint-disable-next-line atom63/no-raw-control -- an invisible cover, with no look to share with Button
    <button
      aria-hidden
      className={cn(
        'duration-fast ease-standard pointer-events-auto absolute outline-1 -outline-offset-1 transition-[outline-color,background-color,opacity] outline-solid starting:opacity-0',
        isMarked
          ? 'bg-primary/10 outline-primary z-raised outline-2 -outline-offset-2'
          : isQuiet
            ? 'outline-transparent'
            : 'outline-primary/60',
        !isMarked && !isSmall(part) && 'bg-primary/5',
        isLeaving && 'opacity-0'
      )}
      data-made-of-part={name}
      onClick={() => onChoose(name)}
      onPointerEnter={() => onPoint(part)}
      onPointerLeave={() => onPoint(null)}
      // eslint-disable-next-line atom63/no-inline-style -- the part's own place, measured
      style={{
        borderRadius: part.radius,
        height: rect.height,
        left: rect.x - origin.x,
        top: rect.y - origin.y,
        width: rect.width,
      }}
      tabIndex={-1}
      type="button"
    >
      <span
        className={cn(
          'bg-primary text-primary-foreground duration-fast pointer-events-none absolute start-0 scale-(--made-of-label-scale) rounded-sm px-1 text-xs font-medium whitespace-nowrap transition-opacity',
          LABEL_PLACES[getLabelPlace(part)],
          !hasLabel && 'opacity-0'
        )}
      >
        {COMPONENT_CATALOG[name]?.label}
      </span>
    </button>
  )
}

function TokenRow({ element, token }: { element: HTMLElement; token: string }) {
  const type = TOKEN_TYPES[token]
  const value = getComputedStyle(element).getPropertyValue(token).trim()
  const swatch: CSSProperties =
    type === 'color'
      ? { backgroundColor: value }
      : type === 'shadow'
        ? { boxShadow: value }
        : type === 'radius'
          ? { borderStartStartRadius: value }
          : type === 'spacing'
            ? { width: value }
            : {}
  return (
    <li className="gap-item flex items-center py-1">
      <span
        aria-hidden
        className={cn(
          'shrink-0',
          type === 'spacing' ? 'bg-primary h-1 max-w-4' : 'size-4',
          type === 'color' && 'border-foreground/15 rounded-full border',
          type === 'radius' && 'border-muted-foreground border-s-2 border-t-2',
          type === 'shadow' && 'bg-background rounded-sm',
          type === 'blur' && 'bg-primary rounded-full blur-xs'
        )}
        // eslint-disable-next-line atom63/no-inline-style -- the token's value in this window
        style={swatch}
      />
      <code
        className="min-w-0 truncate font-mono text-xs"
        title={value ? `${token}: ${value}` : token}
      >
        {token.replace(/^--(a63-)?/, '')}
      </code>
    </li>
  )
}

function ComponentDetail({ name, part }: { name: string; part: Part | undefined }) {
  const entry = COMPONENT_CATALOG[name]
  const element = part?.element
  const tokens = useMemo(() => (element ? readTokens(element, name) : []), [element, name])
  if (!entry) return null
  return (
    <div className="gap-group p-inset flex min-h-0 flex-1 flex-col pt-0">
      <p className="text-muted-foreground text-sm">{entry.summary}</p>
      {element && tokens.length > 0 && (
        <section aria-label="Tokens" className="flex min-h-0 flex-1 flex-col">
          <h3 className="text-muted-foreground pb-1 text-xs font-medium">Tokens</h3>
          <ScrollArea
            className="min-h-0 flex-1 rounded-sm"
            orientation="vertical"
            scrollbarGutter
            showScrollbarOnHover
          >
            <ul aria-label="Tokens">
              {tokens.map(token => (
                <TokenRow element={element} key={token} token={token} />
              ))}
            </ul>
          </ScrollArea>
        </section>
      )}
      {tokens.length === 0 && (
        <p className="text-muted-foreground flex-1 text-xs">
          Its own styles use no public tokens here.
        </p>
      )}
      <p className="text-sm">
        <DestinationLink href={`${DOCS_URL}${entry.route}`} kind="external" variant="inline">
          Open documentation
        </DestinationLink>
      </p>
    </div>
  )
}

/** Follows the parts on their way by itself, so nothing else is rendered for each frame. */
function SpreadSlider({ apart, onUse }: { apart: MotionValue<number>; onUse: () => void }) {
  const [spread, setSpread] = useState(() => Math.round(apart.get() * 100))
  useMotionValueEvent(apart, 'change', value => setSpread(Math.round(value * 100)))
  return (
    <Slider
      aria-label="Distance between the parts"
      max={100}
      min={0}
      onValueChange={next => {
        onUse()
        apart.jump((typeof next === 'number' ? next : (next[0] ?? 0)) / 100)
      }}
      value={spread}
    />
  )
}

const isWindowOpen = (windowId = '') => {
  const state = useWindowManager.getState().windows.get(windowId)?.state
  return state !== undefined && state !== 'minimized'
}

interface MadeOfViewProps {
  frame: HTMLElement
  onClose: () => void
  title: string
}

/** Lies over a window with an outline for each design system component in it, and their names beside it. */
export function MadeOfView({ frame, onClose, title }: MadeOfViewProps) {
  const { parts, place } = useParts(frame)
  const components = useMemo(() => countComponents(parts), [parts])
  const [pointed, setPointed] = useState<Pick<Part, 'name'> | Part | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const isMobile = useIsMobile()
  const isReduced = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
    return () => {
      // To the window it was about. The menu it came from may be gone.
      if (document.activeElement === document.body) frame.focus({ preventScroll: true })
    }
  }, [frame])

  // What slides under a still pointer on its way was not pointed at.
  const [hasOpened, setHasOpened] = useState(false)
  const point = (part: Pick<Part, 'name'> | Part | null) => {
    if (hasOpened) setPointed(part)
  }
  const [isPresent, safeToRemove] = usePresence()
  // On its way back the window is whole again.
  const marked = isPresent ? (pointed?.name ?? chosen) : null
  const labelled =
    pointed && 'element' in pointed
      ? pointed.element
      : parts.find(part => part.name === marked)?.element
  const labels = useMemo(() => placeLabels(parts), [parts])
  const apart = useMotionValue(0)
  useMotionValueEvent(apart, 'change', value => {
    // The spring takes a while to come to its very end, when nothing seems to move any more.
    if (isPresent && value > 0.97) setHasOpened(true)
  })
  useEffect(() => {
    // A window that is gone, or on its way into the Dock, has no place to come together in.
    const isHere = frame.isConnected && isWindowOpen(frame.dataset.windowId)
    if (isReduced || (!isPresent && !isHere)) {
      apart.jump(isPresent ? 1 : 0)
      if (isPresent) setHasOpened(true)
      else safeToRemove()
      return
    }
    const controls = animate(apart, isPresent ? 1 : 0, {
      ...MOTION_SPRING.smooth,
      visualDuration: isPresent ? OPENING : CLOSING,
      onComplete: () => {
        if (!isPresent) safeToRemove()
      },
    })
    return () => controls.stop()
  }, [apart, frame, isPresent, isReduced, safeToRemove])

  const choose = (name: string) => {
    setChosen(name)
    setPointed(null)
    // Says the name of what was chosen.
    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
  }
  const goBack = () => {
    const from = chosen
    setChosen(null)
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLElement>(`[data-component="${from}"]`)?.focus()
    )
  }

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const panel = panelRef.current
    const focused = document.activeElement
    // What opens on top, such as a menu or Spotlight, has the keyboard and closes by itself.
    const popup = focused?.closest('[role="menu"], [role="dialog"], [role="listbox"]')
    if (!panel || (popup && popup !== panel && !frame.contains(popup))) return
    if (event.key === 'Tab') {
      const stops = [...panel.querySelectorAll<HTMLElement>('button, a[href], ul[tabindex]')]
      const isAtEdge = event.shiftKey
        ? !stops.slice(1).some(stop => stop === focused)
        : focused === stops.at(-1) || !panel.contains(focused)
      if (!isAtEdge) return
      event.preventDefault()
      stops.at(event.shiftKey ? -1 : 0)?.focus()
      return
    }
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    if (chosen) goBack()
    else onClose()
  })
  useEffect(() => {
    // Before the window below hears it.
    const listener = (event: KeyboardEvent) => handleKeyDown(event)
    window.addEventListener('keydown', listener, true)
    return () => window.removeEventListener('keydown', listener, true)
  }, [])

  const fade = {
    type: 'tween' as const,
    ...WINDOW_TRANSITION.fast,
    duration: isReduced ? 0 : 0.16,
  }
  const slide = isReduced ? 0 : 12
  const page = {
    animate: { opacity: 1, x: 0 },
    transition: {
      type: 'tween' as const,
      ...WINDOW_TRANSITION.medium,
      ...(isReduced && { duration: 0 }),
    },
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[var(--z-layer-launcher)]"
      data-slot="made-of"
    >
      <motion.div
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-(--a63-scrim)"
        exit={{ opacity: 0 }}
        initial={{ opacity: 0 }}
        transition={fade}
      />
      <WindowStage
        apart={apart}
        frame={frame}
        marked={marked}
        onPress={onClose}
        parts={parts}
        place={place}
        renderPart={(part, index) => (
          <Outline
            // The names come once the parts stand in their places.
            hasLabel={
              hasOpened &&
              isPresent &&
              (marked === null ? labels.has(part.element) : part.element === labelled)
            }
            isLeaving={!isPresent}
            isMarked={part.name === marked}
            isQuiet={marked !== null || !isPresent}
            // The parts have no name of their own, only a place in the window.
            key={`${part.name}-${index}`}
            onChoose={choose}
            onPoint={point}
            origin={place}
            part={part}
          />
        )}
        room={getRoom(isMobile)}
      />
      <motion.div
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        exit={{ opacity: 0 }}
        initial={{ opacity: 0 }}
        transition={fade}
      >
        <Card
          className={cn(
            'pointer-events-auto absolute flex flex-col overflow-clip',
            isMobile && 'inset-x-2 bottom-[calc(var(--os-launcher-height,3rem)+--spacing(3))] h-2/5'
          )}
          padding="none"
          // eslint-disable-next-line atom63/no-inline-style -- beside the window, wherever that is
          style={isMobile ? undefined : getPanelStyle()}
          variant="glass"
        >
          <div
            aria-label={`What ${title} is made of`}
            className="flex min-h-0 flex-1 flex-col outline-none"
            ref={panelRef}
            role="dialog"
            tabIndex={-1}
          >
            <header className="gap-item p-inset flex shrink-0 items-center pb-2">
              {chosen && (
                <Button
                  aria-label="All components"
                  className="-ms-2"
                  onClick={goBack}
                  shape="round"
                  size="icon-sm"
                  tone="muted"
                  variant="ghost"
                >
                  <Icons.chevronLeft />
                </Button>
              )}
              <div className="min-w-0 flex-1">
                <h2
                  className="truncate text-sm font-semibold outline-none"
                  ref={titleRef}
                  tabIndex={-1}
                >
                  {chosen ? COMPONENT_CATALOG[chosen]?.label : title}
                </h2>
                {!chosen && (
                  <p className="text-muted-foreground text-xs">
                    Made of {components.length}{' '}
                    {components.length === 1 ? 'component' : 'components'}
                  </p>
                )}
              </div>
              <Button
                aria-label="Close"
                className="-me-2"
                onClick={onClose}
                shape="round"
                size="icon-sm"
                tone="muted"
                variant="ghost"
              >
                <Icons.close />
              </Button>
            </header>
            <AnimatePresence initial={false} mode="popLayout">
              {chosen ? (
                <motion.div
                  {...page}
                  className="flex min-h-0 w-full flex-1 flex-col"
                  exit={{ opacity: 0, x: slide }}
                  initial={{ opacity: 0, x: slide }}
                  key="detail"
                >
                  <ComponentDetail name={chosen} part={parts.find(part => part.name === chosen)} />
                </motion.div>
              ) : (
                <motion.div
                  {...page}
                  className="flex min-h-0 w-full flex-1 flex-col"
                  exit={{ opacity: 0, x: -slide }}
                  initial={{ opacity: 0, x: -slide }}
                  key="list"
                >
                  <ScrollArea
                    className="min-h-0 flex-1"
                    orientation="vertical"
                    showScrollbarOnHover
                  >
                    <ul className="px-2 pb-2" ref={listRef}>
                      {components.map(({ count, name }) => (
                        <li key={name}>
                          <Button
                            className="w-full justify-between px-2"
                            data-component={name}
                            onBlur={() => setPointed(null)}
                            onClick={() => choose(name)}
                            onFocus={() => setPointed({ name })}
                            onPointerEnter={() => setPointed({ name })}
                            onPointerLeave={() => setPointed(null)}
                            size="sm"
                            tone="neutral"
                            variant="ghost"
                          >
                            <span className="truncate font-normal">
                              {COMPONENT_CATALOG[name]?.label}
                            </span>
                            {count > 1 && (
                              <span className="text-muted-foreground font-normal tabular-nums">
                                {count}
                              </span>
                            )}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </motion.div>
              )}
            </AnimatePresence>
            <footer className="px-inset border-border shrink-0 border-t py-3">
              {/* It may be used while the parts are still on their way, which ends the way. */}
              <SpreadSlider apart={apart} onUse={() => setHasOpened(true)} />
              <div aria-hidden className="text-muted-foreground flex justify-between text-xs">
                <span>Together</span>
                <span>Apart</span>
              </div>
            </footer>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
