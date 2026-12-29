import { Card, CommandSearchField, ScrollArea } from '@atom63/ui-react'
import { motion, useIsPresent, useReducedMotion } from 'motion/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import type { AppDefinition, LaunchOriginRect } from '../../../windowing/core/types'
import { FlyoutPanel } from '../flyout-panel/flyout-panel'
import { useFocusWhileOpen } from '../flyout-panel/use-focus-while-open'
import { AppTile } from './app-tile'
import type { AppsLauncherProps } from './apps-launcher'
import { findApps } from './utils'

const GlassCard = motion.create(Card)

const COLUMNS = 4

/** Shortcuts of the shell, which open something in the panel's place. */
const isShellShortcut = (event: KeyboardEvent) =>
  event.key === 'F3' ||
  ((event.metaKey || event.ctrlKey) && ['k', ','].includes(event.key.toLowerCase()))

/** The Dock and its menus, and anything else beside the panel, answer their own keys. */
const isBesidePanel = (element: Element | null) =>
  element !== null &&
  element !== document.body &&
  !element.closest('[data-slot="os-flyout-panel-layer"]')

/** The app an arrow key leads to, or -1 for the search field above them. */
export function getNextAppIndex(key: string, index: number, count: number): number | null {
  const isInField = index < 0
  switch (key) {
    case 'ArrowDown':
      if (isInField) return count > 0 ? 0 : null
      // From the last full row, down goes to the end of a shorter one.
      return Math.floor(index / COLUMNS) < Math.floor((count - 1) / COLUMNS)
        ? Math.min(index + COLUMNS, count - 1)
        : null
    case 'ArrowUp':
      return isInField ? null : Math.max(index - COLUMNS, -1)
    case 'ArrowRight':
      return !isInField && index < count - 1 ? index + 1 : null
    case 'ArrowLeft':
      return index > 0 ? index - 1 : null
    default:
      return null
  }
}

type PanelProps = Pick<AppsLauncherProps, 'apps' | 'onClose' | 'onLaunchApp'>

function Apps({ apps, onClose, onLaunchApp }: PanelProps) {
  const [query, setQuery] = useState('')
  const isMobile = useIsMobile()
  const isReduced = useReducedMotion()
  const fieldRef = useRef<HTMLInputElement>(null)
  const gridRef = useRef<HTMLUListElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // On a phone the field would bring up the keyboard, over the apps.
  const keepFocusAway = useFocusWhileOpen(isMobile ? panelRef : fieldRef)
  const isSearching = query.trim() !== ''
  const found = findApps(apps, query)
  const first = isSearching ? found[0] : undefined

  // On its way out, the panel is still there for a moment.
  const isPresent = useIsPresent()

  const launch = (app: AppDefinition, launchOrigin?: LaunchOriginRect) => {
    if (!isPresent) return
    keepFocusAway()
    onClose()
    onLaunchApp(app.id, launchOrigin)
  }

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (isShellShortcut(event)) {
      keepFocusAway()
      onClose()
      return
    }
    const active = document.activeElement
    if (isBesidePanel(active)) {
      if (event.key === 'Escape' && !active?.closest('[role="menu"]')) onClose()
      return
    }
    // The window behind stays as it is: no key typed here is for it.
    event.stopPropagation()
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return

    const field = fieldRef.current
    const tiles = [...(gridRef.current?.querySelectorAll('button') ?? [])]
    const index = tiles.findIndex(tile => tile === active)
    const isInField = active === field

    if (event.key === 'Escape') {
      event.preventDefault()
      if (isInField && query) setQuery('')
      else onClose()
      return
    }
    if (isInField && event.key === 'Enter' && first) {
      event.preventDefault()
      launch(first)
      return
    }
    const next = getNextAppIndex(event.key, index, tiles.length)
    if (next !== null) {
      event.preventDefault()
      const target = next < 0 ? field : tiles[next]
      target?.focus()
      return
    }
    // A letter typed anywhere goes into the field.
    if (!isInField && event.key.length === 1 && event.key !== ' ') field?.focus()
  })

  useEffect(() => {
    if (!isPresent) return
    // Before anything else hears it, wherever the focus is: a click on the glass takes it from the field.
    const listener = (event: KeyboardEvent) => handleKeyDown(event)
    window.addEventListener('keydown', listener, { capture: true })
    return () => window.removeEventListener('keydown', listener, { capture: true })
  }, [isPresent])

  return (
    // Opacity is on the glass itself: a fading parent would take its blur.
    <GlassCard
      className="flex min-h-0 flex-col overflow-clip"
      padding="none"
      variants={{
        hidden: { opacity: 0, scale: isReduced ? 1 : 0.96, transition: { duration: 0.15 } },
        shown: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } },
      }}
      variant="glass"
    >
      <div className="flex min-h-0 flex-col outline-none" ref={panelRef} tabIndex={-1}>
        <CommandSearchField
          label="Search apps"
          onChange={event => setQuery(event.target.value)}
          placeholder="Search Apps"
          ref={fieldRef}
          value={query}
        />
        {/* Always there, so a screen reader hears it change. */}
        <p className="sr-only" role="status">
          {isSearching &&
            (first ? `${found.length} found. Enter opens ${first.name}.` : 'No apps found')}
        </p>
        {found.length > 0 ? (
          <ScrollArea
            className="flex flex-col"
            orientation="vertical"
            scrollFade="vertical"
            showScrollbarOnHover
          >
            <ul className="grid grid-cols-4 gap-1 p-3 sm:p-4" ref={gridRef}>
              {found.map(app => (
                <li className="min-w-0" key={app.id}>
                  <AppTile app={app} isChosen={app === first} onLaunch={launch} variant="apps" />
                </li>
              ))}
            </ul>
          </ScrollArea>
        ) : (
          <p
            aria-hidden
            className="text-muted-foreground flex h-37 items-center justify-center text-sm"
          >
            No apps found
          </p>
        )}
      </div>{' '}
    </GlassCard>
  )
}

/** Every app, over the desktop, where Spotlight opens too. */
export function AppsPanel({ isOpen, ...props }: AppsLauncherProps) {
  // Opened again before it is gone, it starts afresh all the same.
  const [opening, setOpening] = useState({ count: 0, isOpen })
  if (opening.isOpen !== isOpen) {
    setOpening({ count: opening.count + Number(isOpen), isOpen })
  }

  return (
    <FlyoutPanel
      animation="fade"
      ariaLabel="Apps"
      backdropLabel="Close Apps"
      className="contents"
      contentClassName="flex max-h-full w-150 max-w-full flex-col"
      contentSlot="os-app-center"
      floating
      layerClassName="items-start justify-center pt-[10vh] pb-[var(--os-launcher-height,3rem)] sm:pt-[calc(10vh+3.25rem)]"
      onClose={props.onClose}
      open={isOpen}
    >
      <Apps key={opening.count} {...props} />
    </FlyoutPanel>
  )
}
