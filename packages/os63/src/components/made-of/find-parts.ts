import { COMPONENT_CATALOG } from './catalog.generated'

export interface PartRect {
  height: number
  width: number
  x: number
  y: number
}

/** One place in a window where a design system component stands. */
export interface Part {
  /** How many components it stands in. */
  depth: number
  element: HTMLElement
  /** The component, as the catalog names it. */
  name: string
  /** The corners it is drawn with. */
  radius: string
  rect: PartRect
}

/** `a63-Card` is the root of a Card, `a63-Select-trigger` a part of a Select, which has no root of its own. */
const CLASS_PATTERN = /^a63-([A-Z][A-Za-z]*)(-)?/

/** The component an element belongs to: the last one it names, which is the one that wraps the others. */
function readComponent(element: Element): { isRoot: boolean; name: string } | null {
  let found: { isRoot: boolean; name: string } | null = null
  for (const className of element.classList) {
    const [, name, dash] = CLASS_PATTERN.exec(className) ?? []
    if (!name || !(name in COMPONENT_CATALOG)) continue
    if (!dash) found = { isRoot: true, name }
    else found ??= { isRoot: false, name }
  }
  return found
}

function intersect(a: PartRect, b: PartRect): PartRect {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  return {
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y),
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    x,
    y,
  }
}

const MIN_SIDE = 4

/** Every component on show in a window, outer ones first. What is scrolled away or hidden is left out. */
export function findParts(frame: HTMLElement): Part[] {
  const parts: Part[] = []

  const visit = (element: Element, clip: PartRect, around: readonly string[]) => {
    if (!(element instanceof HTMLElement)) return
    const style = getComputedStyle(element)
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return
    const { height, width, x, y } = element.getBoundingClientRect()
    const rect = intersect({ height, width, x, y }, clip)

    const component = readComponent(element)
    let names = around
    if (component) {
      const isNew = component.isRoot || !around.includes(component.name)
      if (isNew && rect.width >= MIN_SIDE && rect.height >= MIN_SIDE) {
        parts.push({
          depth: around.length,
          element,
          name: component.name,
          radius: style.borderRadius,
          rect,
        })
      }
      names = [...around, component.name]
    }
    // `display: contents` has no box to cut its children with.
    const cuts =
      style.display !== 'contents' && style.overflow !== 'visible' && style.overflow !== ''
    for (const child of element.children) visit(child, cuts ? rect : clip, names)
  }

  const { height, width, x, y } = frame.getBoundingClientRect()
  for (const child of frame.children) visit(child, { height, width, x, y }, [])
  return parts
}

/** The components in a window with how often each one stands there, in the order they come. */
export function countComponents(parts: readonly Part[]): { count: number; name: string }[] {
  const counts = new Map<string, number>()
  for (const { name } of parts) counts.set(name, (counts.get(name) ?? 0) + 1)
  return Array.from(counts, ([name, count]) => ({ count, name }))
}
