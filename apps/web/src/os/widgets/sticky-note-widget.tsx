import { StickyNoteView } from '@os63/widgets'
import { useEffect, useState } from 'react'
import type { WidgetProps } from './types'

const STORAGE_KEY = 'atom63-sticky-notes'

interface StickyNoteWidgetProps extends WidgetProps {
  noteId?: string
}

export function StickyNoteWidget({ noteId = 'default', size }: StickyNoteWidgetProps) {
  const [content, setContent] = useState('')

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      const notes = stored ? JSON.parse(stored) : {}
      setContent(notes[noteId] || '')
    } catch {
      // ignore
    }
  }, [noteId])

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY)
        const notes = stored ? JSON.parse(stored) : {}
        notes[noteId] = content
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
      } catch {
        // ignore
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [content, noteId])

  return <StickyNoteView data={{ content, onChange: setContent }} size={size} />
}
