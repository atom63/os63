import { type FileCommands, getFileCommands } from '@/os/files/file-actions'
import { getVfsSnapshot, VFS_TRASH_ID } from '@/services/vfs'
import { usePersonalizationStore } from '@/stores/personalization-store'
import type { AppCommand } from '@atom63/ui-react/desktop'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExplorerAddressRow, ExplorerCommandBar } from './explorer-bars'

const command = (label: string): AppCommand => ({ id: label, label, run: vi.fn() })

const getCommands = (folderId: string): FileCommands =>
  getFileCommands({
    copiedIds: [],
    folderId,
    items: [],
    onOpen: vi.fn(),
    onRename: vi.fn(),
    onSelect: vi.fn(),
    snapshot: getVfsSnapshot(),
  })

const PLACES = ['Home', 'One', 'Two', 'Three', 'Four'].map((name, index) => ({
  name,
  path: `/${index}`,
}))

function renderAddress(isNarrow: boolean) {
  const onNavigate = vi.fn()
  render(
    <ExplorerAddressRow
      back={command('Back')}
      forward={command('Forward')}
      isNarrow={isNarrow}
      onNavigate={onNavigate}
      places={PLACES}
      search={null}
      up={command('Up one level')}
    />
  )
  return onNavigate
}

function renderCommands(props: { hasDetails?: boolean; isNarrow?: boolean; isTrash?: boolean }) {
  const { hasDetails = false, isNarrow = false, isTrash = false } = props
  render(
    <ExplorerCommandBar
      commands={getCommands(isTrash ? VFS_TRASH_ID : 'documents')}
      details={{ ...command('Details'), checked: hasDetails }}
      isNarrow={isNarrow}
      isTrash={isTrash}
      more={[command('Select all')]}
      sort={{ id: 'sort', items: [], label: 'Sort by' }}
      view={[]}
      viewIcon={null}
    />
  )
}

const getNames = () =>
  screen.getAllByRole('button').map(button => button.getAttribute('aria-label'))

beforeEach(() => usePersonalizationStore.setState({ osSystem: 'windows' }))
afterEach(() => usePersonalizationStore.setState({ osSystem: 'macos' }))

describe('File Explorer', () => {
  it('goes to a folder of the address, and keeps those that do not fit in a menu', async () => {
    const onNavigate = renderAddress(false)
    fireEvent.click(screen.getByRole('button', { name: 'Two' }))
    expect(onNavigate).toHaveBeenLastCalledWith('/2')
    expect(screen.getByText('Four')).toHaveAttribute('aria-current', 'page')

    fireEvent.click(screen.getByRole('button', { name: 'Folders above' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Home' }))
    expect(onNavigate).toHaveBeenLastCalledWith('/0')
  })

  it('shows only the folder itself in a narrow window', () => {
    renderAddress(true)
    expect(screen.queryByRole('button', { name: 'Three' })).toBeNull()
    expect(screen.getByText('Four')).toBeInTheDocument()
  })

  it('has the commands of a folder, and in a narrow window those that fit', () => {
    renderCommands({})
    const files = ['New folder', 'Copy', 'Paste', 'Rename', 'Delete']
    expect(getNames()).toEqual([...files, 'Sort', 'View', 'See more', 'Details'])
  })

  it('has a button that closes the details, which cover the files of a narrow window', () => {
    renderCommands({ hasDetails: true, isNarrow: true })
    expect(getNames().slice(-2)).toEqual(['Details', 'See more'])
  })

  it('offers to restore and to empty in the bin, also with nothing selected', () => {
    renderCommands({ isTrash: true })
    expect(getNames().slice(0, 2)).toEqual(['Empty Recycle Bin…', 'Restore'])
  })
})
