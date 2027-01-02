interface ScrollOffset {
  index: number
  left: number
  top: number
}

/** Where an element and all in it lie, from the top of the window, and the room it takes. */
interface Extent {
  bottom: number
  height: number
  /** Whether an empty box of its size can stand in for it. */
  isBox: boolean
  top: number
  width: number
}

/**
 * A picture of a window for its place in the Dock: a copy of its page elements, which costs no
 * rendering to an image and stays sharp at every size.
 */
export interface WindowSnapshot {
  element: HTMLElement
  /** In the order of the elements. */
  extents: readonly Extent[]
  height: number
  /** What is scrolled, by its place among the elements. Only an element on the page can say so itself. */
  offsets: readonly ScrollOffset[]
  /** Puts back what a copy forgets. Call it once the copy is on the page. */
  restoreScroll: () => void
  width: number
}

const snapshots = new Map<string, WindowSnapshot>()

export const getWindowSnapshot = (windowId: string) => snapshots.get(windowId)

export const dropWindowSnapshot = (windowId: string) => snapshots.delete(windowId)

/** What must not be on the page twice, or would start again in a copy. */
function clean(element: Element): void {
  // Ids inside a drawing are how its parts find each other.
  if (!element.closest('svg')) element.removeAttribute('id')
  // Two radio buttons of one name cannot both be on.
  element.removeAttribute('name')
  element.removeAttribute('autofocus')
  if (element.matches('iframe, audio, video, object, embed')) {
    const blank = document.createElement('div')
    blank.className = element.className
    blank.setAttribute('style', element.getAttribute('style') ?? '')
    element.replaceWith(blank)
  }
}

const readOffsets = (source: HTMLElement): ScrollOffset[] =>
  [source, ...source.querySelectorAll('*')].flatMap(({ scrollLeft, scrollTop }, index) =>
    scrollTop > 0 || scrollLeft > 0 ? [{ index, left: scrollLeft, top: scrollTop }] : []
  )

/** What takes its own room, so that leaving out what is inside it moves nothing around it. */
const BOX_DISPLAYS = new Set(['block', 'flex', 'flow-root', 'grid'])

function readExtents(source: HTMLElement): Extent[] {
  const extents: Extent[] = []
  const start = source.getBoundingClientRect().top
  const visit = (element: Element): Extent => {
    const { bottom, height, top, width } = element.getBoundingClientRect()
    const extent: Extent = {
      bottom: bottom - start,
      height,
      isBox: BOX_DISPLAYS.has(getComputedStyle(element).display),
      top: top - start,
      width,
    }
    extents.push(extent)
    for (const child of element.children) {
      const inner = visit(child)
      extent.bottom = Math.max(extent.bottom, inner.bottom)
      extent.top = Math.min(extent.top, inner.top)
    }
    return extent
  }
  visit(source)
  return extents
}

/** Copies a window as it stands on the page now. */
export function copyWindow(source: HTMLElement): WindowSnapshot {
  const offsets = readOffsets(source)

  const element = source.cloneNode(true) as HTMLElement
  const originals = [source, ...source.querySelectorAll('*')]
  const copies = [element, ...element.querySelectorAll('*')]
  for (const [index, original] of originals.entries()) {
    const copy = copies[index]
    if (original instanceof HTMLCanvasElement && copy instanceof HTMLCanvasElement) {
      if (original.width > 0 && original.height > 0) {
        copy.getContext('2d')?.drawImage(original, 0, 0)
      }
    }
    if (original instanceof HTMLTextAreaElement && copy instanceof HTMLTextAreaElement) {
      copy.value = original.value
    }
    if (original instanceof HTMLInputElement && copy instanceof HTMLInputElement) {
      copy.value = original.value
    }
  }
  for (const copy of copies) clean(copy)

  return {
    element,
    extents: readExtents(source),
    height: source.offsetHeight,
    offsets,
    restoreScroll: () => {
      for (const { index, left, top } of offsets) {
        copies[index]?.scrollTo({ behavior: 'instant', left, top })
      }
    },
    width: source.offsetWidth,
  }
}

export interface PartialCopy {
  element: HTMLElement
  restoreScroll: () => void
}

/**
 * A copy without what is away, which leaves empty boxes in its place, so many copies of one window cost
 * little more than the window. Elements are named by their place in the order of the page.
 */
export function copyWithout(
  { element: source, extents, offsets }: WindowSnapshot,
  isAway: (index: number) => boolean,
  onCopy?: (copy: HTMLElement | SVGElement, index: number) => void
): PartialCopy {
  const scrolled: { copy: Element; left: number; top: number }[] = []
  let index = -1
  const visit = (original: Element): Element => {
    index += 1
    const extent = extents[index]
    const copy = original.cloneNode(false) as Element
    const isStyled = copy instanceof HTMLElement || copy instanceof SVGElement
    if (isStyled) onCopy?.(copy, index)
    if (isStyled && extent?.isBox && isAway(index)) {
      index += original.querySelectorAll('*').length
      copy.style.cssText += `;box-sizing:border-box;flex:none;width:${extent.width}px;height:${extent.height}px;min-width:0;min-height:0;max-width:none;max-height:none`
      return copy
    }
    const offset = offsets.find(item => item.index === index)
    if (offset) scrolled.push({ copy, left: offset.left, top: offset.top })
    if (original instanceof HTMLCanvasElement && original.width > 0 && original.height > 0) {
      ;(copy as HTMLCanvasElement).getContext('2d')?.drawImage(original, 0, 0)
    }
    for (const child of original.childNodes) {
      copy.append(child instanceof Element ? visit(child) : child.cloneNode())
    }
    return copy
  }
  return {
    element: visit(source) as HTMLElement,
    restoreScroll: () => {
      for (const { copy, left, top: y } of scrolled) {
        copy.scrollTo({ behavior: 'instant', left, top: y })
      }
    },
  }
}

/** A copy of what shows between two heights. */
export const copyBand = (source: WindowSnapshot, top: number, bottom: number): PartialCopy =>
  copyWithout(source, index => {
    const extent = source.extents[index]
    return extent !== undefined && (extent.bottom < top || extent.top > bottom)
  })

export function captureWindowSnapshot(windowId: string): void {
  const source = document.querySelector<HTMLElement>(
    `[data-window-id="${CSS.escape(windowId)}"] [data-slot="window"]`
  )
  if (source) snapshots.set(windowId, copyWindow(source))
}
