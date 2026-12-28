/**
 * A picture of a window for its place in the Dock: a copy of its page elements, which costs no
 * rendering to an image and stays sharp at every size.
 */
export interface WindowSnapshot {
  element: HTMLElement
  height: number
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

export function captureWindowSnapshot(windowId: string): void {
  const source = document.querySelector<HTMLElement>(
    `[data-window-id="${CSS.escape(windowId)}"] [data-slot="window"]`
  )
  if (!source) return

  const element = source.cloneNode(true) as HTMLElement
  const originals = [source, ...source.querySelectorAll('*')]
  const copies = [element, ...element.querySelectorAll('*')]
  const scrolled: { copy: Element; left: number; top: number }[] = []
  for (const [index, original] of originals.entries()) {
    const copy = copies[index]
    if (original.scrollTop > 0 || original.scrollLeft > 0) {
      scrolled.push({ copy, left: original.scrollLeft, top: original.scrollTop })
    }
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

  snapshots.set(windowId, {
    element,
    height: source.offsetHeight,
    restoreScroll: () => {
      for (const { copy, left, top } of scrolled) copy.scrollTo({ behavior: 'instant', left, top })
    },
    width: source.offsetWidth,
  })
}
