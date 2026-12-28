import { cn } from '../../../core/cn'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import { AppsEmptyState } from './apps-empty-state'
import { AppsFooter } from './apps-footer'
import { AppsGrid } from './apps-grid'
import { AppsHeader, AppsScrollBody } from './apps-layout'
import { AppsRecommended } from './apps-recommended'
import { AppsSearch } from './apps-search'
import { AppsSection } from './apps-section'
import { CATEGORY_LABELS } from './constants'
import type { useAppsLauncherState } from './use-apps-launcher-state'

interface AppsContentProps {
  behavior: OsAppCenterBehavior
  state: ReturnType<typeof useAppsLauncherState>
}

export function AppsContent({ behavior, state }: AppsContentProps) {
  const {
    categoryGroups,
    filteredApps,
    handleLaunchDocument,
    handleLaunchFromEvent,
    handleSearchSubmit,
    isStartMenu,
    primaryApps,
    query,
    recommendedApps,
    recommendedDocuments,
    searchInputRef,
    setQuery,
    showPinnedSection,
  } = state

  const showRecommended =
    behavior.showRecommended && (recommendedApps.length > 0 || recommendedDocuments.length > 0)

  return (
    <div
      className={cn(isStartMenu ? 'contents' : 'flex min-h-0 flex-1 flex-col')}
      data-slot="os-app-center-content"
    >
      {behavior.showSearch ? (
        <AppsHeader isStartMenu={isStartMenu}>
          <AppsSearch
            className={isStartMenu ? 'flex-1' : 'w-full max-w-xl'}
            inputRef={searchInputRef}
            onQueryChange={setQuery}
            onSubmit={handleSearchSubmit}
            query={query}
          />
        </AppsHeader>
      ) : null}

      <AppsScrollBody isStartMenu={isStartMenu}>
        {showPinnedSection ? (
          <AppsSection isStartMenu={isStartMenu} slot="os-app-center-pinned" title="Pinned">
            <AppsGrid apps={primaryApps} behavior={behavior} onLaunch={handleLaunchFromEvent} />
          </AppsSection>
        ) : null}

        {showRecommended ? (
          <AppsSection
            isStartMenu={isStartMenu}
            slot="os-app-center-recommended"
            title="Recommended"
          >
            <AppsRecommended
              apps={recommendedApps}
              behavior={behavior}
              documents={recommendedDocuments}
              onLaunchApp={handleLaunchFromEvent}
              onLaunchDocument={handleLaunchDocument}
            />
          </AppsSection>
        ) : null}

        {behavior.showAllApps && behavior.defaultView === 'category' ? (
          <div className="space-y-5" data-slot="os-app-center-all-apps">
            {categoryGroups.map(([category, groupApps]) => (
              <AppsSection
                isStartMenu={isStartMenu}
                key={category}
                slot="os-app-center-category"
                title={CATEGORY_LABELS[category]}
              >
                <AppsGrid apps={groupApps} behavior={behavior} onLaunch={handleLaunchFromEvent} />
              </AppsSection>
            ))}
          </div>
        ) : null}

        {behavior.showAllApps && behavior.defaultView !== 'category' ? (
          <AppsSection isStartMenu={isStartMenu} slot="os-app-center-all-apps" title="All apps">
            <AppsGrid apps={filteredApps} behavior={behavior} onLaunch={handleLaunchFromEvent} />
          </AppsSection>
        ) : null}

        {filteredApps.length === 0 ? <AppsEmptyState /> : null}
      </AppsScrollBody>

      {isStartMenu ? <AppsFooter /> : null}
    </div>
  )
}
