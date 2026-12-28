import {
  getWindowDrawerScope,
  useWindowDrawerStore,
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  useWindowUIStore,
  WindowChrome,
  WindowDrawer,
  WindowDrawerContent,
  WindowDrawerFooter,
  WindowScrollArea,
  WindowSidebar,
} from '@/os/components/window'
import {
  getEditMenuItems,
  getFileCommands,
  getFileContextMenu,
  getFolderContextMenu,
  openFile,
  renameFile,
  useFileActions,
} from '@/os/files/file-actions'
import { startFileDrag, useFileDrop } from '@/os/files/file-drag'
import { useVfs } from '@/services/use-vfs'
import { getVfsFolderByPath, getVfsItemById, VFS_TRASH_ID } from '@/services/vfs'
import { cn } from '@atom63/os63/windowing'
import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'
import type { WindowMenus } from '@atom63/os63/windowing/types'
import { Button, platformCommands } from '@atom63/ui-react'
import type { AppCommand } from '@atom63/ui-react/desktop'
import { useCallback, useEffect, useRef, useState } from 'react'
import { closeWindowCommand } from '@/os/apps/common'
import {
  FileGridView,
  FileListView,
  FinderEmptyContextMenu,
  FinderNavigation,
  FinderSidebar,
  FinderStatusBar,
  FinderViewTools,
  type NavigationState,
  type ViewMode,
} from './components'
import { type FileSystemItem, formatFileSize, getFolderByPath, getParentPath } from './file-system'

/** Where a folder is now: it may have a new name or place, or be gone since the window went there. */
function findPath({ folderId, path }: NavigationState): string {
  const folder = folderId ? getVfsItemById(folderId) : null
  if (folder) return folder.path
  let found = path
  while (found !== '/' && !getFolderByPath(found)) found = getParentPath(found)
  return found
}

