import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FinderNavigation, FinderViewTools } from './finder-toolbar'

function renderBar(isNarrow: boolean, isPreviewVisible = false) {
  const onViewModeChange = vi.fn()
  render(
    <>
      <FinderNavigation
        canGoBack
        canGoForward
        canGoUp
        isNarrow={isNarrow}
        isSidebarVisible={false}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onNavigateUp={vi.fn()}
        onToggleSidebar={vi.fn()}
      />
      <FinderViewTools
        isNarrow={isNarrow}
        isPreviewVisible={isPreviewVisible}
        isSearching={false}
        onTogglePreview={vi.fn()}
        onToggleSearch={vi.fn()}
        onViewModeChange={onViewModeChange}
        searchField={null}
        viewMode="grid"
      />
    </>
  )
  return { onViewModeChange }
}

const getNames = () =>
  screen.getAllByRole('button').map(button => button.getAttribute('aria-label'))

describe('Finder tools', () => {
  it('shows every tool in a wide window', () => {
    renderBar(false)
    expect(getNames()).toEqual([
      'Show Sidebar',
      'Back',
      'Forward',
      'Icons',
      'List',
      'Columns',
      'Preview',
    ])
  })

  it("leaves the folder's name room in a narrow one, with the views in one menu", async () => {
    const { onViewModeChange } = renderBar(true)
    expect(getNames()).toEqual(['Show Sidebar', 'Back', 'View as', 'Search'])

    fireEvent.click(screen.getByRole('button', { name: 'View as' }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'as List' }))
    expect(onViewModeChange).toHaveBeenCalledWith('list')
  })

  it('has a button that closes the preview, which covers the files of a narrow one', () => {
    renderBar(true, true)
    expect(getNames()).toEqual(['Show Sidebar', 'Back', 'View as', 'Preview'])
  })
})
