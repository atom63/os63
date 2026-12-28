import { closeWindowCommand } from '@/os/apps/common'
import { useIsNarrowWindow } from '@/os/apps/common/use-is-narrow-window'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { Icons } from '@atom63/icons/icons'
import {
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  WindowChrome,
  WindowScrollArea,
} from '@atom63/os63/windowing/components'
import { platformCommands, ToolbarButton, Toolbar } from '@atom63/ui-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { AboutSection } from './about-section'
import { AppearanceSection } from './appearance/appearance-section'
import { Atom63Section } from './appearance/atom63-section'
import { WallpaperSelector } from './appearance/wallpaper'
import { LocationSection } from './location-section'
import { SETTINGS_SECTIONS, type SettingsSectionId, SettingsSidebar } from './settings-sidebar'

/** Narrower than this, the list and the page do not fit side by side. */
const TWO_COLUMN_WIDTH = 560

const PAGES: Record<SettingsSectionId, React.ComponentType> = {
  about: AboutSection,
  appearance: AppearanceSection,
  atom63: Atom63Section,
  location: LocationSection,
  wallpaper: WallpaperSelector,
}

interface SettingsAppProps {
  appId: string
  windowId: string
}

export function SettingsApp({ windowId }: SettingsAppProps) {
  const [section, setSection] = useState<SettingsSectionId>('appearance')
  // Only a narrow window goes from the list to a page and back.
  const [isPageOpen, setIsPageOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isNarrow = useIsNarrowWindow(containerRef, TWO_COLUMN_WIDTH)
  const prefersReducedMotion = useReducedMotion()
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const scrollRef = useWindowScroll<HTMLDivElement>(windowId, isFocused)

  // Going to a page or back turns off the control that had the focus, so it goes to the next one.
  const backRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const wasPageOpen = useRef(isPageOpen)
  useEffect(() => {
    if (wasPageOpen.current === isPageOpen) return
    wasPageOpen.current = isPageOpen
    if (!isNarrow) return
    const row = listRef.current?.querySelector<HTMLElement>(`[data-section="${section}"]`)
    ;(isPageOpen ? backRef.current : row)?.focus()
  }, [isNarrow, isPageOpen, section])

  const goTo = (id: SettingsSectionId) => {
    setSection(id)
    setIsPageOpen(true)
  }

  const canUndo = usePersonalizationStore(state => state.undoStack.length > 0)
  const canRedo = usePersonalizationStore(state => state.redoStack.length > 0)
  const undo = usePersonalizationStore(state => state.undo)
  const redo = usePersonalizationStore(state => state.redo)
  const reset = usePersonalizationStore(state => state.reset)
  useWindowMenu(windowId, [
    { id: 'file', label: 'File', items: [closeWindowCommand(windowId)] },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        { id: 'undo', label: 'Undo', keys: platformCommands.undo, disabled: !canUndo, run: undo },
        { id: 'redo', label: 'Redo', keys: platformCommands.redo, disabled: !canRedo, run: redo },
        'separator',
        { id: 'reset', label: 'Reset to Default Settings', run: reset },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: SETTINGS_SECTIONS.map(({ id, label }) => ({
        id,
        label,
        checked: section === id,
        run: () => goTo(id),
      })),
    },
  ])

  const label = SETTINGS_SECTIONS.find(({ id }) => id === section)?.label
  const isList = isNarrow && !isPageOpen
  const Page = PAGES[section]
  const page = (
    <WindowScrollArea key={section} viewportRef={scrollRef}>
      <div className="gap-section p-inset mx-auto flex max-w-2xl flex-col">
        <Page />
      </div>
    </WindowScrollArea>
  )

  return (
    <div className="relative flex h-full overflow-hidden" ref={containerRef}>
      <WindowChrome
        isSidebarOpen={!isNarrow}
        leading={
          isNarrow ? (
            <Toolbar aria-label="Navigation">
              <ToolbarButton
                aria-label="Back to all settings"
                disabled={!isPageOpen}
                ref={backRef}
                onClick={() => setIsPageOpen(false)}
                size="icon"
              >
                <Icons.chevronLeft aria-hidden />
              </ToolbarButton>
            </Toolbar>
          ) : undefined
        }
        sidebar={<SettingsSidebar onSelect={goTo} section={section} />}
        title={isList ? 'Settings' : label}
      />
      {isNarrow ? (
        <>
          <div className="absolute inset-0 isolate" inert={isPageOpen} ref={listRef}>
            <SettingsSidebar isPage onSelect={goTo} section={section} />
          </div>
          {/* The page slides over the list, and back out the way it came. */}
          <AnimatePresence initial={false}>
            {isPageOpen && (
              <motion.div
                animate={{ x: 0 }}
                className="bg-background absolute inset-0 z-10 flex flex-col"
                exit={{ x: '100%' }}
                initial={{ x: '100%' }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', damping: 30, stiffness: 300 }
                }
              >
                {page}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col">{page}</div>
      )}
    </div>
  )
}
