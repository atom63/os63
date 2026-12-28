import { ScrollArea } from '@atom63/ui-react'
import type { ReactNode } from 'react'
import { FlyoutPanel } from '../../flyout-panel/flyout-panel'
import { AppTile } from '../app-tile'
import type { AppsLauncherProps } from '../apps-launcher'
import { StartMenuFooter } from './start-menu-footer'
import { StartMenuRecommended } from './start-menu-recommended'
import { StartMenuSearch } from './start-menu-search'
import { useStartMenu } from './use-start-menu'

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="mb-3 last:mb-0 sm:mb-7">
      <h2 className="text-muted-foreground mb-1.5 text-xs font-medium sm:mb-3">{title}</h2>
      {children}
    </section>
  )
}

/** The Start menu of the Windows shell. */
export function StartMenu(props: AppsLauncherProps) {
  const { isOpen, onClose } = props
  const menu = useStartMenu(props)
  const { recommendedApps, recommendedDocuments } = menu
  const hasRecommended = recommendedApps.length > 0 || recommendedDocuments.length > 0

  return (
    <FlyoutPanel
      ariaLabel="Start menu"
      backdropLabel="Close Start menu"
      className="contents"
      contentClassName="flex max-h-[45rem] w-full max-w-[var(--os-flyout-width-start-menu,42rem)] flex-col rounded-lg p-0"
      contentDataAttributes={{ 'data-app-center-variant': 'start-menu' }}
      contentSlot="os-app-center"
      heightVariant="available"
      layerClassName="items-end justify-center px-3 pb-[calc(var(--os-launcher-height,3rem)+0.75rem)]"
      onClose={onClose}
      open={isOpen}
    >
      <div className="border-border/60 bg-background/25 flex shrink-0 items-center border-b px-3 py-2.5 sm:px-6 sm:py-4">
        <StartMenuSearch
          inputRef={menu.searchInputRef}
          onQueryChange={menu.setQuery}
          onSubmit={menu.openFirst}
          query={menu.query}
        />
      </div>
      <ScrollArea
        className="bg-background/20 h-0 flex-1"
        showScrollbarOnHover
        viewportClassName="px-3 py-2 sm:px-8 sm:py-5 md:px-12 md:py-6"
      >
        {menu.sections.map(({ apps, title }) => (
          <Section key={title} title={title}>
            <div className="grid grid-cols-3 gap-x-1.5 gap-y-2 min-[480px]:grid-cols-4 sm:grid-cols-6 sm:gap-x-2 sm:gap-y-3">
              {apps.map(app => (
                <AppTile app={app} key={app.id} onLaunch={menu.launch} variant="start-menu" />
              ))}
            </div>
          </Section>
        ))}
        {menu.isNothingFound && (
          <p className="text-muted-foreground py-16 text-center text-sm">No apps found</p>
        )}
        {hasRecommended && !menu.isSearching && (
          <Section title="Recommended">
            <StartMenuRecommended
              apps={recommendedApps}
              documents={recommendedDocuments}
              onLaunchApp={menu.launch}
              onLaunchDocument={menu.launchDocument}
            />
          </Section>
        )}
      </ScrollArea>
      <StartMenuFooter />
    </FlyoutPanel>
  )
}
