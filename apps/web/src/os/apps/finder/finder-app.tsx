import {
  ToolbarSidebarButton,
  useWindowKeydown,
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  useWindowUIStore,
  WindowChrome,
  WindowScrollArea,
  WindowSidebar,
} from '@atom63/os63/windowing/components'
import {
  getEditMenuItems,
  getFileCommands,
  getFileContextMenu,
  getFolderContextMenu,
  openFile,
  renameFile,
  useFileActions,
} from '@/os/files/file-actions'
import { FileDialogs } from '@/os/files/file-dialogs'
import { type FileWords, useFileWords } from '@/os/files/file-words'
import { startFileDrag, useFileDrop } from '@/os/files/file-drag'
import { useVfs } from '@/services/use-vfs'
import { getVfsFolderByPath, getVfsItemById, VFS_TRASH_ID } from '@/services/vfs'
import { cn } from '@atom63/os63/windowing'
import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'
import type { WindowMenus } from '@atom63/os63/windowing/types'
import { platformCommands, Toolbar, ToolbarButton } from '@atom63/ui-react'
import { Icons } from '@atom63/icons/icons'
import type { AppCommand, AppMenu } from '@atom63/ui-react/desktop'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { closeWindowCommand } from '@/os/apps/common'
import {
  ExplorerAddressRow,
  ExplorerCommandBar,
  type FileColumn,
  FileColumnsView,
  FileGridView,
  FileListView,
  FilePreviewPane,
  FinderEmptyContextMenu,
  FinderNavigation,
  FinderScopeBar,
  FinderSearchField,
  FinderSidebar,
  FinderStatusBar,
  FinderViewTools,
  type NavigationState,
  QuickLook,
  type SearchScope,
  type ViewMode,
  VIEWS,
} from './components'
import {
  type FileSort,
  getNextSort,
  getSortLabels,
  searchFiles,
  SORT_KEYS,
  sortFiles,
  type SortKey,
} from './file-query'
import { type FileSystemItem, getFolderByPath, getParentPath } from './file-system'
import { usePersonalizationStore } from '@/stores/personalization-store'

/** Where a folder is now: it may have a new name or place, or be gone since the window went there. */
function findPath({ folderId, path }: NavigationState): string {
  const folder = folderId ? getVfsItemById(folderId) : null
  if (folder) return folder.path
  let found = path
  while (found !== '/' && !getFolderByPath(found)) found = getParentPath(found)
  return found
}

const isInside = (path: string, folderPath: string) =>
  folderPath === '/' || path === folderPath || path.startsWith(`${folderPath}/`)

const getPlace = (path: string, root = path): NavigationState => ({
  folderId: getVfsFolderByPath(path)?.id,
  path,
  root: isInside(path, root) ? root : path,
})

/** The folders from one down to another, both included. */
function getFolderPaths(root: string, path: string): string[] {
  const paths = [path]
  while (paths[0] !== root && paths[0] !== '/') paths.unshift(getParentPath(paths[0]))
  return paths
}

function getFolderName(path: string, words: FileWords): string {
  if (path === '/') return 'Home'
  const folder = getFolderByPath(path)
  return folder?.id === VFS_TRASH_ID ? words.trash : (folder?.name ?? '')
}

interface FinderAppProps {
  appId: string
  /** The folder the window opens on. */
  path?: string
  windowId: string
}

