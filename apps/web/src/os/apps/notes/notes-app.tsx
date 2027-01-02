import { closeWindowCommand } from '@/os/apps/common'
import { NarrowPage } from '@/os/apps/common/narrow-page'
import { useIsNarrowWindow } from '@/os/apps/common/use-is-narrow-window'
import { Icons } from '@atom63/icons/icons'
import { getNoteText, isBlankSticky, useNotesStore } from '@atom63/os63'
import { cn } from '@atom63/os63/windowing'
import {
  ToolbarSidebarButton,
  useWindowMenu,
  WindowAlertDialog,
  WindowChrome,
  WindowSidebar,
} from '@atom63/os63/windowing/components'
import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  platformCommands,
  SearchField,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from '@atom63/ui-react'
import type { Editor } from '@tiptap/react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { NoteList } from './components/note-list'
import { NoteSheetSkeleton } from './components/note-sheet'
import { NoteTools } from './components/note-tools'
import { NOTES_FOLDERS, type NotesFolderId, NotesSidebar } from './components/notes-sidebar'
import { ALL_FORMATS, LINE_FORMATS, LIST_FORMATS, TEXT_FORMATS, write } from './note-formats'

// The editor is large, so the window opens without it: the list, the tools and the sheet are there first.
const loadNotePage = () => import('./components/note-editor')
const NotePage = lazy(loadNotePage)

/** Narrower than this, the list and the note do not fit side by side. */
const LIST_AND_NOTE_WIDTH = 560

interface NotesAppProps {
  appId: string
  windowId: string
}

