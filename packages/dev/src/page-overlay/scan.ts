import { formatPx, type Box } from '../hover-inspector/measure'

export type MarkKind = 'container' | 'flex' | 'grid' | 'page' | 'section'

export type Mark = {
  element: Element
  kind: MarkKind
  /** False for `pointer-events: none`, where a hit test cannot tell whether it is covered. */
  testable: boolean
}

export type MeasuredMark = {
  box: Box
  /** The columns of a grid, in viewport coordinates. */
  columns: Box[]
  id: string
  kind: MarkKind
  label: string | null
  /** The name sits beside the box, in the gutter, rather than over its content. */
  labelOutside: boolean
}

export type ScanOptions = { ignore?: string; layout: boolean; structure: boolean }

/** The regions a page is made of, and the parts inside them. */
const PAGE = 'header, main, nav, aside, footer'
const SECTION = 'section, article'
/** A `<header>` in a card or a `<footer>` in an article belongs to that part, not to the page. */
const NESTED_REGION = 'main header, main footer, section header, section footer, article header'
const MIN_CONTAINER_WIDTH = 320
const MAX_MARKS = 400
/** Room for `container 1280` left of the box. */
const LABEL_GUTTER = 104

function isShown(element: Element): boolean {
  // Older engines and jsdom have no checkVisibility.
  return element.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true
}

/** A box held to a maximum width and centred in its parent, such as `mx-auto max-w-xl`. */
function isContainer(element: Element, style: CSSStyleDeclaration): boolean {
  if (!style.maxWidth.endsWith('px') || element.childElementCount === 0) {
    return false
  }
  if (style.position === 'absolute' || style.position === 'fixed') {
    return false
  }
  const rect = element.getBoundingClientRect()
  const parent = element.parentElement?.getBoundingClientRect()
  return (
    parent !== undefined &&
    rect.width >= MIN_CONTAINER_WIDTH &&
    Math.abs(rect.left - parent.left - (parent.right - rect.right)) <= 1
  )
}

/** Finds what to mark. Reads the style of every element, so run it on change, not every frame. */
export function scanPage({ ignore, layout, structure }: ScanOptions): Mark[] {
  const marks: Mark[] = []
  /** Width of the closest container above each container: the same width again adds nothing. */
  const containers = new Map<Element, number>()

  for (const element of document.body.querySelectorAll('*')) {
    if (marks.length >= MAX_MARKS) {
      break
    }
    if (element instanceof SVGElement || element.closest('.a63-dev-layer')) {
      continue
    }
    if ((ignore !== undefined && element.closest(ignore)) || !isShown(element)) {
      continue
    }
    const style = window.getComputedStyle(element)
    const testable = style.pointerEvents !== 'none'

    if (layout) {
      if (style.display === 'grid' || style.display === 'inline-grid') {
        marks.push({ element, kind: 'grid', testable })
      } else if (style.display === 'flex' && element.childElementCount > 1) {
        marks.push({ element, kind: 'flex', testable })
      }
    }

    if (structure) {
      if (element.matches(SECTION)) {
        marks.push({ element, kind: 'section', testable })
      } else if (element.matches(PAGE) && !element.matches(NESTED_REGION)) {
        marks.push({ element, kind: 'page', testable })
      }
      if (isContainer(element, style)) {
        const { width } = element.getBoundingClientRect()
        let above = element.parentElement
        while (above && !containers.has(above)) {
          above = above.parentElement
        }
        containers.set(element, width)
        if (!above || Math.abs((containers.get(above) ?? 0) - width) > 1) {
          marks.push({ element, kind: 'container', testable })
        }
      }
    }
  }

  return marks
}

/** Whether something else, such as a window on top, hides the element at every point tested. */
function isCovered(element: Element, rect: DOMRect): boolean {
  // jsdom has no hit testing.
  if (typeof document.elementFromPoint !== 'function') {
    return false
  }
  const left = Math.max(rect.left, 0) + 2
  const right = Math.min(rect.right, window.innerWidth) - 2
  const top = Math.max(rect.top, 0) + 2
  const bottom = Math.min(rect.bottom, window.innerHeight) - 2
  const points = [
    [(left + right) / 2, (top + bottom) / 2],
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ] as const

  return points.every(([x, y]) => {
    const hit = document.elementFromPoint(x, y)
    return hit !== null && !element.contains(hit) && !hit.contains(element)
  })
}

