import { MdxSourcePanel, type MdxSourceStatus } from '@/os/components/mdx-source/mdx-source-panel'
import { useSourceSidebar } from '@/os/components/mdx-source/use-source-sidebar'
import { closeWindowCommand } from '@/os/apps/common'
import {
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  WindowLoading,
  WindowScrollArea,
  WindowStatusBar,
} from '@/os/components/window'
import { Icons } from '@atom63/icons/icons'
import type { SlideDeckItem } from '@atom63/slides'
import { SlidesPlayer } from '@atom63/slides'
import '@atom63/slides/styles'
import { Button, platformCommands } from '@atom63/ui-react'
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  getAllSlideDecks,
  getSlideDeckBySlug,
  loadDeckContent,
  loadDeckSource,
} from './slides-content'
import { os63SlidesChrome } from './slides-chrome'
import { type DeckSort, filterDecks, sortDecks } from './slides-picker-utils'
import { type SlideSourceRange, splitDeckSourceBySlide } from './slides-source'

interface SlidesAppProps {
  slug?: string
  windowId: string
}

export function SlidesApp({ slug: initialSlug, windowId }: SlidesAppProps) {
  const [activeSlug, setActiveSlug] = useState<string | null>(initialSlug ?? null)
  const { closeWindow } = useWindowManager()

  // Track the slug prop so deep-link / route-driven changes after mount switch
  // the visible deck instead of being ignored.
  useEffect(() => {
    setActiveSlug(initialSlug ?? null)
  }, [initialSlug])

  // When opened directly to a deck (deep link), "back" closes the window;
  // when opened to the picker, "back" returns to the picker.
  const handleBack = initialSlug ? () => closeWindow(windowId) : () => setActiveSlug(null)

  if (activeSlug) {
    return (
      <SlidesAppPresentation
        key={activeSlug}
        hasPicker={!initialSlug}
        onBack={handleBack}
        slug={activeSlug}
        windowId={windowId}
      />
    )
  }

  return <SlidesAppPicker onSelect={setActiveSlug} windowId={windowId} />
}

/**
 * Format a `YYYY-MM-DD` deck date for display. Parsed as a local date so it
 * never shifts a day for viewers west of UTC (`new Date('2026-04-16')` is UTC
 * midnight, which renders as Apr 15 in those zones).
 */