const getPlace = (path: string): NavigationState => ({
  folderId: getVfsFolderByPath(path)?.id,
  path,
})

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
  const { launchApp } = useWindowManager()
  const drawerScope = getWindowDrawerScope(windowId)
  const activeDrawer = useWindowDrawerStore(state => state.drawers.get(drawerScope) ?? null)
  const openDrawer = useWindowDrawerStore(state => state.openDrawer)
  const closeDrawer = useWindowDrawerStore(state => state.closeDrawer)
  const isInspectorVisible = activeDrawer === 'finder-inspector'

  // Get sidebar state from store
  const isSidebarVisible = useWindowUIStore(state => state.sidebarStates[windowId] ?? true)
  const sidebarWidth = useWindowUIStore(state => state.sidebarWidths[windowId] ?? 208)
  const setSidebarState = useWindowUIStore(state => state.setSidebarState)

  // Get current folder and its contents
  const currentPath = findPath(navigation)
  const currentFolder = getFolderByPath(currentPath)
  const folderId = getVfsFolderByPath(currentPath)?.id ?? null
  const { dropProps, isDropTarget } = useFileDrop(folderId)
  const currentItems = currentFolder?.children ?? []
  const selectedItems = currentItems.filter(item => selectedIds.has(item.id))

  // Navigation with history tracking
  const navigateTo = useCallback(
    (newPath: string) => {
      const newState = getPlace(newPath)
      // Add to history
      setNavigationHistory(prev => {
        const newHistory = prev.slice(0, historyIndex + 1)
        newHistory.push(newState)
        setHistoryIndex(newHistory.length - 1)
        return newHistory
      })
      setNavigation(newState)
      setSelectedIds(new Set())
    },
    [historyIndex]
  )

  const handleToggleInspector = useCallback(() => {
    if (isInspectorVisible) {
      closeDrawer(drawerScope)
      return
    }
    openDrawer(drawerScope, 'finder-inspector')
  }, [closeDrawer, drawerScope, isInspectorVisible, openDrawer])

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

  const handleGetInfo = useCallback(
    (item: FileSystemItem) => {
      setSelectedIds(new Set([item.id]))
      if (!isInspectorVisible) {
        openDrawer(drawerScope, 'finder-inspector')
      }
    },
    [drawerScope, isInspectorVisible, openDrawer]
  )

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
  const handleGoBack = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      setNavigation(navigationHistory[newIndex])
    }
  }, [historyIndex, navigationHistory])

  const handleGoForward = useCallback(() => {
    if (historyIndex < navigationHistory.length - 1) {
      const newIndex = historyIndex + 1
      setHistoryIndex(newIndex)
      setNavigation(navigationHistory[newIndex])
    }
  }, [historyIndex, navigationHistory])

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

  const commands = getFileCommands({
    copiedIds,
    folderId,
    items: selectedItems,
    onOpen: handleItemsOpen,
    onRename: setRenamingId,
    onSelect: ids => setSelectedIds(new Set(ids)),
    snapshot: files,
  })

  const infoCommand: AppCommand = {
    id: 'get-info',
    label: 'Get Info',
    keys: platformCommands.properties,
    disabled: !selectedItem,
    run: () => {
      if (selectedItem) handleGetInfo(selectedItem)
    },
  }
  const copyNameCommand: AppCommand = {
    id: 'copy-name',
    label: 'Copy Name',
    disabled: !selectedItem,
    run: () => {
      if (selectedItem) handleCopyName(selectedItem)
    },
  }
  const viewCommands: AppCommand[] = [
    {
      id: 'as-icons',
      label: 'as Icons',
      checked: viewMode === 'grid',
      run: () => setViewMode('grid'),
    },
    {
      id: 'as-list',
      label: 'as List',
      checked: viewMode === 'list',
      run: () => setViewMode('list'),
    },
  ]

  // Finder's commands: the menus, the shortcuts and the command palette all come from here.
  const menus: WindowMenus = [
    {
      id: 'file',
      label: 'File',
      items: [
        {
          id: 'new-window',
          label: 'New Window',
          keys: 'Mod+N',
          run: () => void launchApp('finder'),
        },
        commands.newFolder,
        commands.open,
        closeWindowCommand(windowId),
        'separator',
        infoCommand,
        commands.rename,
        commands.duplicate,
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
        {
          id: 'select-all',
          label: 'Select All',
          keys: platformCommands.selectAll,
          run: () => setSelectedIds(new Set(currentItems.map(item => item.id))),
        },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        ...viewCommands,
        'separator',
        {
          id: 'show-sidebar',
          label: 'Show Sidebar',
          keys: 'Mod+S',
          checked: isSidebarVisible,
          run: handleToggleSidebar,
        },
        {
          id: 'show-inspector',
          label: 'Show Inspector',
          keys: 'Alt+Mod+I',
          checked: isInspectorVisible,
          run: handleToggleInspector,
        },
      ],
    },
    {
      id: 'go',
      label: 'Go',
      items: [
        {
          id: 'back',
          label: 'Back',
          keys: platformCommands.back,
          disabled: !canGoBack,
          run: handleGoBack,
        },
        {
          id: 'forward',
          label: 'Forward',
          keys: platformCommands.forward,
          disabled: !canGoForward,
          run: handleGoForward,
        },
        {
          id: 'enclosing-folder',
          label: 'Enclosing Folder',
          keys: platformCommands.parentFolder,
          disabled: currentPath === '/',
          run: handleNavigateUp,
        },
        'separator',
        { id: 'home', label: 'Home', keys: 'Shift+Mod+H', run: () => navigateTo('/') },
        { id: 'desktop', label: 'Desktop', keys: 'Shift+Mod+D', run: () => navigateTo('/Desktop') },
        {
          id: 'documents',
          label: 'Documents',
          keys: 'Shift+Mod+O',
          run: () => navigateTo('/Documents'),
        },
      ],
    },
  ]

  useWindowMenu(windowId, menus)

  return (
    <div className="relative flex h-full overflow-hidden" ref={containerRef}>
      <WindowChrome
        leading={
          <FinderNavigation
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            canGoUp={currentPath !== '/'}
            isNarrow={isOverlay}
            isSidebarVisible={isSidebarVisible}
            onGoBack={handleGoBack}
            onGoForward={handleGoForward}
            onNavigateUp={handleNavigateUp}
            onToggleSidebar={handleToggleSidebar}
          />
        }
        isSidebarOpen={isSidebarVisible && !isOverlay}
        sidebar={<FinderSidebar currentPath={currentPath} onNavigate={navigateTo} />}
        title={currentPath === '/' ? 'Home' : currentFolder?.name}
        tools={
          <FinderViewTools
            isInspectorVisible={isInspectorVisible}
            isNarrow={isOverlay}
            onToggleInspector={handleToggleInspector}
            onViewModeChange={setViewMode}
            viewMode={viewMode}
          />
        }
      />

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
              navigateTo(path)
              handleCloseSidebar()
            }}
          />
        </WindowSidebar>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Scrollable Content */}
        <WindowScrollArea
          // The content is at least as tall as the pane, so the list of files can fill it.
          viewportClassName="flex flex-col *:shrink-0 *:grow"
          viewportRef={contentScrollRef}
        >
          <FinderEmptyContextMenu
            items={
              folderId === VFS_TRASH_ID
                ? getFolderContextMenu(commands, folderId)
                : [...getFolderContextMenu(commands, folderId), 'separator', ...viewCommands]
            }
            onOpen={() => setSelectedIds(new Set())}
          >
            <div
              {...dropProps}
              className={cn(
                'flex min-h-full flex-col *:grow',
                isDropTarget && 'outline-ring outline-2 -outline-offset-2 outline-solid'
              )}
            >
              {viewMode === 'grid' ? (
                <FileGridView
                  items={currentItems}
                  getMenu={() => getFileContextMenu(commands, [infoCommand, copyNameCommand])}
                  onDragStart={handleDragStart}
                  onRenamed={handleRenamed}
                  renamingId={renamingId}
                  onOpen={handleItemsOpen}
                  onSelectedIdsChange={setSelectedIds}
                  selectedIds={selectedIds}
                />
              ) : (
                <FileListView
                  items={currentItems}
                  getMenu={() => getFileContextMenu(commands, [infoCommand, copyNameCommand])}
                  onDragStart={handleDragStart}
                  onRenamed={handleRenamed}
                  renamingId={renamingId}
                  onOpen={handleItemsOpen}
                  onSelectedIdsChange={setSelectedIds}
                  selectedIds={selectedIds}
                />
              )}
            </div>
          </FinderEmptyContextMenu>
        </WindowScrollArea>

        {/* Fixed Status Bar */}
        <FinderStatusBar currentPath={currentPath} itemCount={currentItems.length} />
      </div>
      <WindowDrawer
        description="Selected item metadata and quick actions."
        onOpenChange={open => {
          if (!open) {
            closeDrawer(drawerScope)
          }
        }}
        open={isInspectorVisible}
        scope="window"
        side="right"
        title="Inspector"
      >
        <WindowDrawerContent>
          <FinderInspector items={selectedItems} path={currentPath} />
        </WindowDrawerContent>
        <WindowDrawerFooter>
          <Button onClick={() => closeDrawer(drawerScope)} size="sm" tone="muted" variant="ghost">
            Close
          </Button>
          <Button
            disabled={selectedItems.length !== 1}
            onClick={() => {
              const selectedItem = selectedItems.at(0)
              if (selectedItem) {
                handleItemOpen(selectedItem)
              }
            }}
            size="sm"
          >
            Open
          </Button>
        </WindowDrawerFooter>
      </WindowDrawer>
    </div>
  )
}

