import { COMPONENT_CATALOG } from './catalog.generated'
import type { Part, PartRect } from './find-parts'

const LABEL_HEIGHT = 18
const LETTER_WIDTH = 7

/**
 * The window has its name under it, clear of the toolbar, and a toolbar has it clear of its buttons. Right under the menu bar there is no room above
 * a part, and above a tall one stand the parts before it.
 */
export const getLabelPlace = ({ name, rect }: Part): 'above' | 'below' | 'inside' => {
  if (name === 'Window' || name === 'Toolbar') return 'below'
  return rect.y < 56 || rect.height > 200 ? 'inside' : 'above'
}

function getLabelRect(part: Part): PartRect {
  const { name, rect } = part
  const width = (COMPONENT_CATALOG[name]?.label.length ?? 0) * LETTER_WIDTH + 8
  const y = {
    above: rect.y - LABEL_HEIGHT - 2,
    below: rect.y + rect.height + 2,
    inside: rect.y,
  }[getLabelPlace(part)]
  return { height: LABEL_HEIGHT, width, x: rect.x, y }
}

const overlaps = (a: PartRect, b: PartRect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** One part of each component to carry its name, where the names do not cover each other. */
export function placeLabels(parts: readonly Part[]): ReadonlySet<HTMLElement> {
  const placed: PartRect[] = []
  const named = new Set<string>()
  const elements = new Set<HTMLElement>()
  for (const part of parts) {
    if (named.has(part.name)) continue
    const label = getLabelRect(part)
    if (placed.some(other => overlaps(label, other))) continue
    placed.push(label)
    named.add(part.name)
    elements.add(part.element)
  }
  return elements
}
