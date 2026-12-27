import { describe, expect, it } from 'vitest'
import { splitDeckSourceBySlide } from './slides-source'

describe('splitDeckSourceBySlide', () => {
  it('skips YAML frontmatter and splits on --- thematic breaks', () => {
    const src = ['---', 'title: X', '---', '', '## Slide 1', '---', '## Slide 2'].join('\n')
    // Lines (1-based): 1 ---,2 title,3 ---,4 "",5 ## Slide 1,6 ---,7 ## Slide 2
    expect(splitDeckSourceBySlide(src)).toEqual([
      { startLine: 4, endLine: 6 },
      { startLine: 7, endLine: 7 },
    ])
  })

  it('treats a single-slide deck (no breaks) as one range', () => {
    const src = ['---', 'title: X', '---', '## Only'].join('\n')
    expect(splitDeckSourceBySlide(src)).toEqual([{ startLine: 4, endLine: 4 }])
  })

  it('ignores --- inside fenced code blocks', () => {
    const src = ['## A', '```md', '---', '```', 'after'].join('\n')
    // no frontmatter (first line is not ---); the --- on line 3 is fenced
    expect(splitDeckSourceBySlide(src)).toEqual([{ startLine: 1, endLine: 5 }])
  })

  it('tolerates CRLF and trailing break (2 breaks → 3 slides)', () => {
    const src = ['## A', '---', '## B', '---'].join('\r\n')
    expect(splitDeckSourceBySlide(src)).toEqual([
      { startLine: 1, endLine: 2 },
      { startLine: 3, endLine: 4 },
      { startLine: 5, endLine: 5 },
    ])
  })

  it('returns one empty-ish range for empty input', () => {
    expect(splitDeckSourceBySlide('')).toEqual([{ startLine: 1, endLine: 1 }])
  })
})
