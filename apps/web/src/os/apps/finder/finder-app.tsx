import {
  getWindowDrawerScope,
  useWindowDrawerStore,
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  useWindowUIStore,
  WindowDrawer,
  WindowDrawerContent,
  WindowDrawerFooter,
  WindowScrollArea,
} from '@/os/components/window'
import { VFS_CHANGE_EVENT } from '@/services/vfs'
import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'
import type { WindowMenus } from '@atom63/os63/windowing/types'
import { Button, platformCommands } from '@atom63/ui-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { closeWindowCommand } from '@/os/apps/common'
import {
  FileGridView,
  FileListView,
  FinderEmptyContextMenu,
  FinderSidebar,
  FinderStatusBar,
  FinderToolbar,
  type NavigationState,
  type ViewMode,
} from './components'
import { type FileSystemItem, formatFileSize, getFolderByPath, getParentPath } from './file-system'

interface FinderAppProps {
  appId: string
  /** The folder the window opens on. */
  path?: string
  windowId: string
}

export function FinderApp({ appId: _appId, path = '/', windowId }: FinderAppProps) {
  const [vfsVersion, setVfsVersion] = useState(0)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [navigation, setNavigation] = useState<NavigationState>({ path })
  const [navigationHistory, setNavigationHistory] = useState<NavigationState[]>([{ path }])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [isOverlay, setIsOverlay] = useState(false)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
  const containerRef = useRef<HTMLDivElement>(null)

  // Scroll persistence for nested scroll container
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const contentScrollRef = useWindowScroll<HTMLDivElement>(windowId, isFocused)

  // Get window manager for launching apps
  const { launchApp, focusWindow } = useWindowManager()
  const drawerScope = getWindowDrawerScope(windowId)
  const activeDrawer = useWindowDrawerStore(state => state.drawers.get(drawerScope) ?? null)
  const openDrawer = useWindowDrawerStore(state => state.openDrawer)
  const closeDrawer = useWindowDrawerStore(state => state.closeDrawer)
  const isInspectorVisible = activeDrawer === 'finder-inspector'

  useEffect(() => {
    const handleVfsChange = () => setVfsVersion(version => version + 1)
    window.addEventListener(VFS_CHANGE_EVENT, handleVfsChange)
    return () => window.removeEventListener(VFS_CHANGE_EVENT, handleVfsChange)
  }, [])

  // Get sidebar state from store
  const isSidebarVisible = useWindowUIStore(state => state.sidebarStates[windowId] ?? true)
  const sidebarWidth = useWindowUIStore(state => state.sidebarWidths[windowId] ?? 208)
  const setSidebarState = useWindowUIStore(state => state.setSidebarState)
  const setSidebarWidth = useWindowUIStore(state => state.setSidebarWidth)

  // Get current folder and its contents
  const currentFolder = useMemo(
    () => getFolderByPath(navigation.path),
    [navigation.path, vfsVersion]
  )
  const currentItems = currentFolder?.children ?? []
  const selectedItems = useMemo(
    () => currentItems.filter(item => selectedIds.has(item.id)),
    [currentItems, selectedIds]
  )

  // Navigation with history tracking
  const navigateTo = useCallback(
    (newPath: string) => {
      const newState: NavigationState = { path: newPath }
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

  // Drag-and-drop handler (scaffolding only — no VFS mutation)
  const handleDrop = useCallback(
    (draggedItem: { id: string; name: string; path: string; type: string }, targetPath: string) => {
      console.info(`[Finder] Move ${draggedItem.path} → ${targetPath}`)
    },
    []
  )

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

  // Helper to open different file types
  const openPdf = (url: string, name?: string) => {
    const docWindow = launchApp('document', {
      src: url,
      title: name,
    })
    if (docWindow) {
      requestAnimationFrame(() => focusWindow(docWindow.id))
    }
  }

  const openImage = (url: string, name?: string) => {
    const window = launchApp('preview', {
      images: [url],
      initialIndex: 0,
      title: name,
    })
    if (window) {
      requestAnimationFrame(() => focusWindow(window.id))
    }
  }

  const openMarkdown = (url: string, name?: string) => {
    const mdWindow = launchApp('mdx-viewer', {
      markdownUrl: url,
      title: name,
    })
    if (mdWindow) {
      requestAnimationFrame(() => focusWindow(mdWindow.id))
    }
  }

  const openSlides = (slug: string, name?: string) => {
    const slidesWindow = launchApp('slides', {
      slug,
      title: name,
    })
    if (slidesWindow) {
      requestAnimationFrame(() => focusWindow(slidesWindow.id))
    }
  }

  // Handle item open (double-click)
  const handleItemOpen = (item: FileSystemItem) => {
    if (item.type === 'folder') {
      navigateTo(item.path)
      return
    }

    if (!item.url) return

    switch (item.type) {
      case 'pdf':
        openPdf(item.url, item.name)
        break
      case 'image':
        openImage(item.url, item.name)
        break
      case 'markdown':
        openMarkdown(item.url, item.name)
        break
      case 'presentation': {
        const slug = item.url.replace('slides://', '')
        openSlides(slug, item.name)
        break
      }
      default:
        break
    }
  }

  // Several files open side by side; a folder opens in this window, so only on its own.
  const handleItemsOpen = (items: FileSystemItem[]) => {
    for (const item of items) {
      if (items.length === 1 || item.type !== 'folder') handleItemOpen(item)
    }
  }

  // Navigate up one level
  const handleNavigateUp = useCallback(() => {
    if (navigation.path !== '/') {
      const parentPath = getParentPath(navigation.path)
      navigateTo(parentPath)
    }
  }, [navigation.path, navigateTo])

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
    const container = containerRef.current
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

  // Finder's commands: the menus, the shortcuts and the command palette all come from here.
  const menus: WindowMenus = [
    {
      id: 'file',
      label: 'File',
      items: [
        { id: 'new-window', label: 'New Window', keys: 'Mod+N' },
        {
          id: 'open',
          label: 'Open',
          keys: platformCommands.open,
          disabled: selectedItems.length === 0,
          run: () => handleItemsOpen(selectedItems),
        },
        closeWindowCommand(windowId),
        'separator',
        {
          id: 'get-info',
          label: 'Get Info',
          keys: platformCommands.properties,
          disabled: !selectedItem,
          run: () => {
            if (selectedItem) handleGetInfo(selectedItem)
          },
        },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        { id: 'undo', label: 'Undo', keys: platformCommands.undo },
        { id: 'redo', label: 'Redo', keys: platformCommands.redo },
        'separator',
        { id: 'cut', label: 'Cut', keys: platformCommands.cut },
        { id: 'copy', label: 'Copy', keys: platformCommands.copy },
        { id: 'paste', label: 'Paste', keys: platformCommands.paste },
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
          disabled: navigation.path === '/',
          run: handleNavigateUp,
        },
        'separator',
        { id: 'home', label: 'Home', keys: 'Shift+Mod+H', run: () => navigateTo('/') },
        { id: 'documents', label: 'Documents', run: () => navigateTo('/Documents') },
      ],
    },
  ]

  useWindowMenu(windowId, menus)

  return (
    <div className="relative flex h-full overflow-hidden" ref={containerRef}>
      {/* Sidebar */}
      <FinderSidebar
        currentPath={navigation.path}
        isOverlay={isOverlay}
        isVisible={isSidebarVisible}
        onClose={handleCloseSidebar}
        onNavigate={navigateTo}
        onWidthChange={width => setSidebarWidth(windowId, width)}
        width={sidebarWidth}
        windowId={windowId}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Fixed Toolbar */}
        <FinderToolbar
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          currentPath={navigation.path}
          isInspectorVisible={isInspectorVisible}
          isSidebarVisible={isSidebarVisible}
          onGoBack={handleGoBack}
          onGoForward={handleGoForward}
          onNavigateUp={handleNavigateUp}
          onToggleInspector={handleToggleInspector}
          onToggleSidebar={handleToggleSidebar}
          onViewModeChange={setViewMode}
          viewMode={viewMode}
        />

        {/* Scrollable Content */}
        <WindowScrollArea
          // The content is at least as tall as the pane, so the list of files can fill it.
          viewportClassName="flex flex-col *:shrink-0 *:grow"
          viewportRef={contentScrollRef}
        >
          <FinderEmptyContextMenu onSetViewMode={setViewMode} viewMode={viewMode}>
            {viewMode === 'grid' ? (
              <FileGridView
                items={currentItems}
                onCopyName={handleCopyName}
                onDrop={handleDrop}
                onGetInfo={handleGetInfo}
                onOpen={handleItemsOpen}
                onSelectedIdsChange={setSelectedIds}
                selectedIds={selectedIds}
              />
            ) : (
              <FileListView
                items={currentItems}
                onCopyName={handleCopyName}
                onDrop={handleDrop}
                onGetInfo={handleGetInfo}
                onOpen={handleItemsOpen}
                onSelectedIdsChange={setSelectedIds}
                selectedIds={selectedIds}
              />
            )}
          </FinderEmptyContextMenu>
        </WindowScrollArea>

        {/* Fixed Status Bar */}
        <FinderStatusBar currentPath={navigation.path} itemCount={currentItems.length} />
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
          <FinderInspector items={selectedItems} path={navigation.path} />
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