export function NotesApp({ windowId }: NotesAppProps) {
  const notes = useNotesStore(state => state.notes)
  const selectedId = useNotesStore(state => state.selectedId)
  const create = useNotesStore(state => state.create)
  const erase = useNotesStore(state => state.erase)
  const restore = useNotesStore(state => state.restore)
  const select = useNotesStore(state => state.select)
  const trash = useNotesStore(state => state.trash)
  const update = useNotesStore(state => state.update)

  const folder: NotesFolderId = useNotesStore(state => state.isDeletedShown) ? 'deleted' : 'notes'
  const showFolder = useNotesStore(state => state.showFolder)

  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<Editor | null>(null)
  const [caretFormats, setCaretFormats] = useState<readonly string[]>([])
  const [focusedNoteId, setFocusedNoteId] = useState<string | null>(null)
  const [eraseId, setEraseId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  // Also with no note open, so that a new one can be written in at once.
  useEffect(() => void loadNotePage(), [])

  const containerRef = useRef<HTMLDivElement>(null)
  const isNarrowOrUnknown = useIsNarrowWindow(containerRef, LIST_AND_NOTE_WIDTH)
  const isNarrow = isNarrowOrUnknown === true
  const isOverlay = useIsNarrowWindow(containerRef, SIDEBAR_OVERLAY_BREAKPOINT) === true
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isOverlayOpen, setIsOverlayOpen] = useState(false)
  const isSidebarVisible = isOverlay ? isOverlayOpen : isSidebarOpen
  // Only a narrow window goes from the list to a note and back.
  const [isNoteOpen, setIsNoteOpen] = useState(false)
  // A wide window shows the note, so narrowing it stays there.
  if (isNarrowOrUnknown === false && !isNoteOpen) setIsNoteOpen(true)
  const [canSlide, setCanSlide] = useState(false)

  const isOpenRequested = useNotesStore(state => state.isOpenRequested)
  useEffect(() => {
    if (!isOpenRequested) return
    setIsNoteOpen(true)
    useNotesStore.setState({ isOpenRequested: false })
  }, [isOpenRequested])

  const inFolder = (id: NotesFolderId) =>
    notes.filter(
      entry =>
        Boolean(entry.deletedAt) === (id === 'deleted') &&
        (entry.id === selectedId || !isBlankSticky(entry))
    )
  const folderNotes = inFolder(folder)
  const words = query.trim().toLowerCase()
  const listed = words
    ? folderNotes.filter(note => getNoteText(note.doc).toLowerCase().includes(words))
    : folderNotes
  // Not only among the results: a word changed during a search must not close the note.
  const note = folderNotes.find(({ id }) => id === selectedId) ?? null
  const isDeleted = folder === 'deleted'
  const isPageOpen = isNoteOpen && note !== null
  const isListOnly = isNarrow && !isPageOpen

  // In a narrow window the control that had the focus goes away with its side.
  const backRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const wasPageOpen = useRef(isPageOpen)
  useEffect(() => {
    if (wasPageOpen.current === isPageOpen) return
    wasPageOpen.current = isPageOpen
    if (!isNarrow) return
    const target = isPageOpen
      ? backRef.current
      : (listRef.current?.querySelector<HTMLElement>('[role="listbox"]') ?? searchRef.current)
    target?.focus()
  }, [isNarrow, isPageOpen])

  const editable = note && !isDeleted ? editor : null
  const formats = editable ? caretFormats : []

  const selectNote = (id: string) => {
    setFocusedNoteId(null)
    select(id)
  }
  const openNote = (id: string) => {
    selectNote(id)
    setCanSlide(true)
    setIsNoteOpen(true)
  }
  const goToFolder = (id: NotesFolderId) => {
    showFolder(id === 'deleted')
    setQuery('')
    setIsOverlayOpen(false)
    setIsNoteOpen(false)
  }
  const createNote = () => {
    setQuery('')
    const id = create()
    openNote(id)
    setFocusedNoteId(id)
  }
  /** Takes the open note out of the list, and goes to the one that takes its place. */
  const leaveNote = (id: string, leave: (id: string) => void) => {
    const index = listed.findIndex(entry => entry.id === id)
    const next = listed[index + 1] ?? listed[index - 1]
    leave(id)
    select(next?.id ?? null)
    setCanSlide(true)
    setIsNoteOpen(false)
  }

  const deleteNote = () => {
    if (!note) return
    if (isDeleted) setEraseId(note.id)
    else leaveNote(note.id, trash)
  }

  const formatItems = (group: typeof ALL_FORMATS | typeof LINE_FORMATS) =>
    group.map(format => ({
      checked: formats.includes(format.id),
      disabled: !editable,
      id: format.id,
      keys: format.keys,
      label: format.label,
      run: () => {
        if (editable) format.run(editable)
      },
    }))
  useWindowMenu(windowId, [
    {
      id: 'file',
      label: 'File',
      items: [
        { id: 'new-note', label: 'New Note', keys: 'Mod+N', run: createNote },
        closeWindowCommand(windowId),
        'separator',
        {
          id: 'delete-note',
          label: isDeleted ? 'Delete Forever…' : 'Delete Note',
          disabled: !note,
          run: deleteNote,
        },
        {
          id: 'recover-note',
          label: 'Recover Note',
          disabled: !note || !isDeleted,
          run: () => {
            if (note) leaveNote(note.id, restore)
          },
        },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        {
          id: 'undo',
          label: 'Undo',
          keys: platformCommands.undo,
          disabled: !editable,
          run: () => {
            if (editable) write(editable).undo().run()
          },
        },
        {
          id: 'redo',
          label: 'Redo',
          keys: platformCommands.redo,
          disabled: !editable,
          run: () => {
            if (editable) write(editable).redo().run()
          },
        },
        'separator',
        {
          id: 'find',
          label: 'Find',
          keys: platformCommands.find,
          run: () => {
            // In a narrow window the field is out of reach until the list is back.
            flushSync(() => setIsNoteOpen(false))
            searchRef.current?.focus()
          },
        },
      ],
    },
    {
      id: 'format',
      label: 'Format',
      items: [
        ...formatItems(LINE_FORMATS),
        'separator',
        ...formatItems(LIST_FORMATS),
        'separator',
        ...formatItems(TEXT_FORMATS),
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        ...NOTES_FOLDERS.map(({ id, label }) => ({
          checked: folder === id,
          id,
          label,
          run: () => goToFolder(id),
        })),
      ],
    },
  ])

  const sidebar = (
    <NotesSidebar
      counts={{ deleted: inFolder('deleted').length, notes: inFolder('notes').length }}
      folder={folder}
      onSelect={goToFolder}
    />
  )
  const emptyText = words ? 'No results' : isDeleted ? 'No deleted notes' : 'No notes'

  return (
    <div className="relative flex h-full overflow-hidden" data-slot="notes-app" ref={containerRef}>
      <WindowChrome
        isSidebarOpen={isSidebarVisible && !isOverlay}
        leading={
          isNarrow &&
          isPageOpen && (
            <Toolbar aria-label="Navigation">
              <ToolbarGroup aria-label="Back">
                <ToolbarButton
                  aria-label="Back to the list"
                  onClick={() => {
                    setCanSlide(true)
                    setIsNoteOpen(false)
                  }}
                  ref={backRef}
                  size="icon"
                >
                  <Icons.chevronLeft aria-hidden />
                </ToolbarButton>
              </ToolbarGroup>
            </Toolbar>
          )
        }
        sidebar={sidebar}
        sidebarTool={
          !(isNarrow && isPageOpen) && (
            <ToolbarSidebarButton
              isVisible={isSidebarVisible}
              onToggle={() => {
                if (isOverlay) setIsOverlayOpen(!isOverlayOpen)
                else setIsSidebarOpen(!isSidebarOpen)
              }}
            />
          )
        }
        title={NOTES_FOLDERS.find(({ id }) => id === folder)?.label}
        tools={
          <NoteTools
            canDelete={note !== null}
            editor={editable}
            formats={formats}
            isListOnly={isListOnly}
            onCreate={createNote}
            onDelete={deleteNote}
          />
        }
      />

      {isOverlay && (
        <WindowSidebar
          isOverlay
          isVisible={isOverlayOpen}
          onClose={() => setIsOverlayOpen(false)}
          width={208}
        >
          {sidebar}
        </WindowSidebar>
      )}

      <div
        className={cn(
          'flex min-h-0 flex-col',
          isNarrow
            ? 'absolute inset-0 isolate'
            : 'w-60 shrink-0 border-e [border-color:var(--a63-border-subtle)]'
        )}
        inert={isNarrow && isPageOpen}
        ref={listRef}
      >
        <div className="p-2 pb-0 in-data-window-phone:px-4">
          <SearchField
            aria-label="Search notes"
            onValueChange={setQuery}
            placeholder="Search"
            ref={searchRef}
            value={query}
            variant="filled"
          />
        </div>
        <NoteList
          emptyText={emptyText}
          notes={listed}
          onOpen={(id, withFocus) => {
            // In a narrow window the page is out of reach until it is open.
            flushSync(() => openNote(id))
            if (!withFocus) return
            if (editable) editable.view.focus()
            // The editor takes the focus when it comes.
            else setFocusedNoteId(id)
          }}
          onSelect={selectNote}
          selectedId={note?.id ?? null}
        />
      </div>

      <NarrowPage canSlide={canSlide} isNarrow={isNarrow} isOpen={isPageOpen}>
        {note && isDeleted && (
          <div className="gap-item flex shrink-0 flex-wrap items-center border-b [border-color:var(--a63-border-subtle)] px-3 py-2">
            <p className="text-muted-foreground min-w-0 flex-1 text-xs">
              Recover this note to write in it.
            </p>
            <Button onClick={() => leaveNote(note.id, restore)} size="sm" type="button">
              Recover
            </Button>
          </div>
        )}
        {note && (
          <Suspense fallback={<NoteSheetSkeleton note={note} />}>
            <NotePage
              startsFocused={focusedNoteId === note.id}
              isEditable={!isDeleted}
              key={note.id}
              note={note}
              onChange={doc => update(note.id, doc)}
              onEditor={setEditor}
              onFormats={setCaretFormats}
            />
          </Suspense>
        )}
      </NarrowPage>

      <WindowAlertDialog
        onOpenChange={isOpen => {
          if (!isOpen) setEraseId(null)
        }}
        open={eraseId !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note forever?</AlertDialogTitle>
            <AlertDialogDescription>You can’t undo this.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (eraseId) leaveNote(eraseId, erase)
              }}
              variant="destructive"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </WindowAlertDialog>
    </div>
  )
}