/** `[start] 100px 200px [end]` as numbers; empty for a grid with no resolved columns. */
export function parseTracks(template: string): number[] {
  return template
    .replaceAll(/\[[^\]]*\]/g, ' ')
    .split(/\s+/)
    .filter(track => track.endsWith('px'))
    .map(track => Number.parseFloat(track))
    .filter(width => width > 0)
}

function measureColumns(element: Element, rect: DOMRect): Box[] {
  const style = window.getComputedStyle(element)
  const tracks = parseTracks(style.gridTemplateColumns)
  if (tracks.length < 2) {
    return []
  }

  const px = (value: string) => Number.parseFloat(value) || 0
  const startEdge = rect.left + px(style.borderLeftWidth) + px(style.paddingLeft)
  const endEdge = rect.right - px(style.borderRightWidth) - px(style.paddingRight)
  const top = rect.top + px(style.borderTopWidth) + px(style.paddingTop)
  const bottom = rect.bottom - px(style.borderBottomWidth) - px(style.paddingBottom)

  const available = endEdge - startEdge
  const columnGap = style.columnGap.endsWith('%')
    ? (px(style.columnGap) / 100) * available
    : px(style.columnGap)
  const used = tracks.reduce((sum, width) => sum + width, 0) + columnGap * (tracks.length - 1)
  const free = available - used

  let offset = 0
  if (style.justifyContent.includes('center')) {
    offset = free / 2
  } else if (style.justifyContent.includes('end')) {
    offset = free
  }

  return tracks.map(width => {
    const left = style.direction === 'rtl' ? endEdge - offset - width : startEdge + offset
    offset += width + columnGap
    return { height: Math.max(0, bottom - top), left, top, width }
  })
}

function labelOf({ element, kind }: Mark, rect: DOMRect, columns: readonly Box[]): string | null {
  switch (kind) {
    case 'container':
      return `container ${formatPx(rect.width)}`
    case 'grid':
      return columns.length > 0 ? `${columns.length} columns` : null
    case 'flex':
      return null
    default:
      return element.localName
  }
}

/** Reads layout: call it only from a `requestAnimationFrame` callback. */
export function measureMarks(marks: readonly Mark[]): MeasuredMark[] {
  const measured: MeasuredMark[] = []
  /** A column of containers on the same lines is named once, at the top. */
  const named = new Set<string>()

  for (const [index, mark] of marks.entries()) {
    const rect = mark.element.getBoundingClientRect()
    const onScreen =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth
    if (!onScreen || (mark.testable && isCovered(mark.element, rect))) {
      continue
    }
    const columns = mark.kind === 'grid' ? measureColumns(mark.element, rect) : []
    const lines = `${Math.round(rect.left)}:${Math.round(rect.width)}`
    const repeated = mark.kind === 'container' && named.has(lines)
    if (mark.kind === 'container') {
      named.add(lines)
    }
    measured.push({
      box: { height: rect.height, left: rect.left, top: rect.top, width: rect.width },
      columns,
      id: `${mark.kind}-${index}`,
      kind: mark.kind,
      label: repeated ? null : labelOf(mark, rect, columns),
      labelOutside: mark.kind === 'container' && rect.left >= LABEL_GUTTER,
    })
  }

  return measured
}

/** The page without the panel that holds the switches, as a clip path; undefined when it is closed. */
export function clipAround(ignore: string | undefined): string | undefined {
  const matches = ignore === undefined ? [] : [...document.querySelectorAll(ignore)]
  // Even-odd: a hole inside a hole would be painted again, so keep only the outermost.
  const holes = matches.filter(match => !matches.some(at => at !== match && at.contains(match)))
  if (holes.length === 0) {
    return undefined
  }
  const cut = holes.map(hole => {
    const { bottom, left, right, top } = hole.getBoundingClientRect()
    return `M${left} ${top}H${right}V${bottom}H${left}Z`
  })
  return `path(evenodd, "M0 0H${window.innerWidth}V${window.innerHeight}H0Z${cut.join('')}")`
}
