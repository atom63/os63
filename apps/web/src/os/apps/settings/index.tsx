import { closeWindowCommand } from '@/os/apps/common'
import { NarrowPage } from '@/os/apps/common/narrow-page'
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
import { platformCommands, Toolbar, ToolbarButton, ToolbarGroup } from '@atom63/ui-react'
import { useEffect, useRef, useState } from 'react'
import { AboutSection } from './about-section'
import { AppearanceSection } from './appearance/appearance-section'
import { Atom63Section } from './appearance/atom63-section'
import { WallpaperSelector } from './appearance/wallpaper'
import { DockSection } from './dock-section'
import { LocationSection } from './location-section'
import { useRequestedSection } from './open-settings'
import { SETTINGS_SECTIONS, type SettingsSectionId } from './settings-sections'
import { SettingsSidebar } from './settings-sidebar'

/** Narrower than this, the list and the page do not fit side by side. */
const TWO_COLUMN_WIDTH = 560

const PAGES: Record<SettingsSectionId, React.ComponentType> = {
  about: AboutSection,
  appearance: AppearanceSection,
  atom63: Atom63Section,
  dock: DockSection,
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
  // The page slides when someone goes to it or back, not when the window opens or is resized.
  const [canSlide, setCanSlide] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isNarrow = useIsNarrowWindow(containerRef, TWO_COLUMN_WIDTH)
  // Beside the list a page is always open, and stays so when the window gets narrower.
  if (isNarrow === false && !isPageOpen) setIsPageOpen(true)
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
    setCanSlide(true)
    if (id !== section) scrollRef.current?.scrollTo({ top: 0 })
  }

  const requested = useRequestedSection(state => state.section)
  useEffect(() => {
    if (!requested) return
    goTo(requested)
    useRequestedSection.setState({ section: null })
  })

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
        { id: 'reset', label: 'Reset Appearance', run: reset },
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
  const isList = isNarrow === true && !isPageOpen
  const Page = PAGES[section]

  return (
    <div className="relative flex h-full overflow-hidden" ref={containerRef}>
      <WindowChrome
        isSidebarOpen={!isNarrow}
        leading={
          isNarrow ? (
            <Toolbar aria-label="Navigation">
              <ToolbarGroup>
                <ToolbarButton
                  aria-label="Back to all settings"
                  disabled={!isPageOpen}
                  ref={backRef}
                  onClick={() => {
                    setCanSlide(true)
                    setIsPageOpen(false)
                  }}
                  size="icon"
                >
                  <Icons.chevronLeft aria-hidden />
                </ToolbarButton>
              </ToolbarGroup>
            </Toolbar>
          ) : undefined
        }
        sidebar={<SettingsSidebar onSelect={goTo} section={section} />}
        title={isList ? 'Settings' : label}
      />
      {isNarrow && (
        <div className="absolute inset-0 isolate" inert={isPageOpen} ref={listRef}>
          <SettingsSidebar isPage onSelect={goTo} section={section} />
        </div>
      )}
      <NarrowPage canSlide={canSlide} isNarrow={isNarrow === true} isOpen={isPageOpen}>
        <WindowScrollArea viewportRef={scrollRef}>
          <div className="gap-section p-inset mx-auto flex max-w-2xl flex-col">
            <Page />
          </div>
        </WindowScrollArea>
      </NarrowPage>
    </div>
  )
}
