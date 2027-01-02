import { motion, type MotionValue, useMotionValue, useTransform } from 'motion/react'
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'
import { cn } from '../../core/cn'
import { buildLayers, type Layer } from './build-layers'
import type { Part, PartRect } from './find-parts'

/** How far one depth stands in front of the last, and how the window turns to show it. */
const GAP = 52
const PITCH = 6
const YAW = -34
const PERSPECTIVE = 2400
/** How much of the free room the turned window takes. */
const FILL = 0.88
/** Degrees for each px the pointer moves, and how far it can turn. */
const TURN = 0.25
const MAX_PITCH = 60
const MAX_YAW = 75
/** Larger names would cover the parts of a small window. */
const MAX_LABEL_SCALE = 1.6
/** A press that moves less than this is a click. */
const CLICK_DISTANCE = 4
/** How long it stands still before it is drawn again at the size it has come to. */
const REST_MS = 120

/** It has no ground of its own to speak of, and would be lost on the wallpaper. */
export const isSmall = ({ rect }: Part) => rect.height < 64

/** What has no corners of its own only holds others. */
const hasGround = (part: Part) => isSmall(part) && part.radius !== '0px'

/** Names are still to be read when the window has become small. */
const getLabelScale = (apart: number, fit: number) =>
  Math.min(MAX_LABEL_SCALE, 1 / (1 + (fit - 1) * apart))

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))

function hideWindow(frame: HTMLElement): (() => void) | undefined {
  const original = frame.firstElementChild
  if (!(original instanceof HTMLElement)) return
  original.style.clipPath = 'inset(100%)'
  return () => {
    original.style.clipPath = ''
  }
}

interface PlaneProps {
  apart: MotionValue<number>
  children: ReactNode
  /** Where it stands from the parts that are pointed at. Those in front of them let them through. */
  quiet: 'behind' | 'front' | null
  layer: Layer
  origin: PartRect
  parts: readonly Part[]
  /** How many layers it stands in front of the middle one. */
  step: number
}

function Plane({ apart, children, layer, origin, parts, quiet, step }: PlaneProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const z = useTransform(apart, value => step * GAP * value)
  useLayoutEffect(() => {
    hostRef.current?.replaceChildren(layer.element)
    layer.restoreScroll()
  }, [layer])
  return (
    <motion.div
      // While it moves, its picture is kept. Drawing the text again for each frame is most of the work.
      className="pointer-events-none absolute inset-0 group-data-moving/stage:will-change-transform"
      data-slot="made-of-layer"
      // eslint-disable-next-line atom63/no-inline-style -- how far it stands in front
      style={{ z }}
    >
      {parts.filter(hasGround).map(({ radius, rect }, index) => (
        <div
          className={cn(
            'bg-background duration-fast absolute transition-opacity',
            quiet === null ? 'opacity-80' : 'opacity-20'
          )}
          key={index}
          // eslint-disable-next-line atom63/no-inline-style -- the part's own place, measured
          style={{
            borderRadius: radius,
            height: rect.height,
            left: rect.x - origin.x,
            top: rect.y - origin.y,
            width: rect.width,
          }}
        />
      ))}
      <div
        aria-hidden
        className={cn(
          'duration-fast absolute inset-0 transition-[opacity,filter]',
          // It follows the shapes of the parts, which a box shadow cannot. The window has one of its own.
          layer.depth > 0 &&
            'filter-[drop-shadow(0_6px_10px_color-mix(in_oklch,var(--a63-shadow-color)_20%,transparent))]',
          quiet === 'front' && 'opacity-20',
          quiet === 'behind' && 'brightness-60'
        )}
        inert
        ref={hostRef}
      />
      {children}
    </motion.div>
  )
}

interface WindowStageProps {
  /** 0 is the window as it stands, 1 its parts as far from each other as they go. */
  apart: MotionValue<number>
  frame: HTMLElement
  marked: string | null
  onPress: () => void
  parts: readonly Part[]
  /** The free room it turns in. */
  room: PartRect
  place: PartRect
  renderPart: (part: Part, index: number) => ReactNode
}