interface FinderInspectorProps {
  items: FileSystemItem[]
  path: string
}

function FinderInspector({ items, path }: FinderInspectorProps) {
  if (items.length === 0) {
    return (
      <div className="border-border/70 bg-muted/40 text-muted-foreground rounded-lg border p-4 text-sm">
        Select a file or folder to inspect its metadata.
      </div>
    )
  }

  if (items.length > 1) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-foreground font-semibold">{items.length} items</p>
          <p className="text-muted-foreground text-sm">
            Selected in {path === '/' ? 'Home' : path}
          </p>
        </div>
        <div className="border-border/70 bg-muted/30 rounded-lg border p-2">
          {items.map(item => (
            <div className="truncate rounded-md px-2 py-1.5 text-sm" key={item.id}>
              {item.name}
            </div>
          ))}
        </div>
      </div>
    )
  }

  const item = items[0]
  const rows = [
    ['Kind', item.type],
    ['Location', path === '/' ? 'Home' : path],
    ['Size', item.type === 'folder' ? 'Folder' : formatFileSize(item.size)],
    ['Modified', item.modified ?? 'Unknown'],
    ['Items', item.children ? `${item.children.length}` : '—'],
  ] as const

  return (
    <div className="space-y-5">
      <div>
        <p className="text-foreground text-lg font-semibold break-words">{item.name}</p>
        <p className="text-muted-foreground text-sm">{item.path}</p>
      </div>
      <dl className="border-border/70 bg-muted/30 grid grid-cols-1 gap-2 rounded-lg border p-3">
        {rows.map(([label, value]) => (
          <div className="grid grid-cols-[5rem_1fr] gap-3 text-sm" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-foreground truncate">{value}</dd>
          </div>
        ))}
      </dl>
      {item.url ? (
        <div className="border-border/70 bg-muted/30 rounded-lg border p-3">
          <p className="text-sm font-medium">Source</p>
          <p className="text-muted-foreground text-xs break-all">{item.url}</p>
        </div>
      ) : null}
    </div>
  )
}
