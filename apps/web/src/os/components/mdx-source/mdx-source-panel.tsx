import { WindowSidebar } from '@/os/components/window'
import { Icons } from '@atom63/icons/icons'
import { MdxSourceEditor, MdxSourceView } from '@atom63/mdx/editor'
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@atom63/ui-react'
import { useState } from 'react'

export type MdxSourceStatus = 'loading' | 'ready' | 'error'

interface MdxSourcePanelProps {
  source: string | null
  status: MdxSourceStatus
  activeRange?: { startLine: number; endLine: number }
  onClose: () => void
  /** Accessible title, e.g. the deck/resume name. */
  title?: string
  /** When provided, the panel offers a View/Edit toggle and editing UI. */
  mode?: 'view' | 'edit'
  onModeChange?: (mode: 'view' | 'edit') => void
  value?: string
  onChange?: (next: string) => void
  onReset?: () => void
  compileError?: Error | null
  isEdited?: boolean
  /** Windowing-sidebar wiring (from useSourceSidebar). */
  isVisible: boolean
  isOverlay: boolean
  width: number
  onWidthChange: (width: number) => void
}

/**
 * Right-docked slide-over showing read-only MDX source. Shared by the Slides and
 * Resume apps. The parent owns layout width via flex; this fills its column.
 */
export function MdxSourcePanel({
  source,
  status,
  activeRange,
  onClose,
  title = 'MDX source',
  mode = 'view',
  onModeChange,
  value,
  onChange,
  onReset,
  compileError,
  isEdited,
  isVisible,
  isOverlay,
  width,
  onWidthChange,
}: MdxSourcePanelProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!source) return
    try {
      await navigator.clipboard.writeText(source)
      setCopied(true)
      globalThis.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard can be blocked by permissions; ignore — non-critical.
    }
  }

  return (
    <WindowSidebar
      // Unlike Finder's sidebar (frosted over the window *frame* material), this
      // panel sits over window *content* — a translucent surface would let the
      // content bleed through. Override the sidebar surface background with an
      // opaque, theme-aware mix of the same chrome tint so it reads as solid
      // chrome and stays within the window-chrome contract. Scoped to this
      // instance only; per-theme `[data-slot="window-sidebar"]` overrides (e.g.
      // Aqua) still win.
      className="[background:color-mix(in_oklch,var(--a63-surface-muted)_30%,var(--a63-surface-page))]"
      hasToolbar={false}
      isOverlay={isOverlay}
      isVisible={isVisible}
      maxWidth={600}
      minWidth={320}
      onClose={onClose}
      onWidthChange={onWidthChange}
      side="right"
      width={width}
    >
      <div aria-label="MDX source" className="flex h-full flex-col" data-slot="mdx-source-panel">
        <div className="border-border/70 flex items-center justify-between gap-2 border-b px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Icons.code aria-hidden className="text-muted-foreground size-4 shrink-0" />
            <span className="text-foreground truncate text-xs font-medium">{title}</span>
          </div>
          <div className="flex items-center gap-1">
            {onModeChange && (
              <div className="bg-accent/40 me-1 flex items-center rounded-md p-0.5 text-xs">
                <button
                  className={`rounded px-2 py-0.5 ${mode === 'view' ? 'bg-background text-foreground' : 'text-muted-foreground'}`}
                  onClick={() => onModeChange('view')}
                  type="button"
                >
                  View
                </button>
                {/*
                 * Neutral (not primary) dot + tooltip: edits live only in this
                 * browser sandbox — there's nothing to save/sync, so the marker
                 * shouldn't read as pending "unsaved changes". The tooltip states
                 * the sandbox nature up front.
                 */}
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        className={`flex items-center gap-1 rounded px-2 py-0.5 ${mode === 'edit' ? 'bg-background text-foreground' : 'text-muted-foreground'}`}
                        onClick={() => onModeChange('edit')}
                        type="button"
                      >
                        Edit
                        {isEdited && (
                          <span className="bg-muted-foreground/70 size-1.5 rounded-full" />
                        )}
                      </button>
                    }
                  />
                  <TooltipContent side="bottom">
                    {isEdited
                      ? 'Local edits — nothing is saved to a server; reset anytime'
                      : 'Edit the MDX — changes stay in your browser (sandbox)'}
                  </TooltipContent>
                </Tooltip>
              </div>
            )}
            <Button
              aria-label="Copy MDX source"
              disabled={!source}
              onClick={() => {
                void handleCopy()
              }}
              size="icon-sm"
              type="button"
              tone="muted"
              variant="ghost"
            >
              {copied ? (
                <Icons.check aria-hidden className="size-4" />
              ) : (
                <Icons.copy aria-hidden className="size-4" />
              )}
            </Button>
            <Button
              aria-label="Close MDX source"
              onClick={onClose}
              size="icon-sm"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.close aria-hidden className="size-4" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          {mode === 'edit' && onChange ? (
            <MdxSourceEditor onChange={onChange} value={value ?? ''} />
          ) : (
            <>
              {status === 'loading' && (
                <div className="text-muted-foreground flex h-full items-center justify-center text-xs">
                  Loading source…
                </div>
              )}
              {status === 'error' && (
                <div className="text-muted-foreground flex h-full items-center justify-center px-6 text-center text-xs">
                  Couldn’t load the MDX source.
                </div>
              )}
              {status === 'ready' && source !== null && (
                <MdxSourceView activeRange={activeRange} source={source} />
              )}
            </>
          )}
        </div>
        {mode === 'edit' && (
          <div className="border-border/70 flex items-center justify-between gap-2 border-t px-3 py-1.5">
            <span className="text-destructive-text truncate text-[11px]">
              {compileError ? compileError.message : ''}
            </span>
            {onReset && (
              <button
                className="text-muted-foreground hover:text-foreground shrink-0 text-[11px]"
                onClick={onReset}
                type="button"
              >
                Reset to original
              </button>
            )}
          </div>
        )}
        {mode === 'view' && (
          <div className="border-border/70 text-muted-foreground border-t px-3 py-1.5 text-[10px] tracking-wider uppercase">
            Read-only · MDX source
          </div>
        )}
      </div>
    </WindowSidebar>
  )
}
