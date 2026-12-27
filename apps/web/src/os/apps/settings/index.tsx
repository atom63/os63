import { lazy, Suspense, useEffect, useState } from 'react'
import { closeWindowCommand } from '@/os/apps/common'
import {
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  WindowScrollArea,
} from '@/os/components/window'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { platformCommands, Tabs, TabsContent, TabsList, TabsTrigger } from '@atom63/ui-react'
import { AboutSection } from './about-section'
import { AppearanceSection } from './appearance/appearance-section'
import { LocationSection } from './location-section'
import { SettingsToolbar } from './settings-toolbar'

const loadDebugPage = () => import('@/components/dev/debug-page')
const loadDebugPageReset = () => import('@/components/dev/debug-page-reset')
const DebugPage = lazy(loadDebugPage)
const DebugPageReset = lazy(loadDebugPageReset)

interface SettingsAppProps {
  appId: string
  initialSection?: SettingsSection
  interactionState?: SettingsInteractionState
  windowId: string
}

type SettingsSection = 'appearance' | 'location' | 'debug' | 'about'
type SettingsInteractionState = 'rest' | 'active-hover'

const SECTIONS: { id: SettingsSection; label: string }[] = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'location', label: 'Location' },
  { id: 'debug', label: 'Debug' },
  { id: 'about', label: 'About' },
]

export function SettingsApp({
  interactionState = 'rest',
  initialSection = 'appearance',
  windowId,
}: SettingsAppProps) {
  const [section, setSection] = useState<string>(initialSection)

  // Fetch the Debug page with the window, so its tab opens without a blank frame.
  useEffect(() => {
    void Promise.allSettled([loadDebugPage(), loadDebugPageReset()])
  }, [])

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
        {
          id: 'undo',
          label: 'Undo',
          keys: platformCommands.undo,
          disabled: !canUndo,
          run: undo,
        },
        {
          id: 'redo',
          label: 'Redo',
          keys: platformCommands.redo,
          disabled: !canRedo,
          run: redo,
        },
        'separator',
        { id: 'reset', label: 'Reset Appearance', run: reset },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: SECTIONS.map(({ id, label }) => ({
        id,
        label,
        checked: section === id,
        run: () => setSection(id),
      })),
    },
  ])

  // Scroll persistence
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const scrollRef = useWindowScroll<HTMLDivElement>(windowId, isFocused)

  return (
    <Tabs
      className="flex h-full min-h-0 flex-col gap-0 overflow-hidden"
      onValueChange={setSection}
      value={section}
    >
      <SettingsToolbar
        pageReset={
          section === 'debug' ? (
            <Suspense fallback={null}>
              <DebugPageReset />
            </Suspense>
          ) : undefined
        }
      />

      <WindowScrollArea viewportClassName="px-4 py-4" viewportRef={scrollRef}>
        <div className="mx-auto flex min-h-full max-w-3xl flex-col">
          <TabsList
            className="group/settings-tabs z-10"
            data-settings-interaction={
              interactionState === 'active-hover' ? 'active-hover' : undefined
            }
            size="sm"
            variant="attached"
          >
            {SECTIONS.map(({ id, label }) => (
              <TabsTrigger key={id} value={id}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {/* Panels are direct siblings of the tab list so the attached folder
              body (auto-styled by @atom63/ui-react via :has()) merges with the
              active tab. The card supplies its own padding. */}
          <TabsContent className="text-foreground mt-0 flex-1" value="appearance">
            <div className="space-y-5">
              <AppearanceSection />
            </div>
          </TabsContent>

          <TabsContent className="text-foreground mt-0 flex-1" value="location">
            <div className="space-y-5">
              <LocationSection />
            </div>
          </TabsContent>

          <TabsContent className="text-foreground mt-0 flex-1" value="debug">
            <div className="space-y-5">
              <Suspense fallback={null}>
                <DebugPage />
              </Suspense>
            </div>
          </TabsContent>

          <TabsContent className="text-foreground mt-0 flex-1" value="about">
            <div className="space-y-5">
              <AboutSection />
            </div>
          </TabsContent>
        </div>
      </WindowScrollArea>
    </Tabs>
  )
}
