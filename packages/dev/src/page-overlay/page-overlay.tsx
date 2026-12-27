/* eslint-disable atom63/no-inline-style -- every style here is geometry measured from the page at runtime; colours live in styles.css */
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

import type { Box } from '../hover-inspector/measure'
import { clipAround, measureMarks, scanPage, type Mark, type MeasuredMark } from './scan'

export type PageOverlayProps = {
  /** A selector whose matches, and everything inside them, are never marked. */
  ignore?: string
  /** Mark grids with their columns, and flex containers. */
  layout: boolean
  /** Mark page regions, centred containers and sections, with their names. */
  structure: boolean
}

type Drawn = { clipPath?: string; marks: MeasuredMark[] }

const LAYER = '.a63-dev-layer'
const RESCAN_MS = 250

function boxStyle(box: Box): CSSProperties {
  return { height: box.height, left: box.left, top: box.top, width: box.width }
}

const isLayer = (node: Node) => node instanceof Element && node.closest(LAYER) !== null

/** Whether a mutation is only the debug layers drawing themselves. */
function isOwnMutation({ addedNodes, removedNodes, target }: MutationRecord): boolean {
  const moved = [...addedNodes, ...removedNodes]
  return isLayer(target) || (moved.length > 0 && moved.every(isLayer))
}

/**
 * Marks the layout and the structure of the whole page. It observes the page only while mounted,
 * so render it only while one of the two is on.
 */
export function PageOverlay({ ignore, layout, structure }: PageOverlayProps) {
  const [{ clipPath, marks }, setDrawn] = useState<Drawn>({ marks: [] })

  useEffect(() => {
    let found: Mark[] | null = null
    let frame = 0
    let rescan: number | undefined

    const draw = () => {
      frame = 0
      found ??= scanPage({ ignore, layout, structure })
      setDrawn({ clipPath: clipAround(ignore), marks: measureMarks(found) })
    }

    const schedule = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(draw)
      }
    }

    const scheduleScan = () => {
      rescan ??= window.setTimeout(() => {
        rescan = undefined
        found = null
        schedule()
      }, RESCAN_MS)
    }

    const observer = new MutationObserver(records => {
      const changes = records.filter(record => !isOwnMutation(record))
      if (changes.some(({ attributeName }) => attributeName !== 'style')) {
        scheduleScan()
      } else if (changes.length > 0) {
        // Only inline styles, such as a window being dragged: the same elements, moved.
        schedule()
      }
    })
    observer.observe(document.body, {
      attributeFilter: ['class', 'data-state', 'hidden', 'open', 'style'],
      attributes: true,
      childList: true,
      subtree: true,
    })

    // Capture catches nested scrollers and the ends of transitions anywhere on the page.
    const passive = { capture: true, passive: true }
    window.addEventListener('scroll', schedule, passive)
    window.addEventListener('transitionend', scheduleScan, passive)
    window.addEventListener('animationend', scheduleScan, passive)
    window.addEventListener('resize', scheduleScan)
    schedule()

    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
      window.clearTimeout(rescan)
      window.removeEventListener('scroll', schedule, passive)
      window.removeEventListener('transitionend', scheduleScan, passive)
      window.removeEventListener('animationend', scheduleScan, passive)
      window.removeEventListener('resize', scheduleScan)
    }
  }, [ignore, layout, structure])

  return createPortal(
    <div aria-hidden="true" className="a63-dev-layer" style={{ clipPath }}>
      {marks.map(({ box, columns, id, kind }) => (
        <div key={id}>
          <div data-mark={kind} style={boxStyle(box)} />
          {columns.map(column => (
            <div data-mark="column" key={column.left} style={boxStyle(column)} />
          ))}
        </div>
      ))}
      {marks.map(({ box, id, kind, label, labelOutside }) =>
        label ? (
          <div
            data-mark-label={kind}
            data-outside={labelOutside || undefined}
            key={id}
            style={boxStyle(box)}
          >
            <span className="text-2xs font-mono" data-chip="name">
              {label}
            </span>
          </div>
        ) : null
      )}
    </div>,
    document.body
  )
}
