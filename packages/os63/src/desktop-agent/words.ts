/** The places in a text where these words are, each within one line. */
export function findWords(editor: HTMLElement, words: string): Range[] {
  const found: Range[] = []
  // The agent reads every run of spaces as one.
  const parts = words.split(/[^\S\n]+/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const wanted = new RegExp(parts.join('[^\\S\\n]+'), 'g')
  const lines = [...editor.querySelectorAll<HTMLElement>('*')].filter(
    element =>
      getComputedStyle(element).display !== 'inline' &&
      ![...element.children].some(child => getComputedStyle(child).display !== 'inline')
  )
  for (const line of lines.length ? lines : [editor]) {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
    const pieces: { node: Node; start: number }[] = []
    let text = ''
    while (walker.nextNode()) {
      pieces.push({ node: walker.currentNode, start: text.length })
      text += walker.currentNode.textContent ?? ''
    }
    const place = (index: number, isEnd: boolean) => {
      const piece = pieces.filter(({ start }) => (isEnd ? start < index : start <= index)).at(-1)
      return piece ? ([piece.node, index - piece.start] as const) : ([line, 0] as const)
    }
    for (const { 0: match, index } of text.matchAll(wanted)) {
      const range = document.createRange()
      range.setStart(...place(index, false))
      range.setEnd(...place(index + match.length, true))
      found.push(range)
    }
  }
  return found
}
