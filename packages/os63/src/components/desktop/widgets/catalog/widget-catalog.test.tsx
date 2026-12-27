import { DndContext } from '@dnd-kit/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useDesktopItemsStore } from '../../../../stores/desktop-items-store'
import { registerWidgets } from '../../../../widgets/registry'
import type { WidgetDefinition } from '../../../../widgets/types'
import { WidgetCatalog } from './widget-catalog'

const widgets: WidgetDefinition[] = [
  {
    id: 'clock',
    name: 'Clock',
    description: '',
    keywords: [],
    component: () => Promise.resolve(() => <div>clock</div>),
    defaultSize: 'small',
    desktopWidget: true,
    supportedSizes: ['small'],
  },
  {
    id: 'weather',
    name: 'Weather',
    description: '',
    keywords: [],
    component: () => Promise.resolve(() => <div>weather</div>),
    defaultSize: 'medium',
    desktopWidget: true,
    supportedSizes: ['small', 'medium'],
  },
  {
    id: 'project-card',
    name: 'Project Card',
    description: '',
    keywords: [],
    component: () => Promise.resolve(() => <div>project</div>),
    defaultSize: 'medium',
    kind: 'content',
    supportedSizes: ['medium'],
  },
]

function clearItems() {
  useDesktopItemsStore.setState(state => {
    state.items.clear()
    state.selectedItemId = null
    state.widgetCatalogOrder = []
    return state
  })
}

function renderCatalog() {
  return render(
    <DndContext>
      <WidgetCatalog />
    </DndContext>
  )
}

beforeEach(() => {
  registerWidgets(widgets)
  clearItems()
})
afterEach(() => {
  registerWidgets([])
  clearItems()
})

describe('WidgetCatalog', () => {
  it('renders one entry per registered widget type', () => {
    renderCatalog()
    expect(screen.getByTestId('catalog-entry-clock')).toBeInTheDocument()
    expect(screen.getByTestId('catalog-entry-weather')).toBeInTheDocument()
  })

  it('scales previews through the shared fluid widget boundary', () => {
    renderCatalog()
    const entry = screen.getByTestId('catalog-entry-weather')
    const viewport = entry.querySelector('[data-widget-viewport]')
    expect(viewport).toHaveAttribute('data-widget-viewport-size', 'medium')
    expect(viewport?.querySelector('[data-widget-presentation-canvas]')).toBeInTheDocument()
  })

  it('does not render widgets unless they are explicitly desktop widgets', () => {
    renderCatalog()
    expect(screen.queryByTestId('catalog-entry-project-card')).not.toBeInTheDocument()
  })

  it('renders catalog entries in the persisted order', () => {
    useDesktopItemsStore.getState().reorderCatalog(['weather', 'clock'])
    renderCatalog()
    const entries = screen
      .getAllByTestId(/^catalog-entry-/)
      .map(el => el.getAttribute('data-testid'))
    expect(entries).toEqual(['catalog-entry-weather', 'catalog-entry-clock'])
  })

  it('renders a labelled grab handle for each entry', () => {
    renderCatalog()
    expect(screen.getByRole('button', { name: /reorder weather widget/i })).toBeInTheDocument()
  })

  it('does NOT add to the desktop when the entry is clicked', async () => {
    const user = userEvent.setup()
    renderCatalog()
    await user.click(screen.getByTestId('catalog-entry-weather'))
    expect(useDesktopItemsStore.getState().getAllItems()).toHaveLength(0)
  })

  it('adds an instance to the desktop via the entry "Add to desktop" menu', async () => {
    const user = userEvent.setup()
    renderCatalog()
    await user.click(screen.getByRole('button', { name: /weather widget options/i }))
    await user.click(await screen.findByRole('menuitem', { name: /add to desktop/i }))
    const items = useDesktopItemsStore.getState().getAllItems()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ widgetId: 'weather', type: 'widget' })
  })

  it('does not render a remove option in the panel menu', async () => {
    const user = userEvent.setup()
    renderCatalog()
    await user.click(screen.getByRole('button', { name: /weather widget options/i }))
    await screen.findByRole('menuitem', { name: /add to desktop/i })
    expect(screen.queryByRole('menuitem', { name: /remove/i })).not.toBeInTheDocument()
  })
})