function formatDeckDate(dateStr: string) {
  // Take the leading YYYY-MM-DD so both `"2026-04-16"` and a full ISO
  // timestamp (`2026-04-16T00:00:00.000Z`, from an unquoted YAML date) parse
  // to the same local calendar day.
  const [year, month, day] = dateStr.slice(0, 10).split('-').map(Number)
  const date = year && month && day ? new Date(year, month - 1, day) : new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function SlidesAppPicker({
  windowId,
  onSelect,
}: {
  windowId: string
  onSelect: (slug: string) => void
}) {
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const scrollRef = useWindowScroll<HTMLDivElement>(windowId, isFocused)
  const decks = getAllSlideDecks()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<DeckSort>({ key: 'date', dir: 'desc' })
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const activeRowRef = useRef<HTMLButtonElement>(null)
  const listboxId = `slides-picker-list-${windowId}`
  const optionId = (index: number) => `${listboxId}-option-${index}`

  const visibleDecks = useMemo(
    () => sortDecks(filterDecks(decks, query), sort),
    [decks, query, sort]
  )

  // Reset the highlight to the top whenever the visible set changes.
  useEffect(() => {
    setActiveIndex(0)
  }, [query, sort])

  // Keep the keyboard-active row in view.
  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const toggleSort = (key: 'name' | 'date') => {
    setSort(prev =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'date' ? 'desc' : 'asc' }
    )
  }

  useWindowMenu(windowId, [
    { id: 'file', label: 'File', items: [closeWindowCommand(windowId)] },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        {
          id: 'find',
          label: 'Find',
          keys: platformCommands.find,
          run: () => inputRef.current?.focus(),
        },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        {
          id: 'by-name',
          label: 'Sort by Name',
          checked: sort.key === 'name',
          run: () => setSort({ key: 'name', dir: 'asc' }),
        },
        {
          id: 'by-date',
          label: 'Sort by Date',
          checked: sort.key === 'date',
          run: () => setSort({ key: 'date', dir: 'desc' }),
        },
        'separator',
        {
          id: 'ascending',
          label: 'Ascending',
          checked: sort.dir === 'asc',
          run: () => setSort(prev => ({ ...prev, dir: 'asc' })),
        },
        {
          id: 'descending',
          label: 'Descending',
          checked: sort.dir === 'desc',
          run: () => setSort(prev => ({ ...prev, dir: 'desc' })),
        },
      ],
    },
  ])

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (query) {
        event.preventDefault()
        setQuery('')
      } else {
        inputRef.current?.blur()
      }
      return
    }
    if (visibleDecks.length === 0) return
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex(i => Math.min(i + 1, visibleDecks.length - 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex(i => Math.max(i - 1, 0))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(visibleDecks.length - 1)
        break
      case 'Enter': {
        event.preventDefault()
        const deck = visibleDecks[activeIndex]
        if (deck) onSelect(deck.slug)
        break
      }
      default:
        break
    }
  }

  const sortCaret = (key: 'name' | 'date') =>
    sort.key === key ? (
      sort.dir === 'asc' ? (
        <Icons.chevronUp aria-hidden className="size-3" />
      ) : (
        <Icons.chevronDown aria-hidden className="size-3" />
      )
    ) : null

  if (decks.length === 0) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <Icons.appSlides aria-hidden className="text-muted-foreground/60 size-9" />
          <div className="flex flex-col gap-1">
            <p className="text-foreground text-sm font-medium">No slide decks yet</p>
            <p className="text-muted-foreground text-xs">
              Add an <code className="text-foreground/80">.mdx</code> deck under{' '}
              <code className="text-foreground/80">content/slides</code> to see it here.
            </p>
          </div>
        </div>
        <WindowStatusBar>0 decks</WindowStatusBar>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b [border-color:var(--a63-border-subtle)] px-3 py-2">
        <div className="relative">
          <Icons.search
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2"
          />
          <input
            aria-activedescendant={visibleDecks.length ? optionId(activeIndex) : undefined}
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-expanded
            aria-label="Search decks"
            className="bg-accent/40 text-foreground placeholder:text-muted-foreground focus-visible:outline-primary w-full rounded-md py-1 ps-7 pe-7 text-sm focus-visible:outline-2 focus-visible:outline-solid"
            onChange={event => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search decks"
            ref={inputRef}
            role="combobox"
            type="text"
            value={query}
          />
          {query && (
            <Button
              aria-label="Clear search"
              className="absolute end-1 top-1/2 -translate-y-1/2"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              size="icon-xs"
              tone="muted"
              type="button"
              variant="ghost"
            >
              <Icons.close aria-hidden />
            </Button>
          )}
        </div>
      </div>

      <div className="text-muted-foreground flex items-center gap-3 border-b [border-color:var(--a63-border-subtle)] px-3 py-1.5">
        <span className="w-4 shrink-0" />
        <button
          className="hover:text-foreground flex flex-1 items-center gap-1 text-xs font-medium tracking-wide transition-colors"
          onClick={() => toggleSort('name')}
          type="button"
        >
          Name {sortCaret('name')}
        </button>
        <button
          className="hover:text-foreground hidden w-28 items-center justify-end gap-1 text-xs font-medium tracking-wide transition-colors sm:flex"
          onClick={() => toggleSort('date')}
          type="button"
        >
          Date {sortCaret('date')}
        </button>
      </div>

      {visibleDecks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <Icons.search aria-hidden className="text-muted-foreground/60 size-7" />
          <p className="text-muted-foreground text-xs">No decks match "{query}".</p>
        </div>
      ) : (
        <WindowScrollArea viewportRef={scrollRef}>
          <ul aria-label="Slide decks" className="flex flex-col py-1" id={listboxId} role="listbox">
            {visibleDecks.map((deck, index) => {
              const isActive = index === activeIndex
              return (
                <li className="contents" key={deck.slug}>
                  <button
                    aria-selected={isActive}
                    className={`group hover:bg-accent/50 active:bg-accent/70 flex w-full items-center gap-3 px-3 py-2 text-start transition-colors focus-visible:outline-none ${
                      isActive ? 'bg-accent/60' : ''
                    }`}
                    id={optionId(index)}
                    onClick={() => onSelect(deck.slug)}
                    ref={isActive ? activeRowRef : undefined}
                    role="option"
                    tabIndex={-1}
                    type="button"
                  >
                    {deck.meta.locked ? (
                      <Icons.lockOutline
                        aria-hidden
                        className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-colors"
                      />
                    ) : (
                      <Icons.appSlides
                        aria-hidden
                        className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-colors"
                      />
                    )}
                    <div className="min-w-0 flex-1 truncate">
                      <span className="text-foreground text-sm">{deck.meta.title}</span>
                      {deck.meta.description && (
                        <span className="text-muted-foreground ms-2 text-xs">
                          {deck.meta.description}
                        </span>
                      )}
                    </div>
                    <span className="text-muted-foreground hidden w-28 shrink-0 text-end text-xs tabular-nums sm:block">
                      {formatDeckDate(deck.meta.date)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </WindowScrollArea>
      )}

      <WindowStatusBar>
        {query
          ? `${visibleDecks.length} of ${decks.length} decks`
          : `${decks.length} ${decks.length === 1 ? 'deck' : 'decks'}`}
      </WindowStatusBar>
    </div>
  )
}

/** Whether the focus is in a menu bar, whose arrows and Space the player would take for slides. */
function useMenubarHasFocus() {
  const [hasFocus, setHasFocus] = useState(false)
  useEffect(() => {
    const update = () => setHasFocus(Boolean(document.activeElement?.closest('[role="menubar"]')))
    document.addEventListener('focusin', update)
    return () => document.removeEventListener('focusin', update)
  }, [])
  return hasFocus
}

type DeckLoadStatus = 'loading' | 'ready' | 'error'

function SlidesAppPresentation({
  hasPicker,
  slug,
  onBack,
  windowId,
}: {
  hasPicker: boolean
  slug: string
  onBack: () => void
  windowId: string
}) {
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const menubarHasFocus = useMenubarHasFocus()
  const [status, setStatus] = useState<DeckLoadStatus>('loading')
  const [deck, setDeck] = useState<SlideDeckItem | null>(null)
  // Bumping this re-runs the load effect for retry.
  const [reloadKey, setReloadKey] = useState(0)

  const [currentSlide, setCurrentSlide] = useState(0)
  const [showSource, setShowSource] = useState(false)
  const canShowSource = status === 'ready' && deck !== null

  useWindowMenu(windowId, [
    {
      id: 'file',
      label: 'File',
      items: [
        ...(hasPicker ? [{ id: 'all-decks', label: 'All Decks', run: onBack }] : []),
        closeWindowCommand(windowId),
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        {
          id: 'source',
          label: 'Show MDX Source',
          checked: showSource,
          disabled: !canShowSource,
          run: () => setShowSource(shown => !shown),
        },
      ],
    },
  ])
  const [source, setSource] = useState<string | null>(null)
  const [sourceStatus, setSourceStatus] = useState<MdxSourceStatus>('loading')

  useEffect(() => {
    let cancelled = false
    setStatus('loading')

    loadDeckContent(slug)
      .then(() => {
        if (cancelled) return
        const loaded = getSlideDeckBySlug(slug)
        // A resolved load can still yield no content if the slug/glob path
        // don't match — treat that as an error rather than a forever spinner.
        if (!loaded?.content) {
          setStatus('error')
          return
        }
        setDeck(loaded)
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [slug, reloadKey])

  // Lazy-load raw source the first time the panel is opened.
  useEffect(() => {
    if (!showSource || source !== null) return
    let cancelled = false
    setSourceStatus('loading')
    loadDeckSource(slug)
      .then(raw => {
        if (cancelled) return
        if (raw === null) {
          setSourceStatus('error')
          return
        }
        setSource(raw)
        setSourceStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setSourceStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [showSource, source, slug])

  const ranges = useMemo<SlideSourceRange[]>(
    () => (source ? splitDeckSourceBySlide(source) : []),
    [source]
  )
  const activeRange = ranges[currentSlide]

  const sourceContainerRef = useRef<HTMLDivElement>(null)
  const sourceSidebar = useSourceSidebar(windowId, sourceContainerRef)

  if (status === 'error' || (status === 'ready' && !deck?.content)) {
    return <SlidesAppError onBack={onBack} onRetry={() => setReloadKey(k => k + 1)} />
  }

  if (status === 'loading' || !deck?.content) {
    return <WindowLoading message="Loading deck…" />
  }

  return (
    <div className="relative flex h-full min-h-0" ref={sourceContainerRef}>
      <div className="min-w-0 flex-1">
        <SlidesPlayer
          deck={deck}
          isSourceOpen={showSource}
          keyboardActive={isFocused && !menubarHasFocus}
          onBack={onBack}
          onSlideChange={setCurrentSlide}
          onToggleSource={() => setShowSource(v => !v)}
          ui={os63SlidesChrome}
        />
      </div>
      <MdxSourcePanel
        activeRange={activeRange}
        isOverlay={sourceSidebar.isOverlay}
        isVisible={showSource}
        onClose={() => setShowSource(false)}
        onWidthChange={sourceSidebar.onWidthChange}
        source={source}
        status={sourceStatus}
        title={deck.meta.title}
        width={sourceSidebar.width}
      />
    </div>
  )
}

function SlidesAppError({ onBack, onRetry }: { onBack: () => void; onRetry: () => void }) {
  return (
    <div className="flex h-full items-center justify-center p-6" data-slot="slides-app-error">
      <div className="flex max-w-sm flex-col items-center gap-3 text-center">
        <Icons.appSlides aria-hidden className="text-muted-foreground size-8" />
        <div className="flex flex-col gap-1">
          <p className="text-foreground text-sm font-medium">This deck couldn’t be loaded</p>
          <p className="text-muted-foreground text-xs">
            The deck may be missing or failed to load. Try again, or go back to the deck list.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={onBack} size="sm" variant="outline">
            Back
          </Button>
          <Button onClick={onRetry} size="sm">
            Retry
          </Button>
        </div>
      </div>
    </div>
  )
}
