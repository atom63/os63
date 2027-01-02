import { copyWindow, copyWithout } from '../../windowing/core/window-snapshot'
import type { Part } from './find-parts'

export interface Layer {
  depth: number
  element: HTMLElement
  restoreScroll: () => void
}

/**
 * Takes a window apart by how deep its components stand in each other. Each layer is a copy of the
 * window that shows one depth, so every part keeps the styles and the place its surroundings give it.
 * What a layer does not show is an empty box in it.
 */
export function buildLayers(source: HTMLElement, parts: readonly Part[]): Layer[] {
  const partDepths = new Map<Element, number>(parts.map(part => [part.element, part.depth]))
  const depths = [...new Set(partDepths.values())].sort((a, b) => a - b)
  // They belong to the window, whose layer lies behind a full-height sidebar. In front they still show.
  const controls = source.querySelector('[data-slot="window-controls"]')
  const front = depths.at(-1)
  if (controls && front !== undefined) partDepths.set(controls, front)

  const elements = [source, ...source.querySelectorAll('*')]
  const shownIn = new Map<Element, number | undefined>()
  const neededIn = new Map<number, Set<Element>>(depths.map(depth => [depth, new Set()]))
  for (const element of elements) {
    const around = element.parentElement
    const depth = partDepths.get(element) ?? (around ? shownIn.get(around) : undefined)
    shownIn.set(element, depth)
    const needed = depth === undefined ? undefined : neededIn.get(depth)
    for (let each: Element | null = element; needed && each && !needed.has(each);) {
      needed.add(each)
      each = each === source ? null : each.parentElement
    }
  }

  const snapshot = copyWindow(source)
  return depths.map(depth => {
    const needed = neededIn.get(depth)
    const isAway = (index: number) => {
      const element = elements[index]
      return element !== undefined && !needed?.has(element)
    }
    const copy = copyWithout(snapshot, isAway, (each, index) => {
      const element = elements[index]
      const own = element && partDepths.get(element)
      if (own !== undefined) each.style.visibility = own === depth ? 'visible' : 'hidden'
      else if (index === 0) each.style.visibility = 'hidden'
    })
    return { depth, ...copy }
  })
}
