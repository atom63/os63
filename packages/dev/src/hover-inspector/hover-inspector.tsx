/* eslint-disable atom63/no-inline-style -- every style here is geometry measured from the page at runtime; colours live in styles.css */
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

import { clipAround } from '../page-overlay/scan'
import { measureElement, type Box, type Sides, type ElementMeasurement } from './measure'

export type HoverInspectorProps = {
  /** A selector whose matches, and everything inside them, are never measured. */
  ignore?: string
  /** Show the element's name, size, layout, type and radius on a card beside it. */
  info: boolean
  /** Draw the element's box model with every side in px. */
  spacing: boolean
}

/** `clipPath` cuts the ignored panels out, since a measured element can reach under one. */
type Drawn = { clipPath?: string; measured: ElementMeasurement }

function boxStyle(box: Box): CSSProperties {
  return { height: box.height, left: box.left, top: box.top, width: box.width }
}

function bandStyle(sides: Sides): CSSProperties {
  return { borderWidth: `${sides.top}px ${sides.right}px ${sides.bottom}px ${sides.left}px` }
}

function SpacingBands({ measured }: { measured: ElementMeasurement }) {
  const { border, chips, gaps, margin, outer, padding } = measured

  return (
    <>
      <div data-band="margin" style={{ ...boxStyle(outer), ...bandStyle(margin) }}>
        <div data-band="border" style={bandStyle(border)}>
          <div data-band="padding" style={bandStyle(padding)}>
            <div data-band="content" />
          </div>
        </div>
      </div>

      {gaps.map(gap => (
        <div
          data-band="gap"
          key={`${gap.left}:${gap.top}:${gap.width}:${gap.height}`}
          style={boxStyle(gap)}
        />
      ))}

      {gaps.map(gap => (
        <div
          className="text-2xs font-mono"
          data-chip="value"
          key={`${gap.left}:${gap.top}:${gap.width}:${gap.height}`}
          style={{ left: gap.left + gap.width / 2, top: gap.top + gap.height / 2 }}
        >
          {gap.label}
        </div>
      ))}

      {chips.map(chip => (
        <div
          className="text-2xs font-mono"
          data-chip="value"
          key={chip.id}
          style={{ left: chip.x, top: chip.y }}
        >
          {chip.label}
        </div>
      ))}
    </>
  )
}

/**
 * Shows the element under the pointer: its box model, a card about it, or both.
 * It listens only while mounted, so render it only while the tool is on.
 */
export function HoverInspector({ ignore, info, spacing }: HoverInspectorProps) {
  const [drawn, setDrawn] = useState<Drawn | null>(null)

  useEffect(() => {
    const root = document.documentElement
    let target: Element | null = null
    let frame = 0

    const measure = () => {
      frame = 0
      if (!target?.isConnected) {
        target = null
      }
      setDrawn(target ? { clipPath: clipAround(ignore), measured: measureElement(target) } : null)
    }

    const schedule = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(measure)
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      const next = event.target instanceof Element ? event.target : null
      const skipped = next === root || (ignore !== undefined && next?.closest(ignore))
      target = skipped ? null : next
      schedule()
    }

    const handlePointerLeave = () => {
      target = null
      schedule()
    }

    // Capture catches nested scrollers too: scroll events do not bubble.
    const scrollOptions = { capture: true, passive: true }
    document.addEventListener('pointermove', handlePointerMove, { passive: true })
    root.addEventListener('pointerleave', handlePointerLeave)
    window.addEventListener('scroll', schedule, scrollOptions)
    window.addEventListener('resize', schedule)

    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('pointermove', handlePointerMove)
      root.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('scroll', schedule, scrollOptions)
      window.removeEventListener('resize', schedule)
    }
  }, [ignore])

  if (!drawn) {
    return null
  }

  const { clipPath, measured } = drawn
  const { alignX, alignY, label, rows, x, y } = measured.info

  return createPortal(
    <div aria-hidden="true" className="a63-dev-layer">
      <div className="absolute inset-0" style={{ clipPath }}>
        {spacing ? (
          <SpacingBands measured={measured} />
        ) : (
          <div data-mark="target" style={boxStyle(measured.box)} />
        )}
      </div>

      {info ? (
        <div
          className="text-2xs font-mono"
          data-align-x={alignX}
          data-align-y={alignY}
          data-chip="info"
          style={{ left: x, top: y }}
        >
          <div>{label}</div>
          {rows.map(row => (
            <div key={row.label}>
              <span data-row-label="">{row.label}</span> {row.value}
            </div>
          ))}
        </div>
      ) : null}
    </div>,
    document.body
  )
}
