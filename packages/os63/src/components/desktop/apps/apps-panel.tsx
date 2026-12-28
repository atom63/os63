import { SearchField } from '@atom63/ui-react'
import { motion, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useRef, useState } from 'react'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import type { AppDefinition, LaunchOriginRect } from '../../../windowing/core/types'
import { FlyoutPanel } from '../flyout-panel/flyout-panel'
import { useFocusWhileOpen } from '../flyout-panel/use-focus-while-open'
import { AppTile } from './app-tile'
import type { AppsLauncherProps } from './apps-launcher'
import { findApps } from './utils'

const COLUMNS = 4

/** Shortcuts of the shell that also answer while the panel is open. */
const SHELL_KEYS = new Set(['k', ','])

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

  const launch = (app: AppDefinition, launchOrigin?: LaunchOriginRect) => {
    keepFocusAway()
    onClose()
    onLaunchApp(app.id, launchOrigin)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const hasModifier = event.metaKey || event.ctrlKey || event.altKey
    if (hasModifier && SHELL_KEYS.has(event.key.toLowerCase())) return
    // The window behind stays as it is: no key typed here is for it.
    event.stopPropagation()
    if (hasModifier || event.nativeEvent.isComposing) return

    const field = fieldRef.current
    const tiles = [...(gridRef.current?.querySelectorAll('button') ?? [])]
    const index = tiles.findIndex(tile => tile === document.activeElement)
    const isInField = document.activeElement === field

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
  }

  return (
    // Opacity is on the glass itself: a fading parent would take its blur.
    <motion.div
      className="border-foreground/10 bg-popover/75 text-popover-foreground shadow-elevation-4 flex max-h-full flex-col overflow-clip rounded-3xl border [backdrop-filter:var(--a63-glass-backdrop)] outline-none"
      onKeyDown={handleKeyDown}
      ref={panelRef}
      tabIndex={-1}
      variants={{
        hidden: { opacity: 0, scale: isReduced ? 1 : 0.96, transition: { duration: 0.15 } },
        shown: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } },
      }}
    >
      <div className="shrink-0 px-4 pt-4">
        <SearchField
          aria-label="Search apps"
          onValueChange={setQuery}
          placeholder="Search Apps"
          ref={fieldRef}
          size="lg"
          value={query}
          variant="filled"
        />
      </div>
      {/* Always there, so a screen reader hears it change. */}
      <p className="sr-only" role="status">
        {isSearching &&
          (first ? `${found.length} found. Enter opens ${first.name}.` : 'No apps found')}
      </p>
      {found.length > 0 ? (
        <ul className="grid min-h-0 grid-cols-4 gap-1 overflow-y-auto p-3 sm:p-4" ref={gridRef}>
          {found.map(app => (
            <li className="min-w-0" key={app.id}>
              <AppTile app={app} isChosen={app === first} onLaunch={launch} variant="apps" />
            </li>
          ))}
        </ul>
      ) : (
        <p
          aria-hidden
          className="text-muted-foreground flex h-37 items-center justify-center text-sm"
        >
          No apps found
        </p>
      )}
    </motion.div>
  )
}

/** Every app, over the desktop, where Spotlight opens too. */
export function AppsPanel({ isOpen, ...props }: AppsLauncherProps) {
  return (
    <FlyoutPanel
      animation="fade"
      ariaLabel="Apps"
      backdropLabel="Close Apps"
      contentClassName="flex max-h-full w-150 max-w-full flex-col"
      contentSlot="os-app-center"
      floating
      layerClassName="items-start justify-center pt-[10vh] pb-[var(--os-launcher-height,3rem)] sm:pt-[calc(10vh+3.25rem)]"
      onClose={props.onClose}
      open={isOpen}
    >
      <Apps {...props} />
    </FlyoutPanel>
  )
}
