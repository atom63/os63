import { useNotesStore } from '@atom63/os63'
import { useWindowManager } from '@atom63/os63/windowing/components'
import { UIProvider } from '@atom63/ui-react'
import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { NotesApp } from './notes-app'

// An editor that never comes.
vi.mock('./components/note-editor', () => new Promise(() => {}))

it('has its list, its menus and a bar for each line of the note before the editor has come', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect() {}
      observe() {}
      unobserve() {}
    }
  )
  Element.prototype.scrollIntoView = () => undefined
  Element.prototype.getAnimations ??= () => []
  const { launchApp, registerApp } = useWindowManager.getState()
  registerApp({ component: () => null, icon: 'appNotes', id: 'test', name: 'Test' } as never)
  const windowId = launchApp('test')?.id ?? ''
  const text = (value: string) => ({
    content: [{ text: value, type: 'text' }],
    type: 'paragraph',
  })
  const id = useNotesStore.getState().create()
  useNotesStore.getState().update(id, { content: [text('Books'), text('Type')], type: 'doc' })

  const { container } = render(
    <UIProvider os="macos">
      <NotesApp appId="notes" windowId={windowId} />
    </UIProvider>
  )
  expect(screen.getByRole('option').textContent).toContain('Books')
  expect(
    useWindowManager
      .getState()
      .windows.get(windowId)
      ?.menus?.map(({ id }) => id)
  ).toEqual(['file', 'edit', 'format', 'view'])
  expect(container.querySelector('.os63-note [aria-busy="true"]')).not.toBeNull()
  expect(container.querySelectorAll('.os63-note [data-slot="skeleton"]')).toHaveLength(2)
  expect(screen.queryByRole('textbox', { name: 'Note' })).toBeNull()
})
