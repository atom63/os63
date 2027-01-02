import { copyWindow } from '../../windowing/core/window-snapshot'
import type { Part } from './find-parts'

export interface Layer {
  depth: number
  element: HTMLElement
  restoreScroll: () => void
}

/**
 * Takes a window apart by how deep its components stand in each other. Each layer is a copy of the whole
 * window that shows one depth, so every part keeps the styles and the place its surroundings give it.
 */
export function buildLayers(source: HTMLElement, parts: readonly Part[]): Layer[] {
  const places = new Map(
    [source, ...source.querySelectorAll('*')].map((element, index) => [element, index])
  )
  const depths = [...new Set(parts.map(part => part.depth))].sort((a, b) => a - b)
  // They belong to the window, whose layer lies behind a full-height sidebar. In front they still show.
  const controls = source.querySelector('[data-slot="window-controls"]')
  const front = depths.at(-1)
  return depths.map(depth => {
    const { element, restoreScroll } = copyWindow(source)
    const copies = [element, ...element.querySelectorAll<HTMLElement>('*')]
    element.style.visibility = 'hidden'
    for (const part of parts) {
      const copy = copies[places.get(part.element) ?? -1]
      if (!copy || part.depth < depth) continue
      copy.style.visibility = part.depth === depth ? 'visible' : 'hidden'
    }
    const controlsCopy = controls && copies[places.get(controls) ?? -1]
    if (controlsCopy) controlsCopy.style.visibility = depth === front ? 'visible' : 'hidden'
    return { depth, element, restoreScroll }
  })
}
