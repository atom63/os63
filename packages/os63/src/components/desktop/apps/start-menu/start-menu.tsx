import { ScrollArea } from '@atom63/ui-react'
import type { ReactNode } from 'react'
import { FlyoutPanel } from '../../flyout-panel/flyout-panel'
import type { AppDefinition, LaunchOriginRect } from '../../../../windowing/core/types'
import { AppTile } from '../app-tile'
import type { AppsLauncherProps } from '../apps-launcher'
import { StartMenuFooter } from './start-menu-footer'
import { StartMenuRecommended } from './start-menu-recommended'
import { StartMenuSearch } from './start-menu-search'
import { useStartMenu } from './use-start-menu'

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section>
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  )
}

interface AppGridProps {
  apps: AppDefinition[]
  onLaunch: (app: AppDefinition, launchOrigin?: LaunchOriginRect) => void
}

/** Tiles reach past the content edge, so that what is drawn in them starts on it. */
function AppGrid({ apps, onLaunch }: AppGridProps) {
  return (
    <div className="-ms-3 -me-1.5 grid grid-cols-[repeat(4,--spacing(16))] justify-between gap-y-1 sm:-mx-5 sm:grid-cols-[repeat(6,--spacing(20))]">
      {apps.map(app => (
        <AppTile app={app} key={app.id} onLaunch={onLaunch} variant="start-menu" />
      ))}
    </div>
  )
}

/** The Start menu of the Windows shell: as tall as what it holds, up to the room over the taskbar. */
export function StartMenu(props: AppsLauncherProps) {
  const { isOpen, onClose } = props
  const menu = useStartMenu(props)

  return (
    <FlyoutPanel
      ariaLabel="Start menu"
      backdropLabel="Close Start menu"
      className="contents"
      contentClassName="flex max-h-[min(45rem,calc(100dvh-var(--os-launcher-height,3rem)-1.5rem))] w-full max-w-[var(--os-flyout-width-start-menu,40rem)] flex-col rounded-lg p-0"
      contentDataAttributes={{ 'data-app-center-variant': 'start-menu' }}
      contentSlot="os-app-center"
      layerClassName="items-end justify-center px-3 pb-[calc(var(--os-launcher-height,3rem)+0.75rem)]"
      onClose={onClose}
      open={isOpen}
    >
      <div className="shrink-0 px-4 pt-4 sm:px-8 sm:pt-8">
        <StartMenuSearch
          inputRef={menu.searchInputRef}
          onQueryChange={menu.setQuery}
          onSubmit={menu.openFirst}
          query={menu.query}
        />
      </div>
      <ScrollArea
        className="flex min-h-80 flex-col"
        showScrollbarOnHover
        viewportClassName="min-h-0 flex-1 px-4 py-6 sm:px-8"
      >
        <div className="flex flex-col gap-6">
          {menu.isNothingFound ? (
            <p className="text-muted-foreground py-16 text-center text-sm">No apps found</p>
          ) : (
            <Section title={menu.top.title}>
              <AppGrid apps={menu.top.apps} onLaunch={menu.launch} />
            </Section>
          )}
          {menu.recentItems.length > 0 && !menu.isSearching && (
            <Section title="Recommended">
              <StartMenuRecommended items={menu.recentItems} onLaunch={menu.launchRecent} />
            </Section>
          )}
          {menu.rest && (
            <Section title={menu.rest.title}>
              <AppGrid apps={menu.rest.apps} onLaunch={menu.launch} />
            </Section>
          )}
        </div>
      </ScrollArea>
      <StartMenuFooter />
    </FlyoutPanel>
  )
}
