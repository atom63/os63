import { type CSSProperties, memo, useRef, useState } from 'react'
import {
  widgetInsetPx,
  wu,
  type WidgetSize,
  widgetInsetClass,
  widgetTypeClass,
} from '@atom63/ui-react/widgets'
import { useWidgetSurfaceSize } from '@atom63/ui-react/widgets/primitives'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { cn } from '../utils'
import { STICKY_NOTE_FACE_CLASS } from './face'
import type { StickyNoteData } from './types'

function StickyNoteFold() {
  return (
    <>
      <div
        aria-hidden
        className={cn(
          'z-raised pointer-events-none absolute top-0 right-0 size-0',
          'border-s-[11px] border-t-[11px] border-s-transparent border-t-[color-mix(in_oklch,var(--a63-category-yellow)_58%,var(--a63-paper-foreground))]/25'
        )}
        data-slot="sticky-note-fold"
      />
      <div
        aria-hidden
        className="from-paper/35 z-raised pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b to-transparent"
        data-slot="sticky-note-sheen"
      />
    </>
  )
}

/**
 * Rules one line of text apart. The pitch is `1lh`, the textarea's own line height, so every line of
 * text sits on a rule at any type size, and `local` scrolls the rules with the text. The line height
 * is looser than the body's 1.5, so a rule clears the descenders, and whole px, so every rule is as thick.
 */
function ruledPaperStyle(size: WidgetSize): CSSProperties {
  const inset = wu(widgetInsetPx(size))
  const rule = 'color-mix(in oklch, var(--a63-paper-foreground) 10%, transparent)'
  return {
    lineHeight: 'round(1.84em, 1px)',
    backgroundAttachment: 'local',
    backgroundImage: `repeating-linear-gradient(transparent 0 calc(1lh - 1px), ${rule} calc(1lh - 1px) 1lh)`,
    backgroundPosition: `center ${inset}`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `calc(100% - 2 * ${inset}) calc(100% - 2 * ${inset})`,
  }
}

function StickyNoteSurface({
  data,
  onBlur,
  onFocus,
  size,
}: {
  data: StickyNoteData
  onBlur: () => void
  onFocus: () => void
  size: WidgetSize
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  return (
    <div className="relative size-full min-h-0 overflow-hidden" data-slot="sticky-note-widget">
      <StickyNoteFold />

      <textarea
        aria-label={data.onOpen ? 'Sticky note, opens in Notes' : 'Sticky note'}
        className={cn(
          data.onOpen && 'cursor-pointer',
          // The desktop around it turns selection off.
          'relative z-0 size-full resize-none bg-transparent select-text',
          'text-[color-mix(in_oklch,var(--a63-category-yellow)_25%,var(--a63-paper-foreground))]',
          'placeholder:text-[color-mix(in_oklch,var(--a63-category-yellow)_58%,var(--a63-paper-foreground))]',
          'focus:outline-none',
          'scrollbar-thumb-category-yellow/30 scrollbar-thin scrollbar-track-transparent',
          widgetInsetClass(size, 'face', { gap: false }),
          widgetTypeClass('body', size)
        )}
        data-slot="sticky-note-textarea"
        onBlur={onBlur}
        onChange={e => data.onChange(e.target.value)}
        onClick={data.onOpen}
        onFocus={onFocus}
        onKeyDown={event => {
          if (event.key !== 'Enter' || !data.onOpen) return
          event.preventDefault()
          data.onOpen()
        }}
        placeholder="Write a note..."
        readOnly={Boolean(data.onOpen)}
        ref={textareaRef}
        style={ruledPaperStyle(size)}
        value={data.content}
      />
    </div>
  )
}

/** Chrome-less sticky body — paper content only, no rim shell. */
export const StickyNoteContent = memo(function StickyNoteContent({
  data,
}: {
  data: StickyNoteData
}) {
  const size = useWidgetSurfaceSize() ?? 'small'
  return (
    <StickyNoteSurface data={data} onBlur={() => undefined} onFocus={() => undefined} size={size} />
  )
})

export function StickyNoteView({ data, size }: { data: StickyNoteData; size: WidgetSize }) {
  const [isFocused, setIsFocused] = useState(false)

  return (
    <WidgetHostedShell
      className={STICKY_NOTE_FACE_CLASS}
      contentKey={size}
      data-focused={isFocused ? '' : undefined}
      data-widget-kind="sticky-note"
      size={size}
    >
      <StickyNoteSurface
        data={data}
        onBlur={() => setIsFocused(false)}
        onFocus={() => setIsFocused(true)}
        size={size}
      />
    </WidgetHostedShell>
  )
}
