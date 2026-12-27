export type Box = { height: number; left: number; top: number; width: number }

export type Sides = { bottom: number; left: number; right: number; top: number }

export type SpacingChip = { id: string; label: string; x: number; y: number }

export type GapBand = Box & { label: string }

/** One line of the Info card, such as `Radius 12`. */
export type InfoRow = { label: string; value: string }

export type InfoCard = {
  /** Which corner of the chip sits at `x`, `y`. */
  alignX: 'left' | 'right'
  alignY: 'above' | 'below'
  /** The element, such as `div.card · 300 × 100`. */
  label: string
  rows: InfoRow[]
  x: number
  y: number
}

export type ElementMeasurement = {
  /** The border box, in viewport coordinates. */
  box: Box
  border: Sides
  chips: SpacingChip[]
  gaps: GapBand[]
  info: InfoCard
  margin: Sides
  /** The margin box, in viewport coordinates. */
  outer: Box
  padding: Sides
}

const FLEX_OR_GRID = /(flex|grid)/
const GAP_TOLERANCE = 1.5
const MAX_GAP_BANDS = 120
const MAX_GAP_CHILDREN = 60
const MIN_OVERLAP = 1
/** Room for the name line with its padding and offset; each row under it adds one line. */
const INFO_ROOM = 26
const INFO_ROW_HEIGHT = 16
const INFO_OFFSET = 4

function toPx(value: string): number {
  return Math.max(0, Number.parseFloat(value) || 0)
}

/** A gap keeps its percentage in the computed style, so resolve it against the content box. */
function gapToPx(value: string, contentSize: number): number {
  return value.endsWith('%') ? (toPx(value) / 100) * contentSize : toPx(value)
}

/** One decimal at most: `12`, `7.5`. */
export function formatPx(value: number): string {
  return String(Math.round(value * 10) / 10)
}

/** The bands between neighbours that sit exactly one column gap or one row gap apart. */
export function findGapBands(rects: readonly Box[], columnGap: number, rowGap: number): GapBand[] {
  const bands: GapBand[] = []
  const visible = rects.filter(rect => rect.width > 0 && rect.height > 0)

  for (const a of visible) {
    const aRight = a.left + a.width
    const aBottom = a.top + a.height

    for (const b of visible) {
      if (a === b) {
        continue
      }

      const top = Math.max(a.top, b.top)
      const overlapY = Math.min(aBottom, b.top + b.height) - top
      if (
        columnGap > 0 &&
        overlapY > MIN_OVERLAP &&
        Math.abs(b.left - (aRight + columnGap)) < GAP_TOLERANCE
      ) {
        bands.push({
          height: overlapY,
          label: formatPx(columnGap),
          left: aRight,
          top,
          width: columnGap,
        })
      }

      const left = Math.max(a.left, b.left)
      const overlapX = Math.min(aRight, b.left + b.width) - left
      if (
        rowGap > 0 &&
        overlapX > MIN_OVERLAP &&
        Math.abs(b.top - (aBottom + rowGap)) < GAP_TOLERANCE
      ) {
        bands.push({ height: rowGap, label: formatPx(rowGap), left, top: aBottom, width: overlapX })
      }

      if (bands.length >= MAX_GAP_BANDS) {
        return bands.slice(0, MAX_GAP_BANDS)
      }
    }
  }

  return bands
}

function measureGaps(element: Element, style: CSSStyleDeclaration, content: Box): GapBand[] {
  if (!FLEX_OR_GRID.test(style.display)) {
    return []
  }

  const columnGap = gapToPx(style.columnGap, content.width)
  const rowGap = gapToPx(style.rowGap, content.height)
  if (columnGap === 0 && rowGap === 0) {
    return []
  }

  const rects: Box[] = []
  for (const child of element.children) {
    const rect = child.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      rects.push(rect)
    }
    if (rects.length === MAX_GAP_CHILDREN) {
      break
    }
  }

  return findGapBands(rects, columnGap, rowGap)
}

