import { Input } from '@atom63/ui-react'
import { useEffect, useRef } from 'react'

interface FileNameFieldProps {
  /** Selects the whole name, not only the part before the extension. */
  isFolder: boolean
  name: string
  /**
   * Called once: with the new name, or with null when the person changed their mind. After a key the
   * file should have the focus again; after a press, what was pressed has it.
   */
  onDone: (name: string | null, isFromKey: boolean) => void
}

const stop = (event: React.SyntheticEvent) => event.stopPropagation()

/**
 * Edits the name of a file in place, as a Mac does: Return or a press elsewhere keeps the name,
 * Escape brings the old one back. Its keys and presses stay out of the list it sits in.
 */
export function FileNameField({ isFolder, name, onDone }: FileNameFieldProps) {
  const ref = useRef<HTMLInputElement>(null)
  const isDone = useRef(false)
  // The menu that started this gives the focus back to the file as it closes, after this mounts.
  const isSettled = useRef(false)

  useEffect(() => {
    const field = ref.current
    if (!field) return
    const dot = name.lastIndexOf('.')
    const focus = () => {
      field.focus({ preventScroll: true })
      field.setSelectionRange(0, isFolder || dot <= 0 ? name.length : dot)
    }
    focus()
    const settle = () => {
      isSettled.current = true
    }
    const takeBack = () => {
      if (isSettled.current || isDone.current) return
      requestAnimationFrame(focus)
    }
    field.addEventListener('blur', takeBack)
    const timer = globalThis.setTimeout(settle, 300)
    // A press or a key from the person means a blur is theirs.
    window.addEventListener('pointerdown', settle, true)
    window.addEventListener('keydown', settle, true)
    return () => {
      field.removeEventListener('blur', takeBack)
      globalThis.clearTimeout(timer)
      window.removeEventListener('pointerdown', settle, true)
      window.removeEventListener('keydown', settle, true)
    }
  }, [isFolder, name])

  const finish = (newName: string | null, isFromKey: boolean) => {
    if (isDone.current) return
    isDone.current = true
    onDone(newName, isFromKey)
  }

  return (
    <Input
      aria-label={`Name of ${name}`}
      autoComplete="off"
      defaultValue={name}
      enterKeyHint="done"
      onBlur={event => {
        if (isSettled.current) finish(event.currentTarget.value, false)
      }}
      onClick={stop}
      onContextMenu={stop}
      onDoubleClick={stop}
      onKeyDown={event => {
        event.stopPropagation()
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault()
          finish(event.key === 'Enter' ? event.currentTarget.value : null, true)
        }
      }}
      onMouseDown={stop}
      onPointerDown={stop}
      onTouchEnd={stop}
      ref={ref}
      size="sm"
      spellCheck={false}
    />
  )
}