/** The window, taken apart into the components it is made of. Drag to look at it from another side. */
export function WindowStage({
  apart,
  frame,
  marked,
  onPress,
  parts,
  place,
  renderPart,
  room,
}: WindowStageProps) {
  const layers = useMemo(() => {
    const source = frame.querySelector<HTMLElement>('[data-slot="window"]')
    return source ? buildLayers(source, parts) : []
  }, [frame, parts])

  // The copies stand in for the window. It keeps its place, which the parts are measured by.
  useLayoutEffect(() => {
    return layers.length === 0 ? undefined : hideWindow(frame)
  }, [frame, layers])

  const turnX = useMotionValue(0)
  const turnY = useMotionValue(0)
  const turned = {
    height: place.height + place.width * Math.sin((PITCH * Math.PI) / 180),
    width: place.width * Math.cos((YAW * Math.PI) / 180) + layers.length * GAP,
  }
  const fit = Math.min(1, (room.width * FILL) / turned.width, (room.height * FILL) / turned.height)
  const transform = useTransform(
    [apart, turnX, turnY],
    ([at = 0, pitch = 0, yaw = 0]: number[]) => {
      const x = (room.x + room.width / 2 - place.x - place.width / 2) * at
      const y = (room.y + room.height / 2 - place.y - place.height / 2) * at
      const scale = 1 + (fit - 1) * at
      return `translate(${x}px, ${y}px) perspective(${PERSPECTIVE}px) scale(${scale}) rotateX(${(PITCH + pitch) * at}deg) rotateY(${(YAW + yaw) * at}deg)`
    }
  )

  const vars = {
    '--made-of-label-scale': getLabelScale(1, fit),
    // What is in the window asks its frame for these.
    '--os63-window-end': frame.style.getPropertyValue('--os63-window-end'),
    '--os63-window-start': frame.style.getPropertyValue('--os63-window-start'),
  }

  const stageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let rest: ReturnType<typeof setTimeout> | undefined
    const settle = () => {
      stageRef.current?.removeAttribute('data-moving')
      // Only now, as another size on the way would have the layers drawn again for each frame.
      const scale = getLabelScale(apart.get(), fit)
      stageRef.current?.style.setProperty('--made-of-label-scale', `${scale}`)
    }
    const stop = transform.on('change', () => {
      stageRef.current?.setAttribute('data-moving', '')
      clearTimeout(rest)
      rest = setTimeout(settle, REST_MS)
    })
    return () => {
      stop()
      clearTimeout(rest)
    }
  }, [apart, fit, transform])

  const markedDepths = parts.filter(part => part.name === marked).map(part => part.depth)
  const getQuiet = (depth: number) => {
    if (markedDepths.length === 0 || markedDepths.includes(depth)) return null
    return depth < Math.min(...markedDepths) ? 'behind' : 'front'
  }

  const drag = useRef<{ hasMoved: boolean; pitch: number; x: number; y: number; yaw: number }>(null)
  const startDrag = (event: ReactPointerEvent) => {
    drag.current = {
      hasMoved: false,
      pitch: turnX.get(),
      x: event.clientX,
      y: event.clientY,
      yaw: turnY.get(),
    }
  }
  const turn = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current
    if (!start || event.buttons === 0) return
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (!start.hasMoved && Math.hypot(x, y) < CLICK_DISTANCE) return
    if (!start.hasMoved) event.currentTarget.setPointerCapture(event.pointerId)
    start.hasMoved = true
    turnX.set(clamp(PITCH + start.pitch - y * TURN, MAX_PITCH) - PITCH)
    turnY.set(clamp(YAW + start.yaw + x * TURN, MAX_YAW) - YAW)
  }

  return (
    <div
      className="pointer-events-auto absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
      data-slot="made-of-backdrop"
      onClickCapture={event => {
        if (!drag.current?.hasMoved) return
        event.stopPropagation()
        event.preventDefault()
      }}
      onPointerDown={startDrag}
      onPointerMove={turn}
      onClick={event => {
        if (event.target === event.currentTarget) onPress()
      }}
      role="presentation"
    >
      <motion.div
        className="group/stage pointer-events-none absolute transform-3d"
        data-window-phone={frame.dataset.windowPhone}
        ref={stageRef}
        // eslint-disable-next-line atom63/no-inline-style -- the window's own place, measured
        style={{
          ...vars,
          height: place.height,
          left: place.x,
          top: place.y,
          transform,
          width: place.width,
        }}
      >
        {layers.map((layer, index) => {
          const own = parts.filter(part => part.depth === layer.depth)
          return (
            <Plane
              apart={apart}
              key={layer.depth}
              layer={layer}
              origin={place}
              parts={own}
              quiet={getQuiet(layer.depth)}
              step={index - (layers.length - 1) / 2}
            >
              {own.map(part => renderPart(part, parts.indexOf(part)))}
            </Plane>
          )
        })}
      </motion.div>
    </div>
  )
}