/** `Geist, sans-serif` or `"Geist Mono", monospace` as the first family's name. */
function firstFamily(fontFamily: string): string {
  return (fontFamily.split(',')[0] ?? '').trim().replaceAll(/["']/g, '')
}

function describeLayout(style: CSSStyleDeclaration): string {
  const parts = [style.display]
  if (/flex/.test(style.display) && style.flexDirection.startsWith('column')) {
    parts.push('column')
  }
  if (style.position !== 'static' && style.position !== '') {
    parts.push(style.position)
  }
  return parts.join(' · ')
}

function describeElement(element: Element, style: CSSStyleDeclaration): InfoRow[] {
  const rows: InfoRow[] = [{ label: 'Layout', value: describeLayout(style) }]

  const hasText = [...element.childNodes].some(
    node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
  )
  if (hasText) {
    const size = formatPx(toPx(style.fontSize))
    const lineHeight = toPx(style.lineHeight)
    rows.push({
      label: 'Type',
      value: `${firstFamily(style.fontFamily)} ${size}${lineHeight > 0 ? `/${formatPx(lineHeight)}` : ''} · ${style.fontWeight}`,
    })
  }

  if (/[1-9]/.test(style.borderRadius)) {
    rows.push({ label: 'Radius', value: style.borderRadius.replaceAll('px', '') })
  }
  return rows
}

function placeInfo(label: string, rows: InfoRow[], outer: Box, rect: DOMRect): InfoCard {
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = window.innerHeight
  const outerBottom = outer.top + outer.height
  const room = INFO_ROOM + rows.length * INFO_ROW_HEIGHT

  // Hang from the edge nearer the middle of the page, so a long name stays on screen.
  const alignX = rect.left > viewportWidth / 2 ? 'right' : 'left'
  const x =
    alignX === 'right'
      ? Math.min(rect.right, viewportWidth - INFO_OFFSET)
      : Math.max(rect.left, INFO_OFFSET)
  const card = { alignX, label, rows, x } as const

  if (outer.top >= room) {
    return { ...card, alignY: 'above', y: outer.top - INFO_OFFSET }
  }
  if (outerBottom + room <= viewportHeight) {
    return { ...card, alignY: 'below', y: outerBottom + INFO_OFFSET }
  }
  // Taller than the viewport: neither side has room, so sit inside the visible top edge.
  return { ...card, alignY: 'below', y: Math.max(outer.top, 0) + INFO_OFFSET }
}

/** Reads layout: call it only from a `requestAnimationFrame` callback. */
export function measureElement(element: Element): ElementMeasurement {
  const rect = element.getBoundingClientRect()
  const style = window.getComputedStyle(element)

  const margin: Sides = {
    bottom: toPx(style.marginBottom),
    left: toPx(style.marginLeft),
    right: toPx(style.marginRight),
    top: toPx(style.marginTop),
  }
  const border: Sides = {
    bottom: toPx(style.borderBottomWidth),
    left: toPx(style.borderLeftWidth),
    right: toPx(style.borderRightWidth),
    top: toPx(style.borderTopWidth),
  }
  const padding: Sides = {
    bottom: toPx(style.paddingBottom),
    left: toPx(style.paddingLeft),
    right: toPx(style.paddingRight),
    top: toPx(style.paddingTop),
  }

  const outer: Box = {
    height: rect.height + margin.top + margin.bottom,
    left: rect.left - margin.left,
    top: rect.top - margin.top,
    width: rect.width + margin.left + margin.right,
  }
  const content: Box = {
    height: rect.height - border.top - border.bottom - padding.top - padding.bottom,
    left: rect.left + border.left + padding.left,
    top: rect.top + border.top + padding.top,
    width: rect.width - border.left - border.right - padding.left - padding.right,
  }

  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const sides = [
    { id: 'margin-top', value: margin.top, x: centerX, y: rect.top - margin.top / 2 },
    { id: 'margin-right', value: margin.right, x: rect.right + margin.right / 2, y: centerY },
    { id: 'margin-bottom', value: margin.bottom, x: centerX, y: rect.bottom + margin.bottom / 2 },
    { id: 'margin-left', value: margin.left, x: rect.left - margin.left / 2, y: centerY },
    {
      id: 'padding-top',
      value: padding.top,
      x: centerX,
      y: rect.top + border.top + padding.top / 2,
    },
    {
      id: 'padding-right',
      value: padding.right,
      x: rect.right - border.right - padding.right / 2,
      y: centerY,
    },
    {
      id: 'padding-bottom',
      value: padding.bottom,
      x: centerX,
      y: rect.bottom - border.bottom - padding.bottom / 2,
    },
    {
      id: 'padding-left',
      value: padding.left,
      x: rect.left + border.left + padding.left / 2,
      y: centerY,
    },
  ]

  const firstClass = element.classList.item(0)
  const name = firstClass ? `${element.localName}.${firstClass}` : element.localName

  return {
    border,
    box: { height: rect.height, left: rect.left, top: rect.top, width: rect.width },
    chips: sides
      .filter(side => side.value > 0)
      .map(({ id, value, x, y }) => ({ id, label: formatPx(value), x, y })),
    gaps: measureGaps(element, style, content),
    info: placeInfo(
      `${name} · ${formatPx(rect.width)} × ${formatPx(rect.height)}`,
      describeElement(element, style),
      outer,
      rect
    ),
    margin,
    outer,
    padding,
  }
}
