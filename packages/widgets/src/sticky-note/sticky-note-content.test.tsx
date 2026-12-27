import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { stickyNoteFixtureData } from '../fixtures'
import { STICKY_NOTE_FACE_CLASS } from './face'
import { StickyNoteContent } from './sticky-note-view'

describe('StickyNoteContent', () => {
  it('renders the textarea with the note content when rendered bare', () => {
    render(<StickyNoteContent data={stickyNoteFixtureData} />)
    expect(screen.getByDisplayValue('Sketch the package boundary')).toBeInTheDocument()
  })

  it('renders the sticky-note-widget slot', () => {
    const { container } = render(<StickyNoteContent data={stickyNoteFixtureData} />)
    expect(container.querySelector('[data-slot="sticky-note-widget"]')).toBeInTheDocument()
  })

  it('draws one sheet of paper in light and dark', () => {
    const { container } = render(<StickyNoteContent data={stickyNoteFixtureData} />)
    expect(STICKY_NOTE_FACE_CLASS).toContain('var(--a63-paper)')
    expect(STICKY_NOTE_FACE_CLASS).not.toMatch(/dark:/)
    for (const element of container.querySelectorAll('[class]')) {
      expect(element.getAttribute('class')).not.toMatch(/dark:/)
    }
  })

  it('rules the paper one line of text apart, in its ink, and scrolls the rules with the text', () => {
    render(<StickyNoteContent data={stickyNoteFixtureData} />)
    const style = screen.getByRole('textbox').getAttribute('style') ?? ''
    expect(style).toContain('1lh')
    expect(style).toContain('var(--a63-paper-foreground)')
    expect(style).toMatch(/background-attachment:\s*local/)
  })
})