export function FinderApp({ appId: _appId, path = '/', windowId }: FinderAppProps) {
  const files = useVfs()
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [navigation, setNavigation] = useState(() => getPlace(path))
  const [navigationHistory, setNavigationHistory] = useState(() => [getPlace(path)])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [isOverlay, setIsOverlay] = useState(false)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const copiedIds = useFileActions(state => state.copiedIds)
  const containerRef = useRef<HTMLDivElement>(null)

  // Scroll persistence for nested scroll container
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const contentScrollRef = useWindowScroll<HTMLDivElement>(windowId, isFocused)

  // Get window manager for launching apps
  const { launchApp, setShownDocument } = useWindowManager()
  const words = useFileWords()
  const isMac = usePersonalizationStore(state => state.osSystem === 'macos')
  const [sort, setSort] = useState<FileSort | null>(null)
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<SearchScope>('home')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const [isQuickLookOpen, setIsQuickLookOpen] = useState(false)
  // Until the person says otherwise, a preview belongs to the columns.
  const [isPreviewWanted, setIsPreviewWanted] = useState<boolean | null>(null)
  const isPreviewVisible = isPreviewWanted ?? (viewMode === 'columns' && !isOverlay)

  // Get sidebar state from store
  const isSidebarVisible = useWindowUIStore(state => state.sidebarStates[windowId] ?? true)
  const sidebarWidth = useWindowUIStore(state => state.sidebarWidths[windowId] ?? 208)
  const setSidebarState = useWindowUIStore(state => state.setSidebarState)

  // Get current folder and its contents
  const currentPath = findPath(navigation)
  // Opening this folder from elsewhere then comes back to this window, until it forgets its place.
  useEffect(() => {
    setShownDocument(windowId, currentPath)
    return () => setShownDocument(windowId)
  }, [currentPath, setShownDocument, windowId])
  const isSearching = query.trim() !== ''
  // Results come from many folders, so there is no one folder for new files.
  const folderId = isSearching ? null : (getVfsFolderByPath(currentPath)?.id ?? null)
  // Results have no folders to go through, so they are a list.
  const isColumns = viewMode === 'columns' && !isSearching
  // Each column takes files for its own folder.
  const { dropProps, isDropTarget } = useFileDrop(isColumns ? null : folderId)
  const currentItems = useMemo(() => {
    // Reading the files again when they change is what `files` is for.
    void files
    // So do the names of the apps, which each system has its own for.
    void isMac
    const found = isSearching
      ? searchFiles(query, scope === 'home' ? '/' : currentPath)
      : (getFolderByPath(currentPath)?.children ?? [])
    return sortFiles(found, sort)
  }, [currentPath, files, isMac, isSearching, query, scope, sort])
  const selectedItems = currentItems.filter(item => selectedIds.has(item.id))

  // Navigation with history tracking
  const navigateTo = useCallback(
    (newPath: string, root?: string) => {
      const newState = getPlace(newPath, root ?? navigation.root)
      // Add to history
      setNavigationHistory(prev => {
        const newHistory = prev.slice(0, historyIndex + 1)
        newHistory.push(newState)
        setHistoryIndex(newHistory.length - 1)
        return newHistory
      })
      setNavigation(newState)
      setSelectedIds(new Set())
      setQuery('')
      setIsSearchOpen(false)
    },
    [historyIndex, navigation.root]
  )

  const goToPlace = useCallback((place: string) => navigateTo(place, place), [navigateTo])

  const showInFolder = (item: FileSystemItem) => {
    goToPlace(getParentPath(item.path))
    setSelectedIds(new Set([item.id]))
  }

  const handleTogglePreview = () => setIsPreviewWanted(!isPreviewVisible)

  const handleFind = () => {
    setIsSearchOpen(true)
    // The field of a narrow window is there only after this.
    requestAnimationFrame(() => {
      searchRef.current?.focus()
      searchRef.current?.select()
    })
  }

  const handleSearch = (newQuery: string) => {
    setQuery(newQuery)
    setSelectedIds(new Set())
  }

  const closeSearch = () => {
    handleSearch('')
    setIsSearchOpen(false)
    searchRef.current?.blur()
  }

  // Dragging one of the selected files takes them all along.
  const handleDragStart = (event: React.DragEvent, id: string) => {
    startFileDrag(event, selectedIds.has(id) ? selectedItems.map(item => item.id) : [id])
  }

  const handleRenamed = (id: string, name: string | null) => {
    setRenamingId(null)
    if (name !== null) renameFile(id, name)
  }

  // Context menu handlers
  const handleCopyName = useCallback((item: FileSystemItem) => {
    navigator.clipboard.writeText(item.name).catch((error: unknown) => {
      // Clipboard access can be denied (permissions / insecure context).
      console.warn('[Finder] Copy name failed', error)
    })
  }, [])

  const handleGetInfo = (item: FileSystemItem) => {
    setSelectedIds(new Set([item.id]))
    setIsPreviewWanted(true)
  }

  // Handle item open (double-click)
  const handleItemOpen = (item: FileSystemItem) => {
    if (item.type === 'folder') {
      navigateTo(item.path)
      return
    }

    openFile(item)
  }

  // Several files open side by side; a folder opens in this window, so only on its own.
  const handleItemsOpen = (items: readonly FileSystemItem[]) => {
    for (const item of items) {
      if (items.length === 1 || item.type !== 'folder') handleItemOpen(item)
    }
  }

  // Navigate up one level
  const handleNavigateUp = useCallback(() => {
    if (currentPath !== '/') {
      const parentPath = getParentPath(currentPath)
      navigateTo(parentPath)
    }
  }, [currentPath, navigateTo])

  // History navigation
  const goInHistory = (index: number) => {
    const place = navigationHistory.at(index)
    if (index < 0 || !place) return
    setHistoryIndex(index)
    setNavigation(place)
    setSelectedIds(new Set())
    setQuery('')
    setIsSearchOpen(false)
  }
  const handleGoBack = () => goInHistory(historyIndex - 1)
  const handleGoForward = () => goInHistory(historyIndex + 1)

  const canGoBack = historyIndex > 0
  const canGoForward = historyIndex < navigationHistory.length - 1

  // Auto-collapse sidebar based on window/viewport width
  useEffect(() => {
    // The whole window: its own column would narrow the content and close itself.
    const container = containerRef.current?.closest<HTMLElement>('[data-window-frame]')
    if (!container) {
      return
    }

    // Check initial width
    const initialWidth = container.getBoundingClientRect().width
    const initialShouldBeOverlay = initialWidth < SIDEBAR_OVERLAY_BREAKPOINT

    setIsOverlay(initialShouldBeOverlay)

    // In overlay mode, default to hidden
    if (initialShouldBeOverlay) {
      setSidebarState(windowId, false)
    }

    // Watch for size changes
    const resizeObserver = new ResizeObserver(entries => {
      requestAnimationFrame(() => {
        for (const entry of entries) {
          const width = entry.contentRect.width
          const newShouldBeOverlay = width < SIDEBAR_OVERLAY_BREAKPOINT

          setIsOverlay(prevIsOverlay => {
            if (newShouldBeOverlay && !prevIsOverlay) {
              setSidebarState(windowId, false)
            } else if (!newShouldBeOverlay && prevIsOverlay) {
              setSidebarState(windowId, true)
            }
            return newShouldBeOverlay
          })
        }
      })
    })

    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
    }
  }, [setSidebarState, windowId])

  // Toggle sidebar
  const handleToggleSidebar = useCallback(() => {
    setSidebarState(windowId, !isSidebarVisible)
  }, [setSidebarState, windowId, isSidebarVisible])

  // Close overlay sidebar
  const handleCloseSidebar = useCallback(() => {
    if (isOverlay) {
      setSidebarState(windowId, false)
    }
  }, [isOverlay, setSidebarState, windowId])

  const selectedItem = selectedItems.length === 1 ? selectedItems[0] : undefined

  // Its file went away: the panel does not wait for the next one.
  if (isQuickLookOpen && !selectedItem) setIsQuickLookOpen(false)

  const isPreviewOnTop = isPreviewVisible && isOverlay
  const isQuickLookReady = isMac && selectedItem !== undefined && renamingId === null
  useWindowKeydown(event => {
    if (event.key === 'Escape' && isPreviewOnTop) {
      setIsPreviewWanted(false)
      return
    }
    const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
    const isOnControl = event.target instanceof Element && event.target.closest('button, a')
    if (event.key !== ' ' || hasModifier || isOnControl || !isQuickLookReady) return
    event.preventDefault()
    setIsQuickLookOpen(true)
  })

  const handleQuickLookStep = (step: number) => {
    const index = currentItems.findIndex(item => item.id === selectedItem?.id)
    const next = index < 0 ? undefined : currentItems[index + step]
    if (next) setSelectedIds(new Set([next.id]))
  }

  const root = isInside(currentPath, navigation.root) ? navigation.root : currentPath
  const columnPaths = getFolderPaths(root, currentPath)
  if (selectedItem?.type === 'folder') columnPaths.push(selectedItem.path)
  const getColumns = (): FileColumn[] =>
    columnPaths.map((path, index) => {
      const isActive = path === currentPath
      const items = isActive ? currentItems : sortFiles(getFolderByPath(path)?.children ?? [], sort)
      const next = items.find(item => item.path === columnPaths[index + 1])
      return {
        folderId: getVfsFolderByPath(path)?.id ?? null,
        isActive,
        items,
        name: getFolderName(path, words),
        path,
        selectedIds: isActive ? selectedIds : new Set(next ? [next.id] : []),
      }
    })
  const handleColumnSelect = ({ folderId: id, path }: FileColumn, ids: ReadonlySet<string>) => {
    // The press that brings the person here may just have given the folder a new name.
    const target = findPath({ folderId: id ?? undefined, path, root })
    if (target !== findPath(navigation)) navigateTo(target)
    setSelectedIds(ids)
  }

  const commands = getFileCommands({
    copiedIds,
    folderId,
    items: selectedItems,
    onOpen: handleItemsOpen,
    onRename: setRenamingId,
    onSelect: ids => setSelectedIds(new Set(ids)),
    snapshot: files,
    windowId,
  })

  const handleSort = (key: SortKey) => setSort(getNextSort(sort, key))

  const infoCommand: AppCommand = {
    id: 'get-info',
    label: words.getInfo,
    keys: platformCommands.properties,
    disabled: !selectedItem,
    run: () => {
      if (selectedItem) handleGetInfo(selectedItem)
    },
  }
  const copyNameCommand: AppCommand = {
    id: 'copy-name',
    label: words.copyName,
    disabled: !selectedItem,
    run: () => {
      if (selectedItem) handleCopyName(selectedItem)
    },
  }
  const quickLookCommand: AppCommand = {
    id: 'quick-look',
    label: selectedItem ? `Quick Look “${selectedItem.name}”` : 'Quick Look',
    keys: { macos: 'Mod+Y', windows: null },
    disabled: !isQuickLookReady,
    run: () => setIsQuickLookOpen(true),
  }
  const showInFolderCommand: AppCommand = {
    id: 'show-in-folder',
    label: words.showInFolder,
    disabled: !selectedItem,
    run: () => {
      if (selectedItem) showInFolder(selectedItem)
    },
  }
  // Windows has no Quick Look.
  const fileMenuExtras = [
    infoCommand,
    ...(isMac ? [quickLookCommand] : []),
    ...(isSearching ? [showInFolderCommand] : []),
    copyNameCommand,
  ]
  const getItemMenu = () => getFileContextMenu(commands, fileMenuExtras)
  const viewCommands: AppCommand[] = [
    {
      id: 'as-icons',
      label: words.asIcons,
      checked: viewMode === 'grid',
      run: () => setViewMode('grid'),
    },
    {
      id: 'as-list',
      label: words.asList,
      checked: viewMode === 'list',
      run: () => setViewMode('list'),
    },
    {
      id: 'as-columns',
      label: words.asColumns,
      checked: viewMode === 'columns',
      run: () => setViewMode('columns'),
    },
  ]

  const sortMenu: AppMenu = {
    id: 'sort-by',
    label: words.sortBy,
    items: [
      { id: 'sort-none', label: 'None', checked: sort === null, run: () => setSort(null) },
      'separator',
      ...SORT_KEYS.map(key => ({
        id: `sort-${key}`,
        label: getSortLabels(words)[key],
        checked: sort?.key === key,
        run: () => handleSort(key),
      })),
    ],
  }

  const backCommand: AppCommand = {
    id: 'back',
    label: 'Back',
    keys: platformCommands.back,
    disabled: !canGoBack,
    run: handleGoBack,
  }
  const forwardCommand: AppCommand = {
    id: 'forward',
    label: 'Forward',
    keys: platformCommands.forward,
    disabled: !canGoForward,
    run: handleGoForward,
  }
  const upCommand: AppCommand = {
    id: 'enclosing-folder',
    label: isMac ? 'Enclosing Folder' : 'Up one level',
    keys: platformCommands.parentFolder,
    disabled: currentPath === '/',
    run: handleNavigateUp,
  }
  const sidebarCommand: AppCommand = {
    id: 'show-sidebar',
    label: isMac ? 'Show Sidebar' : 'Navigation pane',
    keys: 'Mod+S',
    checked: isSidebarVisible,
    run: handleToggleSidebar,
  }
  const previewCommand: AppCommand = {
    id: 'show-preview',
    label: isMac ? 'Show Preview' : 'Details pane',
    keys: 'Shift+Mod+P',
    checked: isPreviewVisible,
    run: handleTogglePreview,
  }
  const selectAllCommand: AppCommand = {
    id: 'select-all',
    label: isMac ? 'Select All' : 'Select all',
    keys: platformCommands.selectAll,
    run: () => setSelectedIds(new Set(currentItems.map(item => item.id))),
  }

  // Finder's commands: the menus, the shortcuts and Spotlight all come from here.
  const menus: WindowMenus = [
    {
      id: 'file',
      label: 'File',
      items: [
        {
          id: 'new-window',
          label: 'New Window',
          keys: 'Mod+N',
          run: () => void launchApp('finder', {}, { isNewWindow: true }),
        },
        commands.newFolder,
        commands.open,
        closeWindowCommand(windowId),
        'separator',
        infoCommand,
        commands.rename,
        commands.duplicate,
        ...(isMac ? [quickLookCommand] : []),
        'separator',
        commands.trash,
        commands.deleteForever,
        commands.emptyTrash,
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        ...getEditMenuItems(commands),
        selectAllCommand,
        'separator',
        { id: 'find', label: 'Find', keys: platformCommands.find, run: handleFind },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [...viewCommands, 'separator', sortMenu, 'separator', sidebarCommand, previewCommand],
    },
    {
      id: 'go',
      label: 'Go',
      items: [
        backCommand,
        forwardCommand,
        upCommand,
        'separator',
        { id: 'home', label: 'Home', keys: 'Shift+Mod+H', run: () => goToPlace('/') },
        { id: 'desktop', label: 'Desktop', keys: 'Shift+Mod+D', run: () => goToPlace('/Desktop') },
        {
          id: 'documents',
          label: 'Documents',
          keys: 'Shift+Mod+O',
          run: () => goToPlace('/Documents'),
        },
      ],
    },
  ]

  useWindowMenu(windowId, menus)

  const isSearchBarVisible = isSearching || (isOverlay && isSearchOpen)
  const renderSearchField = (className: string) => (
    <FinderSearchField
      className={className}
      fieldRef={searchRef}
      onChange={handleSearch}
      onLeave={closeSearch}
      query={query}
      // On Windows it stands beside the address, as tall as that.
      size={isMac ? 'sm' : 'md'}
      variant={isMac ? 'filled' : 'default'}
    />
  )
  const viewProps = {
    getMenu: getItemMenu,
    onDragStart: handleDragStart,
    onOpen: handleItemsOpen,
    onRenamed: handleRenamed,
    renamingId,
  }
  const listProps = {
    ...viewProps,
    items: currentItems,
    onSelectedIdsChange: setSelectedIds,
    selectedIds,
  }
  const { Icon: ViewIcon } = VIEWS.find(({ mode }) => mode === viewMode) ?? VIEWS[0]
  const isTrash = getVfsFolderByPath(currentPath)?.id === VFS_TRASH_ID
  const title = isSearching ? 'Searching' : getFolderName(currentPath, words)
  const sidebarButton = (
    <ToolbarSidebarButton isVisible={isSidebarVisible} onToggle={handleToggleSidebar} />
  )
  const places = {
    isSidebarOpen: isSidebarVisible && !isOverlay,
    sidebar: <FinderSidebar currentPath={currentPath} onNavigate={goToPlace} />,
  }
  return (
    <div className="relative flex h-full overflow-hidden" ref={containerRef}>
      {isMac ? (
        <WindowChrome
          leading={
            <FinderNavigation
              canGoBack={canGoBack}
              canGoForward={canGoForward}
              isNarrow={isOverlay}
              onGoBack={handleGoBack}
              onGoForward={handleGoForward}
            />
          }
          {...places}
          sidebarTool={sidebarButton}
          title={title}
          tools={
            <FinderViewTools
              isNarrow={isOverlay}
              isPreviewVisible={isPreviewVisible}
              isSearching={isSearchBarVisible}
              onTogglePreview={handleTogglePreview}
              onToggleSearch={() => (isSearchBarVisible ? closeSearch() : handleFind())}
              onViewModeChange={setViewMode}
              searchField={renderSearchField('w-44')}
              viewMode={viewMode}
            />
          }
        />
      ) : (
        <WindowChrome
          {...places}
          bars={
            <>
              <ExplorerAddressRow
                back={backCommand}
                forward={forwardCommand}
                isNarrow={isOverlay}
                onNavigate={path => navigateTo(path)}
                places={getFolderPaths('/', currentPath).map(path => ({
                  name: getFolderName(path, words),
                  path,
                }))}
                search={
                  isOverlay ? (
                    <Toolbar aria-label="Search">
                      <ToolbarButton
                        aria-label={isSearchBarVisible ? 'Close search' : 'Search'}
                        onClick={() => (isSearchBarVisible ? closeSearch() : handleFind())}
                        size="icon"
                      >
                        {isSearchBarVisible ? (
                          <Icons.close aria-hidden />
                        ) : (
                          <Icons.search aria-hidden />
                        )}
                      </ToolbarButton>
                    </Toolbar>
                  ) : (
                    renderSearchField('w-52')
                  )
                }
                sidebarTool={isOverlay && sidebarButton}
                up={upCommand}
              />
              <ExplorerCommandBar
                commands={commands}
                details={{ ...previewCommand, label: 'Details' }}
                isNarrow={isOverlay}
                isTrash={isTrash}
                more={[
                  commands.undo,
                  commands.redo,
                  'separator',
                  commands.open,
                  commands.duplicate,
                  commands.moveHere,
                  ...(isTrash ? [commands.deleteForever] : []),
                  'separator',
                  selectAllCommand,
                  copyNameCommand,
                  infoCommand,
                ]}
                sort={sortMenu}
                view={[...viewCommands, 'separator', sidebarCommand, previewCommand]}
                viewIcon={<ViewIcon aria-hidden />}
              />
            </>
          }
          title={title}
        />
      )}

      {/* A narrow window has no room for a column, so the places slide over the files. */}
      {isOverlay && (
        <WindowSidebar
          isOverlay
          isVisible={isSidebarVisible}
          onClose={handleCloseSidebar}
          width={sidebarWidth}
        >
          <FinderSidebar
            currentPath={currentPath}
            onNavigate={path => {
              goToPlace(path)
              handleCloseSidebar()
            }}
          />
        </WindowSidebar>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          !isMac && '[background-color:var(--a63-surface-document)]'
        )}
      >
        {isSearchBarVisible && (
          <FinderScopeBar
            folder={getFolderByPath(currentPath)}
            onScopeChange={setScope}
            scope={currentPath === '/' ? 'home' : scope}
          >
            {isOverlay && renderSearchField('mb-1 w-full')}
          </FinderScopeBar>
        )}
        <div className="relative flex min-h-0 flex-1">
          <FinderEmptyContextMenu
            items={
              folderId === VFS_TRASH_ID || isSearching
                ? [...getFolderContextMenu(commands, folderId), 'separator', sortMenu]
                : [
                    ...getFolderContextMenu(commands, folderId),
                    'separator',
                    ...viewCommands,
                    sortMenu,
                  ]
            }
            onOpen={() => setSelectedIds(new Set())}
          >
            <div
              {...dropProps}
              inert={isPreviewOnTop}
              className={cn(
                'flex min-w-0 flex-1 flex-col',
                isDropTarget && 'outline-ring outline-2 -outline-offset-2 outline-solid'
              )}
            >
              {isColumns ? (
                <FileColumnsView
                  {...viewProps}
                  columns={getColumns()}
                  onSelect={handleColumnSelect}
                />
              ) : (
                <WindowScrollArea
                  // The content is at least as tall as the pane, so the list of files can fill it.
                  viewportClassName="flex flex-col *:shrink-0 *:grow"
                  viewportRef={contentScrollRef}
                >
                  <div className="flex min-h-full flex-col *:grow">
                    {isSearching && currentItems.length === 0 ? (
                      <p className="text-muted-foreground content-center p-6 text-center text-sm">
                        No files with “{query.trim()}” in the name
                      </p>
                    ) : viewMode === 'grid' ? (
                      <FileGridView {...listProps} />
                    ) : (
                      <FileListView {...listProps} onSort={handleSort} sort={sort} />
                    )}
                  </div>
                </WindowScrollArea>
              )}
            </div>
          </FinderEmptyContextMenu>
          {isPreviewVisible && (
            <aside
              aria-label="Preview"
              className={cn(
                'bg-background flex flex-col',
                // A narrow window has room for the files or the preview, not both.
                isOverlay
                  ? 'absolute inset-0 z-10'
                  : 'w-60 shrink-0 border-s [border-color:var(--a63-border-subtle)]'
              )}
            >
              <WindowScrollArea
                orientation="vertical"
                scrollbarGutter={false}
                viewportClassName="flex flex-col *:shrink-0 *:grow"
              >
                <div className="flex min-h-full flex-col *:grow">
                  <FilePreviewPane items={selectedItems} />
                </div>
              </WindowScrollArea>
            </aside>
          )}
        </div>

        {/* Fixed Status Bar */}
        <FinderStatusBar
          isSearching={isSearching}
          itemCount={currentItems.length}
          selectedCount={selectedItems.length}
        />
      </div>
      <FileDialogs />
      <QuickLook
        getFinalFocus={() =>
          containerRef.current?.querySelector<HTMLElement>(
            `[data-file-id="${CSS.escape(selectedItem?.id ?? '')}"]`
          ) ?? null
        }
        isOpen={isQuickLookOpen}
        item={selectedItem}
        onClose={() => setIsQuickLookOpen(false)}
        onOpen={item => {
          setIsQuickLookOpen(false)
          handleItemOpen(item)
        }}
        onStep={handleQuickLookStep}
      />
    </div>
  )
}
