import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDesktopItemsStore } from '../../../../stores/desktop-items-store'
import { registerWidgets } from '../../../../widgets/registry'
import type { WidgetDefinition } from '../../../../widgets/types'
import { WidgetDndProvider } from '../dnd'
import { WidgetEditingContext } from '../editing'
import { WidgetGallery } from './widget-gallery'

const widget = (over: Partial<WidgetDefinition>): WidgetDefinition => ({
  component: () => Promise.resolve(() => <p>inside</p>),
  defaultSize: 'small',
  description: 'About it',
  desktopWidget: true,
  id: 'clock',
  keywords: [],
  name: 'Clock',
  supportedSizes: ['small', 'medium'],
  ...over,
})

const stop = vi.fn()

function renderGallery() {
  render(
    <WidgetEditingContext value={{ isEditing: true, start: () => {}, stop }}>
      <WidgetDndProvider>
        <WidgetGallery />
      </WidgetDndProvider>
    </WidgetEditingContext>
  )
}

const onDesktop = () =>
  useDesktopItemsStore
    .getState()
    .getAllItems()
    .map(item => (item.type === 'widget' ? [item.widgetId, item.sizeVariant] : null))

describe('WidgetGallery', () => {
  beforeEach(() => {
    registerWidgets([
      widget({}),
      widget({ id: 'weather', name: 'Weather', supportedSizes: ['large'] }),
      widget({ desktopWidget: false, id: 'card', name: 'Card' }),
    ])
    useDesktopItemsStore.setState({ items: new Map() })
    stop.mockClear()
  })
  afterEach(() => {
    registerWidgets([])
    useDesktopItemsStore.setState({ items: new Map() })
  })

  it('lists the widgets made for the desktop, one at a time with its sizes', async () => {
    renderGallery()
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Clock', 'Weather'])
    expect(screen.getByRole('button', { name: 'Add Clock, Medium' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Weather' }))
    expect(screen.getByRole('button', { name: 'Add Weather, Large' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Clock, Medium' })).not.toBeInTheDocument()
  })

  it('adds the size that was chosen, by click and by keyboard', async () => {
    renderGallery()
    await userEvent.click(screen.getByRole('button', { name: 'Add Clock, Medium' }))
    screen.getByRole('button', { name: 'Add Clock, Small' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onDesktop()).toEqual([
      ['clock', 'medium'],
      ['clock', 'small'],
    ])
  })

  it('ends with Escape and with Done', async () => {
    renderGallery()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(stop).toHaveBeenCalledTimes(2)
  })

  it('stays open when Escape lets go of a widget being dragged', async () => {
    renderGallery()
    const preview = screen.getByRole('button', { name: 'Add Clock, Small' })
    fireEvent.pointerDown(preview, { button: 0, clientX: 10, clientY: 10, isPrimary: true })
    fireEvent.pointerMove(document, { clientX: 60, clientY: 60, isPrimary: true })
    await waitFor(() =>
      expect(document.querySelector('[data-slot="os-widget-gallery-drag"]')).toBeInTheDocument()
    )
    fireEvent.keyDown(document.body, { code: 'Escape', key: 'Escape' })
    expect(stop).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(document.querySelector('[data-slot="os-widget-gallery-drag"]')).toBeNull()
    )
    fireEvent.keyDown(document.body, { code: 'Escape', key: 'Escape' })
    expect(stop).toHaveBeenCalledOnce()
  })
})
