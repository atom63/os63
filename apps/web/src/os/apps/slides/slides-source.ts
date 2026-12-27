/** A 1-based, inclusive line range in the raw deck source. */
export interface SlideSourceRange {
  startLine: number
  endLine: number
}

const FENCE = /^(```|~~~)/
const THEMATIC_BREAK = /^---\s*$/

/**
 * Split a deck's raw MDX into per-slide source line ranges. Mirrors how the
 * engine derives slides: it counts `<hr data-slide-break>` elements, which come
 * from `---` markdown thematic breaks. The leading YAML frontmatter block (the
 * first `---`…`---`) is NOT a slide break, and `---` inside fenced code is text.
 *
 * Returns one range per slide (breaks + 1); ranges are 1-based and inclusive.
 * Always returns at least one range so callers can index safely.
 */
export function splitDeckSourceBySlide(source: string): SlideSourceRange[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n')

  // Skip a leading frontmatter block: first non-empty line is `---`.
  let start = 0
  let firstNonEmpty = 0
  while (firstNonEmpty < lines.length && lines[firstNonEmpty].trim() === '') {
    firstNonEmpty++
  }
  if (lines[firstNonEmpty]?.trim() === '---') {
    let close = firstNonEmpty + 1
    while (close < lines.length && lines[close].trim() !== '---') {
      close++
    }
    // Resume after the closing fence (or at EOF if unterminated).
    start = close < lines.length ? close + 1 : lines.length
  }

  const ranges: SlideSourceRange[] = []
  let inFence = false
  let segStart = start // 0-based index of the current slide's first line

  for (let i = start; i < lines.length; i++) {
    const line = lines[i]
    if (FENCE.test(line.trim())) {
      inFence = !inFence
      continue
    }
    if (!inFence && THEMATIC_BREAK.test(line)) {
      ranges.push({ startLine: segStart + 1, endLine: i + 1 })
      segStart = i + 1
    }
  }
  // Final segment (content after the last break, or the whole body if no breaks).
  ranges.push({ startLine: segStart + 1, endLine: Math.max(lines.length, segStart + 1) })

  return ranges
}
