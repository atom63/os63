import { COMPONENT_CATALOG } from './catalog.generated'
import type { Part, PartRect } from './find-parts'

const LABEL_HEIGHT = 18
const LETTER_WIDTH = 7

/** Under the menu bar there is no room above a part, and above a tall one stand the parts before it. */
export const isLabelInside = ({ name, rect }: Part) =>
  rect.y < 56 || (rect.height > 200 && name !== 'Window')

function getLabelRect(part: Part): PartRect {
  const { name, rect } = part
  const width = (COMPONENT_CATALOG[name]?.label.length ?? 0) * LETTER_WIDTH + 8
  const y = isLabelInside(part) ? rect.y : rect.y - LABEL_HEIGHT - 2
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
